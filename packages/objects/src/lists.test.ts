import { describe, expect, test } from "vitest";
import {
  applyEngineOp,
  classifyBoxName,
  cloneEngineList,
  decodeRecords,
  encodeIds,
  encodeRecords,
  EngineBuilder,
  ENGINE_CALL_BYTES,
  ENGINE_GROUP_COST,
  engineCallCost,
  engineIds,
  freshListMBR,
  listDeposit,
  listRecords,
  planList,
  recordGaps,
  schemaBoxName,
  splitRecords,
  toPaths,
  type EngineCall,
  type EngineList,
  type ListOp,
  type ListShape,
  type StoreListSnapshot,
} from "./index.js";
import { CompiledSchema, SchemaCompileError } from "./schema/index.js";
import type { JSONSchema, StoreListLayout } from "./schema/types.js";

const LAYOUTS: StoreListLayout[] = ["superbox", "packedlist", "orderedlist"];
const TYPE = "(uint32,uint32)";
const shapeOf = (layout: StoreListLayout): ListShape => ({
  recordSize: 8,
  recordType: TYPE,
  layout,
});

/** A record of eight bytes that reads as `value`. */
const record = (value: number) => {
  const bytes = new Uint8Array(8);
  new DataView(bytes.buffer).setUint32(4, value);
  return bytes;
};
const values = (records: readonly Uint8Array[]) =>
  records.map((bytes) =>
    new DataView(bytes.buffer, bytes.byteOffset).getUint32(4),
  );
const kinds = (ops: readonly ListOp[]) => ops.map((op) => op.kind);
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

/** Plan `before` -> `after` on a list that holds `before`. */
function edit(layout: StoreListLayout, before: number[], after: number[]) {
  const first = planList(
    "scores",
    null,
    before.map(record),
    shapeOf(layout),
    true,
  );
  const plan = planList(
    "scores",
    first.snapshot,
    after.map(record),
    shapeOf(layout),
    true,
  );
  expect(values(listRecords(plan.snapshot!))).toEqual(after);
  return { first, plan };
}

describe("list arrays in a schema", () => {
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
            "x-storekit-list": "orderedlist",
            items: sighting,
          },
        },
      },
    },
  });
  const PATH = "bear.sightings";

  test("the marker gives the size, the type and the layout of a record", () => {
    // Fields in alphabetical order: at, code, tagged, weight.
    // uint64 + byte[4] + bool + uint16
    expect(schema.packed(PATH)).toEqual({
      recordSize: 15,
      recordType: "(uint64,byte[4],bool,uint16)",
      layout: "orderedlist",
    });
    expect(schema.packedPaths()).toEqual([PATH]);
  });

  test("a list array is one path", () => {
    const state = {
      name: "Smokey",
      bear: { sightings: [{ at: 1n, weight: 2, tagged: true, code: "abcd" }] },
    };
    expect(toPaths(state, undefined, schema).sort()).toEqual([
      "bear.sightings",
      "name",
    ]);
  });

  test("records encode to their fixed size and decode back", () => {
    const items = [
      { at: 1n, weight: 300n, tagged: true, code: "abcd" },
      { at: 2n ** 40n, weight: 0n, tagged: false, code: "wxyz" },
    ];
    const records = encodeRecords(schema, PATH, items);
    expect(records.map((bytes) => bytes.length)).toEqual([15, 15]);
    const bytes = new Uint8Array(30);
    bytes.set(records[0], 0);
    bytes.set(records[1], 15);
    expect(decodeRecords(schema, PATH, bytes)).toEqual(items);
    expect(() => splitRecords(new Uint8Array(31), 15)).toThrow(TypeError);
  });

  test("the old marker is refused", () => {
    expect(
      () =>
        new CompiledSchema({
          type: "object",
          properties: {
            rows: {
              type: "array",
              "x-storekit-packed": true,
              items: { type: "integer", format: "uint64" },
            } as JSONSchema,
          },
        }),
    ).toThrow(SchemaCompileError);
  });
});

