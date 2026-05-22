import type { AnyStore, RemoteAdapter } from "../types.js";
/**
 * Built-in `RemoteAdapter` that anchors the store on the Algorand blockchain.
 *
 * Watches `algod.statusAfterBlock` for new rounds, scans each block for
 * application calls targeting the store's `appId`, and — when at least one
 * non-self-submitted call is observed — fetches the canonical box state via
 * `fromBoxesRaw` and funnels it through `store.applyRemote`.
 *
 * Self-issued transactions are filtered using `store.isSelfSubmittedGroup`
 * so the adapter never races with an in-flight `save()` to clear deltas.
 *
 * @example
 * ```ts
 * import { Store, ChainAdapter } from "@awesome-algorand/store-kit";
 *
 * const store = new Store({ count: 0 });
 * store.addAdapter(new ChainAdapter());
 * await store.setAlgorand(algorand).init("counter");
 * ```
 */
export declare class ChainAdapter implements RemoteAdapter {
    readonly name = "chain";
    private active;
    private store;
    start(store: AnyStore): Promise<void>;
    stop(): Promise<void>;
    private _loop;
}
