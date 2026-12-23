import { MAX_ABI_SIZE, MAX_KEY_SIZE, PER_BOX, PER_UNIT } from "./constants.js";
import { MaxSizeError } from "./errors.js";
import type { BoxReader } from "./state.js";

const PREFIX = "b_";
const HEADER_SIZE = 13;
const encoder = new TextEncoder();

export interface BlobMeta {
  chunkSize: number;
  length: number;
  dropping: boolean;
}

export interface BlobSnapshot {
  meta: BlobMeta;
  bytes: Uint8Array;
}

export type BlobOp =
  | { kind: "create"; chunkSize: number; boxNames: Uint8Array[] }
  | { kind: "append"; bytes: Uint8Array; boxNames: Uint8Array[] }
  | {
      kind: "write";
      offset: number;
      bytes: Uint8Array;
      boxNames: Uint8Array[];
    }
  | { kind: "truncate"; length: number; boxes: number; boxNames: Uint8Array[] }
  | { kind: "drop"; boxes: number; boxNames: Uint8Array[] };

export interface BlobPlan {
  ops: BlobOp[];
  snapshot: BlobSnapshot | null;
  deposit: bigint;
}

export function blobMetaBoxName(path: string): Uint8Array {
  return checkedName(`${PREFIX}${path}.meta`);
}

export function blobChunkBoxName(path: string, chunk: number): Uint8Array {
  return checkedName(`${PREFIX}${path}[${chunk}]`);
}

function checkedName(name: string): Uint8Array {
  const bytes = encoder.encode(name);
  if (BigInt(bytes.length) > MAX_KEY_SIZE) {
    throw new MaxSizeError(
      `Box name "${name}" is ${bytes.length} bytes; the limit is ${MAX_KEY_SIZE}`,
    );
  }
  return bytes;
}