describe("box names", () => {
  test("fields, lists and blobs are told apart", () => {
    expect(classifyBoxName("o_bear.name")).toEqual({
      kind: "field",
      path: "bear.name",
    });
    expect(classifyBoxName("v_v1.0.0")).toEqual({
      kind: "version",
      tag: "v1.0.0",
    });
    expect(classifyBoxName("s_scores.meta")).toEqual({
      kind: "list-meta",
      path: "scores",
      layout: "superbox",
    });
    expect(classifyBoxName("s_a.b[12]")).toEqual({
      kind: "list-data",
      path: "a.b",
      part: "page",
      box: 12,
      layout: "superbox",
    });
    expect(classifyBoxName("p_scores.slots[3]")).toEqual({
      kind: "list-data",
      path: "scores",
      part: "slots",
      box: 3,
      layout: "packedlist",
    });
    expect(classifyBoxName("q_scores[0]")).toEqual({
      kind: "list-data",
      path: "scores",
      part: "page",
      box: 0,
      layout: "orderedlist",
    });
    expect(classifyBoxName("q_scores.slots[0]")).toEqual({
      kind: "list-data",
      path: "scores",
      part: "slots",
      box: 0,
      layout: "orderedlist",
    });
    expect(classifyBoxName("b_body.meta")).toEqual({
      kind: "blob-meta",
      path: "body",
    });
    expect(classifyBoxName("b_body[7]")).toEqual({
      kind: "blob-data",
      path: "body",
      box: 7,
    });
    expect(classifyBoxName("s_scores[01]").kind).toBe("unknown");
    expect(classifyBoxName("x_scores.meta").kind).toBe("unknown");
    expect(classifyBoxName(new TextEncoder().encode("p_x.meta")).kind).toBe(
      "list-meta",
    );
  });

  test("content-addressed schema names preserve raw hash bytes", () => {
    const hash = new Uint8Array(32).fill(0xff);
    const name = schemaBoxName(hash);

    expect(name).toHaveLength(34);
    expect(classifyBoxName(name)).toEqual({ kind: "schema", hash });
    expect(classifyBoxName(name.slice(2))).toEqual({ kind: "unknown" });
  });
});

describe("recordGaps", () => {
  const gaps = (before: number[], after: number[]) =>
    recordGaps(before.map(record), after.map(record));

  test("equal lists have no gap", () => {
    expect(gaps([1, 2, 3], [1, 2, 3])).toEqual([]);
    expect(gaps([], [])).toEqual([]);
  });

  test("an append, a removal and a replacement are one gap each", () => {
    expect(gaps([1, 2], [1, 2, 3, 4])).toEqual([
      { cur: 2, remove: 0, target: 2, insert: 2 },
    ]);
    expect(gaps([1, 2, 3, 4], [1, 4])).toEqual([
      { cur: 1, remove: 2, target: 1, insert: 0 },
    ]);
    expect(gaps([1, 2, 3], [1, 9, 3])).toEqual([
      { cur: 1, remove: 1, target: 1, insert: 1 },
    ]);
  });

  test("the records that stay between two changes are kept", () => {
    expect(gaps([0, 1, 2, 3, 4, 5], [1, 2, 3, 9, 5])).toEqual([
      { cur: 0, remove: 1, target: 0, insert: 0 },
      { cur: 4, remove: 1, target: 3, insert: 1 },
    ]);
  });
});

