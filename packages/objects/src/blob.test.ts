import { describe, expect, test } from "vitest";
import { blobDeposit, decodeBlobMeta, planBlob, readBlob } from "./blob.js";

const text = (name: Uint8Array) => new TextDecoder().decode(name);

function meta(chunkSize: number, length: number, version = 1): Uint8Array {
  const bytes = new Uint8Array(13);
  const view = new DataView(bytes.buffer);
  bytes[0] = version;
  view.setUint32(1, chunkSize);
  view.setBigUint64(5, BigInt(length));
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

describe("BlobStorage metadata and reads", () => {
  test("decodes valid headers and rejects malformed values", () => {
    expect(decodeBlobMeta(meta(2048, 4097))).toEqual({
      chunkSize: 2048,
      length: 4097,
      dropping: false,
    });
    expect(decodeBlobMeta(meta(2048, 4097, 0)).dropping).toBe(true);
    expect(() => decodeBlobMeta(new Uint8Array(12))).toThrow(TypeError);
  });

  test("reads and concatenates chunks according to the metadata length", async () => {
    const boxes = new Map<string, Uint8Array>([
      ["b_body.meta", meta(3, 5)],
      ["b_body[0]", new Uint8Array([1, 2, 3])],
      ["b_body[1]", new Uint8Array([4, 5])],
    ]);
    expect((await readBlob(reader(boxes), 1n, "body"))?.bytes).toEqual(
      new Uint8Array([1, 2, 3, 4, 5]),
    );
  });
});

describe("BlobStorage planning", () => {
  test("creates an empty blob or appends bounded chunks", () => {
    const empty = planBlob("body", null, new Uint8Array());
    expect(empty.ops.map((op) => op.kind)).toEqual(["create"]);
    expect(empty.deposit).toBe(blobDeposit("body", empty.snapshot!));

    const large = planBlob("body", null, new Uint8Array(5000).fill(7));
    expect(large.ops.map((op) => op.kind)).toEqual([
      "create",
      "append",
      "append",
      "append",
    ]);
    expect(large.ops.every((op) => op.boxNames.length <= 6)).toBe(true);
  });

  test("writes changed ranges while preserving the original chunk layout", () => {
    const currentBytes = new Uint8Array(64).fill(1);
    const target = currentBytes.slice();
    target[10] = 2;
    target[11] = 3;
    const current = {
      meta: { chunkSize: 16, length: 64, dropping: false },
      bytes: currentBytes,
    };
    const plan = planBlob("body", current, target);
    expect(plan.ops.map((op) => op.kind)).toEqual(["write"]);
    expect(plan.ops[0]).toMatchObject({
      kind: "write",
      offset: 10,
      bytes: new Uint8Array([2, 3]),
    });
  });

  test("truncates long values in bounded batches before appending the new tail", () => {
    const bytes = new Uint8Array(10 * 2048 + 5).fill(4);
    const target = bytes.slice(0, 900);
    const current = {
      meta: { chunkSize: 2048, length: bytes.length, dropping: false },
      bytes,
    };
    const plan = planBlob("body", current, target);
    const truncates = plan.ops.filter((op) => op.kind === "truncate");
    expect(truncates.map((op) => op.boxes)).toEqual([5, 5, 1]);
    expect(truncates.every((op) => op.boxNames.length <= 6)).toBe(true);
    expect(plan.snapshot?.bytes).toEqual(target);
    expect(plan.snapshot?.meta.length).toBe(target.length);
  });

  test("drops chunks and metadata with bounded references", () => {
    const bytes = new Uint8Array(12 * 2048);
    const current = {
      meta: { chunkSize: 2048, length: bytes.length, dropping: false },
      bytes,
    };
    const plan = planBlob("body", current, null);
    expect(
      plan.ops
        .filter((op) => op.kind === "drop")
        .every((op) => op.boxNames.length <= 6),
    ).toBe(true);
    expect(plan.snapshot).toBeNull();

    const oneChunk = planBlob(
      "body",
      {
        meta: { chunkSize: 2048, length: 10, dropping: false },
        bytes: new Uint8Array(10),
      },
      null,
    );
    expect(oneChunk.ops.map((op) => op.kind)).toEqual(["drop"]);
  });
});
