import { describe, expect, test } from "vitest";

import { diff } from "./state.js";
import { toPaths } from "./paths.js";
import { CompiledSchema } from "./schema/index.js";

describe("storekit/objects schema integration", () => {
  const compiled = new CompiledSchema({
    schema: {
      type: "object",
      properties: {
        counters: {
          type: "object",
          properties: {
            a: { type: "integer", format: "uint64" },
            b: { type: "integer", format: "uint64" },
          },
        },
        profile: {
          type: "object",
          "x-storekit-box": "whole",
          properties: {
            name: { type: "string" },
            age: { type: "integer", format: "uint8" },
          },
        },
      },
    },
    url: "https://example.com/schema.json",
  });

  test("toPaths stops at 'whole' subtree", () => {
    const state = {
      counters: { a: 1, b: 2 },
      profile: { name: "Grizzly", age: 5 },
      extra: { z: 9 }, // not in schema -> falls back to per-leaf
    };
    const paths = toPaths(state, undefined, compiled);
    expect(paths).toContain("counters.a");
    expect(paths).toContain("counters.b");
    expect(paths).toContain("profile");
    expect(paths).not.toContain("profile.name");
    expect(paths).not.toContain("profile.age");
    expect(paths).toContain("extra.z");
  });

  test("diff emits a single change at 'whole' box root", () => {
    const a = {
      counters: { a: 1, b: 2 },
      profile: { name: "Grizzly", age: 5 },
    };
    const b = {
      counters: { a: 1, b: 2 },
      profile: { name: "Polar", age: 6 },
    };
    const changes = diff(a, b, { schema: compiled });
    const keys = changes.map(([k]) => k);
    expect(keys).toEqual(["o_profile"]);
    expect(changes[0][1]).toEqual({ name: "Polar", age: 6 });
  });

  test("diff with no schema falls back to per-leaf", () => {
    const a = { profile: { name: "Grizzly", age: 5 } };
    const b = { profile: { name: "Polar", age: 6 } };
    const changes = diff(a, b);
    const keys = changes.map(([k]) => k).sort();
    expect(keys).toEqual(["o_profile.age", "o_profile.name"]);
  });

  test("partial schema: untyped subtree still works", () => {
    const a = { counters: { a: 1 }, untyped: { foo: "bar" } };
    const b = { counters: { a: 2 }, untyped: { foo: "baz" } };
    const changes = diff(a, b, { schema: compiled });
    const keys = changes.map(([k]) => k).sort();
    expect(keys).toEqual(["o_counters.a", "o_untyped.foo"]);
  });
});
