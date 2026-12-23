import {
  MAX_ABI_SIZE,
  MAX_KEY_SIZE,
  PER_BOX,
  PER_UNIT,
  PREFIX,
} from "./constants.js";
import { MaxSizeError } from "./errors.js";
import { decodeARC4, encodeARC4 } from "./schema/codec.js";
import type { CompiledSchema } from "./schema/index.js";
import type { CompiledArray } from "./schema/types.js";
import type { BoxReader } from "./state.js";

/**
 * Record lists: fixed-size records packed into a few large boxes (Superbox),
 * instead of one box per field.
 *
 * The list of `path` is a metadata box, `s_<path>.meta`, and data boxes,
 * `s_<path>[0]`, `s_<path>[1]` and so on. The names are in the notation of
 * ARC-87 with a prefix of their own, so a path parser reads them. A data
 * box holds whole records, one after the other. A record has no key name:
 * it is found by its index only, so lists are outside ARC-87.
 */

/** Box name prefix of Superbox record lists. */
export const SUPERBOX_PREFIX = "s_";
/** @deprecated Superbox lists use `s_`; PackedList uses `p_`. */
export const PACKED_PREFIX = SUPERBOX_PREFIX;
const PACKEDLIST_PREFIX = "p_";
/** What follows the path in the name of the metadata box of a list. */
const LIST_META_KEY = ".meta";
/** What follows the path in the name of a data box: its number as an index. */
const LIST_DATA_INDEX = /\[(0|[1-9][0-9]*)\]$/;
/** Largest data box of a record list, as the Crate contract creates it. */
export const LIST_BOX_SIZE = 2048;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Name of the metadata box of the list of `path`. */
export function listMetaBoxName(path: string): Uint8Array {
  return checkedName(`${SUPERBOX_PREFIX}${path}${LIST_META_KEY}`);
}

/** Name of data box `box` of the list of `path`. */
export function listDataBoxName(path: string, box: number): Uint8Array {
  return checkedName(`${SUPERBOX_PREFIX}${path}[${box}]`);
}

function checkedName(name: string): Uint8Array {
  const bytes = encoder.encode(name);
  if (BigInt(bytes.length) > MAX_KEY_SIZE) {
    throw new MaxSizeError(
      `Box name "${name}" is ${bytes.length} bytes; the limit is ${MAX_KEY_SIZE}`,
    );
  }
  return bytes;
}

/**
 * What a box name is to a store: a field (`o_<path>`), the metadata or a
 * data box of a record list, or nothing that StoreKit knows.
 */
export type BoxNameKind =
  | { kind: "field"; path: string }
  | {
      kind: "list-meta";
      path: string;
      layout: "superbox" | "packedlist" | "orderedlist";
    }
  | {
      kind: "list-data";
      path: string;
      box: number;
      layout: "superbox" | "packedlist" | "orderedlist";
    }
  | { kind: "list-free"; path: string; box: number; layout: "packedlist" }
  | { kind: "blob-meta"; path: string }
  | { kind: "blob-data"; path: string; box: number }
  | { kind: "unknown" };

