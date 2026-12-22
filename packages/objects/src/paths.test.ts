import { expect, test, describe } from "vitest";
import {
  escapeSegment,
  normalizePath,
  toPaths,
  toSegments,
  unescapeSegment,
} from "./paths";
import { assemble, diff } from "./state";
import { PREFIX } from "./constants";

describe("storekit/objects/paths", () => {
  test("PREFIX is the ARC-87 prefix", () => {
    expect(PREFIX).toBe("o_");
  });

  test("toPaths emits canonical [N] indices and escapes reserved segments", () => {
    expect(toPaths({ alice: 1, blobs: ["a", "b"] })).toEqual([
      "alice",
      "blobs[0]",
      "blobs[1]",
    ]);
    expect(toPaths({ "a.b": 1, "c[0]": 2, plain: 3 })).toEqual([
      "${a.b}",
      "${c[0]}",
      "plain",
    ]);
    expect(toPaths({ "a.b": { c: [1] } })).toEqual(["${a.b}.c[0]"]);
  });

  test("escapeSegment / unescapeSegment", () => {
    for (const s of ["a.b", "c[0]", "d]", "$x", "{y"]) {
      expect(escapeSegment(s)).toBe(`\${${s}}`);
      expect(unescapeSegment(escapeSegment(s))).toBe(s);
    }
    expect(escapeSegment("plain")).toBe("plain");
    // `}` alone is not reserved
    expect(escapeSegment("a}b")).toBe("a}b");
  });

  test("normalizePath rewrites [N] to .N outside ${...} spans", () => {
    expect(normalizePath("o_blobs[1]")).toBe("o_blobs.1");
    expect(normalizePath("o_blobs.1")).toBe("o_blobs.1");
    expect(normalizePath("o_${a[1].b}")).toBe("o_${a[1].b}");
    expect(normalizePath("o_${a[1]}[2]")).toBe("o_${a[1]}.2");
    expect(normalizePath("a[0][1].b[2]")).toBe("a.0.1.b.2");
  });

  test("toSegments splits and unescapes", () => {
    expect(toSegments("a[1].b")).toEqual(["a", "1", "b"]);
    expect(toSegments("a.1.b")).toEqual(["a", "1", "b"]);
    expect(toSegments("${a.b}.c[0]")).toEqual(["a.b", "c", "0"]);
  });

  test("assemble accepts [N] and .N interchangeably", () => {
    const a = assemble<{ blobs: string[] }>([
      ["o_blobs[0]", '"x"'],
      ["o_blobs[1]", '"y"'],
    ]);
    const b = assemble<{ blobs: string[] }>([
      ["o_blobs.0", '"x"'],
      ["o_blobs.1", '"y"'],
    ]);
    expect(a).toEqual({ blobs: ["x", "y"] });
    expect(a).toEqual(b);
  });

  test("escaped keys round-trip through diff and assemble", () => {
    const obj: Record<string, unknown> = {
      "a.b": 1,
      nested: { "c[0]": "v" },
    };
    const changes = diff({}, obj);
    expect(changes.map(([k]) => k).sort()).toEqual([
      "o_${a.b}",
      "o_nested.${c[0]}",
    ]);
    const kvs = changes.map(
      ([k, v]) => [k, JSON.stringify(v)] as [string, string],
    );
    expect(assemble(kvs)).toEqual(obj);
  });
});
