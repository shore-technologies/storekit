import * as fc from "fast-check";
import { RESERVED_CHARACTERS } from "../src/constants.js";

const UNSAFE = new Set(["__proto__", "constructor", "prototype"]);

const hasReserved = (text: string) =>
  [...RESERVED_CHARACTERS].some((char) => text.includes(char));

/**
 * A key can be written as one path segment unless a `}` in it is followed
 * by a reserved character: the escaped span `${...}` ends at the first `}`.
 */
export function isRepresentable(key: string): boolean {
  const close = key.indexOf("}");
  return close === -1 || !hasReserved(key.slice(close + 1));
}

/**
 * Any object key that one path segment can hold. The empty key is left out:
 * its path is empty, so `toPaths` does not list it.
 */
export const segment = fc
  .string({ unit: "grapheme", minLength: 1, maxLength: 12 })
  .filter((key) => isRepresentable(key) && !UNSAFE.has(key));

/**
 * A key of an object in a stored document. A key that reads as an array
 * index is left out: the key names do not tell `{"0": x}` from `[x]`.
 */
export const objectKey = segment.filter((key) => !/^\d+$/.test(key));

/** A value that one box holds. */
export const leaf = fc.oneof(
  fc.string({ unit: "grapheme", maxLength: 24 }),
  fc.integer(),
  fc.boolean(),
  fc.constant(null),
);

/** A document: an object of leaves, objects and arrays, never empty inside. */
export const document = fc.letrec<{
  node: unknown;
  object: Record<string, unknown>;
}>((tie) => ({
  node: fc.oneof(
    { depthSize: "small", withCrossShrink: true },
    leaf,
    tie("object").filter((value) => Object.keys(value).length > 0),
    fc.array(tie("node"), { minLength: 1, maxLength: 4 }),
  ),
  object: fc.dictionary(objectKey, tie("node"), { maxKeys: 5 }),
})).object;
