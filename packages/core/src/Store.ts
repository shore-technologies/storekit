import chalk, { supportsColor } from "chalk";

import { TransactionComposer } from "@algosdk/transaction-composer";
import { Store as BaseStore } from "@tanstack/store";
import { base64ToBytes, decodeAddress, type Algodv2 } from "algosdk";

import {
  APP_SPEC,
  CrateClient,
  type CrateGlobalState,
} from "@store-kit/contracts/crate";

import {
  classifyBoxName,
  diff,
  encodeRecords,
  fromBoxes,
  fromBoxesRaw,
  getIn,
  freshListMBR,
  listDeposit,
  normalizePath,
  packWire,
  planList,
  readList,
  readListAny,
  setIn,
  toChunks,
  toJsonSafe,
  toPaths,
  toSegments,
  wireByteLength,
  planBlob,
  readBlob,
  blobDeposit,
  freshBlobMBR,
  schemaBoxName,
  listShape,
  ENGINE_GROUP_COST,
  type ListOp,
} from "@store-kit/objects";
import {
  CompiledSchema,
  fetchSchema,
  layoutHashHex,
  readSchemaDocument,
  resolveRefs,
  type JSONSchema,
  type SchemaConfig,
} from "@store-kit/objects/schema";

import type {
  Conflict,
  ConflictStrategy,
  Deployer,
  RemoteAdapter,
  StoreInterface,
  WalletSource,
} from "./types.js";
import { readStoreMeta, type StoreMeta } from "./meta.js";

import {
  ALGOD_REQUIRED,
  PACKED_NEEDS_ARRAY,
  TYPED_CLIENT_REQUIRED,
  WALLET_MANAGER_EXISTS,
  WALLET_MANAGER_REQUIRED,
} from "./errors.js";
import { getClient } from "./clients.js";
import { MAX_GROUP_SIZE, planGroups } from "./groups.js";
import {
  PREFIX,
  MIN_BALANCE,
  PER_BOX,
  PER_UNIT,
  VERSION_PREFIX,
} from "@store-kit/objects";
import { deepCopy, PublishedCopies } from "./published.js";

const TAG = supportsColor
  ? "[" + chalk.bold("Store") + chalk.cyan("Kit") + "]"
  : "[StoreKit]";
const ALGO_SDK = supportsColor
  ? chalk.bold("@algosdk") + "/" + chalk.cyanBright("future")
  : "@algosdk/future";
const TXNLAB = supportsColor
  ? chalk.bold("@txnlab") + "/" + chalk.green("use-wallet")
  : "@txnlab/use-wallet";

/**
 * A note that makes an application create unique. Two creates by one account
 * in one round are otherwise the same transaction, and the network accepts a
 * transaction only once.
 */
function createNote() {
  const nonce = crypto.getRandomValues(new Uint8Array(8));
  const hex = Array.from(nonce, (byte) => byte.toString(16).padStart(2, "0"));
  return new TextEncoder().encode(`storekit/1:${hex.join("")}`);
}

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  return (
    left.length === right.length &&
    left.every((byte, index) => byte === right[index])
  );
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

async function loadPublishedSchemaBoxes(
  algod: Algodv2,
  appId: bigint,
): Promise<{
  documents: Map<string, number>;
  versions: Map<string, number>;
}> {
  const documents = new Map<string, number>();
  const versions = new Map<string, number>();
  let nextToken: string | undefined;
  let round: bigint | number | undefined;
  do {
    let request = algod.getApplicationBoxes(appId).limit(1000);
    if (nextToken !== undefined) request = request.next(nextToken);
    if (round !== undefined) request = request.round(round);
    const page = await request.do();
    round ??= page.round;
    for (const box of page.boxes) {
      const kind = classifyBoxName(box.name);
      if (kind.kind !== "schema" && kind.kind !== "version") continue;
      const stored = await algod.getApplicationBoxByName(appId, box.name).do();
      if (kind.kind === "schema") {
        documents.set(bytesToHex(kind.hash), stored.value.length);
      } else {
        versions.set(kind.tag, stored.value.length);
      }
    }
    nextToken = page.nextToken;
  } while (nextToken !== undefined);
  return { documents, versions };
}

async function loadPublishedVersions(
  algod: Algodv2,
  appId: bigint,
): Promise<Map<string, number>> {
  const versions = new Map<string, number>();
  let nextToken: string | undefined;
  let round: bigint | number | undefined;
  do {
    let request = algod.getApplicationBoxes(appId).limit(1000);
    if (nextToken !== undefined) request = request.next(nextToken);
    if (round !== undefined) request = request.round(round);
    const page = await request.do();
    round ??= page.round;
    for (const box of page.boxes) {
      const kind = classifyBoxName(box.name);
      if (kind.kind !== "version") continue;
      const stored = await algod.getApplicationBoxByName(appId, box.name).do();
      versions.set(kind.tag, stored.value.length);
    }
    nextToken = page.nextToken;
  } while (nextToken !== undefined);
  return versions;
}

function reuseUnchanged(previous: any, next: any): any {
  if (Object.is(previous, next)) return previous;
  if (
    previous === null ||
    next === null ||
    typeof previous !== "object" ||
    typeof next !== "object" ||
    Array.isArray(previous) !== Array.isArray(next)
  ) {
    return next;
  }

  const previousKeys = Object.keys(previous);
  const nextKeys = Object.keys(next);
  for (const key of nextKeys) {
    if (Object.prototype.hasOwnProperty.call(previous, key)) {
      next[key] = reuseUnchanged(previous[key], next[key]);
    }
  }
  if (
    previousKeys.length === nextKeys.length &&
    nextKeys.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(previous, key) &&
        previous[key] === next[key],
    )
  ) {
    return previous;
  }
  return next;
}

/**
 * The deployer of the active account of a wallet. It carries the signer
 * that the composer simulates with, so that a group pays the fee of the
 * signatures of the account.
 */
function deployerOf(manager: WalletSource): Deployer {
  const emptyTxnSigner = manager.emptyTransactionSigner;
  return {
    address: decodeAddress(manager.activeAddress!),
    txnSigner: manager.transactionSigner,
    ...(emptyTxnSigner ? { emptyTxnSigner } : {}),
  };
}

function boxReference(name: string) {
  return {
    appIndex: 0,
    name: new TextEncoder().encode(`${PREFIX}${name}`),
  };
}

export type StoreStatus = "unknown" | "loading" | "ready" | "saving" | "error";

/**
 * Contract type derived from Store contents: `object` holds data,
 * `schema-object` holds data and a local schema document, and `schema`
 * holds only a schema document.
 */
export type ContractType = "object" | "schema-object" | "schema";

export interface StoreOptions {
  /**
   * Auto-save on every state mutation once the store is initialized. The
   * first of these saves creates the application when there is none.
   */
  sync?: boolean;
  /**
   * Per-path conflict resolution strategy. The key `'*'` is the fallback used
   * when no exact path match exists. Defaults to `{ '*': 'manual' }`.
   */
  conflictStrategy?: Record<string, ConflictStrategy>;
  /**
   * Optional JSON-Schema describing the shape of `TState`. When provided,
   * matching subtrees are ARC4-packed for efficient on-chain storage,
   * mirroring how struct types are packed in Algorand smart contracts.
   *
   * Its ARC4 layout hash is persisted in the Crate's `schema_hash` global
   * state slot. A schema document can live in a sibling Crate app of
   * `type === "schema"`, referenced by `schemaAppId`.
   *
   * Schema-covered paths are routed through the contract's
   * `set_bytes` ABI method as raw ARC4 bytes, so other contracts can
   * decode them natively with `arc4.decode`. Paths not covered by the
   * schema use the JSON-string `set` method. Reads use native box access.
   *
   * See `objects/schema/types.ts` for the supported subset of JSON Schema
   * and the `x-storekit-box: "whole" | "leaves"` vendor extension that
   * controls box granularity per subtree.
   */
  schema?: SchemaConfig | JSONSchema | null;
  /**
   * Human-readable contract name persisted in the on-chain
   * `contract_name` global state slot. Used by a future registry
   * contract to look up deployments by name. Required before initialization.
   */
  name?: string;
  /** Store the schema document in this Crate, unless a schema app is supplied. */
  publishSchema?: boolean;
  /**
   * Optional pointer to another Crate app that publishes a JSON Schema
   * document in its `d_` boxes. `0n` / undefined means no external schema.
   */
  schemaAppId?: bigint;
  /** Enable read-only foreign box access for newly created Crates (default true). */
  foreignReads?: boolean;
}

const SCHEMA_CHUNK_SIZE = 1800;
const SCHEMA_MAX_SIZE = 32768;

function isSchemaDocument(value: unknown): value is JSONSchema {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    (value as Record<string, unknown>).type !== "object" ||
    !("properties" in value) ||
    !value.properties ||
    typeof value.properties !== "object" ||
    Array.isArray(value.properties)
  ) {
    return false;
  }
  const compiled = new CompiledSchema(value as JSONSchema);
  return compiled.root.kind === "struct";
}

/**
 * Thrown or surfaced when a local schema layout differs from the Crate's
 * `schema_hash` global state value.
 */
export class SchemaMismatchError extends Error {
  constructor(
    public readonly expectedHashHex: string,
    public readonly actualHashHex: string,
    public readonly expectedUrl: string = "",
    public readonly actualUrl: string = "",
  ) {
    super(
      `Schema mismatch: expected hash=${expectedHashHex}, app has hash=${actualHashHex}.`,
    );
    this.name = "SchemaMismatchError";
  }
}

/** Number of rounds a self-submitted txId is retained for self-sync suppression. */
const SELF_TX_TTL_ROUNDS = 4;

/**
 * A specialized `Store` class extending from [@tanstack/store](https://tanstack.com/store),
 * designed for managing and interacting with application-level state on the Algorand blockchain.
 *
 * The class provides methods to initialize, save,
 * and retrieve application state stored in Algorand application storage boxes.
 * {@link Store.init} only looks for the application of the store; the first
 * {@link Store.save} creates it when there is none.
 * It uses an `algosdk` `Algodv2` client for blockchain interactions and a
 * {@link Deployer} for deploying and signing transactions.
 *
 * ## Get Started
 * ```typescript
 * import {Store} from '@store-kit/core'
 * const store = new Store({
 *   foo: "bar",
 *   baz: 123,
 * })
 *
 * // Look for the application of this account with this name. Sends nothing.
 * await store.setAlgod(algod).setAccount(deployer, false).init("contract-name")
 * // The first save creates the application when there is none.
 * await store.save()
 * ```
 * See the {@link Store.constructor} method for more information on how to instantiate the class.
 *
 * @template T The type of the state managed by the store. This may be omitted in favor of type inference.
 */
