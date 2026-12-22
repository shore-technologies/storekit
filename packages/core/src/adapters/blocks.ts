import type { Algodv2 } from "algosdk";
import { fromBoxesRaw } from "@store-kit/objects";
import type { CompiledSchema } from "@store-kit/objects/schema";

const MAX_CATCH_UP_ROUNDS = 100n;
const watchers = new WeakMap<Algodv2, BlockWatcher>();

export interface BlockEvent {
  round: bigint;
  txIds: string[];
  reconcile: boolean;
  read(schema: CompiledSchema | null): Promise<Record<string, any>>;
  invalidate(): void;
}

type Listener = (event: BlockEvent) => void;

export function watchApp(
  algod: Algodv2,
  appId: bigint,
  listener: Listener,
): () => void {
  let watcher = watchers.get(algod);
  if (!watcher) {
    watcher = new BlockWatcher(algod);
    watchers.set(algod, watcher);
  }
  return watcher.subscribe(appId, listener);
}

class BlockWatcher {
  private readonly subscribers = new Map<bigint, Set<Listener>>();
  private active = false;
  private loop: Promise<void> | null = null;

  constructor(private readonly algod: Algodv2) {}

  subscribe(appId: bigint, listener: Listener): () => void {
    let listeners = this.subscribers.get(appId);
    if (!listeners) {
      listeners = new Set();
      this.subscribers.set(appId, listeners);
    }
    listeners.add(listener);
    this.start();

    return () => {
      const current = this.subscribers.get(appId);
      current?.delete(listener);
      if (current?.size === 0) this.subscribers.delete(appId);
      if (this.subscribers.size === 0) this.active = false;
    };
  }

  private start() {
    this.active = true;
    if (this.loop) return;
    this.loop = this.run().finally(() => {
      this.loop = null;
      if (this.active) this.start();
    });
  }

  private async run(): Promise<void> {
    let lastRound: bigint | null = null;
    let backoff = 1000;

    while (this.active) {
      try {
        if (lastRound === null) {
          const initialStatus: any = await this.algod.status().do();
          if (!this.active) break;
          lastRound = BigInt(initialStatus.lastRound);
        }

        const blockStatus: any = await this.algod
          .statusAfterBlock(lastRound)
          .do();
        if (!this.active) break;
        const head = BigInt(blockStatus.lastRound);
        const nextRound: bigint = lastRound + 1n;

        if (head - nextRound + 1n > MAX_CATCH_UP_ROUNDS) {
          lastRound = head;
          this.publish(head, new Map(), true);
          backoff = 1000;
          continue;
        }

        const response = await this.algod.block(nextRound).do();
        if (!this.active) break;
        const block = response.block as any;
        this.publish(nextRound, scanBlock(block), false);
        lastRound = nextRound;
        backoff = 1000;
      } catch (error: any) {
        if (!this.active) break;
        console.warn(
          `[StoreKit] ⚠️ Chain block poll failed (retrying in ${backoff}ms):`,
          error?.message ?? error,
        );
        await new Promise((resolve) => setTimeout(resolve, backoff));
        backoff = Math.min(backoff * 2, 30000);
      }
    }
  }

  private publish(
    round: bigint,
    calls: Map<bigint, string[]>,
    reconcile: boolean,
  ) {
    for (const [appId, listeners] of this.subscribers) {
      const event = makeEvent(
        this.algod,
        appId,
        round,
        calls.get(appId) ?? [],
        reconcile,
      );
      for (const listener of listeners) {
        try {
          listener(event);
        } catch (error) {
          console.error("[StoreKit] ❌ Chain block listener failed:", error);
        }
      }
    }
  }
}

function makeEvent(
  algod: Algodv2,
  appId: bigint,
  round: bigint,
  txIds: string[],
  reconcile: boolean,
): BlockEvent {
  let reader = memoizedBoxReader(algod);
  return {
    round,
    txIds,
    reconcile,
    read: (schema) => fromBoxesRaw(reader, appId, { schema }),
    invalidate: () => {
      reader = memoizedBoxReader(algod);
    },
  };
}

function memoizedBoxReader(algod: Algodv2): any {
  const pages = new Map<string, Promise<any>>();
  const boxes = new Map<string, Promise<any>>();

  return {
    getApplicationBoxes(appId: bigint) {
      let request: any = algod.getApplicationBoxes(appId);
      let limit: number | undefined;
      let next: string | undefined;
      let round: bigint | number | undefined;
      const query: any = {
        limit(value: number) {
          limit = value;
          request = request.limit(value);
          return query;
        },
        next(value: string | undefined) {
          next = value;
          request = request.next(value);
          return query;
        },
        round(value: bigint | number) {
          round = value;
          request = request.round(value);
          return query;
        },
        do() {
          const key = `${appId}:${limit ?? ""}:${next ?? ""}:${round ?? ""}`;
          const cached = pages.get(key);
          if (cached) return cached;
          const pending: Promise<any> = request.do();
          pages.set(key, pending);
          return pending;
        },
      };
      return query;
    },
    getApplicationBoxByName(appId: bigint, name: Uint8Array) {
      const key = `${appId}:${Array.from(name).join(",")}`;
      return {
        do() {
          let result = boxes.get(key);
          if (!result) {
            result = algod.getApplicationBoxByName(appId, name).do();
            boxes.set(key, result);
          }
          return result;
        },
      };
    },
  };
}

function scanBlock(block: any): Map<bigint, string[]> {
  const calls = new Map<bigint, string[]>();
  const visit = (entry: any, parentTxId?: string) => {
    const txn =
      entry?.txn ??
      entry?.signedTxn?.signedTxn?.txn ??
      entry?.signedTxn?.txn ??
      entry?.signedTxn?.signedTxn ??
      entry?.signedTxn;
    const txId =
      parentTxId ??
      (txn ? transactionId(entry, txn, block?.header) : "__unknown__");
    if (txn) {
      const target = txn.apid ?? txn.applicationCall?.appIndex;
      if (
        (txn.type === "appl" || txn.applicationCall) &&
        target !== undefined
      ) {
        const appId = BigInt(target);
        const ids = calls.get(appId) ?? [];
        ids.push(txId);
        calls.set(appId, ids);
      }
    }

    const inner =
      entry?.applyData?.evalDelta?.innerTxns ??
      entry?.signedTxn?.applyData?.evalDelta?.innerTxns ??
      entry?.dt?.itx ??
      [];
    for (const nested of inner) visit(nested, txId);
  };

  for (const entry of block?.payset ?? []) visit(entry);
  return calls;
}

function transactionId(entry: any, txn: any, header: any): string {
  if (typeof txn.txID === "function") {
    if (header?.genesisID && txn.genesisID == null) {
      txn.genesisID = header.genesisID;
    }
    if (header?.genesisHash && txn.genesisHash == null) {
      txn.genesisHash = header.genesisHash;
    }
    const id = txn.txID();
    if (typeof id === "string") return id;
  }

  for (const [owner, candidate] of [
    [entry, entry?.txID ?? entry?.txId ?? entry?.id],
    [txn, txn?.txId],
  ] as const) {
    if (typeof candidate === "string") return candidate;
    if (typeof candidate === "function") {
      const id = candidate.call(owner);
      if (typeof id === "string") return id;
    }
  }
  return "__unknown__";
}
