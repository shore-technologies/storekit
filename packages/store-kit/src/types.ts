import type { TransactionSignerAccount } from "@algorandfoundation/algokit-utils/types/account";
import { AlgorandClient } from "@algorandfoundation/algokit-utils";
import { WalletManager } from "@txnlab/use-wallet";

/**
 * Represents a smart contract wallet capable of signing transactions.
 * A `Deployer` is critical for managing interactions with Algorand smart contracts. It
 * facilitates operations such as deploying and interacting with applications by ensuring
 * all transactions are signed appropriately. See [AppDeployer](https://github.com/algorandfoundation/algokit-utils-ts/blob/main/docs/code/classes/types_app_deployer.AppDeployer.md)
 * for more information
 *
 * @example
 * ## From Environment
 * ```typescript
 * const deployer =
 *   const deployer = await algorand.account.fromEnvironment('DEPLOYER')
 * ```
 * ## From Mnemonic
 * ```typescript
 * const deployer = await algorand.account.fromMnemonic("example deployer mnemonic")
 * ```
 *
 * ## From KMD
 * ```typescript
 * const deployer = await algorand.account.fromKmd('DEPLOYER')
 * ```
 */
export type Deployer = TransactionSignerAccount;

export interface StoreInterface<TState extends object> {
  /**
   * Sets the manager for the store.
   *
   * @param {WalletManager | null} manager - The manager instance to be set, or null to unset the manager.
   */
  setManager(manager: WalletManager | null): this;

  /**
   * Sets the Algorand client for the store.
   *
   * @param {AlgorandClient | null} algorand - The Algorand client instance to set, or null to unset it.
   * @return {StoreInterface<TState>} The store instance with the updated Algorand client.
   */
  setAlgorand(algorand: AlgorandClient | null): this;

  /**
   * Returns the Algorand client for the store.
   *
   * @return {AlgorandClient | null} The Algorand client instance.
   */
  getAlgorand(): AlgorandClient | null;

  /**
   * Sets the account for the given deployer and determines synchronization behavior.
   *
   * This will override any TransactionSigners associated with the WalletManager.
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
 * - `manual`          — record a `Conflict` for the path; local value remains
 *                       in place until the user explicitly resolves it via
 *                       `Store.resolveConflict(path, choice)`.
 * - `local-wins`      — silently keep the local delta; drop the remote update
 *                       for this path.
 * - `remote-wins`     — discard the local delta and apply the remote value.
 * - `last-write-wins` — compare the delta timestamp with the remote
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
 * Forward reference for use in `RemoteAdapter` typings — concrete `Store`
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
  /** Begin observing. Called by `Store.init()` and on `addAdapter` post-init. */
  start(store: AnyStore): Promise<void> | void;
  /** Stop observing and release resources. Called by `Store.dispose()`. */
  stop(): Promise<void> | void;
}
