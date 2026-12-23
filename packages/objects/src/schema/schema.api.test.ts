import { ABIType } from "algosdk";
import { describe, expect, test } from "vitest";

import {
  abiTypeOf,
  arc4TypeOf,
  collectStructs,
  CompiledSchema,
  fromABIValue,
  SchemaPathError,
  toABIValue,
  toArc56Structs,
  toPuyaTs,
  type JSONSchema,
} from "./index.js";

const schema = {
  type: "object",
  properties: {
    bear: { $ref: "#/$defs/Bear" },
    tags: { type: "array", items: { type: "string" } },
  },
  $defs: {
    Bear: {
      type: "object",
      properties: {
        name: { type: "string", minLength: 8, maxLength: 8 },
        count: { type: "integer", format: "uint64" },
      },
    },
  },
} satisfies JSONSchema;

describe("schema ABI helpers", () => {
  const compiled = new CompiledSchema(schema);

  test("exposes ARC-4 type strings and algosdk ABI types", () => {
    expect(arc4TypeOf(compiled, "bear")).toBe("(uint64,byte[8])");
    expect(abiTypeOf(compiled, "bear")).toBeInstanceOf(ABIType);
    expect(compiled.arc4TypeOf("tags")).toBe("string[]");
  });

  test("converts object-shaped values to ABI tuples and back", () => {
    const object = { count: 9_007_199_254_740_993n, name: "Polar" };
    const abiValue = toABIValue(compiled, "bear", object) as unknown[];
    expect(abiValue[0]).toBe(object.count);
    expect(abiValue[1]).toEqual(new TextEncoder().encode("Polar\0\0\0"));

    const bytes = abiTypeOf(compiled, "bear").encode(abiValue as never);
    const decoded = abiTypeOf(compiled, "bear").decode(bytes);
    expect(fromABIValue(compiled, "bear", decoded)).toEqual(object);
    expect(compiled.fromABIValue("bear", decoded)).toEqual(object);
  });

  test("refuses paths not covered by the schema", () => {
    expect(() => arc4TypeOf(compiled, "unknown")).toThrow(SchemaPathError);
    expect(() => toABIValue(compiled, "bear.missing", {})).toThrow(
      "Schema does not cover path 'bear.missing'",
    );
  });
});

describe("schema code generation", () => {
  test("collects named structs and emits ARC-56 tuple types", () => {
    expect(collectStructs(schema).map(({ name }) => name)).toEqual([
      "Bear",
      "Root",
    ]);
    expect(toArc56Structs(schema)).toEqual({
      Bear: {
        name: "Bear",
        elements: [
          { name: "count", type: "uint64" },
          { name: "name", type: "byte[8]" },
        ],
      },
      Root: {
        name: "Root",
        elements: [
          { name: "bear", type: "(uint64,byte[8])" },
          { name: "tags", type: "string[]" },
        ],
      },
    });
  });

  test("emits puya-ts structs in canonical field order", () => {
    const generated = toPuyaTs(schema);
    expect(generated).toContain(
      'export class Bear extends arc4.Struct<{\n  "count": arc4.Uint64;\n  "name": arc4.StaticBytes<8>;\n}> {}',
    );
    expect(generated).toContain('"bear": Bear;');
    expect(generated).toContain('"tags": arc4.DynamicArray<arc4.Str>;');
    expect(generated).toContain("export class Root extends arc4.Struct<");
  });
});