/** Tell the boxes of fields and the boxes of record lists apart. */
export function classifyBoxName(name: Uint8Array | string): BoxNameKind {
  const text = typeof name === "string" ? name : decoder.decode(name);
  if (text.startsWith(PREFIX)) {
    return { kind: "field", path: text.slice(PREFIX.length) };
  }
  if (text.startsWith("b_")) {
    const rest = text.slice(2);
    if (rest.endsWith(LIST_META_KEY)) {
      return { kind: "blob-meta", path: rest.slice(0, -LIST_META_KEY.length) };
    }
    const chunk = LIST_DATA_INDEX.exec(rest);
    if (chunk) {
      return {
        kind: "blob-data",
        path: rest.slice(0, chunk.index),
        box: Number(chunk[1]),
      };
    }
    return { kind: "unknown" };
  }
  for (const [prefix, layout] of [
    [SUPERBOX_PREFIX, "superbox"],
    [PACKEDLIST_PREFIX, "packedlist"],
    ["q_", "orderedlist"],
  ] as const) {
    if (!text.startsWith(prefix)) continue;
    const rest = text.slice(prefix.length);
    if (rest.endsWith(LIST_META_KEY)) {
      return {
        kind: "list-meta",
        path: rest.slice(0, -LIST_META_KEY.length),
        layout,
      };
    }
    if (layout === "packedlist") {
      const free = /^(.*)\.free\[(0|[1-9][0-9]*)\]$/.exec(rest);
      if (free) {
        return {
          kind: "list-free",
          path: free[1],
          box: Number(free[2]),
          layout,
        };
      }
    }
    if (layout === "orderedlist") {
      const page = /^(.*)\.order\[(0|[1-9][0-9]*)\]$/.exec(rest);
      const slot = /^(.*)\.slots\[(0|[1-9][0-9]*)\]$/.exec(rest);
      const match = page ?? slot;
      if (match) {
        return {
          kind: "list-data",
          path: match[1],
          box: Number(match[2]),
          layout,
        };
      }
      continue;
    }
    const index = LIST_DATA_INDEX.exec(rest);
    if (index) {
      return {
        kind: "list-data",
        path: rest.slice(0, index.index),
        box: Number(index[1]),
        layout,
      };
    }
  }
  return { kind: "unknown" };
}

/** The metadata box of a record list, decoded. */
export interface ListMeta {
  /** Bytes in each data box; 0 for a data box that was emptied and deleted. */
  boxByteLengths: number[];
  /** Bytes in the whole list. */
  totalByteLength: number;
  /** Largest size of a data box. */
  maxBoxSize: number;
  /** Bytes in one record. */
  recordSize: number;
  /** ARC-4 type of a record, for example `(uint64,uint64)`. */
  recordType: string;
}

/**
 * Decode the metadata box of a record list: the ARC-4 tuple
 * `(uint16[],uint64,uint64,uint64,string)`.
 */
export function decodeListMeta(bytes: Uint8Array): ListMeta {
  const malformed = () => new TypeError("Malformed record list metadata");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 28) throw malformed();
  const lengthsAt = view.getUint16(0);
  const uint64At = (offset: number) => {
    const value = view.getBigUint64(offset);
    if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw malformed();
    return Number(value);
  };
  const typeAt = view.getUint16(26);
  if (lengthsAt + 2 > bytes.length || typeAt + 2 > bytes.length)
    throw malformed();

  const count = view.getUint16(lengthsAt);
  if (lengthsAt + 2 + 2 * count > bytes.length) throw malformed();
  const boxByteLengths: number[] = [];
  for (let i = 0; i < count; i++) {
    boxByteLengths.push(view.getUint16(lengthsAt + 2 + 2 * i));
  }

  const typeLength = view.getUint16(typeAt);
  if (typeAt + 2 + typeLength > bytes.length) throw malformed();
  return {
    boxByteLengths,
    totalByteLength: uint64At(2),
    maxBoxSize: uint64At(10),
    recordSize: uint64At(18),
    recordType: decoder.decode(
      bytes.subarray(typeAt + 2, typeAt + 2 + typeLength),
    ),
  };
}

/** Bytes of the metadata box of a list with `boxes` data boxes. */
export function listMetaSize(boxes: number, recordType: string): number {
  return 28 + 2 + 2 * boxes + 2 + encoder.encode(recordType).length;
}

/** Records that fit in one data box. */
export function recordsPerBox(recordSize: number): number {
  return Math.floor(LIST_BOX_SIZE / recordSize);
}

/**
 * Minimum balance, in microAlgo, that a freshly written list of `records`
 * records needs: its metadata box and its data boxes.
 */
export function listMBR(
  path: string,
  records: number,
  recordSize: number,
  recordType: string,
): bigint {
  const perBox = recordsPerBox(recordSize);
  const boxes = Math.ceil(records / perBox);
  let total =
    PER_BOX +
    PER_UNIT *
      BigInt(listMetaBoxName(path).length + listMetaSize(boxes, recordType));
  for (let box = 0; box < boxes; box++) {
    const held = Math.min(perBox, records - box * perBox);
    total +=
      PER_BOX +
      PER_UNIT * BigInt(listDataBoxName(path, box).length + held * recordSize);
  }
  return total;
}

