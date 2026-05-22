import { fromBoxesRaw } from "../objects/index.js";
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
export class ChainAdapter {
    name = "chain";
    active = false;
    store = null;
    async start(store) {
        if (this.active)
            return;
        this.active = true;
        this.store = store;
        void this._loop();
    }
    async stop() {
        this.active = false;
        this.store = null;
    }
    async _loop() {
        const store = this.store;
        if (!store)
            return;
        const algorand = store.getAlgorand();
        if (!algorand)
            return;
        const algod = algorand.client.algod;
        const appId = store.appId;
        if (!appId)
            return;
        let backoff = 1000;
        let lastRound = null;
        while (this.active) {
            try {
                if (lastRound === null) {
                    const statusResponse = await algod.status().do();
                    lastRound = statusResponse.lastRound;
                    console.log(`[StoreKit] 👀 ChainAdapter started from round ${lastRound} for App ${appId}`);
                }
                await algod.statusAfterBlock(lastRound).do();
                const nextRound = lastRound + 1n;
                const block = await algod.block(nextRound).do();
                const callTxIds = [];
                if (block.block && block.block.payset) {
                    for (const stxn of block.block.payset) {
                        const txn = stxn.txn ||
                            stxn.signedTxn?.signedTxn?.txn ||
                            stxn.signedTxn?.txn;
                        if (!txn)
                            continue;
                        const targetAppId = txn.apid ?? txn.applicationCall?.appIndex;
                        if (txn.type === "appl" &&
                            targetAppId !== undefined &&
                            BigInt(targetAppId) === appId) {
                            const txId = stxn.txID ?? stxn.txId ?? stxn.id ?? txn.txID;
                            if (txId)
                                callTxIds.push(txId);
                            else
                                callTxIds.push("__unknown__");
                        }
                    }
                }
                if (callTxIds.length > 0) {
                    const allSelf = store.isSelfSubmittedGroup(callTxIds.filter((id) => id !== "__unknown__"));
                    if (allSelf) {
                        console.log(`[StoreKit] 🤫 ChainAdapter skipping self-submitted call in block ${nextRound}`);
                    }
                    else {
                        console.log(`[StoreKit] 🔔 ChainAdapter detected call in block ${nextRound}. Applying remote...`);
                        const remote = await fromBoxesRaw(algorand, appId);
                        store.applyRemote(remote, { source: "chain", txIds: callTxIds });
                    }
                }
                store.noteRound(Number(nextRound));
                lastRound = nextRound;
                backoff = 1000;
            }
            catch (err) {
                if (!this.active)
                    break;
                console.warn(`[StoreKit] ⚠️ ChainAdapter transient error (retrying in ${backoff}ms):`, err?.message ?? err);
                await new Promise((r) => setTimeout(r, backoff));
                backoff = Math.min(backoff * 2, 30000);
            }
        }
        console.log(`[StoreKit] 🛑 ChainAdapter stopped`);
    }
}
//# sourceMappingURL=ChainAdapter.js.map