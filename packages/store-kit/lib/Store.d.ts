import { AlgorandClient } from "@algorandfoundation/algokit-utils";
import { Store as BaseStore } from "@tanstack/store";
import { NetworkId, WalletManager } from "@txnlab/use-wallet";
import { LodashClient } from "./lodash/index.js";
import type { Conflict, ConflictStrategy, Deployer, RemoteAdapter, StoreInterface } from "./types.js";
export type StoreStatus = "unknown" | "loading" | "ready" | "saving" | "error";
export interface StoreOptions {
    /** Auto-save on every state mutation when a `client` is bound. */
    sync?: boolean;
    /**
     * Per-path conflict resolution strategy. The key `'*'` is the fallback used
     * when no exact path match exists. Defaults to `{ '*': 'manual' }`.
     */
    conflictStrategy?: Record<string, ConflictStrategy>;
}
/**
 * A specialized `Store` class extending from [@tanstack/store](https://tanstack.com/store),
 * designed for managing and interacting with application-level state on the Algorand blockchain.
 *
 * The class provides methods to deploy, initialize, save,
 * and retrieve application state stored in Algorand application storage boxes.
 * It leverages the [AlgorandClient](https://github.com/algorandfoundation/algokit-utils-ts/blob/main/docs/code/classes/types_algorand_client.AlgorandClient.md)
 * for blockchain interactions and a {@link Deployer} for deploying and signing transactions.
 *
 * ## Get Started
 * ```typescript
 * import {Store} from '@awesome-algorand/store-kit'
 * const store = new Store({
 *   foo: "bar",
 *   baz: 123,
 * })
 *
 * await store.setAlgorand(algorand).init("contract-name")
 *
 * ```
 * See the {@link Store.constructor} method for more information on how to instantiate the class.
 *
 * @template T The type of the state managed by the store. This may be omitted in favor of type inference.
 */
