import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fuzz } from "../../../scripts/fuzz.js";
import {
  applyEngineOp,
  blobDeposit,
  cloneEngineList,
  ENGINE_CALL_BYTES,
  ENGINE_GROUP_COST,
  engineDeposit,
  listDeposit,
  listRecords,
  listStem,
  planBlob,
  planList,
  recordGaps,
  type EngineList,
  type EngineOp,
  type StoreListSnapshot,
} from "./index.js";
import type { StoreListLayout } from "./schema/types.js";

const LAYOUTS: StoreListLayout[] = ["superbox", "packedlist", "orderedlist"];

/** A record of `size` bytes that reads as `value`. */
const record = (value: number, size: number) => {
  const bytes = new Uint8Array(size);
  for (let at = size - 1, rest = value; at >= 0 && rest > 0; at--) {
    bytes[at] = rest & 0xff;
    rest >>>= 8;
  }
  return bytes;
};

/** One change to a list of values. The numbers pick places and lengths. */
const change = fc.record({
  kind: fc.constantFrom(
    "insert",
    "remove",
    "replace",
    "move",
    "repeat",
    "reverse",
    "clear",
  ),
  a: fc.nat(10_000),
  b: fc.nat(10_000),
  n: fc.integer({ min: 1, max: 40 }),
});
type Change = typeof change extends fc.Arbitrary<infer T> ? T : never;

/** Apply `changes` to `values`; `fresh` gives values not used before. */
function mutate(values: number[], changes: Change[], fresh: () => number) {
  const next = [...values];
  for (const { kind, a, b, n } of changes) {
    const at = next.length === 0 ? 0 : a % (next.length + 1);
    switch (kind) {
      case "insert":
        next.splice(at, 0, ...Array.from({ length: n }, fresh));
        break;
      case "remove":
        next.splice(at, n);
        break;
      case "replace":
        for (let i = at; i < Math.min(next.length, at + n); i++) {
          next[i] = fresh();
        }
        break;
      case "move":
        if (next.length > 1) {
          const [value] = next.splice(a % next.length, 1);
          next.splice(b % (next.length + 1), 0, value);
        }
        break;
      case "repeat":
        // The same record twice: equal records are told apart by place.
        if (next.length > 0) next.splice(at, 0, next[b % next.length]);
        break;
      case "reverse":
        next.splice(at, 0, ...next.splice(at, n).reverse());
        break;
      case "clear":
        if (b % 7 === 0) next.length = 0;
        break;
    }
  }
  return next;
}

/**
 * Run the calls of a plan against the lists they name, as the contract
 * would, and check what a save relies on: the calls that free only give
 * deposit back, and the calls after them never lock more than `peak`.
 */
function replay(
  ops: readonly EngineOp[],
  start: Map<string, EngineList>,
  peak: bigint,
) {
  const lists = new Map(
    [...start].map(([stem, list]) => [stem, cloneEngineList(list)]),
  );
  const total = () =>
    [...lists].reduce(
      (sum, [stem, list]) => sum + engineDeposit(stem, list),
      0n,
    );
  let freeing = true;
  let before = total();
  for (const op of ops) {
    if (!op.frees) freeing = false;
    expect(op.frees).toBe(freeing);
    const { list } = applyEngineOp(lists.get(op.stem) ?? null, op.stem, op);
    if (list) lists.set(op.stem, list);
    else lists.delete(op.stem);
    const after = total();
    if (op.frees) expect(after).toBeLessThanOrEqual(before);
    else expect(after).toBeLessThanOrEqual(peak);
    before = after;

    const bytes =
      op.kind === "insert"
        ? op.items.length + op.records.length
        : op.kind === "set"
          ? op.data.length
          : op.kind === "remove"
            ? op.ids.length
            : 0;
    expect(bytes).toBeLessThanOrEqual(ENGINE_CALL_BYTES);
    // A call costs something, and no more than a group can pay for.
    expect(op.cost).toBeGreaterThan(0);
    expect(op.cost).toBeLessThanOrEqual(ENGINE_GROUP_COST);
    // The meta box and at most three page or slot boxes.
    expect(op.boxNames.length).toBeLessThanOrEqual(4);
    expect(new Set(op.boxNames.map(String)).size).toBe(op.boxNames.length);
  }
  return lists;
}

