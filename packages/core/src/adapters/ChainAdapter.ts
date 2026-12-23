import { base64ToBytes } from "algosdk";
import type { AnyStore, RemoteAdapter } from "../types.js";
import { CrateClient } from "@store-kit/contracts/crate";
import { invalidateSchemaApp } from "@store-kit/objects/schema";
import { watchApp, type BlockEvent } from "./blocks.js";

/**
 * Built-in `RemoteAdapter` that anchors the store on the Algorand blockchain.
 *
 * Subscribes to a shared per-client block watcher, scans each block for
 * application calls targeting the store's `appId`, and, when a relevant
 * non-self-submitted call is observed, fetches the canonical box state and
 * funnels it through `store.applyRemote`.
 *
 * Self-issued transactions are filtered using `store.isSelfSubmittedGroup`
 * so the adapter never races with an in-flight `save()` to clear deltas. Reads
 * wait for saves to settle, and box snapshots are shared between stores of
 * the same application for each block.
 *
 * @example
 * ```ts
 * import { Store, ChainAdapter } from "@store-kit/core";
 *
 * const store = new Store({ count: 0 });
 * store.addAdapter(new ChainAdapter());
 * await store.setAlgod(algod).setAccount(deployer, false).init("counter");
 * ```
 *
 * The adapter watches an application, so it starts once the store has one:
 * when `init` finds it, or after the first `save` has created it.
 */
export class ChainAdapter implements RemoteAdapter {
  readonly name = "chain";
  private active = false;
  private session: {
    store: AnyStore;
    queue: BlockEvent[];
    processing: boolean;
    unsubscribe: (() => void) | null;
    unsubscribeSchema: (() => void) | null;
  } | null = null;

  async start(store: AnyStore): Promise<void> {
    if (this.session) return;
    // A store that is not deployed has nothing to watch. The adapter stays
    // idle, so that a later start, after the first save, works.
    const algod = store.getAlgod();
    const appId = store.appId;
    if (
      !algod ||
      appId === null ||
      typeof algod.status !== "function" ||
      typeof algod.statusAfterBlock !== "function" ||
      typeof algod.block !== "function"
    ) {
      return;
    }

    const session = {
      store,
      queue: [] as BlockEvent[],
      processing: false,
      unsubscribe: null as (() => void) | null,
      unsubscribeSchema: null as (() => void) | null,
    };
    this.session = session;
    this.active = true;
    session.unsubscribe = watchApp(algod, appId, (event) => {
      if (this.session !== session) return;
      session.queue.push(event);
      if (!session.processing) {
        session.processing = true;
        void this._drain(session);
      }
    });
    const schemaAppId = store.schemaAppId;
    if (schemaAppId > 0n) {
      session.unsubscribeSchema = watchApp(algod, schemaAppId, () => {
        invalidateSchemaApp(algod, schemaAppId);
        void this._refreshSchemaHash(store, algod, schemaAppId).catch(
          (error) => {
            console.warn(
              `[StoreKit] ⚠️ Could not refresh schema hash for App ${schemaAppId}:`,
              error,
            );
            store.setSchemaOutdated(true);
          },
        );
      });
    }
    console.log(
      `[StoreKit] 👀 ChainAdapter subscribed to shared watcher for App ${appId}`,
    );
  }

  async stop(): Promise<void> {
    const session = this.session;
    if (!this.active || !session) return;
    this.session = null;
    this.active = false;
    session.unsubscribe?.();
    session.unsubscribeSchema?.();
    session.queue.length = 0;
  }

  private async _refreshSchemaHash(
    store: AnyStore,
    algod: NonNullable<ReturnType<AnyStore["getAlgod"]>>,
    schemaAppId: bigint,
  ): Promise<void> {
    const client = new CrateClient({ appId: schemaAppId, algod });
    const state = await client.getState.global();
    const raw = state.keys.schema_hash;
    const hash: Uint8Array =
      raw instanceof Uint8Array
        ? raw
        : typeof raw === "string"
          ? base64ToBytes(raw)
          : new Uint8Array();
    const current = store.schemaHash;
    const matches =
      hash.length === current.length &&
      hash.every((byte, index) => byte === current[index]);
    store.setSchemaOutdated(!matches);
  }

  private async _drain(session: NonNullable<ChainAdapter["session"]>) {
    let backoff = 1000;
    try {
      while (this.session === session && session.queue.length > 0) {
        const event = session.queue.shift()!;
        try {
          const store = session.store;
          store.noteRound(Number(event.round));
          if (!event.reconcile && event.txIds.length === 0) continue;

          await store.settled();
          if (this.session !== session) return;

          const knownTxIds = event.txIds.filter((id) => id !== "__unknown__");
          if (
            !event.reconcile &&
            knownTxIds.length === event.txIds.length &&
            store.isSelfSubmittedGroup(knownTxIds)
          ) {
            continue;
          }

          if (store.contractType === "schema") {
            await store.refreshSchemaDocument();
            backoff = 1000;
            continue;
          }

          const remote = await this._readStable(session, event);
          if (this.session !== session || !remote) return;
          store.applyRemote(remote, {
            source: "chain",
            txIds: event.txIds,
          });
          backoff = 1000;
        } catch (error: any) {
          if (this.session !== session) return;
          console.warn(
            `[StoreKit] ⚠️ ChainAdapter read failed (retrying in ${backoff}ms):`,
            error?.message ?? error,
          );
          event.invalidate();
          session.queue.unshift(event);
          await new Promise((resolve) => setTimeout(resolve, backoff));
          backoff = Math.min(backoff * 2, 30000);
        }
      }
    } finally {
      if (this.session === session) {
        session.processing = false;
        if (session.queue.length > 0) {
          session.processing = true;
          void this._drain(session);
        }
      }
    }
  }

  private async _readStable(
    session: NonNullable<ChainAdapter["session"]>,
    event: BlockEvent,
  ): Promise<Record<string, any> | null> {
    const store = session.store;
    while (this.session === session) {
      await store.settled();
      if (this.session !== session) return null;
      const version = store.saveVersion;
      const remote = await event.read(store.schema);
      if (this.session !== session) return null;
      if (version === store.saveVersion && store.status !== "saving") {
        return remote;
      }
      event.invalidate();
    }
    return null;
  }
}
