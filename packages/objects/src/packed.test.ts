import algosdk from "algosdk";
import { describe, expect, test } from "vitest";
import {
  appendBoxes,
  classifyBoxName,
  decodeListMeta,
  decodeRecords,
  diffRecords,
  encodeRecords,
  LIST_BOX_SIZE,
  listDataBoxName,
  listMBR,
  listMetaBoxName,
  listMetaMBR,
  listMetaSize,
  locateRecord,
  splitRecords,
  toPaths,
  type ListMeta,
} from "./index.js";
import { planList, readList } from "./packed.js";
import { CompiledSchema, SchemaCompileError } from "./schema/index.js";
import type { JSONSchema } from "./schema/types.js";

const sighting: JSONSchema = {
  type: "object",
  properties: {
    at: { type: "integer", format: "uint64" },
    weight: { type: "integer", format: "uint16" },
    tagged: { type: "boolean" },
    code: { type: "string", minLength: 4, maxLength: 4 },
  },
};
const schema = new CompiledSchema({
  type: "object",
  properties: {
    name: { type: "string" },
    bear: {
      type: "object",
      properties: {
        sightings: {
          type: "array",
          "x-storekit-list": "superbox",
          items: sighting,
        },
      },
    },
  },
});
const PATH = "bear.sightings";
const META_TYPE = algosdk.ABIType.from(
  "(uint16[],uint64,uint64,uint64,string)",
);

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

describe("packed arrays in a schema", () => {
  test("the marker gives the size and the type of a record", () => {
    // uint64 + uint16 + bool + byte[4]
    expect(schema.packed(PATH)).toEqual({
      recordSize: 8 + 2 + 1 + 4,
      recordType: "(uint64,uint16,bool,byte[4])",
      layout: "superbox",
    });
    expect(schema.packed("name")).toBeNull();
    expect(schema.packed("bear")).toBeNull();
    expect(schema.packed("bear.sightings.0")).toBeNull();
    expect(schema.packed("nothing")).toBeNull();
    expect(schema.packedPaths()).toEqual([PATH]);
  });

  test("a packed array is one path, whatever it holds", () => {
    const state = {
      name: "Bo",
      bear: { sightings: [{ at: 1, weight: 2, tagged: true, code: "ab" }] },
    };
    expect(toPaths(state, undefined, schema).sort()).toEqual([PATH, "name"]);
    expect(
      toPaths(
        { name: "Bo", bear: { sightings: [] } },
        undefined,
        schema,
      ).sort(),
    ).toEqual([PATH, "name"]);
  });

  test("items without a fixed size are refused", () => {
    const packedOf = (items: JSONSchema): JSONSchema => ({
      type: "object",
      properties: {
        list: { type: "array", "x-storekit-list": "superbox", items },
      },
    });
    for (const items of [
      { type: "string" },
      { type: "array", items: { type: "boolean" } },
      {
        type: "object",
        properties: { note: { type: "string" } },
      },
    ] as JSONSchema[]) {
      expect(() => new CompiledSchema(packedOf(items))).toThrow(
        SchemaCompileError,
      );
    }
    // Fixed-size items of every kind are taken.
    expect(
      new CompiledSchema(
        packedOf({
          type: "array",
          minItems: 3,
          maxItems: 3,
          items: { type: "integer", format: "uint32" },
        }),
      ).packed("list"),
    ).toEqual({ recordSize: 12, recordType: "uint32[3]", layout: "superbox" });
  });

  test("a packed array has a place of its own", () => {
    const packed = {
      type: "array",
      "x-storekit-list": "superbox",
      items: { type: "boolean" },
    } as JSONSchema;
    // Not the root, not inside an array, not inside a `whole` box, not of
    // a fixed length.
    expect(() => new CompiledSchema(packed)).toThrow(SchemaCompileError);
    expect(
      () =>
        new CompiledSchema({
          type: "object",
          properties: { rows: { type: "array", items: packed } },
        }),
    ).toThrow(SchemaCompileError);
    expect(
      () =>
        new CompiledSchema({
          type: "object",
          "x-storekit-box": "whole",
          properties: { list: packed },
        }),
    ).toThrow(SchemaCompileError);
    expect(
      () =>
        new CompiledSchema({
          type: "object",
          properties: {
            list: { ...packed, minItems: 2, maxItems: 2 } as JSONSchema,
          },
        }),
    ).toThrow(SchemaCompileError);
  });

  test("records go to bytes and back", () => {
    const items = [
      { at: 1n, weight: 300n, tagged: true, code: "abcd" },
      { at: 2n ** 60n, weight: 0n, tagged: false, code: "x" },
    ];
    const records = encodeRecords(schema, PATH, items);
    expect(records.map((record) => record.length)).toEqual([15, 15]);
    const bytes = new Uint8Array(30);
    bytes.set(records[0]);
    bytes.set(records[1], 15);
    expect(decodeRecords(schema, PATH, bytes)).toEqual(items);
    expect(() => decodeRecords(schema, PATH, bytes.slice(1))).toThrow(
      TypeError,
    );
    expect(() => encodeRecords(schema, "name", [])).toThrow(TypeError);
    expect(splitRecords(new Uint8Array(), 15)).toEqual([]);
  });
});

