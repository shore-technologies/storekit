/**
 * Time travel for StoreKit stores: a store's state at any past round.
 *
 * Two sources, same result:
 *
 *  - **Replay** ({@link fetchStoreHistory} + {@link replay}): a store's boxes
 *    only change through its own ABI calls (`set`, `set_bytes`, `concat`,
 *    `remove` and the `list_*` calls, all creator-only) and its deletion, and every confirmed call
 *    succeeded, so folding the app's calls from an indexer in chain order
 *    rebuilds the exact boxes at every round. Works with any indexer.
 *  - **Time travel algod** ({@link fetchBoxesAtRound}, {@link fetchBoxVersions},
 *    {@link fetchBoxChanges}): a go-algorand node with `EnableTimeTravel` answers
 *    `/v2/applications/{id}/boxes?round=R` for any R, lists a box's versions and
 *    (newer builds) every round's box changes of an app. A stock node only
 *    answers recent rounds.
 *
 * Events ({@link decodeStoreEvent}, {@link verifyMutation}): every write of a
 * store also logs an ARC-28 event with the path, the length of the box and
 * the SHA-256 of the bytes written. Replay does not need them; they let a
 * listener follow a store without the Crate ABI, and let a reader check a
 * replayed write against what the contract logged.
 *
 * Record lists and blobs ({@link replayLists}, {@link fetchListsAtRound}):
 * every list layout and every blob is one list engine in the contract, so
 * all of them are replayed from the `list_*` calls with the model of that
 * engine in `@store-kit/objects`, or fetched at a round.
 *
 * Detection ({@link inspectStoreApp}): a store declares itself with the
 * `protocol` global (`storekit/1`); older stores are inferred from the ABI
 * selectors in their approval program.
 *
 * @module store-kit/history
 *
 * @example
 * ```typescript
 * import { fetchStoreHistory, replay, stateFromBoxes } from "@store-kit/history";
 *
 * const history = await fetchStoreHistory(algorand.client.indexer, appId);
 * const boxes = replay(history, { round: 1234n });
 * const state = stateFromBoxes(boxes);
 * ```
 */
import algosdk from "algosdk";
import { sha256 } from "js-sha256";
import {
  BLOB_PREFIX,
  LIST_PREFIX,
  PREFIX,
  applyEngineOp,
  assemble,
  classifyBoxName,
  cloneEngineList,
  decodeBoxValue,
  decodeRecords,
  engineItems,
  listRecords,
  readEngineList,
  setIn,
  toSegments,
} from "@store-kit/objects";
import type { EngineCall, EngineList } from "@store-kit/objects";
import type { CompiledSchema } from "@store-kit/objects/schema";

/** Value of the `protocol` global state key of a StoreKit store. */
export const STOREKIT_PROTOCOL = "storekit/1";
/** Global state key holding the protocol declaration. */
export const PROTOCOL_KEY = "protocol";
/** Box name prefix of every store path. */
export const BOX_PREFIX = PREFIX;

/** The Crate contract's ABI methods, by name. */
export const STORE_METHODS = {
  set: "set(string,string)void",
  set_bytes: "set_bytes(string,byte[])void",
  concat: "concat(string,string)void",
  remove: "remove(string)void",
  get: "get(string)string",
  get_bytes: "get_bytes(string)byte[]",
  set_schema: "set_schema(byte[32],byte[])void",
  append_schema: "append_schema(byte[32],byte[])void",
  remove_schema: "remove_schema(byte[32])void",
  set_foreign_reads: "set_foreign_reads(bool)void",
  set_version: "set_version(string,byte[])void",
  get_version: "get_version(string)byte[]",
  remove_version: "remove_version(string)void",
  set_contract_name: "set_contract_name(byte[])void",
  set_contract_type: "set_contract_type(byte[])void",
  set_schema_app_id: "set_schema_app_id(uint64)void",
  set_schema_hash: "set_schema_hash(byte[])void",
  reclaim: "reclaim(uint64)void",
  list_create: "list_create(string,uint64,uint64,string)void",
  list_insert: "list_insert(string,uint64,bool,uint64,byte[],byte[])void",
  list_remove: "list_remove(string,uint64,uint64,uint64,byte[])void",
  list_set: "list_set(string,uint64,uint64,byte[])void",
  list_move: "list_move(string,uint64,uint64,uint64,uint64,bool,uint64)void",
  list_drop: "list_drop(string,uint64)uint64",
} as const;
export type StoreMethod = keyof typeof STORE_METHODS;

const hex = (b: Uint8Array) =>
  Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

/** 4-byte selector (hex) of each method. */
export const STORE_SELECTORS: Record<StoreMethod, string> = Object.fromEntries(
  Object.entries(STORE_METHODS).map(([name, sig]) => [
    name,
    hex(algosdk.ABIMethod.fromSignature(sig).getSelector()),
  ]),
) as Record<StoreMethod, string>;

const BY_SELECTOR = new Map<string, StoreMethod>(
  Object.entries(STORE_SELECTORS).map(([name, sel]) => [
    sel,
    name as StoreMethod,
  ]),
);