/** A record list as read from the chain. */
export interface ListSnapshot {
  meta: ListMeta;
  /** Every record, in order, one after the other. */
  bytes: Uint8Array;
}

/**
 * Read the record list of `path` from an Algod client. Returns `null` when
 * the application has no such list.
 */
export async function readList(
  reader: BoxReader,
  appId: bigint,
  path: string,
): Promise<ListSnapshot | null> {
  let metaBytes: Uint8Array;
  try {
    metaBytes = (
      await reader.getApplicationBoxByName(appId, listMetaBoxName(path)).do()
    ).value;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
  const meta = decodeListMeta(metaBytes);
  const parts = await Promise.all(
    meta.boxByteLengths.map(async (length, box) =>
      length === 0
        ? new Uint8Array()
        : (
            await reader
              .getApplicationBoxByName(appId, listDataBoxName(path, box))
              .do()
          ).value,
    ),
  );
  const bytes = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    bytes.set(part, at);
    at += part.length;
  }
  if (bytes.length !== meta.totalByteLength) {
    // The list changed between the reads of its boxes.
    throw new Error(`Record list "${path}" changed while it was read`);
  }
  return { meta, bytes };
}

function isNotFound(error: unknown): boolean {
  const status =
    (error as { status?: number })?.status ??
    (error as { response?: { status?: number } })?.response?.status;
  return status === 404 || /box not found/i.test(String(error));
}

/** Where a record is: its data box and its offset in that box. */
export function locateRecord(
  meta: ListMeta,
  index: number,
): { box: number; offset: number } {
  let at = index * meta.recordSize;
  if (index < 0 || at + meta.recordSize > meta.totalByteLength) {
    throw new RangeError(`Record ${index} is outside the list`);
  }
  for (let box = 0; box < meta.boxByteLengths.length; box++) {
    const length = meta.boxByteLengths[box];
    if (at < length) return { box, offset: at };
    at -= length;
  }
  throw new RangeError(`Record ${index} is outside the list`);
}

/** The data boxes that an append of `bytes` bytes to the list writes. */
export function appendBoxes(meta: ListMeta, bytes: number): number[] {
  const capacity = meta.maxBoxSize - (meta.maxBoxSize % meta.recordSize || 0);
  const lengths = [...meta.boxByteLengths];
  let box = lengths.length === 0 ? 0 : lengths.length - 1;
  const touched: number[] = [];
  let left = bytes;
  while (left > 0) {
    const held = lengths[box] ?? 0;
    const room = capacity - held;
    if (room >= meta.recordSize) {
      const written = Math.min(room, left);
      lengths[box] = held + written;
      left -= written;
    }
    // The contract reads the length of the last box even when it is full.
    touched.push(box);
    box++;
  }
  return touched;
}

// --- Records --------------------------------------------------------------

function packedItems(schema: CompiledSchema, path: string) {
  const node = schema.resolve(path)?.node;
  if (!node || node.kind !== "array" || !(node as CompiledArray).layout) {
    throw new TypeError(`"${path}" is not a list array of the schema`);
  }
  return (node as CompiledArray).items;
}

/** Encode the items of the packed array of `path`, one record each. */
export function encodeRecords(
  schema: CompiledSchema,
  path: string,
  items: readonly unknown[],
): Uint8Array[] {
  const node = packedItems(schema, path);
  return items.map((item) => encodeARC4(item, node));
}

/** Decode the bytes of the record list of `path` into its items. */
export function decodeRecords(
  schema: CompiledSchema,
  path: string,
  bytes: Uint8Array,
): unknown[] {
  const node = packedItems(schema, path);
  return splitRecords(bytes, schema.packed(path)!.recordSize).map((record) =>
    decodeARC4(record, node),
  );
}

