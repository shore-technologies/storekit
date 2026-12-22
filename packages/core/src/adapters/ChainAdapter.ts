import { fromBoxesRaw } from "@store-kit/objects";
import type { AnyStore, RemoteAdapter } from "../types.js";

/**
 * Built-in `RemoteAdapter` that anchors the store on the Algorand blockchain.
 *
 * Watches `algod.statusAfterBlock` for new rounds, scans each block for
 * application calls targeting the store's `appId`, and, when at least one
 * non-self-submitted call is observed, fetches the canonical box state via
 * `fromBoxesRaw` and funnels it through `store.applyRemote`.
 *
 * Self-issued transactions are filtered using `store.isSelfSubmittedGroup`
 * so the adapter never races with an in-flight `save()` to clear deltas.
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
  private store: AnyStore | null = null;

  async start(store: AnyStore): Promise<void> {
    if (this.active) return;
    // A store that is not deployed has nothing to watch. The adapter stays
    // idle, so that a later start, after the first save, works.
    if (!store.getAlgod() || !store.appId) return;
    this.active = true;
    this.store = store;
    void this._loop();
  }

  async stop(): Promise<void> {
    this.active = false;
    this.store = null;
  }

  private async _loop(): Promise<void> {
    const store = this.store;
    if (!store) return;
    const algod = store.getAlgod();
    if (!algod) return;
    const appId = store.appId;
    if (!appId) return;

    let backoff = 1000;
    let lastRound: bigint | null = null;

    while (this.active) {
      try {
        if (lastRound === null) {
          const statusResponse = await algod.status().do();
          lastRound = statusResponse.lastRound;
          console.log(
            `[StoreKit] 👀 ChainAdapter started from round ${lastRound} for App ${appId}`,
          );
        }

        const round = lastRound ?? 0n;
        await algod.statusAfterBlock(round).do();
        const nextRound: bigint = round + 1n;

        const block = await algod.block(nextRound).do();

        const callTxIds: string[] = [];
        if (block.block && block.block.payset) {
          for (const stxn of block.block.payset as any[]) {
            const txn =
              stxn.txn || stxn.signedTxn?.signedTxn?.txn || stxn.signedTxn?.txn;
            if (!txn) continue;
            const targetAppId = txn.apid ?? txn.applicationCall?.appIndex;
            if (
              txn.type === "appl" &&
              targetAppId !== undefined &&
              BigInt(targetAppId) === appId
            ) {
              const txId: string | undefined =
                stxn.txID ?? stxn.txId ?? stxn.id ?? txn.txID;
              if (txId) callTxIds.push(txId);
              else callTxIds.push("__unknown__");
            }
          }
        }

        if (callTxIds.length > 0) {
          const allSelf = store.isSelfSubmittedGroup(
            callTxIds.filter((id) => id !== "__unknown__"),
          );
          if (allSelf) {
            console.log(
              `[StoreKit] 🤫 ChainAdapter skipping self-submitted call in block ${nextRound}`,
            );
          } else {
            console.log(
              `[StoreKit] 🔔 ChainAdapter detected call in block ${nextRound}. Applying remote...`,
            );
            const remote = await fromBoxesRaw(algod, appId, {
              schema: store.schema,
            });
            store.applyRemote(remote, { source: "chain", txIds: callTxIds });
          }
        }

        store.noteRound(Number(nextRound));
        lastRound = nextRound;
        backoff = 1000;
      } catch (err: any) {
        if (!this.active) break;
        console.warn(
          `[StoreKit] ⚠️ ChainAdapter transient error (retrying in ${backoff}ms):`,
          err?.message ?? err,
        );
        await new Promise((r) => setTimeout(r, backoff));
        backoff = Math.min(backoff * 2, 30000);
      }
    }
    console.log(`[StoreKit] 🛑 ChainAdapter stopped`);
  }
}
