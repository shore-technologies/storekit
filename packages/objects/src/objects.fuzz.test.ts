import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fuzz } from "../../../scripts/fuzz.js";
import { document, leaf, objectKey, segment } from "../test/arbitraries.js";
import { getIn, setIn, unsetIn } from "./access.js";
import { chunkKeyValue, chunkValue } from "./chunk.js";
import { MAX_ABI_SIZE, PREFIX } from "./constants.js";
import {
  escapeSegment,
  normalizePath,
  stripPrefix,
  toPaths,
  toSegments,
} from "./paths.js";
import { assemble, diff, pack, unpack } from "./state.js";

const boxesOf = (value: object): Array<[string, string]> =>
  toPaths(value).map((path) => [
    `${PREFIX}${path}`,
    pack(getIn(value, toSegments(path))),
  ]);

describe("paths (fuzz)", () => {
  test("escaped segments split back into the same segments", async () => {
    await fc.assert(
      fc.property(
        fc.array(segment, { minLength: 1, maxLength: 6 }),
        (segments) => {
          const path = segments.map(escapeSegment).join(".");
          expect(toSegments(path)).toEqual(segments);
        },
      ),
      fuzz(),
    );
  });

  test("an index reads the same as `[N]` and as `.N`", async () => {
    await fc.assert(
      fc.property(objectKey, fc.nat(1000), objectKey, (head, index, tail) => {
        const bracket = `${escapeSegment(head)}[${index}].${escapeSegment(tail)}`;
        const dotted = `${escapeSegment(head)}.${index}.${escapeSegment(tail)}`;
        expect(normalizePath(bracket)).toBe(dotted);
        expect(normalizePath(dotted)).toBe(dotted);
        expect(toSegments(bracket)).toEqual([head, String(index), tail]);
      }),
      fuzz(),
    );
  });

  test("no input makes the path functions throw", async () => {
    await fc.assert(
      fc.property(fc.string({ unit: "binary" }), (text) => {
        const segments = toSegments(stripPrefix(normalizePath(text)));
        expect(segments.length).toBeGreaterThan(0);
        expect(normalizePath(normalizePath(text))).toBe(normalizePath(text));
      }),
      fuzz(),
    );
  });
});

describe("object access (fuzz)", () => {
  test("a value that is set is read back, and unset removes it", async () => {
    await fc.assert(
      fc.property(
        fc.array(segment, { minLength: 1, maxLength: 5 }),
        leaf,
        (segments, value) => {
          const target = {};
          setIn(target, segments, value);
          expect(getIn(target, segments)).toBe(value);
          expect(unsetIn(target, segments)).toBe(true);
          expect(getIn(target, segments)).toBeUndefined();
        },
      ),
      fuzz(),
    );
  });

  test("no path reaches a prototype", async () => {
    const before = Object.getOwnPropertyNames(Object.prototype).sort();
    const arrayBefore = Object.getOwnPropertyNames(Array.prototype).sort();
    await fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            fc.string({ maxLength: 8 }),
            fc.constantFrom("__proto__", "constructor", "prototype", "0"),
          ),
          { minLength: 1, maxLength: 5 },
        ),
        (segments) => {
          const target = {};
          for (const action of [
            () => setIn(target, segments, "polluted"),
            () => getIn(target, segments),
            () => unsetIn(target, segments),
          ]) {
            try {
              action();
            } catch (error) {
              expect(error).toBeInstanceOf(TypeError);
              expect((error as Error).message).toBe("Unsafe object path");
            }
          }
          expect(Object.getOwnPropertyNames(Object.prototype).sort()).toEqual(
            before,
          );
          expect(Object.getOwnPropertyNames(Array.prototype).sort()).toEqual(
            arrayBefore,
          );
          expect(Object.getPrototypeOf({})).toBe(Object.prototype);
        },
      ),
      fuzz(),
    );
  });
});

describe("boxes (fuzz)", () => {
  test("a document written as boxes assembles to the same document", async () => {
    await fc.assert(
      fc.property(document, (value) => {
        expect(assemble(boxesOf(value))).toEqual(value);
      }),
      fuzz(),
    );
  });

  test("the changes between two documents turn the first into the second", async () => {
    await fc.assert(
      fc.property(document, document, (before, after) => {
        expect(diff(before, before)).toEqual([]);
        const boxes = new Map(boxesOf(before));
        for (const [key, value] of diff(before, after)) {
          if (value === undefined) boxes.delete(key);
          else boxes.set(key, pack(value));
        }
        expect(assemble([...boxes])).toEqual(after);
      }),
      fuzz(),
    );
  });

  test("no box value makes unpack throw", async () => {
    await fc.assert(
      fc.property(
        fc.oneof(fc.string({ unit: "binary" }), fc.json(), fc.uint8Array()),
        (value) => {
          expect(() => unpack(value)).not.toThrow();
        },
      ),
      fuzz(),
    );
  });
});

describe("chunks (fuzz)", () => {
  test("the chunks of a value join to the value and none is too long", async () => {
    await fc.assert(
      fc.property(
        fc.string({ maxLength: 400 }),
        fc.integer({ min: 1, max: 64 }),
        (value, size) => {
          const chunks = chunkValue(value, size);
          expect(chunks.join("")).toBe(value);
          for (const chunk of chunks) {
            expect(chunk.length).toBeGreaterThan(0);
            expect(chunk.length).toBeLessThanOrEqual(size);
          }
        },
      ),
      fuzz(),
    );
  });

  test("a key and each chunk of its value fit one call", async () => {
    await fc.assert(
      fc.property(
        fc.string({ maxLength: 64 }),
        fc.string({ maxLength: 6000 }),
        (key, value) => {
          const chunks = chunkKeyValue(key, value);
          expect(chunks.join("")).toBe(value);
          for (const chunk of chunks) {
            expect(key.length + chunk.length).toBeLessThanOrEqual(
              Number(MAX_ABI_SIZE),
            );
          }
        },
      ),
      fuzz(0.2),
    );
  });
});