describe("recordGaps on long lists", () => {
  const long = Array.from({ length: 6000 }, (_, i) => i);
  const gaps = (before: number[], after: number[]) =>
    recordGaps(before.map(record), after.map(record));

  test("a few changes far apart are found, whatever the length", () => {
    // Record 10 goes, record 4,000 changes and a record comes at the end.
    const after = long.filter((value) => value !== 10);
    after[3999] = 99_999;
    after.push(6000);
    expect(gaps(long, after)).toEqual([
      { cur: 10, remove: 1, target: 10, insert: 0 },
      { cur: 4000, remove: 1, target: 3999, insert: 1 },
      { cur: 6000, remove: 0, target: 5999, insert: 1 },
    ]);
  });

  test("lists that differ in too many records are one gap", () => {
    const evens = long.filter((value) => value % 2 === 0);
    expect(gaps(long, evens)).toEqual([
      { cur: 1, remove: 5999, target: 1, insert: 2999 },
    ]);
  });
});

describe("planList on long lists", () => {
  const long = Array.from({ length: 6000 }, (_, i) => i);
  const plans = (layout: StoreListLayout, after: number[]) => {
    const first = planList("scores", null, long.map(record), shapeOf(layout));
    const plan = planList(
      "scores",
      first.snapshot,
      after.map(record),
      shapeOf(layout),
      true,
    );
    expect(values(listRecords(plan.snapshot!))).toEqual(after);
    return plan;
  };

  test.each(LAYOUTS)(
    "a %s takes a call for each of a few changes far apart",
    (layout) => {
      const after = long.filter((value) => value !== 10);
      after[3999] = 99_999;
      after.push(6000);
      expect(kinds(plans(layout, after).ops)).toEqual([
        "remove",
        "set",
        "insert",
      ]);
    },
  );

  test("a superbox overwrites the pages that change, in place", () => {
    // Every other record goes: the rest all change place, page by page.
    const plan = plans(
      "superbox",
      long.filter((value) => value % 2 === 0),
    );
    const names = kinds(plan.ops);
    expect(new Set(names)).toEqual(new Set(["remove", "set"]));
    expect(names.length).toBeLessThan(40);
  });

  test.each(["packedlist", "orderedlist"] as const)(
    "a %s that would change record by record is written afresh",
    (layout) => {
      // Every other record goes: in slots, the rest would each be a call.
      const plan = plans(
        layout,
        long.filter((value) => value % 2 === 0),
      );
      const names = kinds(plan.ops);
      expect(names.length).toBeLessThan(60);
      const created = names.indexOf("create");
      expect(created).toBeGreaterThan(0);
      expect(new Set(names.slice(0, created))).toEqual(new Set(["drop"]));
      expect(new Set(names.slice(created + 1))).toEqual(new Set(["insert"]));
      // The calls that free are still the first calls.
      const flags = plan.ops.map((op) => op.frees);
      expect(flags).toEqual([...flags].sort((a, b) => Number(b) - Number(a)));
    },
  );

  test("an ordered list that is turned around is written afresh", () => {
    const plan = plans("orderedlist", [...long].reverse());
    expect(plan.ops.length).toBeLessThan(120);
    expect(kinds(plan.ops)).toContain("create");
    // Written afresh, the records get the slots 0, 1, 2 and so on.
    expect(engineIds(plan.snapshot!.list).slice(0, 3)).toEqual([0, 1, 2]);
  });

  test("a short edit is kept, though a rewrite would be as cheap", () => {
    const few = [1, 2, 3, 4, 5, 6];
    const first = planList(
      "scores",
      null,
      few.map(record),
      shapeOf("superbox"),
    );
    const plan = planList(
      "scores",
      first.snapshot,
      [9, 8, 7, 6, 5, 4].map(record),
      shapeOf("superbox"),
    );
    expect(kinds(plan.ops)).not.toContain("create");
  });
});

