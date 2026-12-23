import { describe, expect, test } from "vitest";
import {
  orderedListDeposit,
  orderedListMetaBoxName,
  planOrderedList,
  readOrderedList,
  type OrderedListSnapshot,
} from "./orderedlist.js";

const text = (name: Uint8Array) => new TextDecoder().decode(name);
const record = (value: number) => new Uint8Array([value]);
const shape = { recordSize: 1, recordType: "byte" };

function header(): Uint8Array {
  const bytes = new Uint8Array(32);
  const view = new DataView(bytes.buffer);
  bytes[0] = 2;
  bytes[1] = 2;
  view.setUint16(2, 1820);
  view.setUint16(4, 1);
  view.setUint16(6, 1024);
  view.setUint16(8, 768);
  view.setUint32(10, 3);
  view.setUint32(14, 3);
  view.setUint16(18, 1);
  view.setUint16(20, 1);
  view.setUint16(22, 28);
  bytes.set(new TextEncoder().encode("byte"), 24);
  view.setUint16(28, 0);
  view.setUint16(30, 3);
  return bytes;
}

function reader(boxes: Map<string, Uint8Array>) {
  return {
    getApplicationBoxByName: (_app: bigint, name: Uint8Array) => ({
      do: async () => {
        const value = boxes.get(text(name));
        if (!value)
          throw Object.assign(new Error("box not found"), { status: 404 });
        return { value };
      },
    }),
  } as any;
}

function snapshot(records: number[]): OrderedListSnapshot {
  const planned = planOrderedList(
    "rows",
    null,
    records.map(record),
    shape,
  ).snapshot!;
  return planned;
}

describe("OrderedList box reads", () => {
  test("reads the directory, order page and fixed slots", async () => {
    const slots = new Uint8Array(228 + 3);
    slots[0] = 0xe0;
    slots.set([10, 20, 30], 228);
    const boxes = new Map([
      ["q_rows.meta", header()],
      ["q_rows.order[0]", new Uint8Array([0, 0, 0, 1, 0, 2])],
      ["q_rows.slots[0]", slots],
    ]);
    const list = await readOrderedList(reader(boxes), 4n, "rows");
    expect(list?.order).toEqual([
      { id: 0, record: record(10) },
      { id: 1, record: record(20) },
      { id: 2, record: record(30) },
    ]);
    expect(list?.meta.pages[0].ids).toEqual([0, 1, 2]);
    expect(orderedListMetaBoxName("rows")).toEqual(
      new TextEncoder().encode("q_rows.meta"),
    );
  });

  test("returns null when the metadata box is absent", async () => {
    expect(await readOrderedList(reader(new Map()), 4n, "missing")).toBeNull();
  });
});

describe("OrderedList planning", () => {
  test("creates then inserts fixed-size records with bounded references", () => {
    const plan = planOrderedList("rows", null, [record(1), record(2)], shape);
    expect(plan.ops.map((op) => op.kind)).toEqual(["create", "insert"]);
    expect(plan.ops[1]).toMatchObject({
      kind: "insert",
      pos: 0,
      reuse: new Uint8Array(),
    });
    expect(plan.snapshot?.order.map((entry) => entry.id)).toEqual([0, 1]);
    expect(plan.ops.every((op) => op.boxNames.length <= 6)).toBe(true);
  });

  test("batches initial records without exceeding box-reference limits", () => {
    const records = Array.from({ length: 2000 }, (_, index) =>
      record(index % 251),
    );
    const plan = planOrderedList("rows", null, records, shape);
    const inserts = plan.ops.filter((op) => op.kind === "insert");
    expect(inserts.map((op) => op.records.length)).toEqual([1900, 100]);
    expect(inserts.every((op) => op.boxNames.length <= 6)).toBe(true);
    expect(plan.snapshot?.order).toHaveLength(2000);
  });

  test("sets a changed record without moving its stable slot", () => {
    const plan = planOrderedList(
      "rows",
      snapshot([1, 2, 3]),
      [record(1), record(9), record(3)],
      shape,
    );
    expect(plan.ops.map((op) => op.kind)).toEqual(["set"]);
    expect(plan.ops[0]).toMatchObject({
      kind: "set",
      id: 1,
      record: record(9),
    });
    expect(plan.snapshot?.order.map((entry) => entry.record[0])).toEqual([
      1, 9, 3,
    ]);
  });

  test("updates a replacement in place while inserting a new record", () => {
    const plan = planOrderedList(
      "rows",
      snapshot([1, 2, 3]),
      [record(1), record(9), record(3), record(4)],
      shape,
    );
    expect(plan.ops.map((op) => op.kind)).toEqual(["set", "insert"]);
    expect(plan.snapshot?.order.map((entry) => entry.record[0])).toEqual([
      1, 9, 3, 4,
    ]);
  });

  test("moves existing records and inserts into the requested order", () => {
    const moved = planOrderedList(
      "rows",
      snapshot([1, 2, 3]),
      [record(3), record(1), record(2)],
      shape,
    );
    expect(moved.ops.map((op) => op.kind)).toEqual(["move"]);
    expect(moved.snapshot?.order.map((entry) => entry.record[0])).toEqual([
      3, 1, 2,
    ]);

    const inserted = planOrderedList(
      "rows",
      snapshot([1, 2, 3]),
      [record(1), record(9), record(2), record(3)],
      shape,
    );
    expect(inserted.ops.map((op) => op.kind)).toEqual(["insert"]);
    expect(inserted.snapshot?.order.map((entry) => entry.record[0])).toEqual([
      1, 9, 2, 3,
    ]);
  });

  test("removes obsolete records and computes their deposit from live boxes", () => {
    const current = snapshot([1, 2, 3]);
    const plan = planOrderedList(
      "rows",
      current,
      [record(1), record(3)],
      shape,
    );
    expect(plan.ops.map((op) => op.kind)).toEqual(["move", "remove"]);
    expect(plan.snapshot?.order.map((entry) => entry.record[0])).toEqual([
      1, 3,
    ]);
    expect(plan.deposit).toBe(orderedListDeposit("rows", plan.snapshot!));
  });

  test("drops all pages and slot boxes in groups of at most four", () => {
    const plan = planOrderedList("rows", snapshot([1, 2, 3]), null, shape);
    const drops = plan.ops.filter((op) => op.kind === "drop");
    expect(drops.length).toBe(1);
    expect(drops[0].boxNames.length).toBeLessThanOrEqual(5);
    expect(plan.snapshot).toBeNull();
  });
});
