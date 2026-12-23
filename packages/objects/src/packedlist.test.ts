import { describe, expect, test } from "vitest";
import {
  decodePackedListMeta,
  packedListDeposit,
  packedListFreeBoxName,
  packedListMetaBoxName,
  packedListRecords,
  planPackedList,
  readPackedList,
  type PackedListMeta,
  type PackedListSnapshot,
} from "./packedlist.js";

const text = (name: Uint8Array) => new TextDecoder().decode(name);
const record = (value: number) => new Uint8Array([value]);
const shape = { recordSize: 1, recordType: "byte" };

function metaBytes(
  high: number,
  holes: number,
  version = 1,
  valueSize = 2,
  valueSchema = "uint16",
): Uint8Array {
  const schema = new TextEncoder().encode(valueSchema);
  const bytes = new Uint8Array(21 + schema.length);
  const view = new DataView(bytes.buffer);
  bytes[0] = version;
  view.setUint16(1, valueSize);
  view.setUint16(3, Math.floor(2048 / valueSize));
  view.setBigUint64(5, BigInt(high));
  view.setBigUint64(13, BigInt(holes));
  bytes.set(schema, 21);
  return bytes;
}

function snapshot(
  slots: Array<Uint8Array | null>,
  holes = slots.filter((slot) => slot === null).length,
): PackedListSnapshot {
  const meta: PackedListMeta = {
    valueSize: 1,
    valuesPerBox: 2048,
    high: slots.length,
    holes,
    valueSchema: "byte",
    dropping: false,
  };
  return { meta, slots };
}

describe("PackedList metadata and reads", () => {
  test("decodes header values and recognizes a drop in progress", () => {
    expect(decodePackedListMeta(metaBytes(3, 1))).toMatchObject({
      valueSize: 2,
      valuesPerBox: 1024,
      high: 3,
      holes: 1,
      valueSchema: "uint16",
      dropping: false,
    });
    expect(decodePackedListMeta(metaBytes(5, 1, 0))).toMatchObject({
      high: 5,
      holes: 1,
      dropping: true,
    });
    expect(() => decodePackedListMeta(new Uint8Array(20))).toThrow(TypeError);
  });

  test("names metadata and bitmap boxes with the PackedList prefix", () => {
    expect(text(packedListMetaBoxName("users"))).toBe("p_users.meta");
    expect(text(packedListFreeBoxName("users", 2))).toBe("p_users.free[2]");
  });

  test("reads data and marks deleted slots from the bitmap", async () => {
    const boxes = new Map<string, Uint8Array>([
      ["p_rows.meta", metaBytes(3, 1)],
      ["p_rows[0]", new Uint8Array([0, 1, 0, 2, 0, 3])],
      ["p_rows.free[0]", new Uint8Array([0b10])],
    ]);
    const reader = {
      getApplicationBoxByName: (_app: bigint, name: Uint8Array) => ({
        do: async () => {
          const value = boxes.get(text(name));
          if (!value)
            throw Object.assign(new Error("box not found"), { status: 404 });
          return { value };
        },
      }),
    } as any;

    const list = await readPackedList(reader, 5n, "rows");
    expect(list?.slots).toEqual([
      new Uint8Array([0, 1]),
      null,
      new Uint8Array([0, 3]),
    ]);
    expect(Array.from(packedListRecords(list!))).toEqual([0, 1, 0, 3]);
    expect(await readPackedList(reader, 5n, "missing")).toBeNull();
  });

  test("includes bitmap boxes in the deposit only for deleted slots", () => {
    const current = snapshot([record(1), null, record(3)]);
    expect(packedListDeposit("a", current.meta, current.slots)).toBeGreaterThan(
      packedListDeposit("a", snapshot([record(1), record(2), record(3)]).meta, [
        record(1),
        record(2),
        record(3),
      ]),
    );
  });
});

describe("PackedList planning", () => {
  test("creates then appends records with references to the touched boxes", () => {
    const plan = planPackedList("rows", null, [record(1), record(2)], shape);
    expect(plan.ops.map((op) => op.kind)).toEqual(["create", "append"]);
    expect(plan.ops[0].boxNames.map(text)).toEqual(["p_rows.meta"]);
    expect(plan.ops[1].boxNames.map(text)).toEqual([
      "p_rows.meta",
      "p_rows[0]",
    ]);
    expect(plan.snapshot?.slots).toEqual([record(1), record(2)]);
  });

  test("sets, removes and trims without shifting the remaining slots", () => {
    const plan = planPackedList(
      "rows",
      snapshot([record(1), record(2), record(3)]),
      [record(1), record(9)],
      shape,
    );
    expect(plan.ops.map((op) => op.kind)).toEqual(["set", "remove", "trim"]);
    expect(plan.ops[0]).toMatchObject({ kind: "set", index: 1 });
    expect(plan.ops[1]).toMatchObject({ kind: "remove", index: 2 });
    expect(plan.snapshot?.slots).toEqual([record(1), record(9)]);
  });

  test("inserts into an ordered JSON array by setting slots and appending", () => {
    const plan = planPackedList(
      "rows",
      snapshot([record(1), record(2), record(3)]),
      [record(1), record(9), record(2), record(3)],
      shape,
    );
    expect(plan.ops.map((op) => op.kind)).toEqual(["set", "set", "append"]);
    expect(plan.snapshot?.slots).toEqual([
      record(1),
      record(9),
      record(2),
      record(3),
    ]);
  });

  test("keeps sparse middle holes when their density is below the rebuild threshold", () => {
    const plan = planPackedList(
      "rows",
      snapshot([record(1), null, record(3)]),
      [record(1), record(2), record(3)],
      shape,
    );
    expect(plan.snapshot?.slots).toEqual([
      record(1),
      null,
      record(2),
      record(3),
    ]);
    expect(packedListRecords(plan.snapshot!)).toEqual(
      new Uint8Array([1, 2, 3]),
    );
  });

  test("rebuilds when holes reach half of the high-water mark", () => {
    const plan = planPackedList(
      "rows",
      snapshot([record(1), null, record(3), null]),
      [record(1), record(3)],
      shape,
    );
    expect(plan.ops.map((op) => op.kind)).toEqual(["drop", "create", "append"]);
    expect(plan.ops[0].boxNames.length).toBeLessThanOrEqual(8);
    expect(plan.snapshot?.slots).toEqual([record(1), record(3)]);
  });

  test("continues a list drop before creating the target layout", () => {
    const dropping = snapshot([], 1);
    dropping.meta.high = 3;
    dropping.meta.dropping = true;
    const plan = planPackedList("rows", dropping, [record(8)], shape);
    expect(plan.ops.map((op) => op.kind)).toEqual(["drop", "create", "append"]);
    expect(plan.ops[0].boxNames.map(text)).toEqual([
      "p_rows.meta",
      "p_rows.free[0]",
      "p_rows[0]",
    ]);
  });
});
