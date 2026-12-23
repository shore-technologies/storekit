import { PREFIX, SCHEMA_PREFIX, VERSION_PREFIX } from "./constants.js";
import { BLOB_PREFIX } from "./blob.js";
import { LIST_PREFIX } from "./lists.js";
import { decodeARC4, encodeARC4 } from "./schema/codec.js";
import type { CompiledSchema } from "./schema/index.js";
import type { CompiledArray, StoreListLayout } from "./schema/types.js";

/**
 * The records of a list and the names of its boxes.
 *
 * A list is a meta box, `<prefix><path>.meta`, page boxes
 * `<prefix><path>[0]`, `<prefix><path>[1]` and so on, and slot boxes
 * `<prefix><path>.slots[0]` and so on. The names are in the notation of
 * ARC-87 with a prefix of their own, so a path parser reads them. A record
 * has no key name: it is found by its place in the list only, so lists are
 * outside ARC-87.
 */

/** What follows the path in the name of the meta box of a list. */
const LIST_META_KEY = ".meta";
/** What follows the path in the name of a slot box: its number as an index. */
const LIST_SLOTS_INDEX = /\.slots\[(0|[1-9][0-9]*)\]$/;
/** What follows the path in the name of a page box: its number as an index. */
const LIST_PAGE_INDEX = /\[(0|[1-9][0-9]*)\]$/;

const decoder = new TextDecoder();
const encoder = new TextEncoder();
const schemaPrefixBytes = encoder.encode(SCHEMA_PREFIX);

/**
 * What a box name is to a store: a field (`o_<path>`), a box of a record
 * list, a box of a blob, a version tag of a schema app (`v_<tag>`), or
 * nothing that StoreKit knows.
 */
export type BoxNameKind =
  | { kind: "field"; path: string }
  | { kind: "version"; tag: string }
  | { kind: "schema"; hash: Uint8Array }
  | { kind: "list-meta"; path: string; layout: StoreListLayout }
  | {
      kind: "list-data";
      path: string;
      /** A page of the sequence or a box of the slot store. */
      part: "page" | "slots";
      box: number;
      layout: StoreListLayout;
    }
  | { kind: "blob-meta"; path: string }
  | { kind: "blob-data"; path: string; box: number }
  | { kind: "unknown" };

/** Tell the boxes of fields, of record lists and of blobs apart. */
export function classifyBoxName(name: Uint8Array | string): BoxNameKind {
  if (name instanceof Uint8Array) {
    if (
      name.length === schemaPrefixBytes.length + 32 &&
      schemaPrefixBytes.every((byte, index) => name[index] === byte)
    ) {
      return { kind: "schema", hash: name.slice(schemaPrefixBytes.length) };
    }
  }
  const text = typeof name === "string" ? name : decoder.decode(name);
  if (text.startsWith(PREFIX)) {
    return { kind: "field", path: text.slice(PREFIX.length) };
  }
  if (text.startsWith(VERSION_PREFIX)) {
    return { kind: "version", tag: text.slice(VERSION_PREFIX.length) };
  }
  if (text.startsWith(BLOB_PREFIX)) {
    const rest = text.slice(BLOB_PREFIX.length);
    if (rest.endsWith(LIST_META_KEY)) {
      return { kind: "blob-meta", path: rest.slice(0, -LIST_META_KEY.length) };
    }
    const page = LIST_PAGE_INDEX.exec(rest);
    return page
      ? {
          kind: "blob-data",
          path: rest.slice(0, page.index),
          box: Number(page[1]),
        }
      : { kind: "unknown" };
  }
  for (const layout of Object.keys(LIST_PREFIX) as StoreListLayout[]) {
    const prefix = LIST_PREFIX[layout];
    if (!text.startsWith(prefix)) continue;
    const rest = text.slice(prefix.length);
    if (rest.endsWith(LIST_META_KEY)) {
      return {
        kind: "list-meta",
        path: rest.slice(0, -LIST_META_KEY.length),
        layout,
      };
    }
    const slots = LIST_SLOTS_INDEX.exec(rest);
    const page = slots ?? LIST_PAGE_INDEX.exec(rest);
    if (page) {
      return {
        kind: "list-data",
        path: rest.slice(0, page.index),
        part: slots ? "slots" : "page",
        box: Number(page[1]),
        layout,
      };
    }
  }
  return { kind: "unknown" };
}

/** The content-addressed box name of a schema document. */
export function schemaBoxName(hash: Uint8Array): Uint8Array {
  if (hash.length !== 32) {
    throw new TypeError("A schema box hash must be 32 bytes");
  }
  const name = new Uint8Array(schemaPrefixBytes.length + hash.length);
  name.set(schemaPrefixBytes);
  name.set(hash, schemaPrefixBytes.length);
  return name;
}

// --- Records --------------------------------------------------------------

function packedItems(schema: CompiledSchema, path: string) {
  const node = schema.resolve(path)?.node;
  if (!node || node.kind !== "array" || !(node as CompiledArray).layout) {
    throw new TypeError(`"${path}" is not a list array of the schema`);
  }
  return (node as CompiledArray).items;
}

/** Encode the items of the list array of `path`, one record each. */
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
