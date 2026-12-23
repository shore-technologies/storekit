import type { BoxReader } from "./state.js";
import {
  EngineBuilder,
  engineDeposit,
  engineItems,
  freshEngineDeposit,
  readEngineList,
  type EngineList,
  type EngineOp,
} from "./engine.js";

/**
 * Blobs: the string fields that a schema marks with `x-storekit-box: "blob"`.
 *
 * A blob is a byte string that may outgrow one box. On chain it is the list
 * engine of the Crate contract with a sequence of one-byte items and no slot
 * store: the meta box `b_<path>.meta` and the pages `b_<path>[n]`.
 */

/** Box-name prefix of blobs. */
export const BLOB_PREFIX = "b_";
/** What the meta box of a blob says its items are. */
const BLOB_TYPE = "byte";
const SHAPE = { itemSize: 1, recordSize: 0, recordType: BLOB_TYPE };

/** Box-name stem of the blob of `path`. */
export function blobStem(path: string): string {
  return `${BLOB_PREFIX}${path}`;
}

/** A blob as the chain has it. */
export interface BlobSnapshot {
  list: EngineList;
  /** The bytes of the blob; none while it is being dropped. */
  bytes: Uint8Array;
}

/** One call of a blob plan. */
export type BlobOp = EngineOp;

/** The calls that bring a blob to its target, and the blob they leave. */
export interface BlobPlan {
  ops: BlobOp[];
  /** The blob after the calls; `null` when it is deleted. */
  snapshot: BlobSnapshot | null;
  /** Minimum balance that the boxes of the blob lock after the calls. */
  deposit: bigint;
  /** The most that the boxes lock while the calls run; the deposit. */
  peak: bigint;
}

const wellFormed = (list: EngineList) =>
  !list.dropping && list.itemSize === 1 && list.recordSize === 0;

const snapshotOf = (list: EngineList): BlobSnapshot => ({
  list,
  bytes: wellFormed(list) ? engineItems(list) : new Uint8Array(),
});

/** Read the blob of `path`, or `null` when there is none. */
export async function readBlob(
  reader: BoxReader,
  appId: bigint,
  path: string,
): Promise<BlobSnapshot | null> {
  const list = await readEngineList(reader, appId, blobStem(path));
  return list ? snapshotOf(list) : null;
}

/** Minimum balance that the boxes of a blob lock, in microAlgo. */
export function blobDeposit(path: string, snapshot: BlobSnapshot): bigint {
  return engineDeposit(blobStem(path), snapshot.list);
}

/** Minimum balance of the blob of `path` written afresh with `length` bytes. */
export function freshBlobMBR(path: string, length: number): bigint {
  return freshEngineDeposit(blobStem(path), SHAPE, length);
}

/**
 * The calls that bring the blob of `path` from `current` to the bytes
 * `target`, or delete it when `target` is `null`. An empty target keeps the
 * meta box: the field is there and holds the empty string.
 *
 * The bytes that the two have in common at the start and at the end stay as
 * they are. The calls that free deposit are the first calls of the plan.
 */
export function planBlob(
  path: string,
  current: BlobSnapshot | null,
  target: Uint8Array | null,
): BlobPlan {
  const stem = blobStem(path);
  const builder = new EngineBuilder(stem, current?.list ?? null);
  const done = (): BlobPlan => ({
    ops: builder.ops,
    snapshot: builder.list ? snapshotOf(builder.list) : null,
    deposit: builder.list ? engineDeposit(stem, builder.list) : 0n,
    peak: builder.peak,
  });

  if (target === null) {
    builder.drop();
    return done();
  }
  if (!builder.list || !wellFormed(builder.list)) {
    builder.drop();
    builder.create(SHAPE.itemSize, SHAPE.recordSize, SHAPE.recordType);
    builder.insertItems(0, target);
    return done();
  }

  const bytes = current!.bytes;
  let start = 0;
  while (
    start < bytes.length &&
    start < target.length &&
    bytes[start] === target[start]
  ) {
    start += 1;
  }
  let end = 0;
  while (
    end < bytes.length - start &&
    end < target.length - start &&
    bytes[bytes.length - 1 - end] === target[target.length - 1 - end]
  ) {
    end += 1;
  }
  const before = bytes.length - start - end;
  const after = target.length - start - end;
  const kept = Math.min(before, after);
  if (before > kept) {
    builder.removeItems(start + kept, before - kept);
    builder.mergePages();
  }
  if (kept > 0) builder.setItems(start, target.slice(start, start + kept));
  if (after > kept) {
    builder.insertItems(
      start + kept,
      target.slice(start + kept, start + after),
    );
  }
  return done();
}