/** The ARC-28 events that the Crate contract logs, by name. */
export const STORE_EVENTS = {
  Written: "Written(string,uint64,byte[32])",
  Removed: "Removed(string)",
} as const;
export type StoreEventName = keyof typeof STORE_EVENTS;

/**
 * 4-byte prefix (hex) of each event: the first four bytes of the SHA-512/256
 * of its signature (ARC-28).
 */
export const STORE_EVENT_SELECTORS: Record<StoreEventName, string> = {
  Written: "19166b93",
  Removed: "4cc85896",
};

const WRITTEN_TYPE = algosdk.ABIType.from("(string,uint64,byte[32])");
const REMOVED_TYPE = algosdk.ABIType.from("(string)");

/** One event that a store logged. */
export type StoreEvent =
  | {
      name: "Written";
      path: string;
      /** Length of the box after the call. */
      length: bigint;
      /** SHA-256 of the bytes that the call wrote. */
      digest: Uint8Array;
    }
  | { name: "Removed"; path: string };

/**
 * Decode one log of an app call as a store event. Returns `null` for a log
 * that is not a store event or is malformed.
 */
export function decodeStoreEvent(log: Uint8Array): StoreEvent | null {
  if (log.length < 4) return null;
  const selector = hex(log.subarray(0, 4));
  // A copy: algosdk decodes a view from the start of its buffer.
  const body = log.slice(4);
  try {
    if (selector === STORE_EVENT_SELECTORS.Written) {
      const [path, length, digest] = WRITTEN_TYPE.decode(
        body,
      ) as algosdk.ABIValue[];
      return {
        name: "Written",
        path: path as string,
        length: BigInt(length as bigint),
        digest: Uint8Array.from(digest as number[]),
      };
    }
    if (selector === STORE_EVENT_SELECTORS.Removed) {
      const [path] = REMOVED_TYPE.decode(body) as algosdk.ABIValue[];
      return { name: "Removed", path: path as string };
    }
  } catch {
    return null;
  }
  return null;
}

/** What one app call did to a store. */
export type StoreOp =
  | { kind: "create" }
  | { kind: "delete" }
  | {
      kind: "set";
      path: string;
      value: Uint8Array;
      encoding: "string" | "bytes";
    }
  | { kind: "concat"; path: string; value: Uint8Array }
  | { kind: "remove"; path: string }
  | { kind: "meta"; field: "contract_name" | "contract_type"; value: string }
  | { kind: "meta"; field: "schema_app_id"; value: bigint }
  | { kind: "meta"; field: "schema_hash"; value: Uint8Array }
  | { kind: "meta"; field: "foreign_reads"; value: boolean }
  | { kind: "version"; tag: string; hash: Uint8Array | null }
  | {
      kind: "schema";
      hash: Uint8Array;
      document: Uint8Array | null;
      append?: boolean;
    }
  | { kind: "reclaim"; amount: bigint }
  | {
      /** A call of the list engine: a record list or a blob. */
      kind: "list";
      /** Box-name stem of the list: its prefix and its path. */
      stem: string;
      call: EngineCall;
    };

/** A store operation and where it happened on chain. */
export interface StoreMutation {
  round: bigint;
  /** Offset of the top-level transaction in its block. */
  offset: number;
  /** Position within the top-level transaction (0 = itself, then its inner calls depth-first). */
  seq: number;
  /** Top-level transaction id; inner calls add `/inner/<n>`. */
  txId: string;
  /** Group id (base64), if grouped. */
  group?: string;
  /** Block timestamp (seconds). */
  timestamp?: number;
  sender: string;
  op: StoreOp;
  /** The store events in the logs of the call, when the source has logs. */
  events?: StoreEvent[];
}

const sameBytes = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Check an operation decoded from call arguments against the events that the
 * same call logged (default: the events of the mutation).
 *
 * - `set`: one `Written` with the path, the length of the value and its
 *   SHA-256.
 * - `concat`: one `Written` with the path and the SHA-256 of the appended
 *   bytes; the length is that of the whole box, so at least the appended
 *   length.
 * - `remove`: one `Removed` with the path, or no event when there was no box.
 * - anything else: no event.
 */
export function verifyMutation(
  mutation: StoreMutation,
  events: StoreEvent[] = mutation.events ?? [],
): boolean {
  const { op } = mutation;
  const digestOf = (value: Uint8Array) =>
    new Uint8Array(sha256.arrayBuffer(value));
  switch (op.kind) {
    case "set":
    case "concat": {
      if (events.length !== 1) return false;
      const [event] = events;
      if (event.name !== "Written" || event.path !== op.path) return false;
      const length = BigInt(op.value.length);
      if (op.kind === "set" ? event.length !== length : event.length < length)
        return false;
      return sameBytes(event.digest, digestOf(op.value));
    }
    case "remove":
      if (events.length === 0) return true;
      return (
        events.length === 1 &&
        events[0].name === "Removed" &&
        events[0].path === op.path
      );
    default:
      return events.length === 0;
  }
}

/** Changes the box contents. */
export const isWrite = (op: StoreOp) =>
  op.kind === "set" ||
  op.kind === "concat" ||
  op.kind === "remove" ||
  op.kind === "delete" ||
  op.kind === "create" ||
  op.kind === "list" ||
  op.kind === "schema";

