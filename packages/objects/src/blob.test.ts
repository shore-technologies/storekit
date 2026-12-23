import { describe, expect, test } from "vitest";
import {
  blobDeposit,
  ENGINE_CALL_BYTES,
  freshBlobMBR,
  planBlob,
  type BlobSnapshot,
} from "./index.js";

const bytes = (length: number, seed = 0) =>
  Uint8Array.from({ length }, (_, i) => (i * 7 + seed) & 0xff);
const kinds = (ops: ReturnType<typeof planBlob>["ops"]) =>
  ops.map((op) => op.kind);
const text = (name: Uint8Array) => new TextDecoder().decode(name);

/** The blob after it is written with `value`. */
const written = (value: Uint8Array): BlobSnapshot =>
  planBlob("body", null, value).snapshot!;

describe("planBlob", () => {
  test("a new blob is created and written a page a call", () => {
    const value = bytes(5000);
    const plan = planBlob("body", null, value);
    expect(kinds(plan.ops)).toEqual(["create", "insert", "insert", "insert"]);
    expect(plan.ops.map((op) => op.boxNames.map(text))).toEqual([
      ["b_body.meta"],
      ["b_body.meta", "b_body[0]"],
      ["b_body.meta", "b_body[1]"],
      ["b_body.meta", "b_body[2]"],
    ]);
    expect(plan.snapshot!.bytes).toEqual(value);
    expect(plan.snapshot!.list.pages.map((page) => page.items.length)).toEqual([
      ENGINE_CALL_BYTES,
      ENGINE_CALL_BYTES,
      5000 - 2 * ENGINE_CALL_BYTES,
    ]);
    expect(plan.deposit).toBe(blobDeposit("body", plan.snapshot!));
    expect(plan.deposit).toBe(freshBlobMBR("body", 5000));
    expect(plan.peak).toBe(plan.deposit);
  });

  test("the empty string is the meta box alone", () => {
    const plan = planBlob("body", null, new Uint8Array());
    expect(kinds(plan.ops)).toEqual(["create"]);
    expect(plan.snapshot!.bytes).toEqual(new Uint8Array());
    // 2,500 + 400 * ("b_body.meta" + 21 header bytes + "byte")
    expect(plan.deposit).toBe(2500n + 400n * BigInt(11 + 21 + 4));
    expect(plan.deposit).toBe(freshBlobMBR("body", 0));
  });

  test("an unchanged blob needs no call", () => {
    expect(planBlob("body", written(bytes(3000)), bytes(3000)).ops).toEqual([]);
  });

  test("bytes added at the end fill the last page first", () => {
    const value = bytes(2500);
    const plan = planBlob("body", written(value.slice(0, 1000)), value);
    expect(kinds(plan.ops)).toEqual(["insert", "insert"]);
    expect(plan.ops.every((op) => !op.frees)).toBe(true);
    expect(plan.snapshot!.bytes).toEqual(value);
  });

  test("a shorter blob gives its last bytes back first", () => {
    const value = bytes(5000);
    const plan = planBlob("body", written(value), value.slice(0, 100));
    expect(new Set(kinds(plan.ops))).toEqual(new Set(["remove"]));
    expect(plan.ops.every((op) => op.frees)).toBe(true);
    expect(plan.snapshot!.bytes).toEqual(value.slice(0, 100));
    expect(plan.snapshot!.list.pages.length).toBe(1);
  });

  test("bytes changed in place are overwritten, the rest stays", () => {
    const value = bytes(5000);
    const next = value.slice();
    next.set([1, 2, 3], 2500);
    const plan = planBlob("body", written(value), next);
    expect(plan.ops).toHaveLength(1);
    expect(plan.ops[0]).toMatchObject({
      kind: "set",
      page: 1,
      at: 2500 - ENGINE_CALL_BYTES,
      data: Uint8Array.from([1, 2, 3]),
    });
    expect(plan.snapshot!.bytes).toEqual(next);
  });

  test("bytes put in the middle split one page", () => {
    const value = bytes(5000);
    const next = new Uint8Array(5010);
    next.set(value.slice(0, 100), 0);
    next.set(bytes(10, 99), 100);
    next.set(value.slice(100), 110);
    const plan = planBlob("body", written(value), next);
    expect(kinds(plan.ops)).toEqual(["move", "insert"]);
    expect(plan.snapshot!.bytes).toEqual(next);
  });

  test("a deleted blob is dropped, and no blob is deleted by no call", () => {
    const plan = planBlob("body", written(bytes(9000)), null);
    expect(new Set(kinds(plan.ops))).toEqual(new Set(["drop"]));
    expect(plan.ops.every((op) => op.frees)).toBe(true);
    expect(plan.snapshot).toBeNull();
    expect(plan.deposit).toBe(0n);
    expect(planBlob("body", null, null).ops).toEqual([]);
  });
});
