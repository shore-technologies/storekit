import { PREFIX } from "./constants.js";
import { normalizePath, stripPrefix, toPaths, toSegments } from "./paths.js";
import { getIn, setIn } from "./access.js";
import { ALGOD_CLIENT_REQUIRED, APPLICATION_ID_REQUIRED } from "./errors.js";
import type { KeyValue, StateDelta } from "./type.js";
import type { CompiledSchema } from "./schema/index.js";
import { arc4FromTransport } from "./schema/codec.js";
import { classifyBoxName, decodeRecords } from "./packed.js";
import { listRecords, readListAny } from "./lists.js";
import { readBlob } from "./blob.js";

export interface BoxPageRequest {
  limit(limit: number): BoxPageRequest;
  next(token: string | undefined): BoxPageRequest;
  round(round: bigint | number): BoxPageRequest;
  do(): Promise<{
    boxes: Array<{ name: Uint8Array }>;
    nextToken?: string;
    round?: bigint | number;
  }>;
}

export interface BoxReader {
  getApplicationBoxes(appId: bigint): BoxPageRequest;
  getApplicationBoxByName(
    appId: bigint,
    boxName: Uint8Array,
  ): {
    do(): Promise<{ value: Uint8Array }>;
  };
}

/**
 * Options passed through pack/unpack/assemble pipelines to enable optional
 * schema-driven ARC4 packing. When `schema` is omitted, the legacy
 * JSON-string-per-box behavior is used unchanged.
 *
 * `path` is the dotted state path the value lives at, required for the
 * schema to look up the matching ARC4 type. For `whole` subtrees the caller
 * is expected to pass the box-root path and the value at that root (see
 * `Store._doSave`); for `leaves` subtrees the leaf path is used.
 */
export interface PackOptions {
  schema?: CompiledSchema | null;
  path?: string;
}

/**
 * Tagged on-the-wire payload for a single box value.
 *
 *  - `kind: "string"`:  UTF-8 JSON payload, routed through the legacy
 *    `set(path, value: String)` / `get(path) -> String` ABI methods.
 *    Used for paths NOT covered by the schema (partial-schema fallback)
 *    and for stores with no schema at all.
 *  - `kind: "bytes"`:   raw ARC4 bytes, routed through the new
 *    `set_bytes(path, value: Bytes)` / `get_bytes(path) -> Bytes` ABI
 *    methods. Used for schema-covered paths so another contract can
 *    `box_get` + `arc4.decode` natively without going through a JSON
 *    envelope.
 */
export type Wire =
  | { kind: "string"; str: string }
  | { kind: "bytes"; bytes: Uint8Array };

/** Number of bytes a {@link Wire} payload occupies on-chain. */
export function wireByteLength(wire: Wire): number {
  return wire.kind === "string"
    ? new TextEncoder().encode(wire.str).length
    : wire.bytes.length;
}

/**
 * Assembles a structured object from a list of key-value pairs, processes the keys
 * by removing a predefined prefix, and parses the values as BigInt.
 *
 * Keys are normalized before being applied (`[N]` → `.N` outside escaped
 * `${...}` spans) so `o_a[1]` and `o_a.1` resolve to the same slot; escaped
 * segments are unwrapped into literal object keys.
 *
 * When `opts.schema` is supplied, values are decoded via the schema for paths
 * it covers; uncovered paths fall back to the legacy JSON decode. This keeps
 * partial-schema stores fully functional.
 *
 * Values may be passed either as legacy strings (UTF-8 JSON) or as raw
 * `Uint8Array` payloads (raw ARC4 bytes): the schema decides.
 *
 * @param {KeyValue[]} kvs - An array of key-value pairs where each pair contains
 * a key as a string and a value to be processed.
 * @return A structured object of type T, assembled and sorted by keys.
 */
export function assemble<T>(
  kvs: Array<[string, string | Uint8Array]>,
  opts: { schema?: CompiledSchema | null } = {},
): T {
  const data: { [k: string]: unknown } = {};
  for (const [key, value] of kvs) {
    const path = normalizePath(stripPrefix(key));
    setIn(data, toSegments(path), unpack(value, { schema: opts.schema, path }));
  }
  return Object.keys(data)
    .sort()
    .reduce((obj: { [k: string]: unknown }, key) => {
      obj[key] = data[key];
      return obj;
    }, {}) as T;
}