describe.each(LAYOUTS)("planList (%s, fuzz)", (layout) => {
  test("every plan gives its target, frees first and stays within its peak", async () => {
    await fc.assert(
      fc.property(
        fc.constantFrom(1, 8, 200),
        fc.oneof(fc.nat(30), fc.integer({ min: 900, max: 1100 })),
        fc.array(fc.array(change, { minLength: 1, maxLength: 5 }), {
          minLength: 1,
          maxLength: 8,
        }),
        (recordSize, length, steps) => {
          const shape = {
            recordSize,
            recordType: `byte[${recordSize}]`,
            layout,
          };
          const stem = listStem(layout, "a.list");
          let counter = 0;
          // One byte holds few values: records repeat on their own.
          const fresh = () => (recordSize === 1 ? counter++ % 251 : counter++);
          let values = Array.from({ length }, fresh);
          let snapshot: StoreListSnapshot | null = null;
          for (const changes of [[], ...steps]) {
            values = mutate(values, changes, fresh);
            const target = values.map((value) => record(value, recordSize));
            const plan = planList("a.list", snapshot, target, shape, true);
            expect(listRecords(plan.snapshot!)).toEqual(target);
            expect(plan.deposit).toBe(listDeposit("a.list", plan.snapshot!));
            expect(plan.peak).toBeGreaterThanOrEqual(plan.deposit);
            const lists = replay(
              plan.ops,
              new Map(snapshot ? [[stem, snapshot.list]] : []),
              plan.peak,
            );
            expect([...lists.values()]).toEqual([plan.snapshot!.list]);
            snapshot = plan.snapshot;
          }
          const gone = planList("a.list", snapshot, null, shape, true);
          const left = replay(gone.ops, new Map([[stem, snapshot!.list]]), 0n);
          expect(left.size).toBe(0);
        },
      ),
      fuzz(0.5),
    );
  }, 600_000);
});

describe("recordGaps (fuzz)", () => {
  /** The length of a longest common subsequence, by the textbook table. */
  const lcs = (a: number[], b: number[]) => {
    let row = new Array<number>(b.length + 1).fill(0);
    for (const x of a) {
      const next = [0];
      b.forEach((y, j) => {
        next.push(x === y ? row[j] + 1 : Math.max(row[j + 1], next[j]));
      });
      row = next;
    }
    return row[b.length];
  };

  test("the gaps are a shortest way from one list to the other", async () => {
    // Few values, so that equal records are everywhere.
    const list = fc.array(fc.nat(4), { maxLength: 60 });
    await fc.assert(
      fc.property(list, list, (a, b) => {
        const gaps = recordGaps(
          a.map((value) => record(value, 2)),
          b.map((value) => record(value, 2)),
        );
        // In rising order, with a record that stays between two gaps.
        let cur = 0;
        let target = 0;
        const out: number[] = [];
        let changed = 0;
        gaps.forEach((gap, index) => {
          expect(gap.remove + gap.insert).toBeGreaterThan(0);
          expect(gap.cur - cur).toBe(gap.target - target);
          if (index > 0) expect(gap.cur).toBeGreaterThan(cur);
          out.push(...a.slice(cur, gap.cur));
          out.push(...b.slice(gap.target, gap.target + gap.insert));
          cur = gap.cur + gap.remove;
          target = gap.target + gap.insert;
          changed += gap.remove + gap.insert;
        });
        out.push(...a.slice(cur));
        // The gaps make the one list of the other.
        expect(out).toEqual(b);
        expect(a.length - cur).toBe(b.length - target);
        // And no way is shorter: what stays is a longest common subsequence.
        expect(changed).toBe(a.length + b.length - 2 * lcs(a, b));
      }),
      fuzz(5),
    );
  });
});

describe("planBlob (fuzz)", () => {
  const bytesOf = (values: number[]) => Uint8Array.from(values);

  test("every plan gives its target, frees first and stays within its deposit", async () => {
    await fc.assert(
      fc.property(
        fc.oneof(fc.nat(50), fc.integer({ min: 1800, max: 6000 })),
        fc.array(
          fc.array(
            change.map((c) => ({ ...c, n: c.n * (1 + (c.b % 60)) })),
            { minLength: 1, maxLength: 4 },
          ),
          { minLength: 1, maxLength: 6 },
        ),
        (length, steps) => {
          let counter = 0;
          const fresh = () => counter++ % 256;
          let values = Array.from({ length }, fresh);
          let current: ReturnType<typeof planBlob>["snapshot"] = null;
          for (const changes of [[], ...steps]) {
            values = mutate(values, changes, fresh);
            const target = bytesOf(values);
            const plan = planBlob("a.body", current, target);
            expect(plan.snapshot!.bytes).toEqual(target);
            expect(plan.deposit).toBe(blobDeposit("a.body", plan.snapshot!));
            expect(plan.peak).toBe(plan.deposit);
            const lists = replay(
              plan.ops,
              new Map(current ? [["b_a.body", current.list]] : []),
              plan.peak,
            );
            expect([...lists.values()]).toEqual([plan.snapshot!.list]);
            current = plan.snapshot;
          }
          const gone = planBlob("a.body", current, null);
          const left = replay(
            gone.ops,
            new Map([["b_a.body", current!.list]]),
            0n,
          );
          expect(left.size).toBe(0);
        },
      ),
      fuzz(0.5),
    );
  }, 600_000);
});