describe("the cost of a call", () => {
  const slots = (ids: number[]): EngineList => ({
    itemSize: 0,
    recordSize: 8,
    perBox: 252,
    recordType: TYPE,
    dropping: false,
    high: Math.max(...ids) + 1,
    nextPageId: 0,
    pages: [],
    slots: new Map(ids.map((id) => [id, record(id)] as const)),
  });
  const free = (ids: number[]): EngineCall => ({
    kind: "remove",
    page: 0,
    offset: 0,
    n: 0,
    ids: encodeIds(ids, 4),
  });
  const ten = Array.from({ length: 10 }, (_, i) => i);

  test("each run of slots and each slot of a run are counted", () => {
    const list = slots(ten);
    // One run of three; three runs of one.
    expect(engineCallCost(list, free([0, 1, 2]))).toBe(400 + 200 + 3 * 50);
    expect(engineCallCost(list, free([0, 2, 4]))).toBe(400 + 3 * 200 + 3 * 50);
    // A run does not go on into the next slot box.
    expect(
      engineCallCost(slots([250, 251, 252, 253]), free([250, 251, 252, 253])),
    ).toBe(400 + 2 * 200 + 4 * 50 + 35 * (252 + 2));
  });

  test("the free slots that are cut from the end of a box are counted", () => {
    // The last three slots go: the box loses them.
    expect(engineCallCost(slots(ten), free([7, 8, 9]))).toBe(
      400 + 200 + 3 * 50 + 3 * 35,
    );
    // The last live slot goes and seven free slots lie before it.
    expect(engineCallCost(slots([0, 1, 9]), free([9]))).toBe(
      400 + 200 + 50 + 8 * 35,
    );
  });

  test("a call on pages alone costs the same at any size", () => {
    const dense = planList("x", null, ten.map(record), shapeOf("superbox"));
    const [, insert] = dense.ops;
    expect(insert.cost).toBe(650);
    expect(
      planList(
        "x",
        dense.snapshot,
        [...ten, 10].map(record),
        shapeOf("superbox"),
      ).ops[0].cost,
    ).toBe(650);
  });

  test("no call names more slots than a group can pay for", () => {
    // 900 records of one byte whose ids run down the page: each is a run
    // of its own when the page is emptied.
    const ids = Array.from({ length: 900 }, (_, i) => 899 - i);
    const list: EngineList = {
      itemSize: 2,
      recordSize: 1,
      perBox: 1820,
      recordType: "byte",
      dropping: false,
      high: 900,
      nextPageId: 1,
      pages: [{ id: 0, items: encodeIds(ids, 2) }],
      slots: new Map(ids.map((id) => [id, Uint8Array.of(id & 255)] as const)),
    };
    const builder = new EngineBuilder("q_x", list);
    builder.removeItems(0, 900);
    expect(builder.ops.map((op) => (op.kind === "remove" ? op.n : -1))).toEqual(
      [200, 200, 200, 200, 100],
    );
    for (const op of builder.ops) {
      expect(op.cost).toBeLessThanOrEqual(ENGINE_GROUP_COST);
    }
    expect(builder.list!.slots.size).toBe(0);
  });
});