describe("the boxes of a record list", () => {
  test("names", () => {
    expect(text(listMetaBoxName("a.b"))).toBe("s_a.b.meta");
    expect(text(listDataBoxName("a.b", 12))).toBe("s_a.b[12]");
    expect(classifyBoxName("s_a.b.meta")).toEqual({
      kind: "list-meta",
      path: "a.b",
      layout: "superbox",
    });
    expect(classifyBoxName(listDataBoxName("a_b", 3))).toEqual({
      kind: "list-data",
      path: "a_b",
      box: 3,
      layout: "superbox",
    });
    // A list whose own name ends like a box suffix.
    expect(classifyBoxName("s_a.meta.meta")).toEqual({
      kind: "list-meta",
      path: "a.meta",
      layout: "superbox",
    });
    expect(classifyBoxName("s_a[0][7]")).toEqual({
      kind: "list-data",
      path: "a[0]",
      box: 7,
      layout: "superbox",
    });
    expect(classifyBoxName("o_a.b")).toEqual({ kind: "field", path: "a.b" });
    expect(classifyBoxName("p_a[01]").kind).toBe("unknown");
    expect(classifyBoxName("p_a").kind).toBe("unknown");
    expect(classifyBoxName("p_a.free[2]")).toEqual({
      kind: "list-free",
      path: "a",
      box: 2,
      layout: "packedlist",
    });
    expect(classifyBoxName("q_a.meta")).toEqual({
      kind: "list-meta",
      path: "a",
      layout: "orderedlist",
    });
    expect(classifyBoxName("q_a.order[12]")).toEqual({
      kind: "list-data",
      path: "a",
      box: 12,
      layout: "orderedlist",
    });
    expect(classifyBoxName("q_a.slots[3]")).toEqual({
      kind: "list-data",
      path: "a",
      box: 3,
      layout: "orderedlist",
    });
    expect(classifyBoxName("b_a.meta")).toEqual({
      kind: "blob-meta",
      path: "a",
    });
    expect(classifyBoxName("b_a[12]")).toEqual({
      kind: "blob-data",
      path: "a",
      box: 12,
    });
    expect(classifyBoxName("reg_x").kind).toBe("unknown");
    // `s_` and `.meta` leave 57 bytes for the path.
    expect(() => listMetaBoxName("x".repeat(58))).toThrow(/limit is 64/);
    expect(listMetaBoxName("x".repeat(57)).length).toBe(64);
  });

  test("metadata", () => {
    const bytes = META_TYPE.encode([
      [2048, 0, 30],
      2078n,
      2048n,
      15n,
      "(uint64)",
    ]);
    const meta = decodeListMeta(bytes);
    expect(meta).toEqual({
      boxByteLengths: [2048, 0, 30],
      totalByteLength: 2078,
      maxBoxSize: 2048,
      recordSize: 15,
      recordType: "(uint64)",
    });
    expect(listMetaSize(3, "(uint64)")).toBe(bytes.length);
    expect(() => decodeListMeta(bytes.slice(0, 20))).toThrow(TypeError);
    expect(() => decodeListMeta(bytes.slice(0, bytes.length - 1))).toThrow(
      TypeError,
    );
  });

  test("where a record is, and where an append goes", () => {
    const meta: ListMeta = {
      boxByteLengths: [32, 0, 16],
      totalByteLength: 48,
      maxBoxSize: 40,
      recordSize: 16,
      recordType: "x",
    };
    expect(locateRecord(meta, 0)).toEqual({ box: 0, offset: 0 });
    expect(locateRecord(meta, 1)).toEqual({ box: 0, offset: 16 });
    expect(locateRecord(meta, 2)).toEqual({ box: 2, offset: 0 });
    expect(() => locateRecord(meta, 3)).toThrow(RangeError);
    expect(() => locateRecord(meta, -1)).toThrow(RangeError);
    // A box takes two records of 16 bytes: one more fits in the last box,
    // the next ones start new boxes.
    expect(appendBoxes(meta, 16)).toEqual([2]);
    expect(appendBoxes(meta, 48)).toEqual([2, 3]);
    expect(
      appendBoxes({ ...meta, boxByteLengths: [], totalByteLength: 0 }, 16),
    ).toEqual([0]);
    // A full last box is still read.
    expect(
      appendBoxes({ ...meta, boxByteLengths: [32], totalByteLength: 32 }, 16),
    ).toEqual([0, 1]);
  });

  test("the deposit of a fresh list is that of its exact layout", () => {
    const perBox = Math.floor(LIST_BOX_SIZE / 15);
    const records = perBox * 2 + 5;
    const meta: ListMeta = {
      boxByteLengths: [perBox * 15, perBox * 15, 75],
      totalByteLength: records * 15,
      maxBoxSize: LIST_BOX_SIZE,
      recordSize: 15,
      recordType: "(uint64)",
    };
    expect(listMBR(PATH, records, 15, "(uint64)")).toBe(
      listMetaMBR(PATH, meta),
    );
    // An empty list is its metadata box alone.
    expect(listMBR(PATH, 0, 15, "(uint64)")).toBe(
      2500n +
        400n * BigInt(`s_${PATH}.meta`.length + listMetaSize(0, "(uint64)")),
    );
  });

  test("reads a list through an Algod client", async () => {
    const boxes = new Map<string, Uint8Array>([
      ["s_l.meta", META_TYPE.encode([[4, 0, 2], 6n, 4n, 2n, "uint16"])],
      ["s_l[0]", new Uint8Array([0, 1, 0, 2])],
      ["s_l[2]", new Uint8Array([0, 3])],
    ]);
    const reader = {
      getApplicationBoxes: () => {
        throw new Error("not used");
      },
      getApplicationBoxByName: (_app: bigint, name: Uint8Array) => ({
        do: async () => {
          const value = boxes.get(text(name));
          if (!value) {
            throw Object.assign(new Error("box not found"), { status: 404 });
          }
          return { value };
        },
      }),
    };
    const list = await readList(reader, 1n, "l");
    expect(Array.from(list!.bytes)).toEqual([0, 1, 0, 2, 0, 3]);
    expect(list!.meta.boxByteLengths).toEqual([4, 0, 2]);
    expect(await readList(reader, 1n, "none")).toBeNull();
    // Another failure than "no such box" is not hidden.
    const broken = {
      ...reader,
      getApplicationBoxByName: () => ({
        do: async () => {
          throw Object.assign(new Error("down"), { status: 500 });
        },
      }),
    };
    await expect(readList(broken, 1n, "l")).rejects.toThrow("down");
  });
});

