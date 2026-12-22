import { expect, test, describe } from "vitest";
import { assemble, deepMerge, diff, toJsonSafe } from "./state";
import { ASSEMBLE, DIFF } from "./state.fixtures";

describe("storekit/objects/state", () => {
  test("assemble", () => {
    ASSEMBLE.map(({ args, expected }) => {
      expect(assemble(args)).toEqual(expected);
      expect(Object.keys(assemble(args))).toEqual(Object.keys(expected));
    });
  });
  test("diff", () => {
    DIFF.map(({ args, expected }) => {
      expect(diff(...args)).toEqual(expected);
    });
  });
  test("toJsonSafe turns the integers of the codec into JSON values", () => {
    const big = 2n ** 64n - 1n;
    expect(
      toJsonSafe({
        count: 5n,
        edge: BigInt(Number.MAX_SAFE_INTEGER),
        big,
        rows: [{ at: 1n, on: true, tag: "x" }, null],
        text: "5",
      }),
    ).toEqual({
      count: 5,
      edge: Number.MAX_SAFE_INTEGER,
      // Too large for a number: the decimal string, which the codec takes.
      big: "18446744073709551615",
      rows: [{ at: 1, on: true, tag: "x" }, null],
      text: "5",
    });
    expect(() => JSON.stringify(toJsonSafe({ big }))).not.toThrow();
    expect(toJsonSafe(undefined)).toBeUndefined();
  });
  test("diff removes a leaf that becomes a container, and back", () => {
    expect(diff({ what: 1 }, { what: [1, 2] })).toEqual([
      ["o_what", undefined],
      ["o_what[0]", 1],
      ["o_what[1]", 2],
    ]);
    expect(diff({ what: { a: 1 } }, { what: "x" })).toEqual([
      ["o_what.a", undefined],
      ["o_what", "x"],
    ]);
  });
  test("deepMerge", () => {
    ASSEMBLE.map(({ args }) => {
      const result = deepMerge({ a: args[0] }, { b: args[1] });
      expect(result).toBeDefined();
    });
  });
});
