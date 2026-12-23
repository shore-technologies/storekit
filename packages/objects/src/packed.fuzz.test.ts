import algosdk from "algosdk";
import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fuzz } from "../../../scripts/fuzz.js";
import {
  classifyBoxName,
  decodeListMeta,
  decodeRecords,
  diffRecords,
  encodeRecords,
  listDataBoxName,
  listMetaBoxName,
  splitRecords,
} from "./index.js";
import { planList, type ListMeta, type ListOp } from "./packed.js";
import { CompiledSchema } from "./schema/index.js";

const META_TYPE = algosdk.ABIType.from(
  "(uint16[],uint64,uint64,uint64,string)",
);

const schema = new CompiledSchema({
  type: "object",
  properties: {
    rows: {
      type: "array",
      "x-storekit-list": "superbox",
      items: {
        type: "object",
        properties: {
          id: { type: "integer", format: "uint64" },
          small: { type: "integer", format: "uint8" },
          on: { type: "boolean" },
          off: { type: "boolean" },
          tag: { type: "string", minLength: 3, maxLength: 3 },
          pair: {
            type: "array",
            minItems: 2,
            maxItems: 2,
            items: { type: "integer", format: "uint16" },
          },
        },
      },
    },
  },
});

const row = fc.record({
  id: fc.bigInt({ min: 0n, max: 2n ** 64n - 1n }),
  small: fc.bigInt({ min: 0n, max: 255n }),
  on: fc.boolean(),
  off: fc.boolean(),
  // Three ASCII letters: a static string is padded with NUL bytes.
  tag: fc.string({
    unit: fc.constantFrom("a", "b", "z"),
    minLength: 3,
    maxLength: 3,
  }),
  pair: fc.tuple(
    fc.bigInt({ min: 0n, max: 65535n }),
    fc.bigInt({ min: 0n, max: 65535n }),
  ),
});

// Records from a small alphabet, so that lists share records.
const record = fc.nat({ max: 5 }).map((n) => new Uint8Array([n, n, n]));
const records = fc.array(record, { maxLength: 24 });

const join = (parts: readonly Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};
const values = (list: readonly Uint8Array[]) => list.map((item) => item[0]);

/**
 * A list as the contract keeps it: the records of each data box. A box
 * takes `perBox` records, an append goes to the last box and then to new
 * ones, a delete shortens the box of the record.
 */
class Model {
  boxes: Uint8Array[][] = [];
  constructor(private perBox: number) {}
  get all() {
    return this.boxes.flat();
  }
  apply(op: ListOp, recordSize: number) {
    if (op.kind === "append") {
      let box = Math.max(this.boxes.length - 1, 0);
      const touched: number[] = [];
      for (const item of splitRecords(op.records, recordSize)) {
        while ((this.boxes[box]?.length ?? 0) >= this.perBox) box++;
        (this.boxes[box] ??= []).push(item);
        if (!touched.includes(box)) touched.push(box);
      }
      return touched;
    }
    if (op.kind === "set" || op.kind === "delete") {
      let index = op.index;
      for (let box = 0; box < this.boxes.length; box++) {
        if (index < this.boxes[box].length) {
          if (op.kind === "set") this.boxes[box][index] = op.record;
          else this.boxes[box].splice(index, 1);
          return [box];
        }
        index -= this.boxes[box].length;
      }
      throw new Error("outside the list");
    }
    if (op.kind === "drop") {
      const touched: number[] = [];
      for (let box = this.boxes.length - 1; box >= 0; box--) {
        if (touched.length === op.boxes) break;
        if (this.boxes[box].length > 0) {
          this.boxes[box] = [];
          touched.push(box);
        }
      }
      return touched;
    }
    return [];
  }
}