describe.each(LAYOUTS)("planList (%s)", (layout) => {
  const prefix = { superbox: "s_", packedlist: "p_", orderedlist: "q_" }[
    layout
  ];

  test("a new list is created and filled", () => {
    const plan = planList(
      "scores",
      null,
      [1, 2, 3].map(record),
      shapeOf(layout),
    );
    expect(kinds(plan.ops)).toEqual(["create", "insert"]);
    expect(plan.ops.every((op) => op.stem === `${prefix}scores`)).toBe(true);
    expect(plan.ops.every((op) => !op.frees)).toBe(true);
    expect(text(plan.ops[0].boxNames[0])).toBe(`${prefix}scores.meta`);
    expect(values(listRecords(plan.snapshot!))).toEqual([1, 2, 3]);
    expect(plan.deposit).toBe(listDeposit("scores", plan.snapshot!));
    expect(plan.deposit).toBe(freshListMBR("scores", 3, shapeOf(layout)));
  });

  test("an empty list is its meta box alone", () => {
    const plan = planList("scores", null, [], shapeOf(layout));
    expect(kinds(plan.ops)).toEqual(["create"]);
    expect(plan.deposit).toBe(freshListMBR("scores", 0, shapeOf(layout)));
    // 2,500 + 400 * (name + 21 header bytes + the record type)
    expect(plan.deposit).toBe(
      2500n + 400n * BigInt(`${prefix}scores.meta`.length + 21 + TYPE.length),
    );
  });

  test("an unchanged list needs no call", () => {
    const { plan, first } = edit(layout, [1, 2, 3], [1, 2, 3]);
    expect(plan.ops).toEqual([]);
    expect(plan.deposit).toBe(first.deposit);
  });

  test("an append is one insert", () => {
    const { plan } = edit(layout, [1, 2, 3], [1, 2, 3, 4, 5]);
    expect(kinds(plan.ops)).toEqual(["insert"]);
  });

  test("a changed record is one set", () => {
    const { plan } = edit(layout, [1, 2, 3], [1, 9, 3]);
    expect(kinds(plan.ops)).toEqual(["set"]);
  });

  test("a removed record is one remove, and it frees", () => {
    const { plan, first } = edit(layout, [1, 2, 3, 4], [1, 2, 4]);
    expect(kinds(plan.ops)).toEqual(["remove"]);
    expect(plan.ops[0].frees).toBe(true);
    expect(plan.deposit).toBeLessThanOrEqual(first.deposit);
  });

  test("the calls that free are the first calls of a plan", () => {
    const { plan } = edit(layout, [1, 2, 3, 4, 5, 6], [2, 9, 4, 7, 8]);
    const flags = plan.ops.map((op) => op.frees);
    expect(flags).toEqual([...flags].sort((a, b) => Number(b) - Number(a)));
    expect(flags[0]).toBe(true);
  });

  test("a deleted list is dropped", () => {
    const first = planList("scores", null, [1, 2].map(record), shapeOf(layout));
    const plan = planList("scores", first.snapshot, null, shapeOf(layout));
    expect(new Set(kinds(plan.ops))).toEqual(new Set(["drop"]));
    expect(plan.ops.every((op) => op.frees)).toBe(true);
    expect(plan.snapshot).toBeNull();
    expect(plan.deposit).toBe(0n);
  });

  test("a list that does not exist is deleted by no call", () => {
    expect(planList("scores", null, null, shapeOf(layout)).ops).toEqual([]);
  });

  test("a half-dropped list is dropped to the end and written afresh", () => {
    const records = Array.from({ length: 2000 }, (_, i) => record(i));
    const first = planList("scores", null, records, shapeOf(layout));
    const list = cloneEngineList(first.snapshot!.list);
    applyEngineOp(list, `${prefix}scores`, { kind: "drop", maxBoxes: 1 });
    expect(list.dropping).toBe(true);
    const plan = planList(
      "scores",
      { layout, list },
      [7].map(record),
      shapeOf(layout),
    );
    const names = kinds(plan.ops);
    expect(
      names.slice(0, names.indexOf("create")).every((k) => k === "drop"),
    ).toBe(true);
    expect(names.slice(names.indexOf("create"))).toEqual(["create", "insert"]);
    expect(values(listRecords(plan.snapshot!))).toEqual([7]);
  });

  test("another record size writes the list afresh", () => {
    const first = planList("scores", null, [1, 2].map(record), shapeOf(layout));
    const plan = planList("scores", first.snapshot, [new Uint8Array(4)], {
      recordSize: 4,
      recordType: "uint32",
      layout,
    });
    expect(kinds(plan.ops)).toEqual(["drop", "create", "insert"]);
    expect(listRecords(plan.snapshot!)).toEqual([new Uint8Array(4)]);
  });

  test("another layout is dropped before the list is written", () => {
    const other = LAYOUTS.find((candidate) => candidate !== layout)!;
    const first = planList("scores", null, [1, 2].map(record), shapeOf(other));
    const plan = planList(
      "scores",
      first.snapshot,
      [1, 2].map(record),
      shapeOf(layout),
    );
    expect(kinds(plan.ops)).toEqual(["drop", "create", "insert"]);
    expect(plan.ops[0].stem).not.toBe(plan.ops[1].stem);
    expect(plan.snapshot!.layout).toBe(layout);
  });

  test("a record of the wrong size is refused", () => {
    expect(() =>
      planList("scores", null, [new Uint8Array(7)], shapeOf(layout)),
    ).toThrow(TypeError);
  });

  test("a long list is written a call at a time", () => {
    const records = Array.from({ length: 1500 }, (_, i) => record(i));
    const plan = planList("scores", null, records, shapeOf(layout));
    for (const op of plan.ops) {
      if (op.kind !== "insert") continue;
      expect(op.items.length + op.records.length).toBeLessThanOrEqual(
        ENGINE_CALL_BYTES,
      );
      // The meta box and at most three page or slot boxes.
      expect(op.boxNames.length).toBeLessThanOrEqual(4);
    }
    expect(values(listRecords(plan.snapshot!))).toEqual(
      records.map((_, i) => i),
    );
    expect(plan.deposit).toBe(freshListMBR("scores", 1500, shapeOf(layout)));
  });

  test("the deposit of a fresh list is that of the list as it is written", () => {
    for (const count of [0, 1, 7, 118, 119, 237, 238, 475, 1000, 2500]) {
      for (const recordSize of [1, 8, 16, 100, 1896]) {
        const shape = { recordSize, recordType: "byte[]", layout };
        const records = Array.from(
          { length: Math.min(count, recordSize > 100 ? 12 : count) },
          () => new Uint8Array(recordSize),
        );
        expect(freshListMBR("a.b", records.length, shape)).toBe(
          planList("a.b", null, records, shape).deposit,
        );
      }
    }
  });
});

