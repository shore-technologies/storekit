import { expect, test, describe } from "vitest";
import { pack, unpack, assemble } from "./state";
import { PREFIX } from "./constants";

describe("On-chain value codec", () => {
  test("pack stores only the raw value (no timestamp envelope)", () => {
    const value = { foo: "bar" };
    const packed = pack(value);
    // No `t` field — just the JSON-encoded value.
    expect(packed).toBe(JSON.stringify(value));
    expect(unpack(packed)).toEqual(value);
  });

  test("unpack reads legacy {v,t} envelopes for back-compat", () => {
    const legacyEnvelope = JSON.stringify({ v: 42, t: 1700000000000 });
    expect(unpack(legacyEnvelope)).toBe(42);
  });

  test("unpack handles legacy bare-numeric strings", () => {
    expect(unpack("123")).toBe(123);
  });

  test("assemble reconstructs nested state from raw-packed values", () => {
    const kvs: [string, string][] = [
      [`${PREFIX}a`, pack(1)],
      [`${PREFIX}b`, pack("hello")],
      [`${PREFIX}nested.x`, pack(true)],
    ];
    const result = assemble<any>(kvs);
    expect(result).toEqual({ a: 1, b: "hello", nested: { x: true } });
  });
});