/**
 * Encode a value for on-chain box storage as a UTF-8 string.
 *
 * Retained for backwards compatibility with callers that always want a
 * `string` (e.g. legacy MBR estimators). When a schema covers the path,
 * this returns the canonical JSON of the value, NOT the ARC4 bytes.
 * Use {@link packWire} when you need a payload that can be routed to the
 * schema-aware `set_bytes` ABI.
 */
export function pack(value: any, _opts: PackOptions = {}): string {
  return JSON.stringify(value === undefined ? null : value);
}

/**
 * Encode a value for on-chain box storage, returning a tagged {@link Wire}
 * so the caller can route schema-typed paths through the contract's
 * `set_bytes` ABI and uncovered paths through the legacy `set` ABI.
 *
 *  - Schema-covered path → `{ kind: "bytes", bytes: raw ARC4 }`
 *  - Otherwise            → `{ kind: "string", str: JSON.stringify(value) }`
 *
 * Only the value itself is persisted: no timestamps or other metadata.
 * The Algorand round in which the record was last submitted serves as
 * the authoritative ordering signal and is recoverable from the chain
 * when needed.
 */
export function packWire(value: any, opts: PackOptions = {}): Wire {
  if (opts.schema && opts.path !== undefined) {
    const bytes = opts.schema.encodePathBytes(opts.path, value);
    if (bytes !== null) return { kind: "bytes", bytes };
  }
  return {
    kind: "string",
    str: JSON.stringify(value === undefined ? null : value),
  };
}

/**
 * Decode a value previously stored in a box.
 *
 *   - Schema-typed path + `Uint8Array` payload → decode via ARC4.
 *   - Schema-typed path + `string` payload     → could be a legacy
 *     envelope-wrapped ARC4 (versions ≤ 0.0.3); detect and decode.
 *   - Otherwise (untyped path or no schema)    → parse as JSON, with
 *     fallback to the legacy `{v,t}` envelope or a bare numeric value.
 *
 * This ordering means boxes written before a schema was attached still
 * decode correctly, and schema-typed boxes coexist with untyped legacy
 * boxes in the same app.
 */
export function unpack(
  packed: string | Uint8Array,
  opts: PackOptions = {},
): any {
  // Raw bytes: only meaningful for schema-typed paths.
  if (packed instanceof Uint8Array) {
    if (opts.schema && opts.path !== undefined) {
      const decoded = opts.schema.decodePathBytes(opts.path, packed);
      if (decoded !== null) return decoded;
    }
    // Unknown bytes with no schema: best-effort decode as UTF-8 JSON.
    const txt = new TextDecoder().decode(packed);
    return unpack(txt, opts);
  }

  // String path: try legacy envelope first when schema covers this path
  // (for boxes written by store-kit ≤ 0.0.3, which wrapped ARC4 bytes in
  // a JSON envelope so they could ride the `String`-typed `set` ABI).
  if (opts.schema && opts.path !== undefined) {
    const envelope = arc4FromTransport(packed);
    if (envelope) {
      const decoded = opts.schema.decodePathBytes(opts.path, envelope.bytes);
      if (decoded !== null) return decoded;
    }
  }

  try {
    const parsed = JSON.parse(packed);
    // Legacy envelope written by previous versions of store-kit.
    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      "v" in parsed &&
      "t" in parsed &&
      Object.keys(parsed).length === 2
    ) {
      return parsed.v;
    }
    return parsed;
  } catch {
    // Not JSON: fall through to legacy bare numeric/string handling.
  }
  return parseBigInt(packed);
}

export function parseBigInt(valueString: string) {
  let value: string | number;
  value = parseInt(valueString);
  if (isNaN(value)) {
    value = valueString;
  }
  return value;
}

/**
 * Assembles data from an Algorand application by retrieving and processing box names and their values.
 *
 * @param {BoxReader} algorand - An Algod client exposing box-reading methods.
 * @param {bigint} appId - The ID of the application to retrieve the data from.
 *
 * @throws {TypeError} If the provided client does not expose the required box-reading methods.
 * @throws {TypeError} If the provided `appId` is not of type `bigint`.
 */