// --- ABI argument decoding ------------------------------------------------------------

function dynBytes(arg: Uint8Array | undefined): Uint8Array {
  if (!arg || arg.length < 2)
    throw new Error("malformed ABI string/byte[] argument");
  const len = (arg[0] << 8) | arg[1];
  if (arg.length < 2 + len)
    throw new Error("truncated ABI string/byte[] argument");
  return arg.slice(2, 2 + len);
}

function uint64(arg: Uint8Array | undefined): bigint {
  if (!arg || arg.length !== 8)
    throw new Error("malformed ABI uint64 argument");
  return arg.reduce((n, b) => (n << 8n) | BigInt(b), 0n);
}

function bool(arg: Uint8Array | undefined): boolean {
  if (!arg || arg.length !== 1) throw new Error("malformed ABI bool argument");
  return (arg[0] & 0x80) !== 0;
}

const utf8 = (b: Uint8Array) => new TextDecoder().decode(b);

const listCall = (args: Uint8Array[], call: EngineCall): StoreOp => ({
  kind: "list",
  stem: utf8(dynBytes(args[1])),
  call,
});

/**
 * Decode one call to a store from its application args and on-completion.
 * Returns `null` for calls that neither write nor matter to the history
 * (`get`, unknown selectors, bare NoOp). Creation is detected by the caller
 * (`createdApplicationIndex`), since the create call is bare.
 *
 * @param onCompletion indexer form (`noop`, `delete`, ...) or the algosdk enum name.
 */
export function decodeStoreCall(
  args: Uint8Array[] | undefined,
  onCompletion?: string,
): StoreOp | null {
  if (onCompletion && /^delete/i.test(onCompletion)) return { kind: "delete" };
  const selector = args?.[0];
  if (!args || !selector || selector.length !== 4) return null;
  const method = BY_SELECTOR.get(hex(selector));
  switch (method) {
    case "set":
      return {
        kind: "set",
        path: utf8(dynBytes(args[1])),
        value: dynBytes(args[2]),
        encoding: "string",
      };
    case "set_bytes":
      return {
        kind: "set",
        path: utf8(dynBytes(args[1])),
        value: dynBytes(args[2]),
        encoding: "bytes",
      };
    case "set_schema":
      return {
        kind: "schema",
        hash: args[1]!,
        document: dynBytes(args[2]),
      };
    case "append_schema":
      return {
        kind: "schema",
        hash: args[1]!,
        document: dynBytes(args[2]),
        append: true,
      };
    case "remove_schema":
      return { kind: "schema", hash: args[1]!, document: null };
    case "concat":
      return {
        kind: "concat",
        path: utf8(dynBytes(args[1])),
        value: dynBytes(args[2]),
      };
    case "remove":
      return { kind: "remove", path: utf8(dynBytes(args[1])) };
    case "set_contract_name":
      return {
        kind: "meta",
        field: "contract_name",
        value: utf8(dynBytes(args[1])),
      };
    case "set_contract_type":
      return {
        kind: "meta",
        field: "contract_type",
        value: utf8(dynBytes(args[1])),
      };
    case "set_schema_app_id":
      return { kind: "meta", field: "schema_app_id", value: uint64(args[1]) };
    case "set_schema_hash":
      return { kind: "meta", field: "schema_hash", value: dynBytes(args[1]) };
    case "set_foreign_reads":
      return {
        kind: "meta",
        field: "foreign_reads",
        value: bool(args[1]),
      };
    case "set_version":
      return {
        kind: "version",
        tag: utf8(dynBytes(args[1])),
        hash: dynBytes(args[2]),
      };
    case "remove_version":
      return {
        kind: "version",
        tag: utf8(dynBytes(args[1])),
        hash: null,
      };
    case "reclaim":
      return { kind: "reclaim", amount: uint64(args[1]) };
    case "list_create":
      return listCall(args, {
        kind: "create",
        itemSize: Number(uint64(args[2])),
        recordSize: Number(uint64(args[3])),
        recordType: utf8(dynBytes(args[4])),
      });
    case "list_insert":
      return listCall(args, {
        kind: "insert",
        page: Number(uint64(args[2])),
        fresh: bool(args[3]),
        offset: Number(uint64(args[4])),
        items: dynBytes(args[5]),
        records: dynBytes(args[6]),
      });
    case "list_remove":
      return listCall(args, {
        kind: "remove",
        page: Number(uint64(args[2])),
        offset: Number(uint64(args[3])),
        n: Number(uint64(args[4])),
        ids: dynBytes(args[5]),
      });
    case "list_set":
      return listCall(args, {
        kind: "set",
        page: Number(uint64(args[2])),
        at: Number(uint64(args[3])),
        data: dynBytes(args[4]),
      });
    case "list_move":
      return listCall(args, {
        kind: "move",
        fromPage: Number(uint64(args[2])),
        fromOffset: Number(uint64(args[3])),
        n: Number(uint64(args[4])),
        toPage: Number(uint64(args[5])),
        toFresh: bool(args[6]),
        toOffset: Number(uint64(args[7])),
      });
    case "list_drop":
      return listCall(args, {
        kind: "drop",
        maxBoxes: Number(uint64(args[2])),
      });
    default:
      return null;
  }
}