describe("changes to a record list", () => {
  const r = (...values: number[]) => values.map((v) => new Uint8Array([v, v]));
  const show = (changes: ReturnType<typeof diffRecords>) =>
    changes.map((change) =>
      change.kind === "delete"
        ? `delete ${change.index}`
        : change.kind === "set"
          ? `set ${change.index}=${change.record[0]}`
          : `append ${change.records.map((record) => record[0]).join(",")}`,
    );

  test("the smallest cases", () => {
    expect(show(diffRecords(r(1, 2, 3), r(1, 2, 3)))).toEqual([]);
    expect(show(diffRecords(r(), r(1, 2)))).toEqual(["append 1,2"]);
    expect(show(diffRecords(r(1, 2), r(1, 2, 3)))).toEqual(["append 3"]);
    expect(show(diffRecords(r(1, 2, 3), r(1, 3)))).toEqual(["delete 1"]);
    expect(show(diffRecords(r(1, 2, 3), r()))).toEqual([
      "delete 2",
      "delete 1",
      "delete 0",
    ]);
    // The same number of records: replaced where they are.
    expect(show(diffRecords(r(1, 2, 3), r(1, 9, 3)))).toEqual(["set 1=9"]);
    expect(show(diffRecords(r(1, 2, 3), r(1, 9, 3, 4)))).toEqual([
      "set 1=9",
      "append 4",
    ]);
  });

  test("a plan names the boxes of each call", () => {
    const shape = { recordSize: 2, recordType: "uint16" };
    const created = planList("l", null, r(1, 2), shape);
    expect(created.ops.map((op) => [op.kind, op.touched])).toEqual([
      ["create", []],
      ["append", [0]],
    ]);
    expect(created.meta).toMatchObject({
      boxByteLengths: [4],
      totalByteLength: 4,
      maxBoxSize: LIST_BOX_SIZE,
    });

    const current = {
      meta: {
        boxByteLengths: [4, 0, 2],
        totalByteLength: 6,
        maxBoxSize: 4,
        recordSize: 2,
        recordType: "uint16",
      },
      bytes: new Uint8Array([1, 1, 2, 2, 3, 3]),
    };
    // One record fewer: a delete, and the box of the record shrinks.
    const shorter = planList("l", current, r(1, 3), shape);
    expect(shorter.ops.map((op) => [op.kind, op.touched])).toEqual([
      ["delete", [0]],
    ]);
    expect(shorter.meta!.boxByteLengths).toEqual([2, 0, 2]);

    // A record gone and three new ones: a delete, then an append that
    // fills the last box and starts a new one.
    const changed = planList("l", current, r(1, 3, 4, 5, 6), shape);
    expect(changed.ops.map((op) => [op.kind, op.touched])).toEqual([
      ["delete", [0]],
      ["append", [2, 3]],
    ]);
    expect(changed.meta!.boxByteLengths).toEqual([2, 0, 4, 4]);
    expect(changed.meta!.totalByteLength).toBe(10);

    // A record changed: replaced where it is, in its own box.
    const replaced = planList("l", current, r(1, 2, 9), shape);
    expect(replaced.ops.map((op) => [op.kind, op.touched])).toEqual([
      ["set", [2]],
    ]);
    expect(replaced.meta).toEqual(current.meta);

    // Removal: the data boxes from the last one, then nothing is left.
    const removed = planList("l", current, null, shape);
    expect(removed.ops.map((op) => [op.kind, op.touched])).toEqual([
      ["drop", [2, 0]],
    ]);
    expect(removed.meta).toBeNull();
    expect(planList("l", null, null, shape)).toEqual({ ops: [], meta: null });

    // Another record size: the list is dropped and made again.
    const reshaped = planList("l", current, [new Uint8Array(3)], {
      recordSize: 3,
      recordType: "byte[3]",
    });
    expect(reshaped.ops.map((op) => op.kind)).toEqual([
      "drop",
      "create",
      "append",
    ]);
    expect(reshaped.meta!.recordSize).toBe(3);

    // Appends are cut to what the arguments of one call hold.
    const many = planList(
      "l",
      null,
      Array.from({ length: 30 }, () => new Uint8Array(100)),
      { recordSize: 100, recordType: "byte[100]" },
    );
    const appends = many.ops.filter((op) => op.kind === "append");
    expect(appends.map((op) => op.records.length)).toEqual([2000, 1000]);
    expect(() =>
      planList("l", null, [new Uint8Array(2048)], {
        recordSize: 2048,
        recordType: "byte[2048]",
      }),
    ).toThrow(/does not fit in one call/);
  });
});