export declare class Store<TState extends object> extends BaseStore<TState> implements StoreInterface<TState> {
    status: StoreStatus;
    lastError: Error | null;
    deltas: Map<string, {
        v: any;
        t: number;
    }>;
    /** Monotonic counter bumped on every delta mutation to drive React re-renders. */
    deltasVersion: number;
    /** Active unresolved conflicts keyed by path (without `PREFIX`). */
    conflicts: Map<string, Conflict>;
    /** Monotonic counter bumped on every conflict mutation. */
    conflictsVersion: number;
    /**
     * Last-known remote value per path (without `PREFIX`). Used to detect
     * whether a new remote update has diverged from the value the local delta
     * was originally branched from.
     */
    private remoteBaseline;
    /**
     * Per-path conflict strategy table. `'*'` is the fallback default.
     */
    private conflictStrategy;
    /**
     * TxIds submitted by the most recent `save()` invocations — used by
     * adapters (notably `ChainAdapter`) to skip self-triggered sync churn.
     */
    lastSubmittedTxIds: Map<string, number>;
    /** Registered remote adapters. */
    private _adapters;
    /**
     * When true, the next state mutation will NOT be recorded as a delta.
     * Used by `save()` to deterministically emit the post-confirm canonical state
     * without re-introducing it as a fresh dirty record.
     */
    private _suppressDelta;
    network: NetworkId;
    get dirty(): boolean;
    get hasConflicts(): boolean;
    get adapters(): readonly RemoteAdapter[];
    /** Helpers — single mutation funnel for deltas so listeners always re-render. */
    private bumpDeltas;
    private bumpConflicts;
    private recordDelta;
    private removeDelta;
    private clearDeltas;
    private strategyFor;
    /** Clear stale self-submitted txIds older than the TTL window. */
    private gcSelfTxIds;
    /**
     * Returns true if every supplied txId was submitted by a recent local
     * `save()` (i.e. the adapter should ignore this block to avoid racing
     * with delta-clear).
     */
    isSelfSubmittedGroup(txIds: string[]): boolean;
    noteRound(round: number): void;
    /**
     * Represents an instance of AlgorandClient, which provides mechanisms to interact
     * with the Algorand blockchain network.
     *
     * The `algorand` variable can be used to perform various operations such as
     * querying blockchain data, submitting transactions, and interacting with Algorand smart contracts.
     *
     * It acts as an interface to communicate with the Algorand network through
     * methods exposed by the AlgorandClient.
     */
    protected algorand: AlgorandClient | null;
    /**
     * Represents an optional WalletManager instance.
     *
     * This variable can hold an instance of WalletManager or remain undefined.
     * It is typically used to manage and interact with wallet-related operations.
     *
     * @type {WalletManager | undefined}
     */
    protected manager: WalletManager | null;
    /**
     * Experimental: On-chain client for the Lodash application.
     */
    client: LodashClient | null;
    /**
     * @inheritDoc Deployer
     */
    protected deployer: Deployer | null;
    appId: bigint | null;
    /**
     * A specialized `Store` class extending from [@tanstack/store](https://tanstack.com/store),
     * designed for managing and interacting with application-level state on the Algorand blockchain.
     *
     * Stores need both a valid {@link Deployer} and {@link AlgorandClient} to interact with the blockchain.
     * This is done via the {@link Store.setAccount} and {@link Store.setAlgorand} methods respectively
     * @example
     * #### Create
     *
     * ```typescript
     * import {Store} from '@awesome-algorand/store-kit'
     *
     * const bearStore = new Store({
     *   count: 5,
     *   species: "Grizzly"
     * })
     * ```
     * @example
     * #### Configure
     *
     * ```typescript
     * import {AlgorandClient} from '@algorandfoundation/algokit-utils'
     * bearStore
     *   .setAlgorand(AlgorandClient.fromEnvironment())
     * ```
     * @example
     * #### Add Account
     *
     * ```typescript
     * await bearStore
     *   // Add a Deployer account to the store
     *   .setAccount(await algorand.account.fromEnvironment('DEPLOYER'))
     *
     * ```
     * @example
     * #### Deploy
     * ```typescript
     * await bearStore
     *   // initialize the typed clients and deploy the contract by default
     *   .init('grizzly-bears')
     *
     *  console.log(bearStore.appId)
     *  ```
     *  @example
     *  #### Hydrate
     *
     *  > [!WARNING]
     *  > Only hydrate the store when it has been initialized
     *
     *  ```typescript
     *  await bearStore
     *    // Set the application id and rehydrate the store
     *    .setAppId(1337n)
     *  ```
     *
     *
     * @param {TState} initialState initial data to populate the store with
     */
    constructor(initialState: TState, options?: StoreOptions);
    balance(): Promise<bigint>;
    setAccount(deployer: Deployer | null, sync: boolean): this;
    setAppId(appId: bigint, sync: boolean): Promise<this>;
    toMBR(): bigint;
    protected getStorageMBR(state: any): bigint;
    /**
     * Binds the provided `WalletManager` to the current instance.
     * If the `WalletManager` has an active address, it initializes the `deployer` object
     * using the active address and transaction signer. Additionally, sets up a subscription
     * to handle state changes in the `WalletManager`.
     *
     * @param {WalletManager} manager - The wallet manager instance to be bound.
     */
    setManager(manager: WalletManager | null): this;
    /**
     * Binds the provided `AlgorandClient` to the current instance.
     * @param algorand
     */
    setAlgorand(algorand: AlgorandClient): this;
    /**
     * Returns the `AlgorandClient` bound to the current instance.
     */
    getAlgorand(): AlgorandClient | null;
    /**
     * Binds the provided `LodashClient` to the current instance.
     * @param client
     * @param sync
     */
    setClient(client: LodashClient, sync?: boolean): Promise<Store<TState>>;
    findExistingClient(name?: string): Promise<LodashClient | null>;
    private _initPromise;
    /**
     * Initializes the store with the provided configurations.
     * This method sets up a client instance, handles deployment if necessary, and syncs the state as required.
     *
     * @param {string} [name="Lodash"] The identifier or name of the app/client to be initialized.
     * @param {boolean} [sync=true] Indicates whether to synchronize the state after initialization.
     * @throws Error Will throw an error if a client already exists, if the Algorand client is missing,
     *         or if required prerequisites for initialization or deployment are not met.
     */
    init(name?: string, sync?: boolean): Promise<this>;
    private _doInit;
    /**
     * Synchronizes the local state with the on-chain box state.
     * If a path has a pending local delta, it is preserved; otherwise, the remote value wins.
     */
    sync(): Promise<void>;
    /**
     * Merge a remote snapshot into local state honoring pending deltas and the
     * configured per-path `ConflictStrategy`. This is the single funnel through
     * which all remote update sources (`init`, `sync`, `ChainAdapter`, and any
     * third-party `RemoteAdapter` via `onRemoteChange`) reconcile state.
     *
     * Per-path rules:
     *  1. No pending delta ⇒ remote wins (including deletions).
     *  2. Pending delta + remote matches baseline ⇒ local wins silently.
     *  3. Pending delta + remote diverged from baseline ⇒ resolved by strategy:
     *     `manual` (default) records a `Conflict`; `local-wins` keeps the
     *     delta; `remote-wins` discards the delta; `last-write-wins` picks the
     *     newer timestamp.
     *
     * Baseline is updated unconditionally so subsequent collisions are judged
     * against the most recently observed remote value.
     */
    applyRemote(remoteData: Record<string, any>, meta?: {
        source?: string;
        txIds?: string[];
    }): void;
    /**
     * Public alias for third-party adapter integrations. Funnels remote
     * snapshots through `applyRemote` so all merge / conflict rules apply.
     */
    onRemoteChange(remoteData: Record<string, any>, meta?: {
        source?: string;
        txIds?: string[];
    }): void;
    /**
     * Resolve an unresolved `manual` conflict for `path`. `choice`:
     *  - `"local"`  — keep the pending delta, clear the conflict.
     *  - `"remote"` — discard the delta, apply the remote value, clear the conflict.
     */
    resolveConflict(path: string, choice: "local" | "remote"): void;
    /** Clear the latest `lastError` and reset status to `ready` if currently `error`. */
    clearError(): void;
    addAdapter(adapter: RemoteAdapter): this;
    removeAdapter(adapter: RemoteAdapter): Promise<this>;
    private _startAdapters;
    dispose(): Promise<void>;
    /**
     * TODO: get delta and update MBR
     */
    toMBRDelta(): Promise<bigint | 0>;
    toChunks(): (string | undefined)[][];
    /**
     * Saves the current state to the network. This method ensures that the app is initialized
     * and a deployer is provided before attempting to save. It synchronizes the state by mapping
     * paths to their respective values and storing them on-chain.
     *
     * @return {Promise<void>} Resolves when the state has been successfully saved to the network.
     * @throws {TypeError} Throws an error if the app has not been initialized with a client or if a deployer is not provided.
     * @example
     * ## Basic Usage
     * ```typescript
     * // Import a custom Store instance
     * import {exampleStore} from "./exampleStore"
     * // Save the state to the network
     * await exampleStore.save()
     * ```
     * ## Custom Deployer
     * Deployer can be passed as an argument to the save method
     * ```typescript
     * // Import a custom Store instance
     * import {exampleStore} from "./exampleStore"
     * // Define a deployer
     * const deployer = await algorand.account.fromMnemonic("example deployer mnemonic")
     * // Save the state to the network
     * await exampleStore.save(deployer)
     * ```
     */
    save(): Promise<void>;
    private _doSave;
    converge(state: any): Promise<import("./lodash/client.js").LodashComposer<[]>>;
    /**
     * Assembles and retrieves data stored in the storage boxes of an application, decodes the content, and formats it into a structured object.
     *
     * @return {Promise<T>} Returns a Promise that resolves to an object of type T, containing the decoded and processed data from the application storage boxes.
     * @throws {TypeError} Throws an error if the client is undefined, indicating that initialization has not been completed.
     */
    assemble(): Promise<TState>;
    /**
     * Deletes the deployed application from-chain, closing out the app account's
     * remaining balance to the creator (the current `deployer`), and resets local
     * state.
     *
     * The flow is:
     *   1. Enumerate every box on the app and remove them in chunked groups —
     *      this is required to release the per-box MBR back to the app account
     *      so the full balance can be reclaimed.
     *   2. Re-read the app account balance and, if above `ACCOUNT_MIN_BALANCE`,
     *      `reclaim(balance - MIN)` drains the recoverable balance back to the
     *      creator via inner payment.
     *   3. `delete.bare()` issues the `DeleteApplication` call in the same
     *      group as the final `reclaim`.
     *   4. Local Store fields (`appId`, `client`, deltas, etc.) are reset and
     *      the supplied `state` (typically the user's current local state) is
     *      re-emitted so reactive consumers settle to a clean baseline.
     */
    destroy(state: TState): Promise<void>;
}