// --- Indexer history ---------------------------------------------------------------------

/** The fields of an indexer transaction (algosdk v3 `indexerModels.Transaction`) this module reads. */
export interface IndexerTxnLike {
  id?: string;
  sender: string | { toString(): string };
  confirmedRound?: bigint | number;
  intraRoundOffset?: number;
  roundTime?: number;
  group?: Uint8Array;
  createdApplicationIndex?: bigint | number;
  applicationTransaction?: {
    applicationId: bigint | number;
    applicationArgs?: Uint8Array[];
    onCompletion?: string;
  };
  /** Logs of the app call. */
  logs?: Uint8Array[];
  innerTxns?: IndexerTxnLike[];
}

/** The algosdk v3 indexer request chain used by {@link fetchStoreHistory} (`Indexer` satisfies it). */
export interface IndexerLike {
  searchForTransactions(): {
    applicationID(id: bigint): any;
  };
}

interface SearchRequest {
  minRound(r: bigint): SearchRequest;
  maxRound(r: bigint): SearchRequest;
  limit(n: number): SearchRequest;
  nextToken(t: string): SearchRequest;
  do(): Promise<{ transactions: IndexerTxnLike[]; nextToken?: string }>;
}

const b64 = (b: Uint8Array) => {
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
};

/**
 * The store operations of one indexer transaction and its inner calls,
 * restricted to `appId`.
 */
export function storeMutationsOf(
  txn: IndexerTxnLike,
  appId: bigint,
): StoreMutation[] {
  const out: StoreMutation[] = [];
  const round = BigInt(txn.confirmedRound ?? 0);
  const offset = txn.intraRoundOffset ?? 0;
  const rootId = txn.id ?? "";
  let seq = 0;
  let inner = 0;
  const visit = (t: IndexerTxnLike, id: string) => {
    const at = seq++;
    const app = t.applicationTransaction;
    const base = {
      round,
      offset,
      seq: at,
      txId: id,
      group: txn.group && txn.group.length ? b64(txn.group) : undefined,
      timestamp: txn.roundTime,
      sender: t.sender.toString(),
    };
    if (
      t.createdApplicationIndex !== undefined &&
      BigInt(t.createdApplicationIndex) === appId
    ) {
      out.push({ ...base, op: { kind: "create" } });
    } else if (app && BigInt(app.applicationId) === appId) {
      const op = decodeStoreCall(app.applicationArgs, app.onCompletion);
      if (op) {
        const events = t.logs?.flatMap((log) => decodeStoreEvent(log) ?? []);
        out.push(events ? { ...base, op, events } : { ...base, op });
      }
    }
    for (const child of t.innerTxns ?? [])
      visit(child, `${rootId}/inner/${++inner}`);
  };
  visit(txn, rootId);
  return out;
}

export interface FetchHistoryOptions {
  minRound?: bigint;
  maxRound?: bigint;
  /** Indexer page size (default 1000). */
  pageSize?: number;
  /** Called after every page with the mutations so far. */
  onPage?: (mutations: StoreMutation[]) => void;
  signal?: AbortSignal;
}

/** Chain order: round, offset in the block, then position in the txn tree. */
export function compareMutations(a: StoreMutation, b: StoreMutation): number {
  if (a.round !== b.round) return a.round < b.round ? -1 : 1;
  if (a.offset !== b.offset) return a.offset - b.offset;
  return a.seq - b.seq;
}

/**
 * Every store operation of `appId` known to the indexer, in chain order:
 * the app's creation, writes, removals, metadata updates and deletion.
 */
export async function fetchStoreHistory(
  indexer: IndexerLike,
  appId: bigint,
  opts: FetchHistoryOptions = {},
): Promise<StoreMutation[]> {
  const mutations: StoreMutation[] = [];
  let next: string | undefined;
  do {
    opts.signal?.throwIfAborted();
    let req = indexer
      .searchForTransactions()
      .applicationID(appId) as SearchRequest;
    if (opts.minRound !== undefined) req = req.minRound(opts.minRound);
    if (opts.maxRound !== undefined) req = req.maxRound(opts.maxRound);
    req = req.limit(opts.pageSize ?? 1000);
    if (next) req = req.nextToken(next);
    const page = await req.do();
    for (const txn of page.transactions)
      mutations.push(...storeMutationsOf(txn, appId));
    next = page.transactions.length > 0 ? page.nextToken : undefined;
    mutations.sort(compareMutations);
    opts.onPage?.(mutations);
  } while (next);
  return mutations;
}

// --- Replay --------------------------------------------------------------------------------

/** Raw box values by store path (box name without the prefix). */
export type StoreBoxes = Map<string, Uint8Array>;

export interface StoreMeta {
  exists: boolean;
  createdRound?: bigint;
  deletedRound?: bigint;
  contractName?: string;
  contractType?: string;
  schemaAppId?: bigint;
  /** The ARC-4 layout hash of the schema, empty when none is bound. */
  schemaHash?: Uint8Array;
  foreignReads?: boolean;
  versions?: Record<string, Uint8Array>;
  /** Content-addressed schema documents, keyed by layout-hash hex. */
  schemas?: Record<string, Uint8Array>;
}