/** Cut the bytes of a list into records of `recordSize` bytes. */
export function splitRecords(
  bytes: Uint8Array,
  recordSize: number,
): Uint8Array[] {
  if (recordSize <= 0 || bytes.length % recordSize !== 0) {
    throw new TypeError(
      `${bytes.length} bytes are not whole records of ${recordSize} bytes`,
    );
  }
  const records: Uint8Array[] = [];
  for (let at = 0; at < bytes.length; at += recordSize) {
    // A copy, not a view: algosdk decodes from the start of the buffer.
    records.push(bytes.slice(at, at + recordSize));
  }
  return records;
}

const sameRecord = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((byte, i) => byte === b[i]);

/** One change to the records of a list. */
export type RecordChange =
  | { kind: "delete"; index: number }
  | { kind: "set"; index: number; record: Uint8Array }
  | { kind: "append"; records: Uint8Array[] };

/**
 * The changes that turn the records `before` into the records `after`:
 * deletes first, from the highest index down; then replacements in place;
 * then one append. Applied in that order they always give `after`. The
 * order of the records that stay is kept.
 *
 * A list takes no insert, so the changes are found from the front: where
 * the two lists differ, a record is replaced in place when the records
 * after it agree, deleted when the wanted record comes later in `before`,
 * and replaced otherwise. This is not always the fewest calls.
 */
export function diffRecords(
  before: readonly Uint8Array[],
  after: readonly Uint8Array[],
): RecordChange[] {
  // Where each record value is in `before`, in rising order.
  const keyOf = (record: Uint8Array) => record.join(",");
  const places = new Map<string, number[]>();
  before.forEach((record, index) => {
    const key = keyOf(record);
    const found = places.get(key);
    if (found) found.push(index);
    else places.set(key, [index]);
  });
  /** The first index at or after `from` where `before` holds `record`. */
  const next = (record: Uint8Array, from: number): number => {
    const found = places.get(keyOf(record));
    if (!found) return -1;
    let low = 0;
    let high = found.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (found[middle] < from) low = middle + 1;
      else high = middle;
    }
    return low < found.length ? found[low] : -1;
  };

  const deletes: number[] = [];
  const sets: RecordChange[] = [];
  let i = 0;
  let j = 0;
  while (i < before.length) {
    if (j >= after.length) {
      deletes.push(i++);
      continue;
    }
    if (sameRecord(before[i], after[j])) {
      i++;
      j++;
      continue;
    }
    const followers =
      i + 1 < before.length &&
      j + 1 < after.length &&
      sameRecord(before[i + 1], after[j + 1]);
    const later = followers ? -1 : next(after[j], i + 1);
    if (later >= 0) {
      // The wanted record is further on: the records before it go.
      while (i < later) deletes.push(i++);
    } else {
      sets.push({ kind: "set", index: j, record: after[j] });
      i++;
      j++;
    }
  }
  const changes: RecordChange[] = deletes
    .reverse()
    .map((index) => ({ kind: "delete", index }));
  changes.push(...sets);
  if (j < after.length) {
    changes.push({ kind: "append", records: after.slice(j) });
  }
  return changes;
}

// --- Plans ----------------------------------------------------------------

/** One call to the contract, and the data boxes that it reads or writes. */
export type ListOp = (
  | { kind: "create"; recordSize: number; recordType: string }
  | { kind: "append"; records: Uint8Array }
  | { kind: "set"; index: number; record: Uint8Array }
  | { kind: "delete"; index: number }
  | { kind: "drop"; boxes: number }
) & { touched: number[] };

/** The calls that bring a list to its target, and the list after them. */
export interface ListPlan {
  ops: ListOp[];
  /** Metadata after the calls; `null` when the list is gone. */
  meta: ListMeta | null;
}

/**
 * Data boxes that one `list_drop` call deletes. Six box references remain
 * available after reserving two for the program's I/O budget; one reference
 * is the metadata box.
 */
const DROP_BOXES = 5;

const join = (parts: readonly Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};

/**
 * Plan the contract calls that turn the list of `path` from what the chain
 * holds (`current`, `null` when there is no list) into `target` (`null` to
 * remove the list). The metadata is followed call by call, as the contract
 * changes it, so each call names the data boxes it touches and the plan
 * ends with the exact layout of the list.
 */
