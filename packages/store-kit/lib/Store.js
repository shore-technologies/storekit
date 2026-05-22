import chalk, { supportsColor } from "chalk";
import { Store as BaseStore } from "@tanstack/store";
import { NetworkId, WalletManager } from "@txnlab/use-wallet";
import { decodeAddress } from "algosdk";
import { LodashFactory } from "./lodash/index.js";
import { diff, fromBoxes, fromBoxesRaw, pack, toChunks, toPaths, } from "./objects/index.js";
import { ALGORAND_CLIENT_REQUIRED, TYPED_CLIENT_REQUIRED, WALLET_MANAGER_EXISTS, WALLET_MANAGER_REQUIRED, } from "./errors";
import { getClient } from "./clients.js";
import { PREFIX, MIN_BALANCE, PER_BOX, PER_UNIT } from "./objects/constants.js";
import get from "lodash.get";
import set from "lodash.set";
const TAG = supportsColor
    ? "[" + chalk.bold("Store") + chalk.cyan("Kit") + "]"
    : "[StoreKit]";
const ALGOKIT = supportsColor
    ? chalk.bold("@algokit") + "/" + chalk.cyanBright("clients")
    : "@algokit/clients";
const TXNLAB = supportsColor
    ? chalk.bold("@txnlab") + "/" + chalk.green("use-wallet")
    : "@txnlab/use-wallet";