export interface ReplayUntil {
  /** Apply every mutation confirmed at or before this round. */
  round?: bigint;
  /** Apply only the first `count` mutations (stepping through a history). */
  count?: number;
}

function selectMutations(
  mutations: StoreMutation[],
  until: ReplayUntil,
): StoreMutation[] {
  let list =
    until.count !== undefined ? mutations.slice(0, until.count) : mutations;
  if (until.round !== undefined)
    list = list.filter((m) => m.round <= until.round!);
  return list;
}

/** Apply one operation to boxes (in place). */
export function applyOp(boxes: StoreBoxes, op: StoreOp): void {
  switch (op.kind) {
    case "create":
    case "delete":
      boxes.clear();
      break;
    case "set":
      boxes.set(op.path, op.value);
      break;
    case "concat": {
      const prev = boxes.get(op.path) ?? new Uint8Array();
      const joined = new Uint8Array(prev.length + op.value.length);
      joined.set(prev);
      joined.set(op.value, prev.length);
      boxes.set(op.path, joined);
      break;
    }
    case "remove":
      boxes.delete(op.path);
      break;
  }
}

/** The store's boxes after the selected prefix of its history. */
export function replay(
  mutations: StoreMutation[],
  until: ReplayUntil = {},
): StoreBoxes {
  const boxes: StoreBoxes = new Map();
  for (const m of selectMutations(mutations, until)) applyOp(boxes, m.op);
  return boxes;
}

// --- Record lists ----------------------------------------------------------------------------

/**
 * The lists of a store by the stem of their box names: the prefix of the
 * layout and the path, as in `s_bear.sightings` or `b_bear.story`. A list
 * is held as the contract holds it, pages and slots, so its boxes and its
 * deposit can be worked out as well as its records.
 */
export type StoreLists = Map<string, EngineList>;

/**
 * Apply one operation to the lists (in place), the way the contract does.
 * An operation that the contract would have refused is ignored; a confirmed
 * call was not refused.
 */
export function applyListOp(lists: StoreLists, op: StoreOp): void {
  if (op.kind === "create" || op.kind === "delete") {
    lists.clear();
    return;
  }
  if (op.kind !== "list") return;
  const current = lists.get(op.stem);
  let after: EngineList | null;
  try {
    // On a copy: a refused call may have changed part of the list.
    after = applyEngineOp(
      current ? cloneEngineList(current) : null,
      op.stem,
      op.call,
    ).list;
  } catch {
    return;
  }
  if (after) lists.set(op.stem, after);
  else lists.delete(op.stem);
}

/** The store's record lists after the selected prefix of its history. */
export function replayLists(
  mutations: StoreMutation[],
  until: ReplayUntil = {},
): StoreLists {
  const lists: StoreLists = new Map();
  for (const m of selectMutations(mutations, until)) applyListOp(lists, m.op);
  return lists;
}

/** The store's global metadata after the selected prefix of its history. */
export function replayMeta(
  mutations: StoreMutation[],
  until: ReplayUntil = {},
): StoreMeta {
  const meta: StoreMeta = { exists: false };
  for (const { op, round } of selectMutations(mutations, until)) {
    if (op.kind === "create") {
      Object.assign(meta, {
        exists: true,
        createdRound: round,
        deletedRound: undefined,
        contractName: "",
        contractType: "object",
        schemaAppId: 0n,
        schemaHash: new Uint8Array(),
        foreignReads: false,
        versions: {},
        schemas: {},
      });
    } else if (op.kind === "delete") {
      Object.assign(meta, { exists: false, deletedRound: round });
    } else if (op.kind === "meta") {
      if (op.field === "schema_app_id") meta.schemaAppId = op.value;
      else if (op.field === "schema_hash") meta.schemaHash = op.value;
      else if (op.field === "foreign_reads") meta.foreignReads = op.value;
      else if (op.field === "contract_name") meta.contractName = op.value;
      else meta.contractType = op.value;
    } else if (op.kind === "version") {
      meta.versions ??= {};
      if (op.hash) meta.versions[op.tag] = op.hash;
      else delete meta.versions[op.tag];
    } else if (op.kind === "schema") {
      meta.schemas ??= {};
      const key = hex(op.hash);
      if (op.document === null) {
        delete meta.schemas[key];
      } else if (op.append) {
        const previous = meta.schemas[key] ?? new Uint8Array();
        const joined = new Uint8Array(previous.length + op.document.length);
        joined.set(previous);
        joined.set(op.document, previous.length);
        meta.schemas[key] = joined;
      } else {
        meta.schemas[key] = op.document;
      }
    }
  }
  return meta;
}

/** Decoded values by store path, like `fromBoxesRaw`. */
export function decodeBoxes(
  boxes: StoreBoxes,
  opts: { schema?: CompiledSchema | null } = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const path of [...boxes.keys()].sort())
    out[path] = decodeBoxValue(path, boxes.get(path)!, opts);
  return out;
}