export async function fromBoxes<T>(
  algorand: BoxReader,
  appId: bigint,
  opts: { schema?: CompiledSchema | null } = {},
) {
  // `fromBoxesRaw` already returns *decoded* values when given a schema,
  // so we re-encode each entry on its own path before passing to
  // `assemble` (which decodes again). This keeps the public API of
  // `fromBoxes` (object-of-state) intact without re-implementing the
  // assembly logic.
  const data = await fromBoxesRaw(algorand, appId, opts);
  // A record list is already decoded and has no box of its own to unpack.
  const lists = new Set(opts.schema?.packedPaths() ?? []);
  const blobs = new Set(opts.schema?.blobPaths() ?? []);
  const kvs: KeyValue[] = Object.entries(data)
    .filter(([k]) => !lists.has(k) && !blobs.has(k))
    .map(([k, v]) => [
      `${PREFIX}${k}`,
      pack(v, { schema: opts.schema, path: k }),
    ]);
  const state = assemble<T>(kvs, { schema: opts.schema });
  for (const path of lists) {
    if (path in data) setIn(state as object, toSegments(path), data[path]);
  }
  for (const path of blobs) {
    if (path in data) setIn(state as object, toSegments(path), data[path]);
  }
  return state;
}

export async function fromBoxesRaw(
  algorand: BoxReader,
  appId: bigint,
  opts: { schema?: CompiledSchema | null } = {},
): Promise<Record<string, any>> {
  if (
    !algorand ||
    typeof algorand !== "object" ||
    typeof algorand.getApplicationBoxes !== "function" ||
    typeof algorand.getApplicationBoxByName !== "function"
  ) {
    throw new TypeError(ALGOD_CLIENT_REQUIRED);
  }
  if (typeof appId !== "bigint") {
    throw new TypeError(APPLICATION_ID_REQUIRED);
  }

  const names: Uint8Array[] = [];
  let nextToken: string | undefined;
  let round: bigint | number | undefined;
  do {
    let request = algorand.getApplicationBoxes(appId).limit(1000);
    if (nextToken !== undefined) request = request.next(nextToken);
    if (round !== undefined) request = request.round(round);
    const page = await request.do();
    round ??= page.round;
    // List and blob boxes are decoded by their own readers below. Version
    // tags and content-addressed schema documents are not user state.
    names.push(
      ...page.boxes
        .map((box) => box.name)
        .filter((name) => {
          const kind = classifyBoxName(name).kind;
          return (
            !kind.startsWith("list-") &&
            kind !== "blob-meta" &&
            kind !== "blob-data" &&
            kind !== "version" &&
            kind !== "schema"
          );
        }),
    );
    nextToken = page.nextToken;
  } while (nextToken !== undefined);

  const values = await Promise.all(
    names.map(
      async (name) =>
        (await algorand.getApplicationBoxByName(appId, name).do()).value,
    ),
  );
  const data: Record<string, any> = {};

  for (let idx = 0; idx < names.length; idx++) {
    const key = normalizePath(
      stripPrefix(new TextDecoder().decode(names[idx])),
    );
    data[key] = decodeBoxValue(key, values[idx], opts);
  }

  // Each array that the schema marks as a list is one entry: its records.
  if (opts.schema) {
    for (const path of opts.schema.packedPaths()) {
      const layout = opts.schema.packed(path)?.layout;
      if (!layout) continue;
      const list = await readListAny(algorand, appId, path, layout);
      if (list)
        data[path] = decodeRecords(
          opts.schema,
          path,
          joinRecords(listRecords(list)),
        );
    }
    for (const path of opts.schema.blobPaths()) {
      const blob = await readBlob(algorand, appId, path);
      if (blob) data[path] = new TextDecoder().decode(blob.bytes);
    }
  }
  return data;
}

function joinRecords(records: readonly Uint8Array[]): Uint8Array {
  const bytes = new Uint8Array(
    records.reduce((length, record) => length + record.length, 0),
  );
  let at = 0;
  for (const record of records) {
    bytes.set(record, at);
    at += record.length;
  }
  return bytes;
}

/**
 * Decode one raw box value (as stored on-chain) at `path` (without the
 * prefix), the way {@link fromBoxesRaw} does.
 *
 * Raw bytes go to `unpack` when the path is schema-covered so it can route
 * through `decodePathBytes`; otherwise the value is UTF-8 decoded first for
 * the legacy JSON path. The string-side `unpack` also detects the legacy
 * ARC4 envelope (boxes written by store-kit ≤ 0.0.3).
 */
export function decodeBoxValue(
  path: string,
  raw: Uint8Array,
  opts: { schema?: CompiledSchema | null } = {},
): any {
  if (opts.schema && opts.schema.covers(path)) {
    return unpack(raw, { schema: opts.schema, path });
  }
  return unpack(new TextDecoder().decode(raw), { schema: opts.schema, path });
}