describe("planList (superbox)", () => {
  test("an insert in the middle shifts no other page", () => {
    const before = Array.from({ length: 600 }, (_, i) => i);
    const after = [...before.slice(0, 300), 9000, ...before.slice(300)];
    const { plan } = edit("superbox", before, after);
    // The page is full: its tail moves to a fresh page, then the insert.
    expect(kinds(plan.ops)).toEqual(["move", "insert"]);
  });

  test("a removal at the start is one call, whatever the length", () => {
    const before = Array.from({ length: 600 }, (_, i) => i);
    const { plan } = edit("superbox", before, before.slice(1));
    expect(kinds(plan.ops)).toEqual(["remove"]);
  });

  test("pages left small by a removal are merged", () => {
    const before = Array.from({ length: 474 }, (_, i) => i);
    // Two pages of 237 records; 20 are left in each.
    const after = [...before.slice(0, 20), ...before.slice(454)];
    const { plan, first } = edit("superbox", before, after);
    expect(first.snapshot!.list.pages.length).toBe(2);
    expect(kinds(plan.ops)).toEqual(["remove", "remove", "move"]);
    expect(plan.ops.every((op) => op.frees)).toBe(true);
    expect(plan.snapshot!.list.pages.length).toBe(1);
  });
});

describe("planList (packedlist)", () => {
  test("a removed record leaves a hole that the next record fills", () => {
    const { plan } = edit("packedlist", [1, 2, 3, 4], [1, 3, 4]);
    expect([...plan.snapshot!.list.slots.keys()].sort()).toEqual([0, 2, 3]);
    const next = planList(
      "scores",
      plan.snapshot,
      [1, 2, 3, 4].map(record),
      shapeOf("packedlist"),
      true,
    );
    expect(kinds(next.ops)).toEqual(["insert"]);
    expect([...next.snapshot!.list.slots.keys()].sort()).toEqual([0, 1, 2, 3]);
  });

  test("a record in the middle with no hole writes the list afresh", () => {
    const { plan } = edit("packedlist", [1, 2, 3], [1, 9, 2, 3]);
    expect(kinds(plan.ops)).toEqual(["drop", "create", "insert"]);
  });

  test("holes that outgrow the records write the list afresh", () => {
    const before = Array.from({ length: 200 }, (_, i) => i);
    const { plan } = edit("packedlist", before, [0, 199]);
    expect(kinds(plan.ops).slice(-2)).toEqual(["create", "insert"]);
    expect([...plan.snapshot!.list.slots.keys()]).toEqual([0, 1]);
  });
});