/** The store's object, like `fromBoxes`. */
export function stateFromBoxes<T = Record<string, unknown>>(
  boxes: StoreBoxes,
  opts: { schema?: CompiledSchema | null; lists?: StoreLists } = {},
): T {
  const state = fieldsFromBoxes<T>(boxes, opts);
  const schema = opts.schema;
  if (!schema || !opts.lists) return state;
  // A record list is an array of the state, and a blob a string, when the
  // schema knows its path. A list that is being dropped is not read, and a
  // list in the layout of the schema goes before one in another layout.
  const found = new Map<string, unknown>();
  for (const [stem, list] of opts.lists) {
    if (list.dropping) continue;
    const name = classifyBoxName(`${stem}.meta`);
    if (name.kind === "blob-meta" && schema.blob(name.path)) {
      found.set(name.path, new TextDecoder().decode(engineItems(list)));
    } else if (name.kind === "list-meta") {
      const shape = schema.packed(name.path);
      if (!shape) continue;
      if (found.has(name.path) && shape.layout !== name.layout) continue;
      const records = listRecords({ layout: name.layout, list });
      if (records.some((record) => record.length !== shape.recordSize)) {
        continue;
      }
      found.set(
        name.path,
        decodeRecords(schema, name.path, joinBytes(records)),
      );
    }
  }
  for (const [path, value] of found) {
    setIn(state as object, toSegments(path), value);
  }
  return state;
}