/** Number of rounds a self-submitted txId is retained for self-sync suppression. */
const SELF_TX_TTL_ROUNDS = 4;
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
export class Store extends BaseStore {
    status = "unknown";
    lastError = null;
    deltas = new Map();
    /** Monotonic counter bumped on every delta mutation to drive React re-renders. */
    deltasVersion = 0;
    /** Active unresolved conflicts keyed by path (without `PREFIX`). */
    conflicts = new Map();
    /** Monotonic counter bumped on every conflict mutation. */
    conflictsVersion = 0;
    /**
     * Last-known remote value per path (without `PREFIX`). Used to detect
     * whether a new remote update has diverged from the value the local delta
     * was originally branched from.
     */
    remoteBaseline = new Map();
    /**
     * Per-path conflict strategy table. `'*'` is the fallback default.
     */
    conflictStrategy;
    /**
     * TxIds submitted by the most recent `save()` invocations — used by
     * adapters (notably `ChainAdapter`) to skip self-triggered sync churn.
     */
    lastSubmittedTxIds = new Map();
    /** Registered remote adapters. */
    _adapters = [];
    /**
     * When true, the next state mutation will NOT be recorded as a delta.
     * Used by `save()` to deterministically emit the post-confirm canonical state
     * without re-introducing it as a fresh dirty record.
     */
    _suppressDelta = false;
    network = NetworkId.LOCALNET;
    get dirty() {
        return this.deltas.size > 0;
    }
    get hasConflicts() {
        return this.conflicts.size > 0;
    }
    get adapters() {
        return this._adapters;
    }
    /** Helpers — single mutation funnel for deltas so listeners always re-render. */
    bumpDeltas() {
        this.deltasVersion = (this.deltasVersion + 1) | 0;
        this.setState((s) => ({ ...s }));
    }
    bumpConflicts() {
        this.conflictsVersion = (this.conflictsVersion + 1) | 0;
        this.setState((s) => ({ ...s }));
    }
    recordDelta(path, v) {
        this.deltas.set(path, { v, t: Date.now() });
        this.deltasVersion = (this.deltasVersion + 1) | 0;
    }
    removeDelta(path) {
        if (this.deltas.delete(path)) {
            this.deltasVersion = (this.deltasVersion + 1) | 0;
        }
    }
    clearDeltas() {
        if (this.deltas.size === 0)
            return;
        this.deltas.clear();
        this.deltasVersion = (this.deltasVersion + 1) | 0;
    }
    strategyFor(path) {
        return (this.conflictStrategy[path] ?? this.conflictStrategy["*"] ?? "manual");
    }
    /** Clear stale self-submitted txIds older than the TTL window. */
    gcSelfTxIds(currentRound) {
        for (const [tx, round] of this.lastSubmittedTxIds) {
            if (currentRound - round > SELF_TX_TTL_ROUNDS) {
                this.lastSubmittedTxIds.delete(tx);
            }
        }
    }
    /**
     * Returns true if every supplied txId was submitted by a recent local
     * `save()` (i.e. the adapter should ignore this block to avoid racing
     * with delta-clear).
     */
    isSelfSubmittedGroup(txIds) {
        if (txIds.length === 0)
            return false;
        for (const id of txIds) {
            if (!this.lastSubmittedTxIds.has(id))
                return false;
        }
        return true;
    }
    noteRound(round) {
        this.gcSelfTxIds(round);
    }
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
    algorand = null;
    /**
     * Represents an optional WalletManager instance.
     *
     * This variable can hold an instance of WalletManager or remain undefined.
     * It is typically used to manage and interact with wallet-related operations.
     *
     * @type {WalletManager | undefined}
     */
    manager = null;
    /**
     * Experimental: On-chain client for the Lodash application.
     */
    client = null;
    /**
     * @inheritDoc Deployer
     */
    deployer = null;
    appId = null;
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
    constructor(initialState, options = {}) {
        super(initialState, {
            onUpdate: async () => {
                console.log(`${TAG} 🔀 Updated State (${this.status})`, this.state);
                // Handle dirty state saves, skip the initial loading event
                if (this.client && this.deltas.size > 0 && options?.sync) {
                    // Regularly just save
                    await this.save();
                }
            },
            updateFn: (previous) => {
                return (updater) => {
                    const nextState = typeof updater === "function" ? updater(previous) : updater;
                    if (this.status !== "loading" && previous !== nextState) {
                        const changes = diff(previous, nextState);
                        if (changes.length === 0) {
                            // Identity change but no content change — can happen with
                            // spread operators { ...s } in components. We still return
                            // nextState to allow TanStack Store to update the reference,
                            // but we don't log it as a meaningful change.
                            return nextState;
                        }
                        console.log(`${TAG} ⚡️ Emit state change (${this.status})`, changes.length, "changes");
                        if (this._suppressDelta) {
                            console.log(`${TAG} 🤫 Suppressing delta recording for canonical emit`);
                        }
                        else {
                            console.log(`${TAG} 📝 Recording ${changes.length} delta(s):`, changes.map(([k, v]) => [k.replace(PREFIX, ""), v]));
                            changes.forEach((kv) => this.recordDelta(kv[0], kv[1]));
                        }
                    }
                    return nextState;
                };
            },
        });
        this.conflictStrategy = options.conflictStrategy ?? { "*": "manual" };
    }
    async balance() {
        console.log(`${TAG} 💰 Getting Application Balance`);
        if (!this.algorand || !this.client) {
            return 0n;
        }
        const account = await this.algorand.client.algod
            .accountInformation(this.client.appAddress)
            .do();
        return account.amount;
    }
    setAccount(deployer, sync) {
        console.log(`${TAG} ⚙️ Setting Account: ${deployer}`);
        this.deployer = deployer;
        this.setState((s) => ({ ...s }));
        return this;
    }
    async setAppId(appId, sync) {
        console.log(`${TAG} ⚙️ Setting AppId: ${appId}`);
        if (sync && !this.algorand) {
            throw new Error(ALGORAND_CLIENT_REQUIRED);
        }
        if (sync && this.algorand) {
            this.client = await getClient(this.algorand, appId);
        }
        this.appId = appId;
        this.setState((s) => ({ ...s }));
        return this;
    }
    toMBR() {
        return this.getStorageMBR(this.state);
    }
    getStorageMBR(state) {
        if (typeof state === "undefined") {
            return BigInt(MIN_BALANCE);
        }
        const paths = toPaths(state);
        const now = Date.now();
        const encoder = new TextEncoder();
        return paths.reduce((acc, path) => {
            const value = get(state, path);
            const packedValue = pack(value);
            const keySize = BigInt(path.length) + BigInt(PREFIX.length);
            const valSize = BigInt(encoder.encode(packedValue).length);
            return acc + (PER_BOX + PER_UNIT * (keySize + valSize));
        }, BigInt(MIN_BALANCE));
    }
    /**
     * Binds the provided `WalletManager` to the current instance.
     * If the `WalletManager` has an active address, it initializes the `deployer` object
     * using the active address and transaction signer. Additionally, sets up a subscription
     * to handle state changes in the `WalletManager`.
     *
     * @param {WalletManager} manager - The wallet manager instance to be bound.
     */
    setManager(manager) {
        console.log(`${TAG} ⚙️ Setting up ${TXNLAB}`);
        if (manager === null) {
            this.manager = null;
            return this;
        }
        if (this.manager instanceof WalletManager) {
            throw new Error(WALLET_MANAGER_EXISTS);
        }
        if (!(manager instanceof WalletManager)) {
            throw new TypeError(WALLET_MANAGER_REQUIRED);
        }
        // update the non-reactive manager state
        this.manager = manager;
        // set the deployer if the manager has an active address
        if (manager.activeAddress) {
            this.deployer = {
                addr: decodeAddress(manager.activeAddress),
                signer: manager.transactionSigner,
            };
        }
        if (manager.activeNetwork) {
            this.network = manager.activeNetwork;
        }
        // handle state changes in the WalletManager
        manager.subscribe((state) => {
            // console.log(`${TAG} WalletManager State Change:`, state)
            const isActiveWithoutDeployer = manager.activeAddress !== null && this.deployer === null;
            const isActiveWithDeployer = manager.activeAddress !== null && this.deployer !== null;
            if (!manager.activeAddress) {
                if (this.deployer !== null) {
                    console.log(`${TAG} 🛑 Removing the Deployer`);
                    this.deployer = null;
                    this.client = null;
                    this.appId = null;
                    this.status = "unknown";
                    this.setState((s) => ({ ...s }));
                }
                return;
            }
            const isChangedAddress = manager?.activeAddress !== this.deployer?.addr.toString();
            const isChangedSigner = manager?.transactionSigner !== this.deployer?.signer;
            if (isActiveWithoutDeployer ||
                (isActiveWithDeployer && (isChangedAddress || isChangedSigner))) {
                console.log(`${TAG} 🔐 Updating the Deployer from ${this.deployer?.addr.toString() || "null"} to ${manager.activeAddress}`);
                this.deployer = {
                    addr: decodeAddress(manager.activeAddress),
                    signer: manager.transactionSigner,
                };
                // Reset the client and appId if the address changed
                if (isChangedAddress) {
                    this.client = null;
                    this.appId = null;
                    this.status = "unknown";
                }
                this.setState((s) => ({ ...s }));
            }
            if (state.activeNetwork !== this.network ||
                manager.activeNetwork !== this.network) {
                console.log(`${TAG} ⚡️ Updating the Network state from ${this.network} to ${state.activeNetwork}`);
                this.network = manager.activeNetwork;
                this.setState((s) => ({ ...s }));
            }
            if (manager.activeAddress && !this.client && this.algorand) {
                // Discover-only: do not auto-deploy on wallet connect
                this.init(undefined, false);
            }
        });
        return this;
    }
    /**
     * Binds the provided `AlgorandClient` to the current instance.
     * @param algorand
     */
    setAlgorand(algorand) {
        console.log(`${TAG} ⚙️ Setting up ${ALGOKIT}`);
        this.algorand = algorand;
        return this;
    }
    /**
     * Returns the `AlgorandClient` bound to the current instance.
     */
    getAlgorand() {
        return this.algorand;
    }
    /**
     * Binds the provided `LodashClient` to the current instance.
     * @param client
     * @param sync
     */
    async setClient(client, sync = true) {
        console.log(`${TAG} Setting Client: ${client}`);
        if (typeof this.algorand === "undefined") {
            throw new TypeError("AlgorandClient is required");
        }
        this.client = client;
        if (sync) {
            // Will trigger the proxy to update the state
            this.state = await this.assemble();
        }
        return this;
    }
    async findExistingClient(name) {
        if (!this.algorand) {
            throw new Error(ALGORAND_CLIENT_REQUIRED);
        }
        if (!this.deployer && !this.appId) {
            throw new Error("Deployer and AppId are required to find an existing client");
        }
        // Try to find an existing client. Resolution goes via the indexer
        // (`getTypedAppClientByCreatorAndName`), which lags the chain — so a
        // recently deleted application can still resolve here. Verify against
        // algod before returning to avoid the "Welcome back" path after delete.
        try {
            const client = await getClient(this.algorand, this.appId
                ? this.appId
                : this.deployer
                    ? this.deployer.addr.toString()
                    : null, name);
            if (!client)
                return null;
            // Algod-side existence check. `app.getById` hits algod directly and
            // throws when the application has been deleted (or never existed),
            // unlike the indexer-backed lookup above.
            try {
                await this.algorand.app.getById(client.appId);
            }
            catch (e) {
                console.log(`${TAG} 🪦 Resolved app ${client.appId} no longer exists on-chain — treating as not-found`);
                return null;
            }
            return client;
        }
        catch (e) {
            return null;
        }
    }
    _initPromise = null;
    /**
     * Initializes the store with the provided configurations.
     * This method sets up a client instance, handles deployment if necessary, and syncs the state as required.
     *
     * @param {string} [name="Lodash"] The identifier or name of the app/client to be initialized.
     * @param {boolean} [sync=true] Indicates whether to synchronize the state after initialization.
     * @throws Error Will throw an error if a client already exists, if the Algorand client is missing,
     *         or if required prerequisites for initialization or deployment are not met.
     */
    async init(name = "Lodash", sync = true) {
        if (this.client) {
            return this;
        }
        if (this._initPromise) {
            return this._initPromise;
        }
        this._initPromise = this._doInit(name, sync);
        try {
            return await this._initPromise;
        }
        finally {
            this._initPromise = null;
        }
    }
    async _doInit(name = "Lodash", sync = true) {
        try {
            console.log(`${TAG} 🎉 Initializing Store with ${name} ${sync ? "and syncing" : "without syncing"}`);
            // Algorand client is required for creating the clients and deploying
            if (!this.algorand) {
                throw new Error(ALGORAND_CLIENT_REQUIRED);
            }
            this.status = "loading";
            this.setState((s) => ({ ...s }));
            // Try to find an existing client
            this.client = await this.findExistingClient(name);
            if (this.client === null) {
                // Exit early when we cannot deploy or are in discover-only mode
                if (!sync || !this.deployer) {
                    this.status = "unknown";
                    this.setState((s) => ({ ...s }));
                    return this;
                }
                // Handle deploying the contracts
                if (sync && this.deployer) {
                    console.log(`${TAG} 🚀 Deploying App: ${name}`);
                    const factory = this.algorand.client.getTypedAppFactory(LodashFactory, {
                        deletable: true,
                        defaultSender: this.deployer.addr,
                        defaultSigner: this.deployer.signer,
                    });
                    const { appClient } = await factory.deploy({
                        onUpdate: "append",
                        onSchemaBreak: "append",
                        appName: name,
                    });
                    await appClient.appClient.fundAppAccount({
                        amount: this.toMBR().microAlgo(),
                        sender: this.deployer.addr,
                    });
                    this.client = appClient;
                    this.appId = appClient.appId;
                    // Populate deltas with initial state for first save
                    toPaths(this.state).forEach((path) => {
                        this.recordDelta(`${PREFIX}${path}`, get(this.state, path));
                    });
                    await this.save();
                    await this._startAdapters();
                    this.status = "ready";
                    this.setState((s) => ({ ...s }));
                }
            }
            else {
                console.log(`${TAG} 🍻 Welcome back! Loading existing store: ${name}`);
                this.appId = this.client.appId;
                // Trigger an update to notify components about the found App ID
                this.setState((s) => ({ ...s }));
                const remoteData = await fromBoxesRaw(this.algorand, this.client?.appId);
                this.applyRemote(remoteData, { source: "init" });
                // Start any registered adapters now that we have a client.
                await this._startAdapters();
                this.status = "ready";
                this.setState((s) => ({ ...s }));
            }
        }
        catch (e) {
            console.error(`${TAG} ❌ Initialization failed:`, e);
            this.status = "unknown";
            this.setState((s) => ({ ...s }));
            throw e;
        }
        return this;
    }
    /**
     * Synchronizes the local state with the on-chain box state.
     * If a path has a pending local delta, it is preserved; otherwise, the remote value wins.
     */
    async sync() {
        if (!this.algorand || !this.appId)
            return;
        try {
            const remoteData = await fromBoxesRaw(this.algorand, this.appId);
            this.applyRemote(remoteData, { source: "sync" });
        }
        catch (e) {
            console.error(`${TAG} ❌ Sync failed:`, e);
        }
    }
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
    applyRemote(remoteData, meta = {}) {
        const source = meta.source ?? "remote";
        const now = Date.now();
        let conflictsChanged = false;
        this._suppressDelta = true;
        try {
            this.setState((localState) => {
                const mergedState = JSON.parse(JSON.stringify(localState));
                const remotePaths = new Set(Object.keys(remoteData));
                // --- 1. Apply remote values, with delta/conflict handling ---
                for (const path of remotePaths) {
                    const remoteValue = remoteData[path];
                    const deltaKey = `${PREFIX}${path}`;
                    const delta = this.deltas.get(deltaKey);
                    const baseline = this.remoteBaseline.get(path);
                    // Update baseline regardless of strategy outcome.
                    this.remoteBaseline.set(path, { v: remoteValue, t: now });
                    if (!delta) {
                        // No pending edit — remote wins.
                        set(mergedState, path, remoteValue);
                        if (this.conflicts.delete(path))
                            conflictsChanged = true;
                        continue;
                    }
                    // Pending delta present.
                    const baselineMatches = !baseline ||
                        JSON.stringify(baseline.v) === JSON.stringify(remoteValue);
                    if (baselineMatches) {
                        // Remote is unchanged from baseline — local delta still applies.
                        if (this.conflicts.delete(path))
                            conflictsChanged = true;
                        continue;
                    }
                    // Divergence — consult strategy.
                    const strategy = this.strategyFor(path);
                    switch (strategy) {
                        case "local-wins":
                            if (this.conflicts.delete(path))
                                conflictsChanged = true;
                            break;
                        case "remote-wins": {
                            set(mergedState, path, remoteValue);
                            if (this.deltas.delete(deltaKey)) {
                                this.deltasVersion = (this.deltasVersion + 1) | 0;
                            }
                            if (this.conflicts.delete(path))
                                conflictsChanged = true;
                            break;
                        }
                        case "last-write-wins": {
                            if (delta.t >= now) {
                                // Local newer — keep delta.
                                if (this.conflicts.delete(path))
                                    conflictsChanged = true;
                            }
                            else {
                                set(mergedState, path, remoteValue);
                                if (this.deltas.delete(deltaKey)) {
                                    this.deltasVersion = (this.deltasVersion + 1) | 0;
                                }
                                if (this.conflicts.delete(path))
                                    conflictsChanged = true;
                            }
                            break;
                        }
                        case "manual":
                        default: {
                            this.conflicts.set(path, {
                                path,
                                localValue: delta.v,
                                remoteValue,
                                remoteSeenAt: now,
                                source,
                            });
                            conflictsChanged = true;
                            break;
                        }
                    }
                }
                // --- 2. Prune clean local-only paths that have vanished on remote ---
                for (const path of toPaths(localState)) {
                    if (remotePaths.has(path))
                        continue;
                    const deltaKey = `${PREFIX}${path}`;
                    if (this.deltas.has(deltaKey))
                        continue;
                    // Stale baseline cleanup
                    this.remoteBaseline.delete(path);
                    console.log(`${TAG} 🧹 Pruning local-only path '${path}' (not present on remote)`);
                    const segments = path.split(".");
                    let cursor = mergedState;
                    for (let i = 0; i < segments.length - 1 && cursor != null; i++) {
                        cursor = cursor[segments[i]];
                    }
                    if (cursor != null) {
                        delete cursor[segments[segments.length - 1]];
                    }
                }
                return mergedState;
            });
        }
        finally {
            this._suppressDelta = false;
        }
        if (conflictsChanged)
            this.bumpConflicts();
    }
    /**
     * Public alias for third-party adapter integrations. Funnels remote
     * snapshots through `applyRemote` so all merge / conflict rules apply.
     */
    onRemoteChange(remoteData, meta = {}) {
        this.applyRemote(remoteData, meta);
    }
    /**
     * Resolve an unresolved `manual` conflict for `path`. `choice`:
     *  - `"local"`  — keep the pending delta, clear the conflict.
     *  - `"remote"` — discard the delta, apply the remote value, clear the conflict.
     */
    resolveConflict(path, choice) {
        const conflict = this.conflicts.get(path);
        if (!conflict)
            return;
        const deltaKey = `${PREFIX}${path}`;
        if (choice === "remote") {
            // Apply the remote value and drop the delta.
            this.removeDelta(deltaKey);
            this._suppressDelta = true;
            try {
                this.setState((s) => {
                    const next = JSON.parse(JSON.stringify(s));
                    set(next, path, conflict.remoteValue);
                    return next;
                });
            }
            finally {
                this._suppressDelta = false;
            }
        }
        this.conflicts.delete(path);
        this.bumpConflicts();
    }
    /** Clear the latest `lastError` and reset status to `ready` if currently `error`. */
    clearError() {
        this.lastError = null;
        if (this.status === "error") {
            this.status = this.client ? "ready" : "unknown";
        }
        this.setState((s) => ({ ...s }));
    }
    // -------- Adapter management --------
    addAdapter(adapter) {
        if (this._adapters.includes(adapter))
            return this;
        this._adapters.push(adapter);
        // If the store is already initialized, start the adapter immediately.
        if (this.status === "ready" || this.client) {
            Promise.resolve(adapter.start(this)).catch((e) => {
                console.error(`${TAG} ❌ Adapter '${adapter.name}' start failed:`, e);
            });
        }
        return this;
    }
    async removeAdapter(adapter) {
        const idx = this._adapters.indexOf(adapter);
        if (idx === -1)
            return this;
        this._adapters.splice(idx, 1);
        try {
            await adapter.stop();
        }
        catch (e) {
            console.error(`${TAG} ❌ Adapter '${adapter.name}' stop failed:`, e);
        }
        return this;
    }
    async _startAdapters() {
        for (const adapter of this._adapters) {
            try {
                await adapter.start(this);
                console.log(`${TAG} 🔌 Adapter started: ${adapter.name}`);
            }
            catch (e) {
                console.error(`${TAG} ❌ Adapter '${adapter.name}' start failed:`, e);
            }
        }
    }
    async dispose() {
        for (const adapter of [...this._adapters]) {
            try {
                await adapter.stop();
            }
            catch (e) {
                console.error(`${TAG} ❌ Adapter '${adapter.name}' stop failed:`, e);
            }
        }
        this._adapters = [];
    }
    /**
     * TODO: get delta and update MBR
     */
    async toMBRDelta() {
        const delta = (await this.balance()) - this.toMBR();
        return delta <= 0 ? 0 : delta;
    }
    toChunks() {
        return toChunks(this.state);
    }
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
    async save() {
        console.log(`${TAG} 💾 Saving State`, this);
        if (!this.algorand) {
            throw new TypeError("AlgorandClient is required");
        }
        // Ensure the app has been initialized
        if (!this.client) {
            throw new TypeError("Ensure init has been run before saving");
        }
        // Ensure a deployer is provided
        if (!this.deployer) {
            throw new TypeError("Deployer is required");
        }
        // Mark in-flight; if a previous attempt errored, reset that flag now.
        const prevStatus = this.status;
        this.status = "saving";
        this.lastError = null;
        this.setState((s) => ({ ...s }));
        try {
            await this._doSave();
            // Successful save clears any prior error; restore prior ready/unknown.
            if (this.status === "saving") {
                this.status = prevStatus === "error" ? "ready" : prevStatus;
            }
            this.setState((s) => ({ ...s }));
        }
        catch (e) {
            console.error(`${TAG} ❌ save() failed — deltas preserved for retry:`, e);
            this.lastError = e instanceof Error ? e : new Error(String(e));
            this.status = "error";
            this.setState((s) => ({ ...s }));
            throw e;
        }
    }
    async _doSave() {
        const deltas = Array.from(this.deltas.entries()).sort((a, b) => {
            const aIsRemoval = a[1].v === undefined;
            const bIsRemoval = b[1].v === undefined;
            if (aIsRemoval && !bIsRemoval)
                return -1;
            if (!aIsRemoval && bIsRemoval)
                return 1;
            return 0;
        });
        console.log(`${TAG} 💾 Saving State ${deltas.length} changes`, this.state);
        console.log(`${TAG} 🔍 Deltas to commit:`, deltas.map(([k, v]) => [k.replace(PREFIX, ""), v.v]));
        if (deltas.length === 0) {
            console.log(`${TAG} Nothing to save`);
            return;
        }
        // Build the canonical post-save snapshot by applying the recorded deltas
        // on top of the current state. Deltas are the source of truth for what is
        // being committed on-chain — `this.state` may have been silently reverted
        // by stale form echoes (TanStack Store's setState mutates state even when
        // the reference matches and no emit fires), so cloning `this.state` alone
        // is unreliable. No extra network calls required.
        const committedState = JSON.parse(JSON.stringify(this.state));
        for (const [path, { v }] of deltas) {
            const key = path.replace(PREFIX, "");
            if (v === undefined) {
                // Removal: best-effort unset on the cloned snapshot
                const segments = key.split(".");
                let cursor = committedState;
                for (let i = 0; i < segments.length - 1 && cursor != null; i++) {
                    cursor = cursor[segments[i]];
                }
                if (cursor != null) {
                    delete cursor[segments[segments.length - 1]];
                }
            }
            else {
                set(committedState, key, v);
            }
        }
        console.log(`${TAG} 📸 Committed state snapshot:`, committedState);
        const balance = await this.balance();
        // Compute MBR from the *committed* (post-save) snapshot — this already
        // reflects removals in `deltas`. Using `assemble()` here would read the
        // CURRENT on-chain boxes (including ones this save is about to remove),
        // overestimating `requiredMbr` and hiding reclaimable excess.
        const requiredMbr = this.getStorageMBR(committedState).microAlgo().microAlgos + 1000n;
        const needsFunding = balance < requiredMbr;
        // When boxes have been removed (or state otherwise shrinks), the app
        // account may hold more than the post-save MBR. Reclaim the excess
        // back to the creator AFTER the removals run, otherwise the contract's
        // on-chain MBR is still high and the inner payment would underflow the
        // account's min balance.
        const reclaimable = balance > requiredMbr ? balance - requiredMbr : 0n;
        const needsReclaim = reclaimable > 0n;
        console.log(`${TAG} 💰 Getting Application Balance`, {
            balance,
            requiredMbr,
            needsFunding,
            needsReclaim,
            reclaimable,
            diff: requiredMbr - balance,
        });
        // Chunk the deltas for the ATC
        const chunks = [];
        const GROUP_SIZE = 16; // Same as in toChunks
        for (let i = 0; i < deltas.length; i += GROUP_SIZE) {
            chunks.push(deltas.slice(i, i + GROUP_SIZE));
        }
        // Save State On-Chain — collect every confirmed txId so adapters can
        // suppress self-triggered sync churn.
        const submittedTxIds = [];
        const lastChunkIdx = chunks.length - 1;
        await Promise.all(chunks.map(async (chunk, idx) => {
            const atc = this.client.newGroup();
            if (needsFunding && idx === 0) {
                atc.addTransaction(await this.algorand.createTransaction.payment({
                    sender: this.deployer.addr,
                    receiver: this.client.appAddress,
                    amount: (requiredMbr - balance).microAlgo(),
                }), this.deployer.signer);
            }
            for (const [path, data] of chunk) {
                const key = path.replace(PREFIX, "");
                if (data.v === undefined) {
                    console.log(`${TAG} 🗑️ Grouping removal of ${key} for app ${this.client.appId}`);
                    atc.remove({
                        args: {
                            path: key,
                        },
                        boxReferences: [path],
                        sender: this.deployer.addr,
                        signer: this.deployer.signer,
                    });
                }
                else {
                    const packedValue = pack(data.v);
                    console.log(`${TAG} 📦 Grouping ${key} with value:`, data.v, `for app ${this.client.appId}`);
                    atc.set({
                        args: {
                            path: key,
                            value: packedValue,
                        },
                        boxReferences: [path],
                        sender: this.deployer.addr,
                        signer: this.deployer.signer,
                    });
                }
            }
            // Atomically reclaim excess MBR as the LAST txn of the LAST group.
            // Putting it in the same group as the writes guarantees the contract
            // sees the post-removal state when evaluating its min-balance check.
            if (needsReclaim && idx === lastChunkIdx) {
                console.log(`${TAG} 💸 Reclaiming ${reclaimable} microAlgo to ${this.deployer.addr.toString()} (atomic with writes)`);
                atc.reclaim({
                    args: { amount: reclaimable },
                    sender: this.deployer.addr,
                    signer: this.deployer.signer,
                    extraFee: (1000).microAlgo(),
                });
            }
            console.log(`${TAG} ⚡️ Sending transaction group ${idx + 1} (awaiting confirmation)...`);
            const result = await atc.send();
            console.log(`${TAG} ✅ Group ${idx + 1} confirmed. Transaction IDs:`, result.txIds);
            if (result.txIds) {
                for (const id of result.txIds)
                    submittedTxIds.push(id);
            }
        }));
        // Record self-submitted txIds so the ChainAdapter (and any other adapter
        // tracking app calls) can skip blocks containing only our own writes.
        const submittedAtRound = Date.now();
        for (const id of submittedTxIds) {
            this.lastSubmittedTxIds.set(id, submittedAtRound);
        }
        // Pluck per-path entries from deltas for baseline/conflict bookkeeping
        // BEFORE clearing them.
        const committedPaths = deltas.map(([k]) => k.replace(PREFIX, ""));
        const baselineUpdates = deltas.map(([k, { v }]) => [
            k.replace(PREFIX, ""),
            v,
        ]);
        // All transactions are confirmed. Clear deltas via the helper (bumps
        // `deltasVersion`) so `dirty` listeners re-render. Then deterministically
        // emit the committed snapshot. Stale UI echoes are filtered by `diff`.
        this.clearDeltas();
        // Update baselines to the values we just committed and clear any
        // conflicts for these paths.
        let conflictsChanged = false;
        for (const [path, v] of baselineUpdates) {
            this.remoteBaseline.set(path, { v, t: Date.now() });
        }
        for (const path of committedPaths) {
            if (this.conflicts.delete(path))
                conflictsChanged = true;
        }
        if (conflictsChanged)
            this.bumpConflicts();
        console.log(`${TAG} 🏁 All groups confirmed — emitting committed state:`, committedState);
        // Suppress delta recording for the canonical emit so the diff between the
        // committed snapshot and any stale prevState (e.g. echoed back by
        // JsonForms / json-edit-react) does not silently re-dirty the store.
        this._suppressDelta = true;
        try {
            this.setState(() => committedState);
        }
        finally {
            this._suppressDelta = false;
        }
    }
    async converge(state) {
        const current = await this.assemble();
        const delta = diff(current, state);
        const atc = this.client.newGroup();
        if (delta.length > 0) {
            for (const [path, value] of delta) {
                const key = path.replace(PREFIX, "");
                if (value === undefined) {
                    atc.remove({
                        args: {
                            path: key,
                        },
                        boxReferences: [path],
                    });
                }
                else {
                    atc.set({
                        args: {
                            path: key,
                            value: pack(value),
                        },
                        boxReferences: [path],
                    });
                }
            }
        }
        return atc;
    }
    /**
     * Assembles and retrieves data stored in the storage boxes of an application, decodes the content, and formats it into a structured object.
     *
     * @return {Promise<T>} Returns a Promise that resolves to an object of type T, containing the decoded and processed data from the application storage boxes.
     * @throws {TypeError} Throws an error if the client is undefined, indicating that initialization has not been completed.
     */
    async assemble() {
        if (!this.algorand) {
            throw new TypeError(ALGORAND_CLIENT_REQUIRED);
        }
        if (!this.client) {
            throw new TypeError(TYPED_CLIENT_REQUIRED);
        }
        return await fromBoxes(this.algorand, this.client?.appId);
    }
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
    async destroy(state) {
        if (this.algorand && this.client && this.deployer) {
            try {
                const ACCOUNT_MIN_BALANCE = 100000n;
                // 1) Enumerate every box on the app. The application MBR is held
                //    against the app account on a per-box basis, so the full MBR
                //    can only be reclaimed if every box is removed first.
                const names = await this.algorand.app.getBoxNames(this.client.appId);
                console.log(`${TAG} 🧹 Removing ${names.length} box(es) before delete`);
                // 2) Group box removals (16 per group — AVM group size limit).
                const GROUP_SIZE = 16;
                for (let i = 0; i < names.length; i += GROUP_SIZE) {
                    const chunk = names.slice(i, i + GROUP_SIZE);
                    const removeGroup = this.client.newGroup();
                    for (const bName of chunk) {
                        const key = bName.name.replace(PREFIX, "");
                        const ref = `${PREFIX}${key}`;
                        removeGroup.remove({
                            args: { path: key },
                            boxReferences: [ref],
                            sender: this.deployer.addr,
                            signer: this.deployer.signer,
                        });
                    }
                    const removed = await removeGroup.send();
                    console.log(`${TAG} ✅ Removed boxes ${i + 1}-${i + chunk.length}/${names.length}`, removed.txIds);
                }
                // 3) Re-read balance after removals — per-box MBR is now released
                //    back to the app account, so we can drain the full remainder.
                const balance = await this.balance();
                const group = this.client.newGroup();
                if (balance > ACCOUNT_MIN_BALANCE) {
                    const reclaimable = balance - ACCOUNT_MIN_BALANCE;
                    console.log(`${TAG} 💸 Reclaiming ${reclaimable} microAlgo to ${this.deployer.addr.toString()}`);
                    group.reclaim({
                        args: { amount: reclaimable },
                        sender: this.deployer.addr,
                        signer: this.deployer.signer,
                        extraFee: (1000).microAlgo(),
                    });
                }
                console.log(`${TAG} 🗑️ Deleting App ${this.appId}`);
                group.delete.bare({
                    sender: this.deployer.addr,
                    signer: this.deployer.signer,
                });
                const result = await group.send();
                console.log(`${TAG} ✅ Application deleted. Transaction IDs:`, result.txIds);
            }
            catch (err) {
                console.warn(`${TAG} ⚠️ destroy() chain teardown failed:`, err);
                throw err;
            }
        }
        this.appId = null;
        this.client = null;
        this.deltas = new Map();
        this.remoteBaseline.clear();
        this.conflicts.clear();
        this.status = "unknown";
        this.lastError = null;
        this.setState(() => ({ ...state }));
    }
}
//# sourceMappingURL=Store.js.map