export function planList(
  path: string,
  current: ListSnapshot | null,
  target: readonly Uint8Array[] | null,
  shape: { recordSize: number; recordType: string; maxBoxSize?: number },
): ListPlan {
  const ops: ListOp[] = [];
  let meta: ListMeta | null = current
    ? { ...current.meta, boxByteLengths: [...current.meta.boxByteLengths] }
    : null;

  // A list of another record size cannot be changed into this one.
  const reshaped = meta !== null && meta.recordSize !== shape.recordSize;
  if (meta !== null && (target === null || reshaped)) {
    while (meta !== null) {
      const live: number[] = [];
      for (let box = meta.boxByteLengths.length - 1; box >= 0; box--) {
        if (meta.boxByteLengths[box] > 0 && live.length < DROP_BOXES)
          live.push(box);
      }
      for (const box of live) {
        meta.totalByteLength -= meta.boxByteLengths[box];
        meta.boxByteLengths[box] = 0;
      }
      ops.push({ kind: "drop", boxes: DROP_BOXES, touched: live });
      if (meta.totalByteLength <= 0 || live.length === 0) meta = null;
    }
  }
  if (target === null) return { ops, meta };

  let before: Uint8Array[] = [];
  if (meta === null) {
    meta = {
      boxByteLengths: [],
      totalByteLength: 0,
      // The contract fixes the size; a test may plan for smaller boxes.
      maxBoxSize: shape.maxBoxSize ?? LIST_BOX_SIZE,
      recordSize: shape.recordSize,
      recordType: shape.recordType,
    };
    ops.push({
      kind: "create",
      recordSize: shape.recordSize,
      recordType: shape.recordType,
      touched: [],
    });
  } else {
    before = splitRecords(current!.bytes, meta.recordSize);
  }

  // Bytes of records that fit in the arguments of one call.
  const room = Number(MAX_ABI_SIZE) - 4 - 2 - encoder.encode(path).length - 2;
  const perCall = Math.floor(room / shape.recordSize);
  if (perCall < 1) {
    throw new MaxSizeError(
      `A record of ${shape.recordSize} bytes does not fit in one call`,
    );
  }

  for (const change of diffRecords(before, target)) {
    if (change.kind === "delete") {
      const { box } = locateRecord(meta, change.index);
      meta.boxByteLengths[box] -= meta.recordSize;
      meta.totalByteLength -= meta.recordSize;
      ops.push({ ...change, touched: [box] });
    } else if (change.kind === "set") {
      const { box } = locateRecord(meta, change.index);
      ops.push({ ...change, touched: [box] });
    } else {
      for (let at = 0; at < change.records.length; at += perCall) {
        const records = join(change.records.slice(at, at + perCall));
        const touched = appendBoxes(meta, records.length);
        applyAppend(meta, records.length);
        ops.push({ kind: "append", records, touched });
      }
    }
  }
  return { ops, meta };
}

/** Change the metadata as an append of `bytes` bytes does. */
function applyAppend(meta: ListMeta, bytes: number): void {
  const capacity = meta.maxBoxSize - (meta.maxBoxSize % meta.recordSize);
  let box =
    meta.boxByteLengths.length === 0 ? 0 : meta.boxByteLengths.length - 1;
  let left = bytes;
  while (left > 0) {
    const held = meta.boxByteLengths[box] ?? 0;
    const room = capacity - held;
    if (room >= meta.recordSize) {
      const written = Math.min(room, left);
      meta.boxByteLengths[box] = held + written;
      left -= written;
    }
    box++;
  }
  meta.totalByteLength += bytes;
}

/**
 * Minimum balance, in microAlgo, of a list with this exact metadata: its
 * metadata box and each data box that holds a record.
 */
export function listMetaMBR(path: string, meta: ListMeta): bigint {
  let total =
    PER_BOX +
    PER_UNIT *
      BigInt(
        listMetaBoxName(path).length +
          listMetaSize(meta.boxByteLengths.length, meta.recordType),
      );
  meta.boxByteLengths.forEach((length, box) => {
    if (length > 0) {
      total +=
        PER_BOX + PER_UNIT * BigInt(listDataBoxName(path, box).length + length);
    }
  });
  return total;
}