describe("planList (orderedlist)", () => {
  const ids = (snapshot: StoreListSnapshot) => engineIds(snapshot.list);

  test("an insert in the middle touches no other record", () => {
    const { plan, first } = edit("orderedlist", [1, 2, 3], [1, 9, 2, 3]);
    expect(kinds(plan.ops)).toEqual(["insert"]);
    expect(ids(first.snapshot!)).toEqual([0, 1, 2]);
    expect(ids(plan.snapshot!)).toEqual([0, 3, 1, 2]);
  });

  test("a record that changed place is moved, slot and all", () => {
    const { plan } = edit("orderedlist", [1, 2, 3, 4], [4, 1, 2, 3]);
    expect(kinds(plan.ops)).toEqual(["move"]);
    expect(ids(plan.snapshot!)).toEqual([3, 0, 1, 2]);
  });

  test("a reversed list is moves only", () => {
    const { plan } = edit("orderedlist", [1, 2, 3, 4, 5], [5, 4, 3, 2, 1]);
    expect(new Set(kinds(plan.ops))).toEqual(new Set(["move"]));
    expect(plan.ops.length).toBe(4);
  });

  test("a freed slot id is used again", () => {
    const { plan } = edit("orderedlist", [1, 2, 3], [1, 3]);
    const next = planList(
      "scores",
      plan.snapshot,
      [1, 3, 8].map(record),
      shapeOf("orderedlist"),
      true,
    );
    expect(ids(next.snapshot!)).toEqual([0, 2, 1]);
  });

  test("a change, a move, a removal and an insert in one plan", () => {
    const { plan } = edit(
      "orderedlist",
      [1, 2, 3, 4, 5, 6],
      [6, 1, 20, 3, 5, 7],
    );
    expect(kinds(plan.ops)).toEqual(["remove", "move", "set", "insert"]);
  });

  test("equal records are told apart by their place", () => {
    // `edit` checks that each plan gives its target.
    const swapped = edit("orderedlist", [1, 1, 2, 1], [1, 2, 1, 1]);
    // One of the equal records changes place; no record is written again.
    expect(kinds(swapped.plan.ops)).toEqual(["move"]);
    const fewer = edit("orderedlist", [1, 1, 1], [1]);
    expect(kinds(fewer.plan.ops)).toEqual(["remove"]);
    const more = edit("orderedlist", [5], [5, 5, 5]);
    expect(kinds(more.plan.ops)).toEqual(["insert"]);
  });

  test("ids that outgrow two bytes write the list with ids of four", () => {
    const list: EngineList = {
      itemSize: 2,
      recordSize: 8,
      perBox: 252,
      recordType: TYPE,
      dropping: false,
      high: 65536,
      nextPageId: 1,
      pages: [{ id: 0, items: encodeIds([65535], 2) }],
      slots: new Map(
        Array.from({ length: 65536 }, (_, id) => [id, record(id)] as const),
      ),
    };
    // Every id of two bytes is live but only one is linked: nothing is free.
    const target = Array.from({ length: 2 }, (_, i) => record(65535 + i));
    const plan = planList(
      "scores",
      { layout: "orderedlist", list },
      target,
      shapeOf("orderedlist"),
    );
    expect(kinds(plan.ops).slice(-2)).toEqual(["create", "insert"]);
    expect(values(listRecords(plan.snapshot!))).toEqual([65535, 65536]);
  });
});

