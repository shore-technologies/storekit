import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fuzz } from "../../../../scripts/fuzz.js";
import { compile } from "./compile.js";
import { decodeARC4, encodeARC4 } from "./codec.js";
import type { JSONSchema } from "./types.js";

const FORMATS = {
  uint8: 8n,
  uint16: 16n,
  uint32: 32n,
  uint64: 64n,
  uint128: 128n,
  uint256: 256n,
  uint512: 512n,
} as const;

/** A schema of the supported subset of JSON Schema. */
const schema: fc.Arbitrary<JSONSchema> = fc.letrec<{ node: JSONSchema }>(
  (tie) => ({
    node: fc.oneof(
      { depthSize: "small", withCrossShrink: true },
      fc
        .constantFrom(...(Object.keys(FORMATS) as (keyof typeof FORMATS)[]))
        .map((format): JSONSchema => ({ type: "integer", format })),
      fc.constant<JSONSchema>({ type: "boolean" }),
      fc.constant<JSONSchema>({ type: "string" }),
      tie("node").map((items): JSONSchema => ({ type: "array", items })),
      fc
        .dictionary(fc.stringMatching(/^[a-z]{1,6}$/), tie("node"), {
          minKeys: 1,
          maxKeys: 4,
        })
        .map((properties): JSONSchema => ({ type: "object", properties })),
    ),
  }),
).node;

/** A value that `node` describes; an integer is a bigint. */
function valueOf(node: JSONSchema): fc.Arbitrary<unknown> {
  switch (node.type) {
    case "integer":
      return fc.bigInt({ min: 0n, max: (1n << FORMATS[node.format]) - 1n });
    case "boolean":
      return fc.boolean();
    case "string":
      return fc.string({ unit: "grapheme", maxLength: 16 });
    case "array":
      return fc.array(valueOf(node.items), { maxLength: 3 });
    case "object":
      return fc.record(
        Object.fromEntries(
          Object.entries(node.properties).map(([key, child]) => [
            key,
            valueOf(child),
          ]),
        ),
      );
    default:
      throw new TypeError("the generator yields no '$ref' node");
  }
}

/** Integers compare by value: the codec may return a number for a bigint. */
function plain(value: unknown): unknown {
  if (typeof value === "bigint" || typeof value === "number") {
    return BigInt(value).toString();
  }
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, plain(child)]),
    );
  }
  return value;
}

describe("ARC-4 codec (fuzz)", () => {
  test("a value decodes to itself", async () => {
    await fc.assert(
      fc.property(
        schema.chain((node) => valueOf(node).map((value) => ({ node, value }))),
        ({ node, value }) => {
          const compiled = compile(node);
          const bytes = encodeARC4(value, compiled);
          expect(plain(decodeARC4(bytes, compiled))).toEqual(plain(value));
          expect(encodeARC4(decodeARC4(bytes, compiled), compiled)).toEqual(
            bytes,
          );
        },
      ),
      fuzz(),
    );
  });

  test("bytes that are not a value are refused with an Error", async () => {
    await fc.assert(
      fc.property(schema, fc.uint8Array({ maxLength: 96 }), (node, bytes) => {
        const compiled = compile(node);
        try {
          decodeARC4(bytes, compiled);
        } catch (error) {
          expect(error).toBeInstanceOf(Error);
        }
      }),
      fuzz(),
    );
  });
});