export function decodeBlobMeta(bytes: Uint8Array): BlobMeta {
  if (bytes.length !== HEADER_SIZE || (bytes[0] !== 0 && bytes[0] !== 1)) {
    throw new TypeError("Malformed BlobStorage metadata");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunkSize = view.getUint32(1);
  const length = view.getBigUint64(5);
  if (
    chunkSize < 1 ||
    chunkSize > 32768 ||
    length > BigInt(Number.MAX_SAFE_INTEGER)
  ) {
    throw new TypeError("Malformed BlobStorage metadata");
  }
  return { chunkSize, length: Number(length), dropping: bytes[0] === 0 };
}

export async function readBlob(
  reader: BoxReader,
  appId: bigint,
  path: string,
): Promise<BlobSnapshot | null> {
  let header: Uint8Array;
  try {
    header = (
      await reader.getApplicationBoxByName(appId, blobMetaBoxName(path)).do()
    ).value;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
  const meta = decodeBlobMeta(header);
  if (meta.dropping) return { meta, bytes: new Uint8Array() };
  const chunks = Math.ceil(meta.length / meta.chunkSize);
  const values = await Promise.all(
    Array.from({ length: chunks }, async (_, index) => {
      const value = (
        await reader
          .getApplicationBoxByName(appId, blobChunkBoxName(path, index))
          .do()
      ).value;
      const expected = Math.min(
        meta.chunkSize,
        meta.length - index * meta.chunkSize,
      );
      if (value.length !== expected) {
        throw new Error(`BlobStorage "${path}" changed while it was read`);
      }
      return value;
    }),
  );
  return { meta, bytes: join(values) };
}

function isNotFound(error: unknown): boolean {
  const status =
    (error as { status?: number })?.status ??
    (error as { response?: { status?: number } })?.response?.status;
  return status === 404 || /box not found/i.test(String(error));
}

export function blobDeposit(path: string, snapshot: BlobSnapshot): bigint {
  let total = boxMbr(blobMetaBoxName(path), HEADER_SIZE);
  const chunks = Math.ceil(snapshot.bytes.length / snapshot.meta.chunkSize);
  for (let index = 0; index < chunks; index++) {
    const length = Math.min(
      snapshot.meta.chunkSize,
      snapshot.bytes.length - index * snapshot.meta.chunkSize,
    );
    total += boxMbr(blobChunkBoxName(path, index), length);
  }
  return total;
}

function boxMbr(name: Uint8Array, size: number): bigint {
  return PER_BOX + BigInt(name.length + size) * PER_UNIT;
}

export function planBlob(
  path: string,
  current: BlobSnapshot | null,
  target: Uint8Array | null,
  chunkSize = 2048,
): BlobPlan {
  const ops: BlobOp[] = [];
  const metaName = blobMetaBoxName(path);
  const drop = (snapshot: BlobSnapshot) => {
    const count = Math.ceil(snapshot.meta.length / snapshot.meta.chunkSize);
    const chunks = Array.from({ length: count }, (_, index) => index).reverse();
    for (let at = 0; at < chunks.length; at += 5) {
      const group = chunks.slice(at, at + 5);
      ops.push({
        kind: "drop",
        boxes: 5,
        boxNames: [
          metaName,
          ...group.map((index) => blobChunkBoxName(path, index)),
        ],
      });
    }
    if (count === 0 || count % 5 === 0) {
      ops.push({ kind: "drop", boxes: 5, boxNames: [metaName] });
    }
  };
  const append = (bytes: Uint8Array, offset: number, size: number) => {
    const room = Number(MAX_ABI_SIZE) - 4 - 2 - encoder.encode(path).length - 2;
    const perCall = Math.min(room, 1900);
    for (let at = 0; at < bytes.length; at += perCall) {
      const part = bytes.slice(at, at + perCall);
      const first = Math.floor((offset + at) / size);
      const last = Math.floor((offset + at + part.length - 1) / size);
      const names = [metaName];
      for (let index = first; index <= last; index++) {
        names.push(blobChunkBoxName(path, index));
      }
      ops.push({ kind: "append", bytes: part, boxNames: names });
    }
  };
  const write = (offset: number, bytes: Uint8Array, size: number) => {
    const maxBytes = Math.min(
      1900,
      Number(MAX_ABI_SIZE) - 4 - 2 - encoder.encode(path).length - 2,
    );
    for (let at = 0; at < bytes.length; at += maxBytes) {
      const part = bytes.slice(at, at + maxBytes);
      const first = Math.floor((offset + at) / size);
      const last = Math.floor((offset + at + part.length - 1) / size);
      const names = [metaName];
      for (let index = first; index <= last; index++) {
        names.push(blobChunkBoxName(path, index));
      }
      ops.push({
        kind: "write",
        offset: offset + at,
        bytes: part,
        boxNames: names,
      });
    }
  };

  if (current?.meta.dropping) {
    drop(current);
    current = null;
  }
  if (!current) {
    if (target === null) return { ops, snapshot: null, deposit: 0n };
    ops.push({ kind: "create", chunkSize, boxNames: [metaName] });
    append(target, 0, chunkSize);
    const snapshot = {
      meta: { chunkSize, length: target.length, dropping: false },
      bytes: target.slice(),
    };
    return { ops, snapshot, deposit: blobDeposit(path, snapshot) };
  }
  if (target === null) {
    drop(current);
    return { ops, snapshot: null, deposit: 0n };
  }

  const sharedLength = Math.min(current.bytes.length, target.length);
  let common = 0;
  while (common < sharedLength && current.bytes[common] === target[common])
    common++;
  if (target.length < current.bytes.length) {
    let remaining = current.bytes.length;
    while (remaining > common) {
      let next = remaining;
      const names = [metaName];
      let boxes = 0;
      while (next > common && boxes < 5) {
        const index = Math.floor((next - 1) / current.meta.chunkSize);
        const base = index * current.meta.chunkSize;
        names.push(blobChunkBoxName(path, index));
        next = common <= base ? base : common;
        boxes++;
      }
      ops.push({ kind: "truncate", length: common, boxes, boxNames: names });
      remaining = next;
    }
    append(target.subarray(common), common, current.meta.chunkSize);
  } else {
    let at = 0;
    while (at < sharedLength) {
      if (current.bytes[at] === target[at]) {
        at++;
        continue;
      }
      const start = at;
      while (at < sharedLength && current.bytes[at] !== target[at]) at++;
      write(start, target.subarray(start, at), current.meta.chunkSize);
    }
    if (target.length > current.bytes.length) {
      append(
        target.subarray(current.bytes.length),
        current.bytes.length,
        current.meta.chunkSize,
      );
    }
  }
  const snapshot = {
    meta: {
      chunkSize: current.meta.chunkSize,
      length: target.length,
      dropping: false,
    },
    bytes: target.slice(),
  };
  return { ops, snapshot, deposit: blobDeposit(path, snapshot) };
}

function join(values: readonly Uint8Array[]): Uint8Array {
  const length = values.reduce((total, value) => total + value.length, 0);
  const result = new Uint8Array(length);
  let at = 0;
  for (const value of values) {
    result.set(value, at);
    at += value.length;
  }
  return result;
}
