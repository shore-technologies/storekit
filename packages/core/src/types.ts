import type {
  AddressWithTransactionSigner,
  Algodv2,
  TransactionSigner,
} from "algosdk";

/**
 * An address and transaction signer used by the future SDK composer.
 *
 * The fee of a group follows its size, and the composer learns it from a
 * simulation. An account with large signatures, such as a Falcon-1024
 * account, also gives `emptyTxnSigner`, which signs the simulated group with
 * placeholders of the same size. Without it the fee is that of an ed25519
 * signature, and the network refuses the group.
 */
export type Deployer = AddressWithTransactionSigner & {
  emptyTxnSigner?: TransactionSigner;
};

/**
 * The part of a wallet that a store follows. The `WalletManager` of
 * `@txnlab/use-wallet` has this shape, so pass it as it is:
 *
 * ```typescript
 * store.setManager(new WalletManager({ wallets, defaultNetwork }));
 * ```
 *
 * StoreKit imports nothing from the wallet library at run time.
 */
export interface WalletSource {
  /** The address that signs, or `null` while no account is connected. */
  readonly activeAddress: string | null;
  /** Signs transactions for the active address. */
  readonly transactionSigner: TransactionSigner;
  /**
   * Signs with placeholders, for the simulation that sets the fees. See
   * {@link Deployer}.
   */
  readonly emptyTransactionSigner?: TransactionSigner;
  /** The Algod client of the active network. */
  readonly algodClient?: Algodv2 | null;
  /** The name of the active network. */
  readonly activeNetwork?: string | null;
  /**
   * Calls `callback` after each change of the wallet. Returns a function
   * that stops the calls, or an object with an `unsubscribe` method.
   */
  subscribe(callback: () => void): (() => void) | { unsubscribe(): void };
}

export interface StoreInterface<TState extends object> {
  /**
   * Sets the wallet that the store follows.
   *
   * @param {WalletSource | null} manager - The wallet, for example a `WalletManager` of `@txnlab/use-wallet`, or null to stop following it.
   */
  setManager(manager: WalletSource | null): this;

  /**
   * Sets the Algod client for the store.
   *
   * @param {Algodv2 | null} algod - The Algod client instance to set, or null to unset it.
   * @return {StoreInterface<TState>} The store instance with the updated Algod client.
   */
  setAlgod(algod: Algodv2 | null): this;

  /**
   * Returns the Algod client for the store.
   *
   * @return {Algodv2 | null} The Algod client instance.
   */
  getAlgod(): Algodv2 | null;

  /**
   * Sets the account for the given deployer and determines synchronization behavior.
   *
   * This will override any TransactionSigners associated with the wallet.
   *
   * @param {Deployer | null} deployer - The deployer instance to set, or null to clear the account.
   * @param {boolean} sync - A boolean indicating whether the account should be synchronized.
   */
  setAccount(deployer: Deployer | null, sync: boolean): this;

  /**
   * Sets the application ID for the store.
   *
   * @param {bigint} appId - The application ID to associate with the store.
   * @param {boolean} [sync] - Optionally trigger all lifecycle events, defaults to false
   */
  setAppId(appId: bigint, sync: boolean): Promise<this>;

  /**
   * Merges and consolidates the required components or elements into a single state object.
   *
   * @return {TState} The resulting state after the assembly process is completed.
   */
  assemble(): Promise<TState>;

  /**
   * Synchronizes the local state with the on-chain box state.
   */
  sync(): Promise<void>;

  // TODO:
  // onDeploy(callback: (state: any) => void): void
  // onSave(callback: (state: any) => void): void
  //onError(callback: (error: any) => void): void
}

/**
 * Strategy applied when a remote update collides with a pending local delta
 * whose baseline has diverged from the new remote value.
 *
 * - `manual`:           record a `Conflict` for the path; local value remains
 *                       in place until the user explicitly resolves it via
 *                       `Store.resolveConflict(path, choice)`.
 * - `local-wins`:       silently keep the local delta; drop the remote update
 *                       for this path.
 * - `remote-wins`:      discard the local delta and apply the remote value.
 * - `last-write-wins`:  compare the delta timestamp with the remote
 *                       observation timestamp; newer wins.
 */
export type ConflictStrategy =
  | "manual"
  | "local-wins"
  | "remote-wins"
  | "last-write-wins";

/**
 * Description of an unresolved per-path collision between a pending local
 * delta and a divergent remote value. Surfaced via `Store.conflicts` when
 * the strategy for the path is `manual`.
 */
export interface Conflict {
  /** Box path (without `PREFIX`). */
  path: string;
  /** Local value retained while the conflict is unresolved. */
  localValue: any;
  /** Most recently observed remote value. */
  remoteValue: any;
  /** `Date.now()` when the remote value was observed. */
  remoteSeenAt: number;
  /** Adapter / source identifier that produced the remote update. */
  source?: string;
}

/**
 * Forward reference for use in `RemoteAdapter` typings: concrete `Store`
 * implementation lives in `./Store.ts` and re-exports this type.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyStore = import("./Store.js").Store<any>;

/**
 * Pluggable remote update source.
 *
 * Adapters observe an external data feed (Algorand block stream, REST poll,
 * WebSocket subscription, indexer push, etc.) and funnel updates through
 * `Store.applyRemote()` so that the same per-path merge / conflict rules
 * apply regardless of the origin. The on-chain `ChainAdapter` remains the
 * canonical anchor.
 */
export interface RemoteAdapter {
  /** Short human-readable identifier used in logs and meta. */
  readonly name: string;
  /**
   * Begin observing. Called once the store has an application: by
   * `Store.init()` when it finds one, after the first `Store.save()` has
   * created one, and by `addAdapter` on a store that has one.
   */
  start(store: AnyStore): Promise<void> | void;
  /** Stop observing and release resources. Called by `Store.dispose()`. */
  stop(): Promise<void> | void;
}