export class Store<TState extends object>
  extends BaseStore<TState>
  implements StoreInterface<TState>
{
  /** @internal */
  static unwrap<TState extends object>(store: Store<TState>): Store<TState> {
    return store._original();
  }

  /** Open an existing Crate directly, loading its schema when one is linked. */
  static async fromApp<TState extends object>(
    algod: Algodv2,
    appId: bigint,
    options: {
      schema?: SchemaConfig | JSONSchema | null;
      allowOutdated?: boolean;
      account?: Deployer;
    } = {},
  ): Promise<Store<TState>> {
    const client = await getClient(algod, appId);
    if (!client) throw new Error(`Store application ${appId} was not found`);

    const store = new Store<TState>({} as TState, {
      schema: options.schema,
    });
    store.algod = algod;
    store.client = client;
    store.appId = appId;
    if (options.account) store.setAccount(options.account, false);

    const global = (await client.getState.global())
      .keys as CrateGlobalState["keys"];
    const decodeGlobal = (value: Uint8Array | string | undefined) =>
      typeof value === "string"
        ? value
        : new TextDecoder().decode(value ?? new Uint8Array());
    store.contractName = decodeGlobal(global.contract_name);
    const typeValue = decodeGlobal(global.contract_type);
    store.contractType =
      typeValue === "schema" || typeValue === "schema-object"
        ? typeValue
        : "object";
    store.schemaAppId = global.schema_app_id ?? 0n;
    const rawHash = global.schema_hash;
    store.schemaHash =
      rawHash instanceof Uint8Array
        ? rawHash
        : typeof rawHash === "string"
          ? base64ToBytes(rawHash)
          : new Uint8Array();

    store.publishSchema = false;
    store.publishSchemaExplicit = true;
    store.pendingSchemaDocument = null;
    const published = await loadPublishedSchemaBoxes(algod, appId);
    store.publishedSchemas = published.documents;
    store.publishedVersions = published.versions;
    if (store.contractType === "schema") {
      const document = await readSchemaDocument(algod, appId, store.schemaHash);
      const resolved = await resolveRefs(document, { algod });
      const actualHash = layoutHashHex(resolved);
      const expectedHash = bytesToHex(store.schemaHash);
      if (actualHash !== expectedHash) {
        throw new SchemaMismatchError(expectedHash, actualHash);
      }
      store._suppressDelta = true;
      try {
        store.setState(() => resolved as TState);
      } finally {
        store._suppressDelta = false;
      }
      store.schema = null;
    } else {
      if (store.contractType === "schema-object" && !store.schema) {
        store.schema = new CompiledSchema(
          await fetchSchema(algod, appId, store.schemaHash),
        );
      } else if (!store.schema && store.schemaAppId !== 0n) {
        store.schema = new CompiledSchema(
          await fetchSchema(algod, store.schemaAppId, store.schemaHash),
        );
      }

      if (store.schemaAppId !== 0n && store.schemaHash.length > 0) {
        const currentSchema = await fetchSchema(algod, store.schemaAppId);
        const currentHash = layoutHashHex(currentSchema);
        const pinnedHash = bytesToHex(store.schemaHash);
        if (currentHash !== pinnedHash) {
          store.schemaOutdated = true;
          if (!options.allowOutdated) {
            throw new SchemaMismatchError(pinnedHash, currentHash);
          }
        }
      }

      if (store.schema && store.schemaHash.length > 0) {
        const actualHash = layoutHashHex(store.schema.raw);
        const expectedHash = bytesToHex(store.schemaHash);
        if (actualHash !== expectedHash) {
          if (!options.allowOutdated) {
            throw new SchemaMismatchError(expectedHash, actualHash);
          }
          store.schemaOutdated = true;
        }
      } else if (store.schemaHash.length > 0) {
        console.warn(
          `${TAG} ⚠️ Store ${appId} has schema hash ${bytesToHex(store.schemaHash)} but no schema document is available; opening untyped`,
        );
      }
    }

    if (store.contractType !== "schema") {
      const remoteData = await fromBoxesRaw(algod, appId, {
        schema: store.schema,
      });
      store.applyRemote(remoteData, { source: "fromApp" });
    }
    store._initialized = true;
    store.status = "ready";
    store.touch();
    return store;
  }

  status: StoreStatus = "unknown";
  lastError: Error | null = null;
  deltas = new Map<string, { v: any; t: number }>();
  /** Monotonic counter bumped on every delta mutation to drive React re-renders. */
  deltasVersion = 0;
  /** Active unresolved conflicts keyed by path (without `PREFIX`). */
  conflicts = new Map<string, Conflict>();
  /** Monotonic counter bumped on every conflict mutation. */
  conflictsVersion = 0;
  /**
   * Last-known remote value per path (without `PREFIX`). Used to detect
   * whether a new remote update has diverged from the value the local delta
   * was originally branched from.
   */
  private remoteBaseline = new Map<string, { v: any; t: number }>();
  /**
   * Per-path conflict strategy table. `'*'` is the fallback default.
   */
  private conflictStrategy: Record<string, ConflictStrategy>;
  /** Confirmed transaction rounds for recent local saves. */
  lastSubmittedTxIds = new Map<string, number>();
  /** Changes whenever a save starts or finishes, for remote adapters. */
  saveVersion = 0;
  private _activeSaves = 0;
  private _settledWaiters: Array<() => void> = [];
  /** Registered remote adapters. */
  private _adapters: RemoteAdapter[] = [];
  private readonly _adapterTokens: symbol[] = [];
  private readonly _adapterTokenByAdapter = new WeakMap<
    RemoteAdapter,
    symbol
  >();
  /**
   * When true, the next state mutation will NOT be recorded as a delta.
   * Used by `save()` to deterministically emit the post-confirm canonical state
   * without re-introducing it as a fresh dirty record.
   */
  private _suppressDelta = false;
  private readonly _publishedCopies = new PublishedCopies();
  private readonly _original: () => Store<TState>;
  /** Save after every change of the state once the store is initialized. */
  private readonly _autoSave: boolean;
  /** The name of the network of the wallet, as the wallet reports it. */
  network: string = "localnet";

  /**
   * What a user interface shows of the store besides its state: status,
   * app id, pending changes, conflicts. A TanStack store of its own, so read
   * it the way you read the state, for example `useSelector(store.meta)`.
   */
  readonly meta: BaseStore<StoreMeta<TState>>;

  /** Publishes the current {@link StoreMeta} to the subscribers of {@link meta}. */
  private touch() {
    const previous = this.meta.state;
    const next = readStoreMeta(this, previous);
    if (next !== previous) this.meta.setState(() => next);
  }

  /**
   * Replaces the state. Accepts a new state or a function of the previous
   * state. A change is recorded as a pending delta for each box it touches,
   * and saved at once when the store was created with `sync`.
   */
  override setState(updater: TState | ((previous: TState) => TState)): void {
    this.publish(updater);
  }

  private publish(
    updater: TState | ((previous: TState) => TState),
    autoSave = true,
  ): void {
    const previous = this.state;
    const previousSnapshot = this._publishedCopies.recall(previous);
    const nextState =
      typeof updater === "function"
        ? (updater as (previous: TState) => TState)(previous)
        : updater;

    const renewedState = this._publishedCopies.renew(nextState);
    const schemaState = this.schema === null && isSchemaDocument(renewedState);
    const schemaStateChanged =
      schemaState &&
      JSON.stringify(previousSnapshot) !== JSON.stringify(renewedState);
    const changes = schemaState
      ? []
      : diff(previousSnapshot, renewedState, { schema: this.schema });
    if (changes.length === 0 && !schemaStateChanged) return;

    if (this.status !== "loading") {
      console.log(
        `${TAG} ⚡️ Emit state change (${this.status})`,
        changes.length,
        "changes",
      );
      if (this._suppressDelta) {
        console.log(`${TAG} 🤫 Suppressing delta recording for canonical emit`);
      } else if (!schemaState) {
        console.log(
          `${TAG} 📝 Recording ${changes.length} delta(s):`,
          changes.map(([k, v]) => [k.replace(PREFIX, ""), v]),
        );
        changes.forEach((kv) => this.recordDelta(kv[0], kv[1]));
      }
    }

    super.setState(() => renewedState);
    if (!this._suppressDelta) this._refreshSchemaDocument(renewedState);
    this.touch();

    console.log(`${TAG} 🔀 Updated State (${this.status})`, renewedState);
    // A store that is initialized but not deployed saves as well: its
    // first save creates the application.
    if (
      (this.client || this._initialized) &&
      (this.deltas.size > 0 || this.pendingSchemaDocument !== null) &&
      this._autoSave &&
      autoSave &&
      !this._suppressDelta
    ) {
      void this.save().catch((error) => {
        console.warn(`${TAG} ⚠️ Automatic save failed:`, error);
      });
    }
  }

  private captureMutations(autoSave = true): void {
    this.publish(this.state, autoSave);
  }

  /**
   * Compiled JSON-Schema bound to this store, or `null` when no schema was
   * configured. When set, all `pack`/`unpack`/`toPaths`/`getStorageMBR`/
   * `fromBoxes(Raw)` calls thread the schema through so matching subtrees
   * use ARC4 packing instead of JSON.
   */
  schema: CompiledSchema | null;
  /** Whether this Crate writes a copy of its schema document into `d_` boxes. */
  publishSchema = false;
  private publishSchemaExplicit = false;
  /** Schema documents known to exist in this Crate, keyed by layout hash hex. */
  publishedSchemas = new Map<string, number>();
  /** Version-tag boxes known to exist in this Crate, keyed by tag. */
  publishedVersions = new Map<string, number>();
  /** A schema document awaiting publication. */
  pendingSchemaDocument: {
    hash: Uint8Array;
    bytes: Uint8Array;
    offset: number;
  } | null = null;

  /**
   * Contract descriptor that mirrors the global state slots
   * (`contract_name`, `contract_type`, `schema_app_id`, `schema_hash`)
   * and selected app parameters.
   */
  contractName: string = "";
  contractType: ContractType = "object";
  schemaAppId: bigint = 0n;
  /** The `schema_hash` global of the application, empty when none is bound. */
  schemaHash: Uint8Array = new Uint8Array();
  /** True when the schema app moved past the hash this store is pinned to. */
  schemaOutdated = false;
  foreignReads: boolean;

  /**
   * Pending contract-descriptor changes awaiting an on-chain push.
   * `null` slot means "no change pending" for that field; non-null is
   * the value to write.
   */
  pendingContractName: string | null = null;
  pendingContractType: ContractType | null = null;
  pendingSchemaAppId: bigint | null = null;
  pendingSchemaHash: Uint8Array | null = null;
  pendingForeignReads: boolean | null = null;

  /** Monotonic counter bumped whenever schema metadata or pending fields mutate. */
  schemaVersion = 0;

  /**
   * True when a {@link Store.save} has something to write. For a store that
   * is initialized but not deployed, nothing is on chain yet, so its whole
   * state is unsaved: it is dirty unless the state is empty.
   */
  get dirty() {
    if (this._initialized && !this.client) {
      return (
        this.schemaDirty ||
        this.pendingSchemaDocument !== null ||
        (this.contractType !== "schema" &&
          toPaths(this.state, undefined, this.schema).length > 0)
      );
    }
    return (
      this.deltas.size > 0 ||
      this.schemaDirty ||
      this.pendingSchemaDocument !== null
    );
  }

  /**
   * True when any global metadata or app-parameter update is pending.
   * Surfaced in the UI so metadata changes can be saved without a data delta.
   */
  get schemaDirty() {
    return (
      this.pendingContractName !== null ||
      this.pendingContractType !== null ||
      this.pendingSchemaAppId !== null ||
      this.pendingSchemaHash !== null ||
      this.pendingForeignReads !== null ||
      this.pendingSchemaDocument !== null
    );
  }

  get hasConflicts() {
    return this.conflicts.size > 0;
  }

  get adapters(): readonly RemoteAdapter[] {
    return this._adapters;
  }

  /** Helpers: single mutation funnel for conflicts so listeners always re-render. */
  private bumpConflicts() {
    this.conflictsVersion = (this.conflictsVersion + 1) | 0;
    this.touch();
  }
  private recordDelta(path: string, v: any) {
    this.deltas.set(path, { v: deepCopy(v), t: Date.now() });
    this.deltasVersion = (this.deltasVersion + 1) | 0;
  }
  private removeDelta(path: string) {
    if (this.deltas.delete(path)) {
      this.deltasVersion = (this.deltasVersion + 1) | 0;
    }
  }
  private clearDeltas() {
    if (this.deltas.size === 0) return;
    this.deltas.clear();
    this.deltasVersion = (this.deltasVersion + 1) | 0;
  }

  private strategyFor(path: string): ConflictStrategy {
    return (
      this.conflictStrategy[path] ?? this.conflictStrategy["*"] ?? "manual"
    );
  }

  /** Clear stale self-submitted txIds older than the TTL window. */
  private gcSelfTxIds(currentRound: number) {
    if (this._activeSaves > 0) return;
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
  isSelfSubmittedGroup(txIds: string[]): boolean {
    if (txIds.length === 0) return false;
    for (const id of txIds) {
      if (!this.lastSubmittedTxIds.has(id)) return false;
    }
    return true;
  }

  noteRound(round: number) {
    this.gcSelfTxIds(round);
  }

  /** Waits until all current `save()` calls have settled. */
  settled(): Promise<void> {
    if (this._activeSaves === 0) return Promise.resolve();
    return new Promise((resolve) => this._settledWaiters.push(resolve));
  }
  /**
   * The `algosdk` Algod client that the store reads boxes with and submits
   * transaction groups to. Set with {@link Store.setAlgod}.
   */
  protected algod: Algodv2 | null = null;

  /**
   * The wallet that the store follows, or `null`. The `WalletManager` of
   * `@txnlab/use-wallet` is a {@link WalletSource}.
   */
  protected manager: WalletSource | null = null;
  private _stopManager: (() => void) | null = null;

  /**
   * Experimental: On-chain client for the Crate application.
   */
  client: CrateClient | null = null;

  /**
   * @inheritDoc Deployer
   */
  protected deployer: Deployer | null = null;

  /**
   * The id of the application of the store, or `null`. A store whose status
   * is `ready` and whose `appId` is `null` is initialized but not deployed:
   * the first {@link Store.save} creates its application.
   */
  appId: bigint | null = null;

  /**
   * True once {@link Store.init} has looked for the application of the
   * current account on the current network. A store that is initialized and
   * has no client is not deployed yet.
   */
  private _initialized = false;
  /** Counts the changes of the account and the network of the store. */
  private _epoch = 0;
  /** The create of the first save, shared by the saves that run at once. */
  private _createPromise: Promise<boolean> | null = null;
  /** True from the create of the application to the first save that confirms. */
  private _adaptersWaiting = false;

  /** Forgets the application: the account or the network of the store changed. */
  private _forgetApp() {
    this.client = null;
    this.appId = null;
    this.status = "unknown";
    this._initialized = false;
    this._adaptersWaiting = false;
    this._epoch++;
  }

  /**
   * A specialized `Store` class extending from [@tanstack/store](https://tanstack.com/store),
   * designed for managing and interacting with application-level state on the Algorand blockchain.
   *
   * Stores need both a valid {@link Deployer} and an Algod client to interact with the blockchain.
   * This is done via the {@link Store.setAccount} and {@link Store.setAlgod} methods respectively
   * @example
   * #### Create
   *
   * ```typescript
   * import {Store} from '@store-kit/core'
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
   * import algosdk from 'algosdk'
   * bearStore
   *   .setAlgod(new algosdk.Algodv2(token, server, port))
   * ```
   * @example
   * #### Add Account
   *
   * ```typescript
   * bearStore
   *   // Add a Deployer account to the store: an address with a transaction signer
   *   .setAccount(deployer, false)
   *
   * ```
   * @example
   * #### Initialize
   * ```typescript
   * await bearStore
   *   // look for the application of this account with this name; sends nothing
   *   .init('grizzly-bears')
   *
   *  console.log(bearStore.appId) // null when there is no application yet
   *  ```
   * @example
   * #### Deploy
   * ```typescript
   * // the first save creates the application, then writes the state
   * await bearStore.save()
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
  constructor(initialState: TState, options: StoreOptions = {}) {
    super(initialState);
    this._original = () => this;
    this._publishedCopies.remember(initialState);
    this._autoSave = options.sync === true;
    this.conflictStrategy = options.conflictStrategy ?? { "*": "manual" };
    this.schema = options.schema
      ? new CompiledSchema(options.schema as any)
      : null;
    this.foreignReads = options.foreignReads ?? true;
    this.schemaAppId = options.schemaAppId ?? 0n;
    this.publishSchema =
      options.publishSchema ??
      (isSchemaDocument(initialState) ||
        (this.schema !== null && this.schemaAppId === 0n));
    this.publishSchemaExplicit = options.publishSchema !== undefined;
    this.contractType = this._contractTypeFor(initialState);
    if (options.name) this.contractName = options.name;
    this._refreshSchemaDocument(initialState);
    if (this.schema) {
      console.log(`${TAG} 🔣 Schema compiled (client-side packing enabled)`);
    }
    // Local-only contract-descriptor defaults; queued for on-chain push
    // by the next save/deploy if they differ from what the contract
    // already has (see `_ensureContract`).
    if (options.name) this.contractName = options.name;
    this.meta = new BaseStore(readStoreMeta(this));
  }

  /**
   * Replace (or clear) the JSON-Schema bound to this store at runtime.
   *
   * Its layout hash is persisted in global state. By default, the schema
   * document is published into this Crate unless a separate schema app is
   * configured.
   *
   * Pass `null` to clear. After a rotation, callers should
   * `await assemble()` since existing boxes packed under the previous
   * schema may decode differently.
   */
  setSchema(config: SchemaConfig | JSONSchema | null): this {
    const compiled = config ? new CompiledSchema(config as any) : null;
    // Schema changes update the contract-facing layout hash on the next save.
    const prev = this.schema;
    if (prev === compiled) return this;
    this.schema = compiled;
    if (!this.publishSchemaExplicit) {
      this.publishSchema = compiled !== null && this.schemaAppId === 0n;
    }
    for (const path of compiled?.packedPaths() ?? []) {
      const descendants = Array.from(this.deltas.keys()).filter((key) => {
        const deltaPath = key.slice(PREFIX.length);
        return (
          deltaPath === path ||
          deltaPath.startsWith(`${path}.`) ||
          deltaPath.startsWith(`${path}[`)
        );
      });
      const layoutChanged =
        prev?.packed(path)?.layout !== compiled?.packed(path)?.layout;
      if (descendants.length === 0 && !(this.appId !== null && layoutChanged)) {
        continue;
      }
      for (const key of descendants) this.removeDelta(key);
      this.recordDelta(`${PREFIX}${path}`, getIn(this.state, toSegments(path)));
    }
    this._refreshSchemaDocument(this.state);
    this.schemaVersion = (this.schemaVersion + 1) | 0;
    this.touch();
    return this;
  }

  private _contractTypeFor(state: unknown): ContractType {
    if (!this.schema && isSchemaDocument(state)) return "schema";
    if (this.schema && this.publishSchema) return "schema-object";
    return "object";
  }

  private _refreshSchemaDocument(state: unknown): void {
    let changed = false;
    const type = this._contractTypeFor(state);
    if (type !== this.contractType) {
      this.contractType = type;
      if (this.client) this.pendingContractType = type;
      changed = true;
    }
    const document =
      type === "schema" && isSchemaDocument(state)
        ? new CompiledSchema(state).bytes
        : type === "schema-object" && this.publishSchema
          ? this.schema?.bytes
          : undefined;
    if (document) {
      const schema =
        type === "schema" && isSchemaDocument(state)
          ? new CompiledSchema(state)
          : this.schema;
      const hash = schema?.layoutHash;
      if (!hash) return;
      if (document.length === 0 || document.length > SCHEMA_MAX_SIZE) {
        throw new RangeError(
          `Schema document must be between 1 and ${SCHEMA_MAX_SIZE} bytes`,
        );
      }
      const key = bytesToHex(hash);
      if (!this.publishedSchemas.has(key)) {
        if (
          !this.pendingSchemaDocument ||
          !sameBytes(this.pendingSchemaDocument.hash, hash) ||
          !sameBytes(this.pendingSchemaDocument.bytes, document)
        ) {
          changed = true;
        }
        this.pendingSchemaDocument = { hash, bytes: document, offset: 0 };
      } else if (
        this.pendingSchemaDocument &&
        sameBytes(this.pendingSchemaDocument.hash, hash)
      ) {
        this.pendingSchemaDocument = null;
        changed = true;
      }
    } else if (this.pendingSchemaDocument) {
      this.pendingSchemaDocument = null;
      changed = true;
    }
    if (this.client) {
      const expected = this._expectedSchemaHash(state as TState);
      if (!sameBytes(expected, this.schemaHash)) {
        changed ||=
          !this.pendingSchemaHash ||
          !sameBytes(this.pendingSchemaHash, expected);
        this.pendingSchemaHash = expected;
      }
    }
    if (changed) this.schemaVersion = (this.schemaVersion + 1) | 0;
  }

  /** Surface that the linked schema app no longer matches this store's hash. */
  setSchemaOutdated(outdated: boolean): void {
    if (this.schemaOutdated === outdated) return;
    this.schemaOutdated = outdated;
    this.schemaVersion = (this.schemaVersion + 1) | 0;
    this.touch();
  }

  /** Refresh a schema-only Crate from its current content-addressed document. */
  async refreshSchemaDocument(): Promise<void> {
    if (this.contractType !== "schema" || !this.algod || this.appId === null) {
      return;
    }
    this.client ??= await getClient(this.algod, this.appId);
    if (!this.client)
      throw new Error(`Schema Crate ${this.appId} was not found`);
    const global = (await this.client.getState.global()).keys;
    const rawHash = global.schema_hash;
    const hash =
      rawHash instanceof Uint8Array
        ? rawHash
        : typeof rawHash === "string"
          ? base64ToBytes(rawHash)
          : new Uint8Array();
    if (hash.length !== 32) {
      throw new TypeError(
        `Schema Crate ${this.appId} has no 32-byte schema_hash`,
      );
    }
    const document = await readSchemaDocument(this.algod, this.appId, hash);
    const resolved = await resolveRefs(document, { algod: this.algod });
    const actualHash = layoutHashHex(resolved);
    const expectedHash = bytesToHex(hash);
    if (actualHash !== expectedHash) {
      throw new SchemaMismatchError(expectedHash, actualHash);
    }
    this._suppressDelta = true;
    try {
      this.setState(() => resolved as TState);
    } finally {
      this._suppressDelta = false;
    }
    this.schemaHash = hash;
    this.schemaVersion = (this.schemaVersion + 1) | 0;
    this.touch();
  }

  /** Queue the Crate's AVM 13 foreign-box-read application parameter. */
  setForeignReads(enabled: boolean): this {
    const pending = this.client ? enabled : null;
    if (this.foreignReads === enabled && this.pendingForeignReads === pending) {
      return this;
    }
    this.foreignReads = enabled;
    this.pendingForeignReads = pending;
    this.schemaVersion = (this.schemaVersion + 1) | 0;
    this.touch();
    return this;
  }

  /**
   * Set the human-readable contract name. Queues an on-chain
   * `set_contract_name` call for the next save/deploy if the value
   * differs from what is currently bound.
   */
  setName(name: string): this {
    if (!name) {
      throw new TypeError("A non-empty Store name is required");
    }
    if (name === this.contractName && this.pendingContractName === null) {
      return this;
    }
    this.pendingContractName = name;
    this.schemaVersion = (this.schemaVersion + 1) | 0;
    this.touch();
    return this;
  }

  /**
   * Set the contract type discriminator (`"object"` or `"schema"`).
   * Queues an on-chain `set_contract_type` call for the next
   * save/deploy.
   */
  setContractType(type: ContractType): this {
    const derived = this._contractTypeFor(this.state);
    if (type !== derived) {
      throw new TypeError(
        `contract_type is derived from the Store schema and state (${derived})`,
      );
    }
    return this;
  }

  /**
   * Set (or clear with `0n`) the schema-app pointer. Queues an on-chain
   * `set_schema_app_id` call for the next save/deploy.
   */
  setSchemaAppId(appId: bigint): this {
    if (appId === this.schemaAppId && this.pendingSchemaAppId === null) {
      return this;
    }
    this.pendingSchemaAppId = appId;
    if (!this.publishSchemaExplicit) {
      this.publishSchema = appId === 0n && this.schema !== null;
      this._refreshSchemaDocument(this.state);
    }
    this.schemaVersion = (this.schemaVersion + 1) | 0;
    this.touch();
    return this;
  }

  /** Link a schema-marked object field to another Store application. */
  async setLink(
    path: string,
    target: bigint | Store<any> | null,
    options: { verify?: boolean } = {},
  ): Promise<this> {
    const shape = this.schema?.link(path);
    if (!shape) throw new TypeError(`Schema path '${path}' is not a link`);
    const appId = target instanceof Store ? target.appId : target;
    if (target instanceof Store && appId === null) {
      throw new TypeError(`Linked Store at '${path}' has not been deployed`);
    }
    if (appId !== null && appId < 0n) {
      throw new RangeError("A linked application id cannot be negative");
    }
    if (appId !== null && appId !== 0n && options.verify !== false) {
      if (!this.algod) throw new Error(ALGOD_REQUIRED);
      const actual =
        target instanceof Store
          ? target.schemaHash.length > 0
            ? target.schemaHash
            : (target.schema?.layoutHash ?? new Uint8Array())
          : (() => new Uint8Array())();
      let actualHash = actual;
      if (!(target instanceof Store)) {
        const client = await getClient(this.algod, appId);
        if (!client)
          throw new Error(`Linked application ${appId} was not found`);
        const global = (await client.getState.global())
          .keys as CrateGlobalState["keys"];
        const value = global.schema_hash;
        actualHash =
          value instanceof Uint8Array
            ? value
            : typeof value === "string"
              ? base64ToBytes(value)
              : new Uint8Array();
      }
      if (shape.schema && !sameBytes(shape.schema.layoutHash, actualHash)) {
        throw new SchemaMismatchError(
          bytesToHex(shape.schema.layoutHash),
          bytesToHex(actualHash),
        );
      }
    }
    const numericId = appId === null ? 0 : Number(appId);
    if (!Number.isSafeInteger(numericId)) {
      throw new RangeError(
        "Linked application id exceeds safe JSON number range",
      );
    }
    this.setState((previous) => {
      const next = deepCopy(previous);
      setIn(next as object, toSegments(path), numericId);
      return next;
    });
    return this;
  }

  /** Open the Store application named by a link field, or return `null`. */
  async link(
    path: string,
    options: { allowOutdated?: boolean } = {},
  ): Promise<Store<Record<string, unknown>> | null> {
    const shape = this.schema?.link(path);
    if (!shape) throw new TypeError(`Schema path '${path}' is not a link`);
    const value = getIn(this.state, toSegments(path));
    if (value === null || value === undefined || value === 0 || value === 0n) {
      return null;
    }
    if (!this.algod) throw new Error(ALGOD_REQUIRED);
    const appId = BigInt(value as number | bigint);
    return Store.fromApp<Record<string, unknown>>(this.algod, appId, {
      schema: shape.schema?.raw,
      allowOutdated: options.allowOutdated,
      account: this.deployer ?? undefined,
    });
  }

  async balance() {
    console.log(`${TAG} 💰 Getting Application Balance`);
    if (!this.algod || !this.client) {
      return 0n;
    }
    const account = await this.algod
      .accountInformation(this.client.appAddress.toString())
      .do();
    return account.amount;
  }

  /**
   * The balance that the app account needs while the calls of the pending
   * schema document are sent, or 0 when no document is pending.
   *
   * Those calls are the first of a save: they lock the deposit of the
   * document while every box that the save frees later is still there. So
   * the account needs its minimum as it is on chain, and the deposit of the
   * document on top: a whole box, or the rest of one that a staged publish
   * began. A save that ends lower takes the difference back in its last
   * group.
   */
  private async _schemaPublishPeak(): Promise<bigint> {
    const schema = this.pendingSchemaDocument;
    if (!schema || !this.algod || !this.client) return 0n;
    const rest = BigInt(schema.bytes.length - schema.offset);
    const deposit =
      schema.offset > 0
        ? PER_UNIT * rest
        : PER_BOX +
          PER_UNIT * (BigInt(schemaBoxName(schema.hash).length) + rest);
    const account = await this.algod
      .accountInformation(this.client.appAddress.toString())
      .do();
    // A fake Algod of a test may give no minimum; the balance is never
    // below it.
    const minimum = BigInt(account.minBalance ?? account.amount ?? 0);
    return minimum + deposit;
  }

  private newComposer() {
    if (!this.algod) throw new Error(ALGOD_REQUIRED);
    return new TransactionComposer({
      getSuggestedParams: () => this.algod!.getTransactionParams().do(),
    });
  }
  setAccount(deployer: Deployer | null, _sync: boolean) {
    console.log(`${TAG} ⚙️ Setting Account: ${deployer}`);
    const isChangedAddress =
      deployer?.address.toString() !== this.deployer?.address.toString();
    this.deployer = deployer;
    // That one account has no application says nothing about the next one:
    // init has to look again before a save may create one.
    if (isChangedAddress && this._initialized && !this.client) {
      this._forgetApp();
    }
    this.touch();
    return this;
  }
  async setAppId(appId: bigint, sync: boolean) {
    console.log(`${TAG} ⚙️ Setting AppId: ${appId}`);
    if (sync && !this.algod) {
      throw new Error(ALGOD_REQUIRED);
    }
    if (sync && this.algod) {
      this.client = await getClient(this.algod, appId);
    }
    this.appId = appId;
    this.touch();
    return this;
  }
  toMBR() {
    return this.getStorageMBR(this.state);
  }

  protected getStorageMBR(
    state: any,
    lists?: Map<string, bigint>,
    blobs?: Map<string, bigint>,
  ): bigint {
    if (typeof state === "undefined") {
      return BigInt(MIN_BALANCE);
    }
    let mbr = BigInt(MIN_BALANCE);
    const schemaBoxes = new Map(this.publishedSchemas);
    if (this.pendingSchemaDocument) {
      schemaBoxes.set(
        bytesToHex(this.pendingSchemaDocument.hash),
        this.pendingSchemaDocument.bytes.length,
      );
    }
    for (const [hash, valueLength] of schemaBoxes) {
      const keyLength = schemaBoxName(fromHex(hash)).length;
      mbr += PER_BOX + PER_UNIT * (BigInt(keyLength) + BigInt(valueLength));
    }
    for (const [tag, valueLength] of this.publishedVersions) {
      const keyLength = new TextEncoder().encode(
        `${VERSION_PREFIX}${tag}`,
      ).length;
      mbr += PER_BOX + PER_UNIT * (BigInt(keyLength) + BigInt(valueLength));
    }
    if (this.contractType === "schema") return mbr;
    // Paths honour the schema's `whole` granularity: a packed subtree
    // contributes a single box, not one per leaf.
    const paths = toPaths(state, undefined, this.schema);

    return paths.reduce((acc, path) => {
      const value = getIn(state, toSegments(path!));
      // A record list has boxes of its own. `lists` holds the deposit of
      // each list as the chain has it or as a save leaves it; without it,
      // the deposit is that of the list written afresh.
      const shape = this.schema?.packed(normalizePath(path!));
      if (shape) {
        const exact = lists?.get(normalizePath(path!));
        if (exact !== undefined) return acc + exact;
        const count = Array.isArray(value) ? value.length : 0;
        return acc + freshListMBR(path!, count, shape);
      }
      const normalizedPath = normalizePath(path!);
      if (this.schema?.blob(normalizedPath)) {
        const exact = blobs?.get(normalizedPath);
        if (exact !== undefined) return acc + exact;
        if (value === undefined) return acc;
        if (typeof value !== "string") {
          throw new TypeError(
            `BlobStorage value at ${normalizedPath} must be a string`,
          );
        }
        return (
          acc +
          freshBlobMBR(normalizedPath, new TextEncoder().encode(value).length)
        );
      }
      // Use `packWire` so schema-typed paths contribute the raw ARC4
      // byte length and untyped paths contribute the JSON string length,
      // matching what `_doSave` actually persists.
      const wire = packWire(value, { schema: this.schema, path: path! });
      const keySize = BigInt(path!.length) + BigInt(PREFIX.length);
      const valSize = BigInt(wireByteLength(wire));
      return acc + (PER_BOX + PER_UNIT * (keySize + valSize));
    }, mbr);
    // NOTE: The schema descriptor lives in global state, not in a box. Global state
    // contributes to the app's *creation* MBR (already covered by the
    // base `MIN_BALANCE`), not per-key, so we do NOT add anything here
    // for the schema binding.
  }
  /**
   * Binds a wallet to the store. Pass the `WalletManager` of
   * `@txnlab/use-wallet`, or any other {@link WalletSource}.
   *
   * The store takes the active address and its transaction signer as the
   * deployer, takes the Algod client of the wallet, and follows the wallet
   * from then on: a new address, a new network or a disconnect. Pass `null`
   * to stop following the wallet.
   *
   * @param {WalletSource | null} manager - The wallet to follow, or `null`.
   */
  setManager(manager: WalletSource | null) {
    console.log(`${TAG} ⚙️ Setting up ${TXNLAB}`);
    if (manager === null) {
      this._stopManager?.();
      this._stopManager = null;
      this.manager = null;
      return this;
    }
    if (this.manager !== null) {
      throw new Error(WALLET_MANAGER_EXISTS);
    }
    if (
      typeof manager !== "object" ||
      typeof manager.subscribe !== "function"
    ) {
      throw new TypeError(WALLET_MANAGER_REQUIRED);
    }

    // update the non-reactive manager state
    this.manager = manager;

    // set the deployer if the manager has an active address
    if (manager.activeAddress) {
      this.deployer = deployerOf(manager);
    }

    if (manager.activeNetwork) {
      this.network = manager.activeNetwork;
    }
    if (this.algod === null && manager.algodClient) {
      this.setAlgod(manager.algodClient);
    }
    // handle state changes in the wallet
    const subscription = manager.subscribe(() => {
      if (manager.algodClient && manager.algodClient !== this.algod) {
        this.setAlgod(manager.algodClient);
      }

      if (manager.activeNetwork && manager.activeNetwork !== this.network) {
        console.log(
          `${TAG} ⚡️ Updating the Network state from ${this.network} to ${manager.activeNetwork}`,
        );
        this.network = manager.activeNetwork;
        // A store on another network is another application.
        this._forgetApp();
        this.touch();
      }

      const isActiveWithoutDeployer =
        manager.activeAddress !== null && this.deployer === null;
      const isActiveWithDeployer =
        manager.activeAddress !== null && this.deployer !== null;

      if (!manager.activeAddress) {
        if (this.deployer !== null) {
          console.log(`${TAG} 🛑 Removing the Deployer`);
          this.deployer = null;
          this._forgetApp();
          this.touch();
        }
        return;
      }

      const isChangedAddress =
        manager?.activeAddress !== this.deployer?.address.toString();
      const isChangedSigner =
        manager?.transactionSigner !== this.deployer?.txnSigner;
      if (
        isActiveWithoutDeployer ||
        (isActiveWithDeployer && (isChangedAddress || isChangedSigner))
      ) {
        console.log(
          `${TAG} 🔐 Updating the Deployer from ${this.deployer?.address.toString() || "null"} to ${manager.activeAddress}`,
        );
        this.deployer = deployerOf(manager);

        // Reset the client and appId if the address changed
        if (isChangedAddress) {
          this._forgetApp();
        }

        this.touch();
      }

      if (
        manager.activeAddress &&
        !this.client &&
        !this._initialized &&
        this.algod &&
        (this.pendingContractName ?? this.contractName)
      ) {
        // Look for the application of the new account. This sends nothing.
        this.init().catch((error) => {
          console.warn(`${TAG} ⚠️ Discovery failed:`, error);
        });
      }
    });
    this._stopManager =
      typeof subscription === "function"
        ? subscription
        : () => subscription.unsubscribe();
    return this;
  }

  /**
   * Binds the provided Algod client to the current instance.
   * @param algod
   */
  setAlgod(algod: Algodv2 | null) {
    console.log(`${TAG} ⚙️ Setting up ${ALGO_SDK}`);
    this.algod = algod;
    return this;
  }

  /**
   * Returns the Algod client bound to the current instance.
   */
  getAlgod() {
    return this.algod;
  }

  /**
   * Binds the provided `CrateClient` to the current instance.
   * @param client
   * @param sync
   */
  async setClient(
    client: CrateClient,
    sync: boolean = true,
  ): Promise<Store<TState>> {
    console.log(`${TAG} Setting Client: ${client}`);
    if (!this.algod) {
      throw new TypeError(ALGOD_REQUIRED);
    }
    this.client = client;
    if (sync) {
      const assembled = await this.assemble();
      // The state of the chain is not a pending change.
      this._suppressDelta = true;
      try {
        this.setState(() => assembled);
      } finally {
        this._suppressDelta = false;
      }
    }
    this.touch();
    return this;
  }
  async findExistingClient(name?: string) {
    if (!this.algod) {
      throw new Error(ALGOD_REQUIRED);
    }
    if (!this.deployer && !this.appId) {
      throw new Error(
        "Deployer and AppId are required to find an existing client",
      );
    }
    return getClient(
      this.algod,
      this.appId ?? this.deployer?.address.toString() ?? null,
      name,
    );
  }
  private _initPromise: Promise<this> | null = null;

  /**
   * Initializes the store: looks for the newest Crate application that the
   * account of the store created with this name. This method only reads the
   * chain and never sends a transaction.
   *
   * - An application exists: the store binds to it and loads its state.
   * - No application exists: the store is usable locally, its `appId` stays
   *   `null`, and the first {@link Store.save} creates the application.
   *
   * In both cases the status of the store ends as `ready`. A store that is
   * bound to an application returns at once; a store that is not looks again.
   *
   * @param {string} [name] The name of the store. Required and non-empty: when omitted, the name
   *        given with the `name` option or {@link setName} is used, and there is no default.
   * @throws Error Will throw an error if the name is empty, if the Algorand client is missing,
   *         or if the store has neither an account nor an application id to look with.
   */
  async init(name?: string) {
    const contractName = name ?? this.pendingContractName ?? this.contractName;
    if (!contractName) {
      throw new TypeError("A non-empty Store name is required");
    }
    this.captureMutations();
    if (this.client) {
      return this;
    }

    if (this._initPromise) {
      return this._initPromise;
    }

    this._initPromise = this._doInit(contractName);
    try {
      return await this._initPromise;
    } finally {
      this._initPromise = null;
    }
  }

  private async _doInit(name: string) {
    try {
      console.log(`${TAG} 🎉 Initializing Store with ${name}`);
      for (;;) {
        // The account or the network can change while the node answers.
        // The answer is then about another store, so the store looks again.
        const epoch = this._epoch;
        // Algorand client is required for creating the clients
        if (!this.algod) {
          throw new Error(ALGOD_REQUIRED);
        }

        this.status = "loading";
        this.touch();

        // Try to find an existing client
        const client = await this.findExistingClient(name);
        if (epoch !== this._epoch) continue;

        if (client === null) {
          // Not deployed. Nothing is sent here: the first `save()` creates
          // the application. A save that ran meanwhile has already done so.
          if (!this.client) {
            console.log(
              `${TAG} 🌱 No application named ${name} yet: the first save creates it`,
            );
            this.appId = null;
            // Keep the name that init looked for: the application is
            // created with it.
            if (
              name !== this.contractName ||
              this.pendingContractName !== null
            ) {
              this.contractName = name;
              this.pendingContractName = null;
              this.schemaVersion = (this.schemaVersion + 1) | 0;
            }
          }
          break;
        }

        console.log(`${TAG} 🍻 Welcome back! Loading existing store: ${name}`);
        this.client = client;
        this.appId = client.appId;
        // Trigger an update to notify components about the found App ID
        this.touch();

        // Reconcile local contract descriptor with the existing app's
        // global state. Differences are queued as pending fields (no
        // transactions emitted here).
        await this._ensureContract();
        if (epoch !== this._epoch) continue;

        if (this.contractType !== "schema") {
          const remoteData = await fromBoxesRaw(this.algod, client.appId, {
            schema: this.schema,
          });
          if (epoch !== this._epoch) continue;
          this.applyRemote(remoteData, { source: "init" });
        }

        // Start any registered adapters now that we have a client.
        await this._startAdapters();
        break;
      }

      this._initialized = true;
      this.status = "ready";
      this.touch();
    } catch (e) {
      console.error(`${TAG} ❌ Initialization failed:`, e);
      // A store that was initialized before stays what it was: a failed
      // second look changes nothing about it.
      this.status = this._initialized ? "ready" : "unknown";
      this.touch();
      throw e;
    }

    return this;
  }

  /**
   * Synchronizes the local state with the on-chain box state.
   * If a path has a pending local delta, it is preserved; otherwise, the remote value wins.
   */
  async sync(): Promise<void> {
    if (!this.algod || !this.appId) return;
    if (this.contractType === "schema") return;
    try {
      const remoteData = await fromBoxesRaw(this.algod, this.appId, {
        schema: this.schema,
      });
      this.applyRemote(remoteData, { source: "sync" });
    } catch (e) {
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
   *  2. Remote matches a pending local value ⇒ clear the now-satisfied delta.
   *  3. Pending delta + remote matches baseline ⇒ local wins silently.
   *  4. Pending delta + remote diverged from baseline ⇒ resolved by strategy:
   *     `manual` (default) records a `Conflict`; `local-wins` keeps the
   *     delta; `remote-wins` discards the delta; `last-write-wins` picks the
   *     newer timestamp.
   *
   * Baseline is updated unconditionally so subsequent collisions are judged
   * against the most recently observed remote value.
   */
  applyRemote(
    remoteData: Record<string, any>,
    meta: { source?: string; txIds?: string[] } = {},
  ): void {
    this.captureMutations();
    const source = meta.source ?? "remote";
    const now = Date.now();
    let conflictsChanged = false;

    this._suppressDelta = true;
    try {
      this.setState((localState) => {
        const mergedState: TState = JSON.parse(JSON.stringify(localState));
        const remotePaths = new Set(Object.keys(remoteData));

        // --- 1. Apply remote values, with delta/conflict handling ---
        for (const path of remotePaths) {
          // The state of a store is JSON: no `bigint` from the codec.
          const remoteValue = toJsonSafe(remoteData[path]);
          const deltaKey = `${PREFIX}${path}`;
          const delta = this.deltas.get(deltaKey);
          const baseline = this.remoteBaseline.get(path);
          // Update baseline regardless of strategy outcome.
          this.remoteBaseline.set(path, { v: deepCopy(remoteValue), t: now });

          if (!delta) {
            // No pending edit: remote wins.
            setIn(mergedState, toSegments(path), deepCopy(remoteValue));
            if (this.conflicts.delete(path)) conflictsChanged = true;
            continue;
          }

          const localValue = getIn(localState, toSegments(path));
          if (JSON.stringify(localValue) === JSON.stringify(remoteValue)) {
            this.removeDelta(deltaKey);
            if (this.conflicts.delete(path)) conflictsChanged = true;
            continue;
          }

          // Pending delta present.
          const baselineMatches =
            !baseline ||
            JSON.stringify(baseline.v) === JSON.stringify(remoteValue);
          if (baselineMatches) {
            // Remote is unchanged from baseline: local delta still applies.
            if (this.conflicts.delete(path)) conflictsChanged = true;
            continue;
          }

          // Divergence: consult strategy.
          const strategy = this.strategyFor(path);
          switch (strategy) {
            case "local-wins":
              if (this.conflicts.delete(path)) conflictsChanged = true;
              break;
            case "remote-wins": {
              setIn(mergedState, toSegments(path), deepCopy(remoteValue));
              if (this.deltas.delete(deltaKey)) {
                this.deltasVersion = (this.deltasVersion + 1) | 0;
              }
              if (this.conflicts.delete(path)) conflictsChanged = true;
              break;
            }
            case "last-write-wins": {
              if (delta.t >= now) {
                // Local newer: keep delta.
                if (this.conflicts.delete(path)) conflictsChanged = true;
              } else {
                setIn(mergedState, toSegments(path), deepCopy(remoteValue));
                if (this.deltas.delete(deltaKey)) {
                  this.deltasVersion = (this.deltasVersion + 1) | 0;
                }
                if (this.conflicts.delete(path)) conflictsChanged = true;
              }
              break;
            }
            case "manual":
            default: {
              const previousConflict = this.conflicts.get(path);
              const sameConflict =
                previousConflict &&
                JSON.stringify(previousConflict.localValue) ===
                  JSON.stringify(delta.v) &&
                JSON.stringify(previousConflict.remoteValue) ===
                  JSON.stringify(remoteValue) &&
                previousConflict.source === source;
              if (!sameConflict) {
                this.conflicts.set(path, {
                  path,
                  localValue: delta.v,
                  remoteValue,
                  remoteSeenAt: now,
                  source,
                });
                conflictsChanged = true;
              }
              break;
            }
          }
        }

        // --- 2. Prune clean local-only paths that have vanished on remote ---
        for (const path of toPaths(localState, undefined, this.schema)) {
          if (remotePaths.has(path!)) continue;
          const deltaKey = `${PREFIX}${path}`;
          if (this.deltas.has(deltaKey)) continue;
          // Stale baseline cleanup
          this.remoteBaseline.delete(path!);
          console.log(
            `${TAG} 🧹 Pruning local-only path '${path}' (not present on remote)`,
          );
          const segments = path!.split(".");
          let cursor: any = mergedState;
          for (let i = 0; i < segments.length - 1 && cursor != null; i++) {
            cursor = cursor[segments[i]];
          }
          if (cursor != null) {
            delete cursor[segments[segments.length - 1]];
          }
        }

        return reuseUnchanged(localState, mergedState);
      });
    } finally {
      this._suppressDelta = false;
    }

    if (conflictsChanged) this.bumpConflicts();
    else this.touch();
  }

  /**
   * Public alias for third-party adapter integrations. Funnels remote
   * snapshots through `applyRemote` so all merge / conflict rules apply.
   */
  onRemoteChange(
    remoteData: Record<string, any>,
    meta: { source?: string; txIds?: string[] } = {},
  ): void {
    this.applyRemote(remoteData, meta);
  }

  /**
   * Resolve an unresolved `manual` conflict for `path`. `choice`:
   *  - `"local"`:   keep the pending delta, clear the conflict.
   *  - `"remote"`:  discard the delta, apply the remote value, clear the conflict.
   */
  resolveConflict(path: string, choice: "local" | "remote"): void {
    this.captureMutations();
    const conflict = this.conflicts.get(path);
    if (!conflict) return;
    const deltaKey = `${PREFIX}${path}`;
    if (choice === "remote") {
      // Apply the remote value and drop the delta.
      this.removeDelta(deltaKey);
      this._suppressDelta = true;
      try {
        this.setState((s) => {
          const next: TState = JSON.parse(JSON.stringify(s));
          setIn(next as object, toSegments(path), conflict.remoteValue);
          return next;
        });
      } finally {
        this._suppressDelta = false;
      }
    }
    this.conflicts.delete(path);
    this.bumpConflicts();
  }

  /** Clear the latest `lastError` and reset status to `ready` if currently `error`. */
  clearError(): void {
    this.lastError = null;
    if (this.status === "error") {
      this.status = this.client || this._initialized ? "ready" : "unknown";
    }
    this.touch();
  }

  // -------- Adapter management --------

  addAdapter(adapter: RemoteAdapter): this {
    if (
      this._adapterTokenByAdapter.has(adapter) ||
      this._adapters.includes(adapter)
    ) {
      return this;
    }
    this._adapterTokenByAdapter.set(adapter, Symbol());
    this._adapterTokens.push(this._adapterTokenByAdapter.get(adapter)!);
    this._adapters.push(adapter);
    // If the store already has an application, start the adapter immediately.
    // The adapters of a store that is not deployed start after the first
    // save has created the application.
    if (this.client || (this.status === "ready" && this.appId !== null)) {
      Promise.resolve(adapter.start(this as any)).catch((e) => {
        console.error(`${TAG} ❌ Adapter '${adapter.name}' start failed:`, e);
      });
    }
    return this;
  }

  async removeAdapter(adapter: RemoteAdapter): Promise<this> {
    const token = this._adapterTokenByAdapter.get(adapter);
    const idx = token
      ? this._adapterTokens.indexOf(token)
      : this._adapters.indexOf(adapter);
    if (idx === -1) return this;
    const removed = token ? adapter : this._adapters[idx];
    this._adapterTokens.splice(idx, 1);
    if (token) this._adapterTokenByAdapter.delete(adapter);
    this._adapters.splice(idx, 1);
    try {
      await removed.stop();
    } catch (e) {
      console.error(`${TAG} ❌ Adapter '${removed.name}' stop failed:`, e);
    }
    return this;
  }

  /**
   * Reconcile the local contract descriptor (`contractName`,
   * `contractType`, `schemaAppId`) with what is currently bound in the
   * deployed app's three global state slots. For each field:
   *
   *  - On-chain value matches local        -> nothing queued.
   *  - On-chain differs but local is the
   *    default (empty/`object`/`0`)        -> adopt the on-chain value
   *                                            (treat the deployed app as
   *                                            source of truth).
   *  - On-chain differs and local was
   *    explicitly set                       -> queue a pending update so
   *                                            the next save pushes it.
   *
   * Idempotent and safe to call on every `init()`. Never emits a
   * transaction directly: it only mutates the `pending*` fields.
   */
  private async _ensureContract(): Promise<void> {
    if (!this.client || !this.deployer) return;

    const decoder = new TextDecoder();
    const global = (await this.client.getState.global())
      .keys as CrateGlobalState["keys"];
    const nameValue = global.contract_name;
    const typeValue = global.contract_type;
    const onChainName =
      typeof nameValue === "string"
        ? nameValue
        : decoder.decode(nameValue ?? new Uint8Array());
    const onChainTypeValue =
      typeof typeValue === "string"
        ? typeValue
        : decoder.decode(typeValue ?? new Uint8Array());
    const onChainType: ContractType =
      onChainTypeValue === "schema" || onChainTypeValue === "schema-object"
        ? onChainTypeValue
        : "object";
    const onChainAppId = global.schema_app_id ?? 0n;
    const rawSchemaHash = global.schema_hash;
    const onChainSchemaHash =
      rawSchemaHash instanceof Uint8Array
        ? rawSchemaHash
        : typeof rawSchemaHash === "string"
          ? base64ToBytes(rawSchemaHash)
          : new Uint8Array();

    if (!this.publishSchemaExplicit && onChainType !== "schema") {
      this.publishSchema =
        onChainType === "schema-object" && onChainAppId === 0n;
      this.contractType = this._contractTypeFor(this.state);
      if (!this.publishSchema) this.pendingSchemaDocument = null;
    }

    const published = await loadPublishedSchemaBoxes(this.algod!, this.appId!);
    this.publishedSchemas = published.documents;
    this.publishedVersions = published.versions;
    if (!this.schema && onChainSchemaHash.length > 0) {
      if (onChainType === "schema") {
        const document = await readSchemaDocument(
          this.algod!,
          this.appId!,
          onChainSchemaHash,
        );
        const resolved = await resolveRefs(document, { algod: this.algod! });
        this._suppressDelta = true;
        try {
          this.setState(() => resolved as TState);
        } finally {
          this._suppressDelta = false;
        }
      } else {
        const schemaApp = onChainAppId === 0n ? this.appId! : onChainAppId;
        this.schema = new CompiledSchema(
          await fetchSchema(this.algod!, schemaApp, onChainSchemaHash),
        );
      }
    }
    if (onChainAppId !== 0n && onChainSchemaHash.length > 0) {
      const currentSchema = await fetchSchema(this.algod!, onChainAppId);
      const currentHash = layoutHashHex(currentSchema);
      const pinnedHash = bytesToHex(onChainSchemaHash);
      if (currentHash !== pinnedHash) {
        this.schemaOutdated = true;
        throw new SchemaMismatchError(pinnedHash, currentHash);
      }
    }
    if (this.pendingSchemaDocument) {
      const key = bytesToHex(this.pendingSchemaDocument.hash);
      const existingSize = this.publishedSchemas.get(key);
      if (existingSize !== undefined) {
        const existing = await this.algod!.getApplicationBoxByName(
          this.appId!,
          schemaBoxName(this.pendingSchemaDocument.hash),
        ).do();
        const prefix = this.pendingSchemaDocument.bytes.subarray(
          0,
          existing.value.length,
        );
        if (sameBytes(existing.value, this.pendingSchemaDocument.bytes)) {
          this.pendingSchemaDocument = null;
        } else if (
          existing.value.length < this.pendingSchemaDocument.bytes.length &&
          sameBytes(existing.value, prefix)
        ) {
          this.pendingSchemaDocument.offset = existing.value.length;
        } else {
          throw new Error(
            `Schema box d_${key} exists with content that does not match the pending document`,
          );
        }
      }
    }
    let changed = false;

    // Reconcile type before calculating the expected hash. In particular, a
    // schema-only Crate's document is installed above while its local Store
    // may have started with the default `object` type.
    if (this.pendingContractType === null) {
      if (this.contractType === "object" && onChainType !== "object") {
        if (onChainType === "schema-object" && onChainAppId !== 0n) {
          this.pendingContractType = "object";
          changed = true;
        } else {
          this.contractType = onChainType;
          changed = true;
        }
      } else if (this.contractType !== onChainType) {
        this.pendingContractType = this.contractType;
        changed = true;
      }
    }
    const expectedSchemaHash = this._expectedSchemaHash();

    // `contract_name`
    if (this.pendingContractName === null) {
      if (this.contractName === "" && onChainName !== "") {
        // Adopt on-chain.
        this.contractName = onChainName;
        changed = true;
      } else if (this.contractName !== onChainName) {
        this.pendingContractName = this.contractName;
        changed = true;
      }
    }

    // `schema_app_id`
    if (this.pendingSchemaAppId === null) {
      if (this.schemaAppId === 0n && onChainAppId !== 0n) {
        this.schemaAppId = onChainAppId;
        changed = true;
      } else if (this.schemaAppId !== onChainAppId) {
        this.pendingSchemaAppId = this.schemaAppId;
        changed = true;
      }
    }

    this.schemaHash = onChainSchemaHash;
    if (
      this.pendingSchemaHash === null &&
      !sameBytes(onChainSchemaHash, expectedSchemaHash)
    ) {
      this.pendingSchemaHash = expectedSchemaHash;
      changed = true;
    }

    if (changed) {
      this.schemaVersion = (this.schemaVersion + 1) | 0;
      this.touch();
    }
  }

  private async _startAdapters() {
    for (const adapter of this._adapters) {
      try {
        await adapter.start(this as any);
        console.log(`${TAG} 🔌 Adapter started: ${adapter.name}`);
      } catch (e) {
        console.error(`${TAG} ❌ Adapter '${adapter.name}' start failed:`, e);
      }
    }
  }

  async dispose(): Promise<void> {
    for (const adapter of [...this._adapters]) {
      try {
        await adapter.stop();
      } catch (e) {
        console.error(`${TAG} ❌ Adapter '${adapter.name}' stop failed:`, e);
      }
    }
    this._adapters = [];
  }

  /**
   * What the app account holds above the minimum balance of the local state,
   * in microAlgo, and 0 when it holds less. A save takes this much back.
   */
  async toMBRDelta() {
    const delta = (await this.balance()) - this.toMBR();
    return delta <= 0 ? 0 : delta;
  }

  toChunks() {
    return toChunks(this.state);
  }
  /**
   * Saves the current state to the network. This method ensures that the store is initialized
   * and a deployer is provided before attempting to save. It synchronizes the state by mapping
   * paths to their respective values and storing them on-chain.
   *
   * The first save of a store that has no application creates the application
   * and then writes the whole state. Later saves only write the pending
   * changes. A store that has no application and nothing to write (an empty
   * state and no pending name, type or schema application) creates nothing:
   * a save sends something exactly when the store is {@link Store.dirty}.
   *
   * @return {Promise<void>} Resolves when the state has been successfully saved to the network.
   * @throws {TypeError} Throws an error if the store has not been initialized or if a deployer is not provided.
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
  async save(): Promise<void> {
    console.log(`${TAG} 💾 Saving State`, this);
    if (!this.algod) {
      throw new TypeError(ALGOD_REQUIRED);
    }
    // Ensure the store has been initialized: only init knows whether the
    // application exists already.
    if (!this.client && !this._initialized) {
      throw new TypeError("Ensure init has been run before saving");
    }
    // Ensure a deployer is provided
    if (!this.deployer) {
      throw new TypeError("Deployer is required");
    }

    this.captureMutations(false);

    this._activeSaves++;
    this.saveVersion++;
    this.status = "saving";
    this.lastError = null;
    this.touch();

    try {
      // The first save of a store without an application creates it.
      if (await this._ensureApp()) {
        await this._doSave();
        if (this._adaptersWaiting) {
          this._adaptersWaiting = false;
          await this._startAdapters();
        }
      }
      // Only the last concurrent save restores the settled status.
      if (this._activeSaves === 1) this.status = "ready";
      this.touch();
    } catch (e: any) {
      console.error(`${TAG} ❌ save() failed; deltas preserved for retry:`, e);
      this.lastError = e instanceof Error ? e : new Error(String(e));
      this.status = "error";
      this.touch();
      throw e;
    } finally {
      this._activeSaves--;
      this.saveVersion++;
      if (this._activeSaves === 0) {
        for (const resolve of this._settledWaiters.splice(0)) resolve();
      }
    }
  }

  /**
   * Makes sure that the store has an application before a save writes.
   * Saves that run at once share one create.
   *
   * @returns `false` when the store has no application and nothing to write.
   */
  private async _ensureApp(): Promise<boolean> {
    if (this.client) return true;
    if (!this._createPromise) {
      this._createPromise = this._createApp().finally(() => {
        this._createPromise = null;
      });
    }
    return this._createPromise;
  }

  /**
   * Creates the application of a store that has none and queues everything
   * that the first save writes: the contract descriptor and the whole state.
   *
   * @returns `false`, and creates nothing, when there is nothing to write.
   */
  private async _createApp(): Promise<boolean> {
    if (!this.dirty) {
      console.log(`${TAG} Nothing to save: no application created`);
      // Nothing is on chain, so there is nothing to remove either.
      this.clearDeltas();
      return false;
    }

    // An application without a name is never found again.
    const name = this.pendingContractName ?? this.contractName;
    if (!name) {
      throw new TypeError("A non-empty Store name is required");
    }

    console.log(`${TAG} 🚀 Deploying App: ${name}`);
    const epoch = this._epoch;
    const { appId } = await CrateClient.bareCreate({
      arc56: APP_SPEC,
      algod: this.algod!,
      sender: this.deployer!,
      templateVariables: { DELETABLE: 1n },
      note: createNote(),
    });
    if (epoch !== this._epoch) {
      // The application belongs to the account that the store had before.
      throw new Error(
        "The account or the network of the store changed during the save",
      );
    }
    // NOTE: do NOT `fundAppAccount` here: that would emit a standalone
    // payment txn before the writes. Instead, `_doSave` detects
    // `balance < requiredMbr` and groups the funding payment together with
    // the contract descriptor and the initial `set` calls in chunk 0 as a
    // single atomic group. This mirrors the bulk-update pattern used for
    // ongoing saves.
    this.client = new CrateClient({ appId, algod: this.algod! });
    this.appId = appId;
    this._adaptersWaiting = true;

    // The global state of a new application is the default: an empty name,
    // the type `object` and no schema application. Queue what differs, so
    // that it is pushed in the same group as the initial state. The name is
    // required, so it always is.
    if (this.pendingContractName === null) {
      this.pendingContractName = this.contractName;
    }
    if (this.pendingContractType === null && this.contractType !== "object") {
      this.pendingContractType = this.contractType;
    }
    if (this.pendingSchemaAppId === null && this.schemaAppId !== 0n) {
      this.pendingSchemaAppId = this.schemaAppId;
    }
    const expectedSchemaHash = this._expectedSchemaHash();
    if (this.pendingSchemaHash === null && expectedSchemaHash.length > 0) {
      this.pendingSchemaHash = expectedSchemaHash;
    }
    // Foreign reads are off on a new application, as the hash is empty.
    if (this.pendingForeignReads === null && this.foreignReads) {
      this.pendingForeignReads = true;
    }
    this.schemaVersion = (this.schemaVersion + 1) | 0;

    // A new application has no boxes: nothing to remove and nothing to
    // compare with, and every path of the state is a pending write.
    this.remoteBaseline.clear();
    for (const [key, { v }] of Array.from(this.deltas)) {
      if (v === undefined) this.removeDelta(key);
    }
    (this.contractType === "schema"
      ? []
      : toPaths(this.state, undefined, this.schema)
    ).forEach((path) => {
      this.recordDelta(
        `${PREFIX}${path}`,
        getIn(this.state, toSegments(path!)),
      );
    });
    this.touch();
    return true;
  }

  private async _doSave(): Promise<void> {
    if (
      this.algod &&
      this.appId !== null &&
      typeof this.algod.getApplicationBoxes === "function"
    ) {
      this.publishedVersions = await loadPublishedVersions(
        this.algod,
        this.appId,
      );
    }
    if (this._schemaDocumentNeedsStaging()) {
      await this._publishPendingSchemaDocument();
    }
    // The minimum balance of the app account is checked after each
    // transaction, and the save funds the account for the state at its end.
    // So the writes that free space go first: removals, then the values
    // that get shorter, then the ones that get longer, new boxes last. The
    // size of a box before the save is that of its last known remote value.
    const growth = (key: string, v: any): number => {
      if (v === undefined) return -Infinity;
      const path = key.replace(PREFIX, "");
      const known = this.remoteBaseline.get(path);
      if (!known || known.v === undefined) return Infinity;
      const size = (value: any) =>
        wireByteLength(packWire(value, { schema: this.schema, path }));
      try {
        return size(v) - size(known.v);
      } catch {
        return Infinity;
      }
    };
    const deltas = Array.from(this.deltas.entries())
      .map((entry) => ({ entry, grows: growth(entry[0], entry[1].v) }))
      .sort((a, b) => (a.grows === b.grows ? 0 : a.grows < b.grows ? -1 : 1))
      .map(({ entry }) => entry);
    console.log(`${TAG} 💾 Saving State ${deltas.length} changes`, this.state);
    console.log(
      `${TAG} 🔍 Deltas to commit:`,
      deltas.map(([k, v]) => [k.replace(PREFIX, ""), v.v]),
    );
    if (deltas.length === 0 && !this.schemaDirty) {
      console.log(`${TAG} Nothing to save`);
      return;
    }

    // Build the canonical post-save snapshot by applying the recorded deltas
    // on top of the current state. Deltas are the source of truth for what is
    // being committed on-chain: `this.state` may have been silently reverted
    // by stale form echoes (TanStack Store's setState mutates state even when
    // the reference matches and no emit fires), so cloning `this.state` alone
    // is unreliable. No extra network calls required.
    const committedState: TState = JSON.parse(JSON.stringify(this.state));
    for (const [path, { v }] of deltas) {
      const key = path.replace(PREFIX, "");
      if (v === undefined) {
        // Removal: best-effort unset on the cloned snapshot
        const segments = toSegments(key);
        let cursor: any = committedState;
        for (let i = 0; i < segments.length - 1 && cursor != null; i++) {
          cursor = cursor[segments[i]];
        }
        const last = segments[segments.length - 1];
        // A leaf that became an object/array is removed as a box, but the
        // container now at its path holds the new leaves: keep it.
        if (
          cursor != null &&
          typeof cursor === "object" &&
          (cursor[last] === null || typeof cursor[last] !== "object")
        ) {
          delete cursor[last];
        }
      } else {
        setIn(committedState as object, toSegments(key), deepCopy(v));
      }
    }
    console.log(`${TAG} 📸 Committed state snapshot:`, committedState);

    if (this.contractType === "schema" && this.pendingSchemaHash === null) {
      const expectedSchemaHash = this._expectedSchemaHash(committedState);
      if (
        expectedSchemaHash.length > 0 &&
        !sameBytes(expectedSchemaHash, this.schemaHash)
      ) {
        this.pendingSchemaHash = expectedSchemaHash;
      }
    }
    const hasPendingContract = this.schemaDirty;
    // Contract-descriptor-only save: no deltas but pending name / type /
    // schemaAppId changes. Each lives in a global-state slot (zero MBR
    // impact), so the fast path is a single group of metadata app-calls.
    if (deltas.length === 0 && hasPendingContract) {
      await this._saveContractOnly();
      return;
    }

    // Record lists. The calls of each changed list are planned against the
    // list as the chain has it now, so a save that failed half-way is
    // picked up where it stopped. The plan also gives the exact layout of
    // the list after the save, which decides its deposit.
    const appId = this.client!.appId;
    const listDeposits = new Map<string, bigint>();
    // What the lists and blobs lock on the way to their deposits, beyond
    // them. See `ListPlan.peak`.
    let listSlack = 0n;
    const listCalls: Array<{ path: string; op: ListOp }> = [];
    const listPaths = new Set(this.schema?.packedPaths() ?? []);
    const blobPaths = new Set(this.schema?.blobPaths() ?? []);
    const blobDeposits = new Map<string, bigint>();
    const blobCalls: Array<{ path: string; op: ListOp }> = [];
    const pendingLists = new Map(
      deltas
        .map(([k, data]) => [k.replace(PREFIX, ""), data] as const)
        .filter(([key]) => listPaths.has(key)),
    );
    for (const key of listPaths) {
      const shape = this.schema!.packed(key)!;
      const current = await readListAny(this.algod!, appId, key, shape.layout);
      const pending = pendingLists.get(key);
      if (!pending) {
        listDeposits.set(key, current ? listDeposit(key, current) : 0n);
        continue;
      }
      if (pending.v !== undefined && !Array.isArray(pending.v)) {
        throw new TypeError(`${PACKED_NEEDS_ARRAY}: ${key}`);
      }
      const plan = planList(
        key,
        current,
        pending.v === undefined
          ? null
          : encodeRecords(this.schema!, key, pending.v),
        shape,
      );
      listDeposits.set(key, plan.deposit);
      listSlack += plan.peak - plan.deposit;
      for (const op of plan.ops) listCalls.push({ path: key, op });
      console.log(
        `${TAG} 🧾 Record list ${key}: ${plan.ops.length} call(s)`,
        plan.ops.map((op) => op.kind),
      );
    }
    const pendingBlobs = new Map(
      deltas
        .map(([k, data]) => [k.replace(PREFIX, ""), data] as const)
        .filter(([key]) => blobPaths.has(key)),
    );
    for (const key of blobPaths) {
      const current = await readBlob(this.algod!, appId, key);
      const pending = pendingBlobs.get(key);
      if (!pending) {
        blobDeposits.set(key, current ? blobDeposit(key, current) : 0n);
        continue;
      }
      if (pending.v !== undefined && typeof pending.v !== "string") {
        throw new TypeError(`BlobStorage value at ${key} must be a string`);
      }
      const plan = planBlob(
        key,
        current,
        pending.v === undefined ? null : new TextEncoder().encode(pending.v),
      );
      blobDeposits.set(key, plan.deposit);
      listSlack += plan.peak - plan.deposit;
      for (const op of plan.ops) blobCalls.push({ path: key, op });
      console.log(
        `${TAG} 🧾 Blob ${key}: ${plan.ops.length} call(s)`,
        plan.ops.map((op) => op.kind),
      );
    }
    // The writes of a save, in the order they are sent. The minimum
    // balance is checked after each transaction, so the list calls that
    // free space go first, with the removals of fields, and the list calls
    // that take space go last.
    // The freeing calls of a plan are its first calls, so taking them out
    // in front keeps the calls of each list in their order.
    type Write =
      | { path: string; data: { v: any } }
      | { path: string; op: ListOp };
    const writes: Write[] = [
      ...listCalls.filter(({ op }) => op.frees),
      ...blobCalls.filter(({ op }) => op.frees),
      ...deltas
        .filter(([k]) => {
          const path = k.replace(PREFIX, "");
          return !listPaths.has(path) && !blobPaths.has(path);
        })
        .map(([path, data]) => ({ path, data })),
      ...blobCalls.filter(({ op }) => !op.frees),
      ...listCalls.filter(({ op }) => !op.frees),
    ];

    const balance = await this.balance();
    // Compute MBR from the *committed* (post-save) snapshot: this already
    // reflects removals in `deltas`. Using `assemble()` here would read the
    // CURRENT on-chain boxes (including ones this save is about to remove),
    // overestimating `requiredMbr` and hiding reclaimable excess.
    // No safety buffer here: any over-funding becomes stranded on the app
    // account. The composer simulates each group and adjusts fees for inner
    // transactions, so funding to exactly the required MBR is safe.
    const requiredMbr = this.getStorageMBR(
      committedState,
      listDeposits,
      blobDeposits,
    );
    // A list may lock a little more on the way than it does at the end,
    // and so may a schema document, which is published before the calls
    // that free space: the app account is funded for that, and the last
    // group takes it back.
    const settledMbr = requiredMbr + listSlack;
    const schemaPeak = await this._schemaPublishPeak();
    const fundedMbr = schemaPeak > settledMbr ? schemaPeak : settledMbr;
    const needsFunding = balance < fundedMbr;
    // When boxes have been removed (or state otherwise shrinks), the app
    // account may hold more than the post-save MBR. Reclaim the excess
    // back to the creator AFTER the removals run, otherwise the contract's
    // on-chain MBR is still high and the inner payment would underflow the
    // account's min balance.
    const funded = needsFunding ? fundedMbr : balance;
    const reclaimable = funded > requiredMbr ? funded - requiredMbr : 0n;
    const needsReclaim = reclaimable > 0n;

    console.log(`${TAG} 💰 Getting Application Balance`, {
      balance,
      requiredMbr,
      needsFunding,
      needsReclaim,
      reclaimable,
      diff: requiredMbr - balance,
    });

    // Split the deltas into groups. The funding payment and the contract
    // descriptor calls take slots of the first group and the reclaim call
    // takes a slot of the last one, so they count towards the group limit.
    const pendingContractCalls = [
      this.pendingContractName,
      this.pendingContractType,
      this.pendingSchemaAppId,
      this.pendingSchemaHash,
      this.pendingForeignReads,
    ].filter((pending) => pending !== null).length;
    const pendingSchemaCalls = this.pendingSchemaDocument
      ? Math.ceil(this.pendingSchemaDocument.bytes.length / SCHEMA_CHUNK_SIZE)
      : 0;
    // The calls of a list buy the opcodes that they need with inner
    // transactions, and a group takes only so many: no group holds list
    // calls that need more than one group can buy.
    const chunks = planGroups(
      writes,
      (needsFunding ? 1 : 0) + pendingContractCalls + pendingSchemaCalls,
      needsReclaim ? 1 : 0,
      (write) => ("op" in write ? write.op.cost : 0),
      ENGINE_GROUP_COST,
    );

    // Save State On-Chain: collect every confirmed txId so adapters can
    // suppress self-triggered sync churn. The groups are sent one after the
    // other: a later group relies on the funding and on the removals of an
    // earlier one.
    const lastChunkIdx = chunks.length - 1;
    for (const [idx, chunk] of chunks.entries()) {
      const atc = this.newComposer();
      if (needsFunding && idx === 0) {
        atc.addPayment({
          sender: this.deployer!,
          receiver: this.client!.appAddress,
          amount: fundedMbr - balance,
        });
      }
      // Atomically push any pending contract-descriptor changes as
      // the FIRST app-calls of the first group. Grouping with the
      // writes ensures contract state moves together with data: if
      // any of the three updates fails (e.g. invalid `contract_type`),
      // the entire group reverts.
      if (idx === 0) {
        this._appendContractUpdates(atc);
      }
      for (const write of chunk) {
        if ("op" in write) {
          this._appendListCall(atc, write.op);
          continue;
        }
        const { path, data } = write;
        const key = path.replace(PREFIX, "");

        if (data.v === undefined) {
          console.log(
            `${TAG} 🗑️ Grouping removal of ${key} for app ${this.client!.appId}`,
          );
          atc.addMethodCall(
            this.client!.params.remove({
              args: { path: key },
              boxes: [boxReference(key)],
              sender: this.deployer!,
            }),
          );
        } else {
          // Route schema-covered paths through `set_bytes` (raw ARC4
          // bytes) and uncovered paths through legacy `set` (JSON
          // envelope). This is the central pivot of the breaking-change
          // codec: another contract reading a schema-covered box can
          // now `box_get` + `arc4.decode` natively, without going
          // through the previous `{__arc4, b}` JSON envelope.
          const wire = packWire(data.v, {
            schema: this.schema,
            path: key,
          });
          console.log(
            `${TAG} 📦 Grouping ${key} (${wire.kind}, ${wireByteLength(wire)}B) for app ${this.client!.appId}`,
            data.v,
          );
          if (wire.kind === "bytes") {
            atc.addMethodCall(
              this.client!.params.set_bytes({
                args: { path: key, value: wire.bytes },
                boxes: [boxReference(key)],
                sender: this.deployer!,
              }),
            );
          } else {
            atc.addMethodCall(
              this.client!.params.set({
                args: { path: key, value: wire.str },
                boxes: [boxReference(key)],
                sender: this.deployer!,
              }),
            );
          }
        }
      }
      // Atomically reclaim excess MBR as the LAST txn of the LAST group.
      // Putting it in the same group as the writes guarantees the contract
      // sees the post-removal state when evaluating its min-balance check.
      if (needsReclaim && idx === lastChunkIdx) {
        console.log(
          `${TAG} 💸 Reclaiming ${reclaimable} microAlgo to ${this.deployer!.address.toString()} (atomic with writes)`,
        );
        atc.addMethodCall(
          this.client!.params.reclaim({
            args: { amount: reclaimable },
            sender: this.deployer!,
            feePercent: 1,
          }),
        );
      }
      console.log(
        `${TAG} ⚡️ Sending transaction group ${idx + 1} (awaiting confirmation)...`,
      );
      const result = await atc.execute(this.algod!);
      console.log(
        `${TAG} ✅ Group ${idx + 1} confirmed. Transaction IDs:`,
        result.txIDs,
      );
      if (result.txIDs) {
        const confirmedRound = Number(
          result.confirmedRound ??
            (typeof this.algod?.status === "function"
              ? (await this.algod.status().do()).lastRound
              : 0),
        );
        for (const id of result.txIDs) {
          this.lastSubmittedTxIds.set(id, confirmedRound);
        }
      }
    }

    // Pluck per-path entries from deltas for baseline/conflict bookkeeping
    // BEFORE clearing them.
    const committedPaths: string[] = deltas.map(([k]) => k.replace(PREFIX, ""));
    const baselineUpdates: Array<[string, any]> = deltas.map(([k, { v }]) => [
      k.replace(PREFIX, ""),
      v,
    ]);

    // All transactions are confirmed. Clear deltas via the helper (bumps
    // `deltasVersion`) so `dirty` listeners re-render. Then deterministically
    // emit the committed snapshot. Stale UI echoes are filtered by `diff`.
    this.clearDeltas();
    this._commitPendingContract();
    // Update baselines to the values we just committed and clear any
    // conflicts for these paths.
    let conflictsChanged = false;
    for (const [path, v] of baselineUpdates) {
      this.remoteBaseline.set(path, { v: deepCopy(v), t: Date.now() });
    }
    for (const path of committedPaths) {
      if (this.conflicts.delete(path)) conflictsChanged = true;
    }
    if (conflictsChanged) this.bumpConflicts();

    console.log(
      `${TAG} 🏁 All groups confirmed, emitting committed state:`,
      committedState,
    );
    // Suppress delta recording for the canonical emit so the diff between the
    // committed snapshot and any stale prevState (e.g. echoed back by
    // JsonForms / json-edit-react) does not silently re-dirty the store.
    this._suppressDelta = true;
    try {
      this.setState(() => committedState);
    } finally {
      this._suppressDelta = false;
    }
  }

  private _expectedSchemaHash(state: TState = this.state): Uint8Array {
    if (this.contractType === "schema") {
      try {
        return new CompiledSchema(state as unknown as JSONSchema).layoutHash;
      } catch {
        return new Uint8Array();
      }
    }
    return this.schema?.layoutHash ?? new Uint8Array();
  }

  /**
   * Add one call of a list plan or of a blob plan to `atc`. Every layout is
   * the same six calls of the list engine; the call names its list by the
   * stem of its box names.
   */
  private _appendListCall(atc: TransactionComposer, op: ListOp): void {
    const common = {
      boxes: op.boxNames.map((name) => ({ appIndex: 0, name })),
      sender: this.deployer!,
    };
    const params = this.client!.params;
    const name = op.stem;
    switch (op.kind) {
      case "create":
        atc.addMethodCall(
          params.list_create({
            args: {
              name,
              item_size: BigInt(op.itemSize),
              record_size: BigInt(op.recordSize),
              record_type: op.recordType,
            },
            ...common,
          }),
        );
        break;
      case "insert":
        atc.addMethodCall(
          params.list_insert({
            args: {
              name,
              page: BigInt(op.page),
              fresh: op.fresh,
              offset: BigInt(op.offset),
              items: op.items,
              records: op.records,
            },
            ...common,
          }),
        );
        break;
      case "remove":
        atc.addMethodCall(
          params.list_remove({
            args: {
              name,
              page: BigInt(op.page),
              offset: BigInt(op.offset),
              n: BigInt(op.n),
              ids: op.ids,
            },
            ...common,
          }),
        );
        break;
      case "set":
        atc.addMethodCall(
          params.list_set({
            args: {
              name,
              page: BigInt(op.page),
              at: BigInt(op.at),
              data: op.data,
            },
            ...common,
          }),
        );
        break;
      case "move":
        atc.addMethodCall(
          params.list_move({
            args: {
              name,
              from_page: BigInt(op.fromPage),
              from_offset: BigInt(op.fromOffset),
              n: BigInt(op.n),
              to_page: BigInt(op.toPage),
              to_fresh: op.toFresh,
              to_offset: BigInt(op.toOffset),
            },
            ...common,
          }),
        );
        break;
      case "drop":
        atc.addMethodCall(
          params.list_drop({
            args: { name, max_boxes: BigInt(op.maxBoxes) },
            ...common,
          }),
        );
        break;
    }
  }

  /**
   * Append any pending contract-descriptor app-calls to `atc` and
   * synchronously commit them into the local mirror fields. Caller is
   * responsible for actually sending the group and clearing the
   * `pending*` fields on confirmation (see `_doSave` /
   * `_saveContractOnly`).
   *
   * Returns the number of app-calls appended (0 when nothing pending).
   */
  private _appendContractUpdates(atc: TransactionComposer): number {
    let n = 0;
    if (this.pendingContractName !== null) {
      const value = new TextEncoder().encode(this.pendingContractName);
      console.log(
        `${TAG} 🏷️  Grouping setContractName("${this.pendingContractName}") with this save`,
      );
      atc.addMethodCall(
        this.client!.params.set_contract_name({
          args: { name: value },
          sender: this.deployer!,
        }),
      );
      n++;
    }
    if (this.pendingContractType !== null) {
      const value = new TextEncoder().encode(this.pendingContractType);
      console.log(
        `${TAG} 🏷️  Grouping setContractType("${this.pendingContractType}") with this save`,
      );
      atc.addMethodCall(
        this.client!.params.set_contract_type({
          args: { contract_type: value },
          sender: this.deployer!,
        }),
      );
      n++;
    }
    if (this.pendingSchemaAppId !== null) {
      console.log(
        `${TAG} 🔗 Grouping setSchemaAppId(${this.pendingSchemaAppId}) with this save`,
      );
      atc.addMethodCall(
        this.client!.params.set_schema_app_id({
          args: { app_id: this.pendingSchemaAppId },
          sender: this.deployer!,
        }),
      );
      n++;
    }
    if (this.pendingSchemaHash !== null) {
      atc.addMethodCall(
        this.client!.params.set_schema_hash({
          args: { hash: this.pendingSchemaHash },
          sender: this.deployer!,
        }),
      );
      n++;
    }
    if (this.pendingForeignReads !== null) {
      atc.addMethodCall(
        this.client!.params.set_foreign_reads({
          args: { enabled: this.pendingForeignReads },
          sender: this.deployer!,
        }),
      );
      n++;
    }
    const schema = this.pendingSchemaDocument;
    if (schema) {
      const box = schemaBoxName(schema.hash);
      for (
        let offset = schema.offset;
        offset < schema.bytes.length;
        offset += SCHEMA_CHUNK_SIZE
      ) {
        const chunk = schema.bytes.slice(offset, offset + SCHEMA_CHUNK_SIZE);
        const boxes = [{ appIndex: 0, name: box }];
        if (offset === 0) {
          atc.addMethodCall(
            this.client!.params.set_schema({
              args: { hash: schema.hash, document: chunk },
              boxes,
              sender: this.deployer!,
            }),
          );
        } else {
          atc.addMethodCall(
            this.client!.params.append_schema({
              args: { hash: schema.hash, chunk },
              boxes,
              sender: this.deployer!,
            }),
          );
        }
        n++;
      }
    }
    return n;
  }

  private _schemaDocumentNeedsStaging(): boolean {
    if (!this.pendingSchemaDocument) return false;
    const descriptorCalls = [
      this.pendingContractName,
      this.pendingContractType,
      this.pendingSchemaAppId,
      this.pendingSchemaHash,
      this.pendingForeignReads,
    ].filter((pending) => pending !== null).length;
    const chunks = Math.ceil(
      (this.pendingSchemaDocument.bytes.length -
        this.pendingSchemaDocument.offset) /
        SCHEMA_CHUNK_SIZE,
    );
    return chunks + descriptorCalls + 1 > MAX_GROUP_SIZE;
  }

  /** Publish a large document in bounded groups before exposing its new hash. */
  private async _publishPendingSchemaDocument(): Promise<void> {
    const schema = this.pendingSchemaDocument;
    if (!schema) return;
    while (this.pendingSchemaDocument === schema) {
      const atc = this.newComposer();
      const firstGroup = schema.offset === 0;
      let slots = MAX_GROUP_SIZE;
      if (firstGroup) {
        const settledMbr = this.getStorageMBR(this.state);
        const schemaPeak = await this._schemaPublishPeak();
        const requiredMbr = schemaPeak > settledMbr ? schemaPeak : settledMbr;
        const balance = await this.balance();
        if (balance < requiredMbr) {
          atc.addPayment({
            sender: this.deployer!,
            receiver: this.client!.appAddress,
            amount: requiredMbr - balance,
          });
          slots--;
        }
        // The Crate stores a document only when it has a name, and the name
        // of a new application is still pending here.
        if (this.pendingContractName !== null) {
          atc.addMethodCall(
            this.client!.params.set_contract_name({
              args: {
                name: new TextEncoder().encode(this.pendingContractName),
              },
              sender: this.deployer!,
            }),
          );
          slots--;
        }
        if (
          this.pendingContractType === "schema" ||
          this.pendingContractType === "schema-object"
        ) {
          atc.addMethodCall(
            this.client!.params.set_contract_type({
              args: {
                contract_type: new TextEncoder().encode(
                  this.pendingContractType,
                ),
              },
              sender: this.deployer!,
            }),
          );
          slots--;
        }
      }

      const box = schemaBoxName(schema.hash);
      let calls = 0;
      let offset = schema.offset;
      while (offset < schema.bytes.length && calls < slots) {
        const chunk = schema.bytes.slice(offset, offset + SCHEMA_CHUNK_SIZE);
        const boxes = [{ appIndex: 0, name: box }];
        if (offset === 0) {
          atc.addMethodCall(
            this.client!.params.set_schema({
              args: { hash: schema.hash, document: chunk },
              boxes,
              sender: this.deployer!,
            }),
          );
        } else {
          atc.addMethodCall(
            this.client!.params.append_schema({
              args: { hash: schema.hash, chunk },
              boxes,
              sender: this.deployer!,
            }),
          );
        }
        offset += chunk.length;
        calls++;
      }
      if (calls === 0)
        throw new Error("Schema document staging made no progress");

      const result = await atc.execute(this.algod!);
      schema.offset = offset;
      if (result.txIDs?.length) {
        const confirmedRound = Number(
          result.confirmedRound ??
            (typeof this.algod?.status === "function"
              ? (await this.algod.status().do()).lastRound
              : 0),
        );
        for (const id of result.txIDs) {
          this.lastSubmittedTxIds.set(id, confirmedRound);
        }
      }
      if (firstGroup && this.pendingContractName !== null) {
        this.contractName = this.pendingContractName;
        this.pendingContractName = null;
      }
      if (firstGroup && this.pendingContractType) {
        this.contractType = this.pendingContractType;
        this.pendingContractType = null;
      }
      if (schema.offset >= schema.bytes.length) {
        this.publishedSchemas.set(bytesToHex(schema.hash), schema.bytes.length);
        this.pendingSchemaDocument = null;
      }
    }
  }

  /**
   * Push pending contract-descriptor changes (name / type / schemaAppId)
   * to chain in a single group: no state deltas in flight. Each value
   * lives in a global-state slot (zero MBR impact), so funding / reclaim
   * are unnecessary.
   */
  private async _saveContractOnly(): Promise<void> {
    const atc = this.newComposer();
    const pending = [
      this.pendingContractName,
      this.pendingContractType,
      this.pendingSchemaAppId,
      this.pendingSchemaHash,
      this.pendingForeignReads,
      this.pendingSchemaDocument,
    ].some((value) => value !== null);
    if (!pending) return;
    if (this.pendingSchemaDocument) {
      const settledMbr = this.getStorageMBR(this.state);
      const schemaPeak = await this._schemaPublishPeak();
      const requiredMbr = schemaPeak > settledMbr ? schemaPeak : settledMbr;
      const balance = await this.balance();
      if (balance < requiredMbr) {
        atc.addPayment({
          sender: this.deployer!,
          receiver: this.client!.appAddress,
          amount: requiredMbr - balance,
        });
      }
    }
    const n = this._appendContractUpdates(atc);
    if (n === 0) return;
    console.log(`${TAG} 🏷️  Contract-only save: ${n} field update(s)`);
    const result = await atc.execute(this.algod!);
    console.log(`${TAG} ✅ Contract-only group confirmed:`, result.txIDs);
    if (result.txIDs?.length) {
      const confirmedRound = Number(
        result.confirmedRound ??
          (typeof this.algod?.status === "function"
            ? (await this.algod.status().do()).lastRound
            : 0),
      );
      for (const id of result.txIDs) {
        this.lastSubmittedTxIds.set(id, confirmedRound);
      }
    }
    this._commitPendingContract();
    this.touch();
  }

  /**
   * Move any pending contract-descriptor values into the local mirror
   * fields and clear the `pending*` slots. Called after the on-chain
   * push confirms.
   */
  private _commitPendingContract(): void {
    let changed = false;
    if (this.pendingContractName !== null) {
      this.contractName = this.pendingContractName;
      this.pendingContractName = null;
      changed = true;
    }
    if (this.pendingContractType !== null) {
      this.contractType = this.pendingContractType;
      this.pendingContractType = null;
      changed = true;
    }
    if (this.pendingSchemaAppId !== null) {
      this.schemaAppId = this.pendingSchemaAppId;
      this.pendingSchemaAppId = null;
      changed = true;
    }
    if (this.pendingSchemaHash !== null) {
      this.schemaHash = this.pendingSchemaHash;
      this.pendingSchemaHash = null;
      changed = true;
    }
    if (this.pendingForeignReads !== null) {
      this.foreignReads = this.pendingForeignReads;
      this.pendingForeignReads = null;
      changed = true;
    }
    if (this.pendingSchemaDocument) {
      this.publishedSchemas.set(
        bytesToHex(this.pendingSchemaDocument.hash),
        this.pendingSchemaDocument.bytes.length,
      );
      this.pendingSchemaDocument = null;
      changed = true;
    }
    if (changed) this.schemaVersion = (this.schemaVersion + 1) | 0;
  }

  async converge(state: any) {
    const current = await this.assemble();
    const delta = diff(current, state);
    const atc = this.newComposer();
    if (delta.length > 0) {
      for (const [path, value] of delta) {
        const key = path.replace(PREFIX, "");
        if (this.schema?.blob(key)) {
          if (value !== undefined && typeof value !== "string") {
            throw new TypeError(`BlobStorage value at ${key} must be a string`);
          }
          const plan = planBlob(
            key,
            await readBlob(this.algod!, this.client!.appId, key),
            value === undefined ? null : new TextEncoder().encode(value),
          );
          for (const op of plan.ops) this._appendListCall(atc, op);
          continue;
        }
        if (this.schema?.packed(key)) {
          // A record list is several calls planned against the chain.
          const shape = this.schema.packed(key)!;
          const plan = planList(
            key,
            await readListAny(
              this.algod!,
              this.client!.appId,
              key,
              shape.layout,
            ),
            value === undefined
              ? null
              : encodeRecords(this.schema, key, value as unknown[]),
            shape,
          );
          for (const op of plan.ops) this._appendListCall(atc, op);
          continue;
        }
        if (value === undefined) {
          atc.addMethodCall(
            this.client!.params.remove({
              args: { path: key },
              boxes: [boxReference(key)],
              sender: this.deployer!,
            }),
          );
        } else {
          // Route schema-covered paths through `set_bytes` to match
          // `_doSave`. Untyped paths fall through to the legacy `set`
          // ABI with the JSON-stringified value.
          const wire = packWire(value, { schema: this.schema, path: key });
          if (wire.kind === "bytes") {
            atc.addMethodCall(
              this.client!.params.set_bytes({
                args: { path: key, value: wire.bytes },
                boxes: [boxReference(key)],
                sender: this.deployer!,
              }),
            );
          } else {
            atc.addMethodCall(
              this.client!.params.set({
                args: { path: key, value: wire.str },
                boxes: [boxReference(key)],
                sender: this.deployer!,
              }),
            );
          }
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
  async assemble(): Promise<TState> {
    if (!this.algod) {
      throw new TypeError(ALGOD_REQUIRED);
    }
    if (!this.client) {
      throw new TypeError(TYPED_CLIENT_REQUIRED);
    }
    return await fromBoxes<TState>(this.algod, this.client?.appId, {
      schema: this.schema,
    });
  }

  /**
   * Deletes the deployed application from-chain, closing out the app account's
   * remaining balance to the creator (the current `deployer`), and resets local
   * state.
   *
   * The flow is:
   *   1. Enumerate every box on the app and remove them in groups: this
   *      releases the per-box MBR back to the app account.
   *   2. The last group holds the final removals and the `DeleteApplication`
   *      call. The contract's delete handler closes the whole app account
   *      balance to the creator with an inner payment.
   *   3. Local Store fields (`appId`, `client`, deltas, etc.) are reset and
   *      the supplied `state` (typically the user's current local state) is
   *      re-emitted so reactive consumers settle to a clean baseline.
   *
   * A store that has no application sends nothing: only step 3 runs. After
   * the application is deleted, an initialized store is again initialized
   * but not deployed (status `ready`, `appId` of `null`), and the next
   * {@link Store.save} creates a new application.
   *
   * An application whose delete handler does not close out its balance is
   * not supported; there is no fallback.
   */
  async destroy(state: TState) {
    if (this.client && !(this.algod && this.deployer)) {
      // The application is forgotten, not deleted: init has to find it
      // again before a save may create another one.
      this._initialized = false;
    }
    if (this.algod && this.client && this.deployer) {
      try {
        const appId = this.client.appId;
        const names: Uint8Array[] = [];
        let nextToken: string | undefined;
        let round: bigint | number | undefined;
        do {
          let request = this.algod.getApplicationBoxes(appId).limit(1000);
          if (nextToken !== undefined) request = request.next(nextToken);
          if (round !== undefined) request = request.round(round);
          const page = await request.do();
          round ??= page.round;
          names.push(...page.boxes.map((box) => box.name));
          nextToken = page.nextToken;
        } while (nextToken !== undefined);
        console.log(`${TAG} 🧹 Removing ${names.length} box(es) before delete`);

        // One call for each box of a field, and the drop calls of each
        // record list.
        const removals: Array<(composer: TransactionComposer) => void> = [];
        for (const name of names) {
          const found = classifyBoxName(name);
          if (found.kind === "field") {
            removals.push((composer) =>
              composer.addMethodCall(
                this.client!.params.remove({
                  args: { path: found.path },
                  boxes: [{ appIndex: 0, name }],
                  sender: this.deployer!,
                }),
              ),
            );
          } else if (found.kind === "list-meta") {
            const list = await readList(
              this.algod,
              appId,
              found.path,
              found.layout,
            );
            if (!list) continue;
            const plan = planList(found.path, list, null, listShape(list));
            for (const op of plan.ops) {
              removals.push((composer) => this._appendListCall(composer, op));
            }
          } else if (found.kind === "blob-meta") {
            const current = await readBlob(this.algod, appId, found.path);
            if (!current) continue;
            const plan = planBlob(found.path, current, null);
            for (const op of plan.ops) {
              removals.push((composer) => this._appendListCall(composer, op));
            }
          } else if (found.kind === "version") {
            removals.push((composer) =>
              composer.addMethodCall(
                this.client!.params.remove_version({
                  args: { tag: found.tag },
                  boxes: [{ appIndex: 0, name }],
                  sender: this.deployer!,
                }),
              ),
            );
          } else if (found.kind === "schema") {
            removals.push((composer) =>
              composer.addMethodCall(
                this.client!.params.remove_schema({
                  args: { hash: found.hash },
                  boxes: [{ appIndex: 0, name }],
                  sender: this.deployer!,
                }),
              ),
            );
          } else if (found.kind === "unknown") {
            throw new Error(
              `Unexpected StoreKit box name: ${new TextDecoder().decode(name)}`,
            );
          }
        }

        // Keep the delete in the same group as the final removals so its
        // close-out sees the post-removal balance.
        const GROUP_SIZE = MAX_GROUP_SIZE;
        const finalCount = Math.min(GROUP_SIZE - 1, removals.length);
        const spill = removals.slice(0, removals.length - finalCount);
        const final = removals.slice(removals.length - finalCount);

        for (let i = 0; i < spill.length; i += GROUP_SIZE) {
          const chunk = spill.slice(i, i + GROUP_SIZE);
          const removeGroup = this.newComposer();
          for (const add of chunk) add(removeGroup);
          const removed = await removeGroup.execute(this.algod);
          console.log(
            `${TAG} ✅ Removal calls ${i + 1}-${i + chunk.length}/${spill.length} (spill)`,
            removed.txIDs,
          );
        }

        const group = this.newComposer();
        for (const add of final) add(group);
        console.log(
          `${TAG} 🗑️ Deleting App ${appId} (close_remainder_to=${this.deployer.address.toString()})`,
        );
        group.addAppDelete({
          appID: appId,
          sender: this.deployer,
          feePercent: 1,
        });
        const result = await group.execute(this.algod);
        console.log(
          `${TAG} ✅ Application deleted atomically. Transaction IDs:`,
          result.txIDs,
        );
      } catch (err) {
        console.warn(`${TAG} ⚠️ destroy() chain teardown failed:`, err);
        throw err;
      }
    }
    this.appId = null;
    this.client = null;
    this._adaptersWaiting = false;
    this.clearDeltas();
    this.remoteBaseline.clear();
    this.conflicts.clear();
    this.status = this._initialized ? "ready" : "unknown";
    this.lastError = null;
    // Nothing is on chain any more, so no path of `state` is a change of
    // it: the first save of the store writes the whole state anyway.
    this._suppressDelta = true;
    try {
      this.setState(() => ({ ...state }));
    } finally {
      this._suppressDelta = false;
    }
    // A state that is the one it was publishes nothing, and `meta` must
    // still say that the application is gone.
    this.touch();
  }
}