describe("applyEngineOp", () => {
  const stem = "q_x";
  const start = () =>
    planList("x", null, [1, 2, 3].map(record), shapeOf("orderedlist")).snapshot!
      .list;
  /** The error code that a call is rejected with, or `taken`. */
  const outcome = (list: EngineList | null, call: EngineCall) => {
    try {
      applyEngineOp(list ? cloneEngineList(list) : null, stem, call);
      return "taken";
    } catch (error) {
      return /ERR:[A-Z]+/.exec(String(error))?.[0] ?? String(error);
    }
  };
  const insert = (
    ids: number[],
    records: number[],
  ): Extract<EngineCall, { kind: "insert" }> => ({
    kind: "insert",
    page: 0,
    fresh: false,
    offset: 0,
    items: encodeIds(ids, 2),
    records: new Uint8Array(records.flatMap((value) => [...record(value)])),
  });

  test("calls that would break a list are rejected as the contract does", () => {
    const list = start();
    expect(outcome(list, insert([1], [9]))).toBe("ERR:INUSE");
    expect(outcome(list, insert([5], [9]))).toBe("ERR:SKIP");
    expect(outcome(list, insert([3], []))).toBe("ERR:DATALEN");
    expect(outcome(list, { ...insert([3], [9]), page: 1 })).toBe("ERR:OOB");
    expect(outcome(list, { ...insert([3], [9]), offset: 4 })).toBe("ERR:OOB");
    expect(
      outcome(list, {
        kind: "remove",
        page: 0,
        offset: 2,
        n: 2,
        ids: new Uint8Array(),
      }),
    ).toBe("ERR:OOB");
    expect(
      outcome(list, {
        kind: "remove",
        page: 0,
        offset: 0,
        n: 1,
        ids: encodeIds([0], 2),
      }),
    ).toBe("ERR:DATALEN");
    expect(
      outcome(list, { kind: "set", page: 0, at: 7, data: record(1) }),
    ).toBe("ERR:DEAD");
    expect(
      outcome(list, { kind: "set", page: 0, at: 1, data: new Uint8Array(7) }),
    ).toBe("ERR:DATALEN");
    expect(
      outcome(list, {
        kind: "create",
        itemSize: 2,
        recordSize: 8,
        recordType: TYPE,
      }),
    ).toBe("ERR:EXISTS");
    expect(outcome(null, insert([0], [1]))).toBe("ERR:NEXIST");
    expect(
      outcome(null, {
        kind: "create",
        itemSize: 0,
        recordSize: 0,
        recordType: "",
      }),
    ).toBe("ERR:SIZE");
    expect(
      outcome(null, {
        kind: "create",
        itemSize: 8,
        recordSize: 8,
        recordType: "",
      }),
    ).toBe("ERR:SIZE");
  });

  test("a page takes no more than a box of items", () => {
    const list = planList(
      "x",
      null,
      [new Uint8Array(1000), new Uint8Array(1000)],
      { recordSize: 1000, recordType: "byte[1000]", layout: "superbox" },
    ).snapshot!.list;
    // The builder writes a page a call; the contract takes two records.
    expect(list.pages.length).toBe(2);
    const { list: after } = applyEngineOp(cloneEngineList(list), "s_x", {
      kind: "move",
      fromPage: 1,
      fromOffset: 0,
      n: 1,
      toPage: 0,
      toFresh: false,
      toOffset: 1,
    });
    expect(after!.pages.length).toBe(1);
    expect(() =>
      applyEngineOp(after, "s_x", {
        kind: "insert",
        page: 0,
        fresh: false,
        offset: 2,
        items: new Uint8Array(1000),
        records: new Uint8Array(),
      }),
    ).toThrow("ERR:FULL");
  });

  test("a list that is being dropped takes no other call", () => {
    const list = start();
    const { list: left } = applyEngineOp(list, stem, {
      kind: "drop",
      maxBoxes: 1,
    });
    expect(left!.dropping).toBe(true);
    expect(outcome(left, insert([3], [9]))).toBe("ERR:NEXIST");
    const { list: gone } = applyEngineOp(left, stem, {
      kind: "drop",
      maxBoxes: 3,
    });
    expect(gone).toBeNull();
  });
});