/**
 * Compares two objects and returns an array of key-value pairs that represent the differences
 * between the two objects.
 *
 * @param {any} a - The first object to compare.
 * @param {any} b - The second object to compare.
 * @return An array of key-value pairs where the key is the modified path (prefixed),
 * and the value is the value from the second object at that path.
 */
export function diff<T>(
  a: T,
  b: T,
  opts: { schema?: CompiledSchema | null } = {},
): StateDelta[] {
  // When a schema is supplied, `toPaths` stops descent at any subtree the
  // schema marks `x-storekit-box: "whole"`. The resulting path set
  // therefore *already* uses the correct box granularity: we can compare
  // values at those paths and emit one change per box.
  const pathsA = toPaths(a as object, undefined, opts.schema ?? null);
  const pathsB = toPaths(b as object, undefined, opts.schema ?? null);
  const leavesA = new Set(pathsA);
  const leavesB = new Set(pathsB);
  const paths = new Set([...pathsA, ...pathsB]);
  const changes: StateDelta[] = [];
  paths.forEach((path) => {
    // Only a path that is a box (leaf) on a side has a value there: when a
    // leaf becomes an object/array (`what: 1` → `what: [1, 2]`) its box is
    // removed and the new leaves are written, not the whole container
    // into the old box.
    const segments = toSegments(path);
    const va = leavesA.has(path) ? getIn(a, segments) : undefined;
    const vb = leavesB.has(path) ? getIn(b, segments) : undefined;
    // Reference equality is enough for primitive leaves; for `whole`
    // subtrees (objects/arrays) we need a structural compare to avoid
    // emitting spurious changes when the consumer spreads `{ ...s }`.
    const equal =
      va === vb ||
      (typeof va === "object" &&
        typeof vb === "object" &&
        va !== null &&
        vb !== null &&
        JSON.stringify(va) === JSON.stringify(vb));
    if (!equal) {
      changes.push([`${PREFIX}${path}`, vb]);
    }
  });
  return changes;
}

/**
 * Recursively merges the properties of a source object into a target object.
 * If both the target and source properties are objects, it merges their properties deeply.
 * If not, it overwrites the target property with the source property.
 *
 * @param {any} target - The target object to merge properties into.
 * @param {any} source - The source object whose properties are to be merged into the target object.
 * @return The merged target object.
 */
export function deepMerge<T>(target: T, source: T): T {
  // Pure: never mutates `target` or `source`. Returns a new object.
  if (
    target === null ||
    source === null ||
    typeof target !== "object" ||
    typeof source !== "object" ||
    Array.isArray(target) ||
    Array.isArray(source)
  ) {
    // For primitives/arrays/null fall back to source-wins semantics.
    return source as T;
  }
  const out: any = { ...(target as any) };
  for (const key in source) {
    const currentTarget = (target as any)[key];
    const currentSource = (source as any)[key];
    if (
      currentTarget !== null &&
      currentSource !== null &&
      typeof currentTarget === "object" &&
      typeof currentSource === "object" &&
      !Array.isArray(currentTarget) &&
      !Array.isArray(currentSource)
    ) {
      out[key] = deepMerge(currentTarget, currentSource);
    } else {
      out[key] = currentSource;
    }
  }
  return out as T;
}

/**
 *
 * @todo
 * @param a
 * @param b
 */
export function convergence<T>(a: T, b: T) {
  const delta = diff<T>(a, b);

  if (delta.length > 0) {
    const obj: Record<string, unknown> = {};
    for (const [key, value] of delta) {
      setIn(obj, toSegments(stripPrefix(key)), value);
    }
    console.log(obj, delta);
  }
}

/**
 * Make a decoded value safe for JSON: the ARC-4 codec gives every integer
 * as a `bigint`, which `JSON.stringify` refuses. An integer that a number
 * holds exactly becomes a number; a larger one becomes its decimal string,
 * which the codec takes back unchanged.
 */
export function toJsonSafe<T>(value: T): T {
  if (typeof value === "bigint") {
    return (
      value >= BigInt(Number.MIN_SAFE_INTEGER) &&
      value <= BigInt(Number.MAX_SAFE_INTEGER)
        ? Number(value)
        : value.toString()
    ) as T;
  }
  if (Array.isArray(value)) return value.map(toJsonSafe) as T;
  if (Object.prototype.toString.call(value) === "[object Object]") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as object)) {
      out[key] = toJsonSafe(item);
    }
    return out as T;
  }
  return value;
}
