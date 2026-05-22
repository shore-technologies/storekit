import { AlgorandClient } from "@algorandfoundation/algokit-utils";
import { ALGORAND_CLIENT_REQUIRED } from "../errors.js";
import { PREFIX } from "./constants.js";
import { toPaths } from "./paths.js";
import get from "lodash.get";
import set from "lodash.set";
import { APPLICATION_ID_REQUIRED } from "./errors.js";
import type { KeyValue, KeyValueMap } from "./type";

/**
 * Assembles a structured object from a list of key-value pairs, processes the keys
 * by removing a predefined prefix, and parses the values as BigInt.
 *
 * @param {KeyValue[]} kvs - An array of key-value pairs where each pair contains
 * a key as a string and a value to be processed.
 * @return A structured object of type T, assembled and sorted by keys.
 */
export function assemble<T>(kvs: KeyValue[]): T {
  const data: { [k: string]: unknown } = {};
  for (const [key, value] of kvs) {
    set(data, key.replace(PREFIX, ""), unpack(value as string));
  }
  return Object.keys(data)
    .sort()
    .reduce((obj: { [k: string]: unknown }, key) => {
      obj[key] = data[key];
      return obj;
    }, {}) as T;
}

/**
 * Encode a value for on-chain box storage.
 *
 * Only the value itself is persisted — no timestamps or other metadata. The
 * Algorand round in which the record was last submitted serves as the
 * authoritative ordering signal and is recoverable from the chain when needed.
 */
export function pack(value: any): string {
  return JSON.stringify(value === undefined ? null : value);
}

/**
 * Decode a value previously stored in a box.
 *
 * Accepts the new raw-JSON format and is backwards-compatible with the legacy
 * `{v,t}` envelope and bare numeric strings.
 */
export function unpack(packed: string): any {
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
    // Not JSON — fall through to legacy bare numeric/string handling.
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
 * @param {AlgorandClient} algorand - The Algorand client instance to interact with the blockchain.
 * @param {bigint} appId - The ID of the application to retrieve the data from.
 *
 * @throws {TypeError} If the provided `algorand` parameter is not an instance of `AlgorandClient`.
 * @throws {TypeError} If the provided `appId` is not of type `bigint`.
 */
export async function fromBoxes<T>(algorand: AlgorandClient, appId: bigint) {
  const data = await fromBoxesRaw(algorand, appId);
  const kvs: KeyValue[] = Object.entries(data).map(([k, v]) => [
    `${PREFIX}${k}`,
    pack(v),
  ]);
  return assemble<T>(kvs);
}

export async function fromBoxesRaw(
  algorand: AlgorandClient,
  appId: bigint,
): Promise<Record<string, any>> {
  if (!(algorand instanceof AlgorandClient)) {
    throw new TypeError(ALGORAND_CLIENT_REQUIRED);
  }
  if (typeof appId !== "bigint") {
    throw new TypeError(APPLICATION_ID_REQUIRED);
  }

  const names = await algorand.app.getBoxNames(appId);
  const values = await algorand.app.getBoxValues(appId, names);
  const data: Record<string, any> = {};
  const decoder = new TextDecoder();

  for (let idx = 0; idx < names.length; idx++) {
    const bName = names[idx];
    const key = bName.name.replace(PREFIX, "");
    const valueString = decoder.decode(values[idx]);
    data[key] = unpack(valueString);
  }
  return data;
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
export function diff<T>(a: T, b: T): KeyValue[] {
  const pathsA = toPaths(a as object);
  const pathsB = toPaths(b as object);
  const paths = new Set([...pathsA, ...pathsB]);
  const changes: KeyValue[] = [];
  paths.forEach((path) => {
    if (get(a, path) !== get(b, path)) {
      changes.push([`${PREFIX}${path}`, get(b, path)]);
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
    const obj = assemble<T>(delta);
    console.log(obj, delta);
  }
}