function joinBytes(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

function fieldsFromBoxes<T>(
  boxes: StoreBoxes,
  opts: { schema?: CompiledSchema | null },
): T {
  const kvs: Array<[string, string | Uint8Array]> = [...boxes.entries()].map(
    ([path, raw]) => [
      `${PREFIX}${path}`,
      opts.schema?.covers(path) ? raw : new TextDecoder().decode(raw),
    ],
  );
  return assemble<T>(kvs, { schema: opts.schema });
}

export interface BoxChange {
  path: string;
  kind: "added" | "changed" | "removed";
  before?: Uint8Array;
  after?: Uint8Array;
}

/** Paths whose boxes differ between two snapshots, sorted by path. */
export function diffBoxes(before: StoreBoxes, after: StoreBoxes): BoxChange[] {
  const paths = new Set([...before.keys(), ...after.keys()]);
  const out: BoxChange[] = [];
  for (const path of [...paths].sort()) {
    const a = before.get(path);
    const b = after.get(path);
    if (a && !b) out.push({ path, kind: "removed", before: a });
    else if (!a && b) out.push({ path, kind: "added", after: b });
    else if (a && b && !sameBytes(a, b))
      out.push({ path, kind: "changed", before: a, after: b });
  }
  return out;
}

/** Rounds at which the store's boxes or metadata changed (ascending, distinct). */
export function changeRounds(mutations: StoreMutation[]): bigint[] {
  const rounds: bigint[] = [];
  for (const m of mutations)
    if (rounds[rounds.length - 1] !== m.round) rounds.push(m.round);
  return rounds;
}

// --- Detection -----------------------------------------------------------------------------

/** A global state entry as algod / indexer models (algosdk v3) give it. */
export interface TealKeyValueLike {
  key: Uint8Array | string;
  value: { type: number; bytes?: Uint8Array | string; uint?: bigint | number };
}

export interface StoreAppInfo {
  /** Whether this app is (most likely) a StoreKit store. */
  isStore: boolean;
  /** How: the `protocol` global declares it, or its approval program has the store's ABI selectors. */
  via: "protocol" | "abi" | null;
  /** The declared protocol (`storekit/1`), if any. */
  protocol: string | null;
  /** Store ABI methods whose selectors appear in the approval program. */
  methods: StoreMethod[];
  contractName?: string;
  contractType?: string;
  schemaAppId?: bigint;
  /** The ARC-4 layout hash of the schema, when the store binds one. */
  schemaHash?: Uint8Array;
}

const toBytes = (v: Uint8Array | string) =>
  typeof v === "string" ? Uint8Array.from(atob(v), (c) => c.charCodeAt(0)) : v;

function contains(haystack: Uint8Array, needle: Uint8Array): boolean {
  outer: for (let i = 0; i + needle.length <= haystack.length; i++) {
    for (let j = 0; j < needle.length; j++)
      if (haystack[i + j] !== needle[j]) continue outer;
    return true;
  }
  return false;
}

const unhex = (h: string) =>
  Uint8Array.from(h.match(/../g)!, (x) => parseInt(x, 16));

/** Methods a program must route to be inferred as a store from its ABI alone. */
const REQUIRED_METHODS: StoreMethod[] = ["set", "get", "remove"];

/**
 * Whether an app is a StoreKit store, and its metadata: from the `protocol`
 * global (string keys may be base64, as the indexer's JSON gives them), else
 * from the store ABI selectors in its approval program.
 */
export function inspectStoreApp(app: {
  approvalProgram?: Uint8Array | string;
  globalState?: TealKeyValueLike[];
}): StoreAppInfo {
  const globals = new Map<string, TealKeyValueLike["value"]>();
  for (const kv of app.globalState ?? [])
    globals.set(utf8(toBytes(kv.key)), kv.value);
  const bytesOf = (k: string) => {
    const v = globals.get(k);
    return v?.type === 1 && v.bytes !== undefined
      ? utf8(toBytes(v.bytes))
      : undefined;
  };
  const uintOf = (k: string) => {
    const v = globals.get(k);
    return v?.type === 2 ? BigInt(v.uint ?? 0) : undefined;
  };
  const rawOf = (k: string) => {
    const v = globals.get(k);
    return v?.type === 1 && v.bytes !== undefined
      ? toBytes(v.bytes)
      : undefined;
  };

  const program = app.approvalProgram
    ? toBytes(app.approvalProgram)
    : new Uint8Array();
  const methods = (Object.keys(STORE_SELECTORS) as StoreMethod[]).filter((m) =>
    contains(program, unhex(STORE_SELECTORS[m])),
  );
  const protocol = bytesOf(PROTOCOL_KEY) ?? null;
  const declared = protocol !== null && protocol.startsWith("storekit/");
  const inferred = REQUIRED_METHODS.every((m) => methods.includes(m));
  return {
    isStore: declared || inferred,
    via: declared ? "protocol" : inferred ? "abi" : null,
    protocol,
    methods,
    contractName: bytesOf("contract_name"),
    contractType: bytesOf("contract_type"),
    schemaAppId: uintOf("schema_app_id"),
    schemaHash: rawOf("schema_hash"),
  };
}

// --- Time travel algod ---------------------------------------------------------------------

/** An algod REST endpoint: a time travel node (any round) or a stock one (recent rounds only). */
export interface AlgodEndpoint {
  /** e.g. `https://explorer.example/tt/fnet-v1` or `http://localhost:4001`. */
  baseUrl: string;
  token?: string;
  fetch?: typeof fetch;
}

async function getJson(
  ep: AlgodEndpoint,
  path: string,
  signal?: AbortSignal,
): Promise<any> {
  const f = ep.fetch ?? fetch;
  const res = await f(`${ep.baseUrl.replace(/\/+$/, "")}${path}`, {
    headers: ep.token ? { "X-Algo-API-Token": ep.token } : {},
    signal,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw Object.assign(
      new Error(`algod ${res.status} ${path}: ${body.slice(0, 200)}`),
      { status: res.status },
    );
  }
  return res.json();
}

/**
 * The store's boxes at the end of `round`, read from algod
 * (`/v2/applications/{id}/boxes?round=R&include=values`). Any round on a
 * time travel node; a stock node rejects rounds it no longer has.
 */
export async function fetchBoxesAtRound(
  ep: AlgodEndpoint,
  appId: bigint,
  round: bigint,
  opts: { signal?: AbortSignal; pageSize?: number } = {},
): Promise<StoreBoxes> {
  const boxes: StoreBoxes = new Map();
  const prefix = `b64:${b64(new TextEncoder().encode(PREFIX))}`;
  let next: string | undefined;
  do {
    const q = new URLSearchParams({
      round: round.toString(),
      include: "values",
      prefix,
      limit: String(opts.pageSize ?? 1000),
    });
    if (next) q.set("next", next);
    const page = await getJson(
      ep,
      `/v2/applications/${appId}/boxes?${q}`,
      opts.signal,
    );
    for (const box of page.boxes ?? []) {
      const name = utf8(toBytes(box.name));
      if (!name.startsWith(PREFIX)) continue;
      boxes.set(name.slice(PREFIX.length), toBytes(box.value ?? ""));
    }
    next = page["next-token"] || undefined;
  } while (next);
  return boxes;
}

/**
 * The store's record lists and blobs at the end of `round`, read from algod
 * like {@link fetchBoxesAtRound}: the boxes whose names start with the
 * prefix of a list layout or of a blob.
 */
export async function fetchListsAtRound(
  ep: AlgodEndpoint,
  appId: bigint,
  round: bigint,
  opts: { signal?: AbortSignal; pageSize?: number } = {},
): Promise<StoreLists> {
  const values = new Map<string, Uint8Array>();
  for (const stemPrefix of [...Object.values(LIST_PREFIX), BLOB_PREFIX]) {
    const prefix = `b64:${b64(new TextEncoder().encode(stemPrefix))}`;
    let next: string | undefined;
    do {
      const q = new URLSearchParams({
        round: round.toString(),
        include: "values",
        prefix,
        limit: String(opts.pageSize ?? 1000),
      });
      if (next) q.set("next", next);
      const page = await getJson(
        ep,
        `/v2/applications/${appId}/boxes?${q}`,
        opts.signal,
      );
      for (const box of page.boxes ?? []) {
        values.set(utf8(toBytes(box.name)), toBytes(box.value ?? ""));
      }
      next = page["next-token"] || undefined;
    } while (next);
  }

  // The boxes of the round, read the way the boxes of the head are.
  const atRound = {
    getApplicationBoxes: () => {
      throw new Error("the boxes of a round are not listed again");
    },
    getApplicationBoxByName: (_appId: bigint, name: Uint8Array) => ({
      do: async () => {
        const value = values.get(utf8(name));
        if (!value)
          throw Object.assign(new Error("box not found"), { status: 404 });
        return { value };
      },
    }),
  };
  const lists: StoreLists = new Map();
  for (const name of values.keys()) {
    const found = classifyBoxName(name);
    if (found.kind !== "list-meta" && found.kind !== "blob-meta") continue;
    const stem = name.slice(0, -".meta".length);
    const list = await readEngineList(atRound, appId, stem);
    if (list) lists.set(stem, list);
  }
  return lists;
}

export interface BoxVersion {
  round: bigint;
  timestamp?: number;
  deleted: boolean;
  value?: Uint8Array;
}

/** Round bounds (inclusive) and order of a version list. */
export interface VersionsQuery {
  minRound?: bigint;
  maxRound?: bigint;
  /** Default `asc` (oldest first). */
  order?: "asc" | "desc";
  signal?: AbortSignal;
}

function versionsParams(
  base: Record<string, string>,
  opts: VersionsQuery,
  limit: number,
): URLSearchParams {
  const q = new URLSearchParams({
    ...base,
    include: "values",
    limit: String(limit),
  });
  if (opts.minRound !== undefined) q.set("min-round", opts.minRound.toString());
  if (opts.maxRound !== undefined) q.set("max-round", opts.maxRound.toString());
  if (opts.order) q.set("order", opts.order);
  return q;
}

/** A store path's versions (time travel node only: `/v2/applications/{id}/box/versions`). */
export async function fetchBoxVersions(
  ep: AlgodEndpoint,
  appId: bigint,
  path: string,
  opts: VersionsQuery & { limit?: number } = {},
): Promise<BoxVersion[]> {
  const out: BoxVersion[] = [];
  const name = `b64:${b64(new TextEncoder().encode(PREFIX + path))}`;
  let next: string | undefined;
  do {
    const q = versionsParams({ name }, opts, opts.limit ?? 1000);
    if (next) q.set("next", next);
    const page = await getJson(
      ep,
      `/v2/applications/${appId}/box/versions?${q}`,
      opts.signal,
    );
    for (const v of page.versions ?? []) {
      out.push({
        round: BigInt(v.round),
        timestamp: v.timestamp,
        deleted: Boolean(v.deleted),
        value: v.value !== undefined ? toBytes(v.value) : undefined,
      });
    }
    next = page["next-token"] || undefined;
  } while (next && (opts.limit === undefined || out.length < opts.limit));
  return out;
}

/** One store path written or deleted in a round. */
export interface StoreBoxWrite {
  path: string;
  deleted: boolean;
  value?: Uint8Array;
}

/** One round's changes to a store's boxes (paths in name order). */
export interface StoreBoxesVersion {
  round: bigint;
  timestamp?: number;
  writes: StoreBoxWrite[];
}

/**
 * Every round that changed the store's boxes, with the new values (time travel node only:
 * `/v2/applications/{id}/boxes/versions`, a newer route than `/box/versions`; an older node
 * answers 404, see {@link isNotServed}). Boxes outside StoreKit's `o_` prefix are left out,
 * and so are rounds that changed only those.
 */
export async function fetchBoxChanges(
  ep: AlgodEndpoint,
  appId: bigint,
  opts: VersionsQuery & {
    pageSize?: number;
    onPage?: (versions: StoreBoxesVersion[]) => void;
  } = {},
): Promise<StoreBoxesVersion[]> {
  const out: StoreBoxesVersion[] = [];
  let next: string | undefined;
  do {
    const q = versionsParams({}, opts, opts.pageSize ?? 1000);
    if (next) q.set("next", next);
    const page = await getJson(
      ep,
      `/v2/applications/${appId}/boxes/versions?${q}`,
      opts.signal,
    );
    for (const v of page.versions ?? []) {
      const writes: StoreBoxWrite[] = [];
      for (const box of v.boxes ?? []) {
        const name = utf8(toBytes(box.name));
        if (!name.startsWith(PREFIX)) continue;
        writes.push({
          path: name.slice(PREFIX.length),
          deleted: Boolean(box.deleted),
          value: box.value !== undefined ? toBytes(box.value) : undefined,
        });
      }
      if (writes.length)
        out.push({ round: BigInt(v.round), timestamp: v.timestamp, writes });
    }
    opts.onPage?.(out);
    next = page["next-token"] || undefined;
  } while (next);
  return out;
}

/**
 * The boxes after the box changes (oldest first) up to and including `round` (default: all) -
 * the time travel counterpart of {@link replay}.
 */
export function boxesFromChanges(
  versions: StoreBoxesVersion[],
  until: { round?: bigint } = {},
): StoreBoxes {
  const boxes: StoreBoxes = new Map();
  for (const v of versions) {
    if (until.round !== undefined && v.round > until.round) break;
    for (const w of v.writes) {
      if (w.deleted) boxes.delete(w.path);
      else boxes.set(w.path, w.value ?? new Uint8Array());
    }
  }
  return boxes;
}

/** Whether an algod error means the node does not have the route (an older or stock build). */
export function isNotServed(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  return status === 404 || status === 400;
}

/** Whether the endpoint is a time travel node (it registers the `/versions` routes). */
export async function isTimeTravelNode(
  ep: AlgodEndpoint,
  signal?: AbortSignal,
): Promise<boolean> {
  try {
    await getJson(ep, "/v2/applications/1/versions?limit=1", signal);
    return true;
  } catch (e) {
    if (isNotServed(e)) return false;
    throw e;
  }
}