describe("record lists (fuzz)", () => {
  test("items of a schema go to records and back", async () => {
    await fc.assert(
      fc.property(fc.array(row, { maxLength: 12 }), (rows) => {
        const { recordSize } = schema.packed("rows")!;
        const encoded = encodeRecords(schema, "rows", rows);
        for (const item of encoded) expect(item.length).toBe(recordSize);
        expect(decodeRecords(schema, "rows", join(encoded))).toEqual(
          rows.map((item) => ({ ...item, pair: [...item.pair] })),
        );
      }),
      fuzz(),
    );
  });

  test("the changes between two lists give the second list", async () => {
    await fc.assert(
      fc.property(records, records, (before, after) => {
        const list: Uint8Array[] = [...before];
        const changes = diffRecords(before, after);
        for (const change of changes) {
          if (change.kind === "delete") list.splice(change.index, 1);
          else if (change.kind === "set") {
            expect(change.index).toBeLessThan(list.length);
            list[change.index] = change.record;
          } else list.push(...change.records);
        }
        expect(values(list)).toEqual(values(after));
        // No more calls than records in the two lists.
        expect(changes.length).toBeLessThanOrEqual(
          Math.max(before.length, after.length) + 1,
        );
        // Nothing to do for the same list.
        expect(diffRecords(after, after)).toEqual([]);
      }),
      fuzz(),
    );
  });

  test("a plan brings the list of the chain to its target", async () => {
    await fc.assert(
      fc.property(
        fc.array(records, { minLength: 1, maxLength: 5 }),
        fc.integer({ min: 1, max: 4 }),
        (targets, perBox) => {
          const shape = {
            recordSize: 3,
            recordType: "byte[3]",
            maxBoxSize: perBox * 3,
          };
          const model = new Model(perBox);
          let meta: ListMeta | null = null;
          for (const target of targets) {
            const current = meta ? { meta, bytes: join(model.all) } : null;
            const plan = planList("rows", current, target, shape);
            for (const op of plan.ops) {
              // The plan names the boxes that the contract touches. An
              // append also reads the full last box that it leaves alone.
              const touched = model.apply(op, shape.recordSize);
              expect(op.touched).toEqual(expect.arrayContaining(touched));
            }
            expect(values(model.all)).toEqual(values(target));
            // The plan ends with the layout that the calls leave.
            expect(plan.meta).not.toBeNull();
            expect(plan.meta!.boxByteLengths).toEqual(
              model.boxes.map((box) => box.length * shape.recordSize),
            );
            expect(plan.meta!.totalByteLength).toBe(
              target.length * shape.recordSize,
            );
            expect(plan.meta!.maxBoxSize).toBe(shape.maxBoxSize);
            meta = plan.meta;
          }
          // Removing the list leaves no box.
          const gone = planList(
            "rows",
            { meta: meta!, bytes: join(model.all) },
            null,
            shape,
          );
          for (const op of gone.ops) model.apply(op, shape.recordSize);
          expect(model.all).toEqual([]);
          expect(gone.meta).toBeNull();
        },
      ),
      fuzz(),
    );
  });

  test("box names and metadata survive a round trip", async () => {
    await fc.assert(
      fc.property(
        // A name of a box is at most 64 bytes.
        fc
          .string({ unit: "grapheme", maxLength: 12 })
          .filter((value) => new TextEncoder().encode(value).length <= 50),
        fc.nat({ max: 99999 }),
        fc.array(fc.nat({ max: 65535 }), { maxLength: 40 }),
        fc.nat({ max: 2 ** 40 }),
        fc.string({ maxLength: 30 }),
        (path, box, lengths, number, type) => {
          expect(classifyBoxName(listMetaBoxName(path))).toEqual({
            kind: "list-meta",
            path,
            layout: "superbox",
          });
          expect(classifyBoxName(listDataBoxName(path, box))).toEqual({
            kind: "list-data",
            path,
            box,
            layout: "superbox",
          });
          const bytes = META_TYPE.encode([
            lengths,
            BigInt(number),
            2048n,
            BigInt(number % 2049),
            type,
          ]);
          expect(decodeListMeta(bytes)).toEqual({
            boxByteLengths: lengths,
            totalByteLength: number,
            maxBoxSize: 2048,
            recordSize: number % 2049,
            recordType: type,
          });
        },
      ),
      fuzz(),
    );
  });

  test("bytes that are not metadata are refused, not misread", async () => {
    await fc.assert(
      fc.property(fc.uint8Array({ maxLength: 80 }), (bytes) => {
        try {
          const meta = decodeListMeta(bytes);
          expect(Number.isSafeInteger(meta.totalByteLength)).toBe(true);
        } catch (error) {
          expect(error).toBeInstanceOf(TypeError);
        }
      }),
      fuzz(),
    );
  });
});
