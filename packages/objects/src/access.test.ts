import { describe, expect, test } from "vitest";
import { getIn, setIn, unsetIn } from "./access.js";

describe("object path access", () => {
  test("reads and writes nested values and creates sparse arrays", () => {
    const value: { items?: unknown[] } = {};
    setIn(value, ["items", "2", "name"], "pear");
    const items = value.items!;

    expect(items).toHaveLength(3);
    expect(0 in items).toBe(false);
    expect(1 in items).toBe(false);
    expect(items[2]).toEqual({ name: "pear" });
    expect(getIn(value, ["items", "2", "name"])).toBe("pear");
    expect(getIn(value, ["items", "1"])).toBeUndefined();
  });

  test("unsets array entries without shifting indexes", () => {
    const value = { items: ["a", "b", "c"] };

    expect(unsetIn(value, ["items", "1"])).toBe(true);
    expect(value.items).toHaveLength(3);
    expect(1 in value.items).toBe(false);
    expect(value.items[2]).toBe("c");
  });

  test("rejects prototype-sensitive path segments before access or mutation", () => {
    const target: Record<string, unknown> = {};

    for (const segment of ["__proto__", "constructor", "prototype"]) {
      expect(() => getIn(target, [segment])).toThrow("Unsafe object path");
      expect(() => unsetIn(target, [segment])).toThrow("Unsafe object path");
      expect(() => setIn(target, [segment, "polluted"], true)).toThrow(
        "Unsafe object path",
      );
    }

    expect(Object.prototype).not.toHaveProperty("polluted");
    expect(target).toEqual({});
  });
});
