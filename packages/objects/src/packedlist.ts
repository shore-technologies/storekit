import { MAX_ABI_SIZE, MAX_KEY_SIZE, PER_BOX, PER_UNIT } from "./constants.js";
import { MaxSizeError } from "./errors.js";
import type { BoxReader } from "./state.js";

const PREFIX = "p_";
const HEADER_SIZE = 21;
const LIST_BOX_SIZE = 2048;
const PER_BITMAP = 16384;
const DROP_BOXES = 5;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface PackedListMeta {
  valueSize: number;
  valuesPerBox: number;
  high: number;
  holes: number;
  valueSchema: string;
  dropping: boolean;
}

export interface PackedListSnapshot {
  meta: PackedListMeta;
  /** One slot per index below `high`; deleted slots are `null`. */
  slots: Array<Uint8Array | null>;
}

export type PackedListOp =
  | {
      kind: "create";
      recordSize: number;
      recordType: string;
      boxNames: Uint8Array[];
    }
  | { kind: "append"; records: Uint8Array; boxNames: Uint8Array[] }
  | {
      kind: "set";
      index: number;
      record: Uint8Array;
      boxNames: Uint8Array[];
    }
  | { kind: "remove"; index: number; boxNames: Uint8Array[] }
  | { kind: "trim"; boxes: number; boxNames: Uint8Array[] }
  | { kind: "drop"; boxes: number; boxNames: Uint8Array[] };

export interface PackedListPlan {
  ops: PackedListOp[];
  snapshot: PackedListSnapshot | null;
  deposit: bigint;
}

export function packedListMetaBoxName(path: string): Uint8Array {
  return checkedName(`${PREFIX}${path}.meta`);
}

export function packedListDataBoxName(path: string, box: number): Uint8Array {
  return checkedName(`${PREFIX}${path}[${box}]`);
}

export function packedListFreeBoxName(path: string, box: number): Uint8Array {
  return checkedName(`${PREFIX}${path}.free[${box}]`);
}

function checkedName(name: string): Uint8Array {
  const bytes = encoder.encode(name);
  if (bytes.length > Number(MAX_KEY_SIZE)) {
    throw new MaxSizeError(
      `Box name "${name}" is ${bytes.length} bytes; the limit is ${MAX_KEY_SIZE}`,
    );
  }
  return bytes;
}

/** Decode the PackedList header, including the in-progress-drop state. */
export function decodePackedListMeta(bytes: Uint8Array): PackedListMeta {
  const malformed = () => new TypeError("Malformed PackedList metadata");
  if (bytes.length < HEADER_SIZE || (bytes[0] !== 0 && bytes[0] !== 1)) {
    throw malformed();
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const valueSize = view.getUint16(1);
  const valuesPerBox = view.getUint16(3);
  const high = view.getBigUint64(5);
  const holes = view.getBigUint64(13);
  if (
    valueSize < 1 ||
    valueSize > LIST_BOX_SIZE ||
    valuesPerBox !== Math.floor(LIST_BOX_SIZE / valueSize) ||
    high > BigInt(Number.MAX_SAFE_INTEGER) ||
    holes > BigInt(Number.MAX_SAFE_INTEGER)
  ) {
    throw malformed();
  }
  const dropping = bytes[0] === 0;
  if (!dropping && holes > high) throw malformed();
  return {
    valueSize,
    valuesPerBox,
    high: Number(high),
    holes: Number(holes),
    valueSchema: decoder.decode(bytes.subarray(HEADER_SIZE)),
    dropping,
  };
}

/** Read a PackedList, preserving deleted slots for the transaction planner. */
export async function readPackedList(
  reader: BoxReader,
  appId: bigint,
  path: string,
): Promise<PackedListSnapshot | null> {
  let header: Uint8Array;
  try {
    header = (
      await reader
        .getApplicationBoxByName(appId, packedListMetaBoxName(path))
        .do()
    ).value;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
  const meta = decodePackedListMeta(header);
  if (meta.dropping) return { meta, slots: [] };

  const dataBoxes = Math.ceil(meta.high / meta.valuesPerBox);
  const data = await Promise.all(
    Array.from({ length: dataBoxes }, async (_, box) => {
      const count = Math.min(
        meta.valuesPerBox,
        meta.high - box * meta.valuesPerBox,
      );
      const value = (
        await reader
          .getApplicationBoxByName(appId, packedListDataBoxName(path, box))
          .do()
      ).value;
      if (value.length !== count * meta.valueSize) {
        throw new Error(`PackedList "${path}" changed while it was read`);
      }
      return value;
    }),
  );
  const bitmapBoxes = meta.holes === 0 ? 0 : Math.ceil(meta.high / PER_BITMAP);
  const bitmaps = await Promise.all(
    Array.from({ length: bitmapBoxes }, async (_, box) => {
      try {
        return (
          await reader
            .getApplicationBoxByName(appId, packedListFreeBoxName(path, box))
            .do()
        ).value;
      } catch (error) {
        if (isNotFound(error)) return new Uint8Array();
        throw error;
      }
    }),
  );

  const slots: Array<Uint8Array | null> = [];
  let actualHoles = 0;
  for (let index = 0; index < meta.high; index++) {
    const bitmap = bitmaps[Math.floor(index / PER_BITMAP)];
    const bit = index % PER_BITMAP;
    const deleted =
      !!bitmap &&
      bit / 8 < bitmap.length &&
      (bitmap[Math.floor(bit / 8)] & (1 << (bit % 8))) !== 0;
    if (deleted) {
      slots.push(null);
      actualHoles++;
      continue;
    }
    const box = Math.floor(index / meta.valuesPerBox);
    const offset = (index % meta.valuesPerBox) * meta.valueSize;
    slots.push(data[box].slice(offset, offset + meta.valueSize));
  }
  if (actualHoles !== meta.holes) {
    throw new Error(`PackedList "${path}" changed while it was read`);
  }
  return { meta, slots };
}

function isNotFound(error: unknown): boolean {
  const status =
    (error as { status?: number })?.status ??
    (error as { response?: { status?: number } })?.response?.status;
  return status === 404 || /box not found/i.test(String(error));
}

/** Concatenate the live records, in slot order, for schema decoding. */
export function packedListRecords(snapshot: PackedListSnapshot): Uint8Array {
  const records = snapshot.slots.filter(
    (slot): slot is Uint8Array => slot !== null,
  );
  const bytes = new Uint8Array(records.length * snapshot.meta.valueSize);
  records.forEach((record, index) => bytes.set(record, index * record.length));
  return bytes;
}

/** Exact minimum balance for the metadata, data and live bitmap boxes. */
export function packedListDeposit(
  path: string,
  meta: PackedListMeta,
  slots: readonly (Uint8Array | null)[],
): bigint {
  let total = boxMbr(
    packedListMetaBoxName(path),
    HEADER_SIZE + encoder.encode(meta.valueSchema).length,
  );
  const dataBoxes = Math.ceil(meta.high / meta.valuesPerBox);
  for (let box = 0; box < dataBoxes; box++) {
    const count = Math.min(
      meta.valuesPerBox,
      meta.high - box * meta.valuesPerBox,
    );
    total += boxMbr(packedListDataBoxName(path, box), count * meta.valueSize);
  }
  const bitmapLengths = new Map<number, number>();
  slots.forEach((slot, index) => {
    if (slot !== null) return;
    const box = Math.floor(index / PER_BITMAP);
    const length = Math.floor((index % PER_BITMAP) / 8) + 1;
    bitmapLengths.set(box, Math.max(bitmapLengths.get(box) ?? 0, length));
  });
  for (const [box, length] of bitmapLengths) {
    total += boxMbr(packedListFreeBoxName(path, box), length);
  }
  return total;
}

function boxMbr(name: Uint8Array, valueLength: number): bigint {
  return PER_BOX + PER_UNIT * BigInt(name.length + valueLength);
}

export function planPackedList(
  path: string,
  current: PackedListSnapshot | null,
  target: readonly Uint8Array[] | null,
  shape: { recordSize: number; recordType: string },
): PackedListPlan {
  const ops: PackedListOp[] = [];
  const drop = (snapshot: PackedListSnapshot) => {
    const meta = snapshot.meta;
    const bitmapBoxes = meta.dropping
      ? meta.holes
      : meta.holes === 0
        ? 0
        : Math.ceil(meta.high / PER_BITMAP);
    const dataBoxes = Math.ceil(meta.high / meta.valuesPerBox);
    const names: Uint8Array[] = [];
    for (let box = bitmapBoxes - 1; box >= 0; box--) {
      names.push(packedListFreeBoxName(path, box));
    }
    for (let box = dataBoxes - 1; box >= 0; box--) {
      names.push(packedListDataBoxName(path, box));
    }
    for (let at = 0; at < names.length; at += DROP_BOXES) {
      ops.push({
        kind: "drop",
        boxes: DROP_BOXES,
        boxNames: [
          packedListMetaBoxName(path),
          ...names.slice(at, at + DROP_BOXES),
        ],
      });
    }
    if (names.length === 0 || names.length % DROP_BOXES === 0) {
      ops.push({
        kind: "drop",
        boxes: DROP_BOXES,
        boxNames: [packedListMetaBoxName(path)],
      });
    }
  };
  const create = () =>
    ops.push({
      kind: "create",
      recordSize: shape.recordSize,
      recordType: shape.recordType,
      boxNames: [packedListMetaBoxName(path)],
    });
  const append = (
    records: readonly Uint8Array[],
    slots: Array<Uint8Array | null>,
  ) => {
    const room = Number(MAX_ABI_SIZE) - 4 - 2 - encoder.encode(path).length - 2;
    const perCall = Math.min(
      Math.floor(room / shape.recordSize),
      Math.floor(LIST_BOX_SIZE / shape.recordSize),
    );
    if (perCall < 1) {
      throw new MaxSizeError(
        `A record of ${shape.recordSize} bytes does not fit in one call`,
      );
    }
    for (let at = 0; at < records.length; at += perCall) {
      const batch = records.slice(at, at + perCall);
      const start = slots.length;
      const boxNames = new Map<number, Uint8Array>();
      for (let index = start; index < start + batch.length; index++) {
        const box = Math.floor(
          index / Math.floor(LIST_BOX_SIZE / shape.recordSize),
        );
        boxNames.set(box, packedListDataBoxName(path, box));
      }
      const bytes = new Uint8Array(batch.length * shape.recordSize);
      batch.forEach((record, index) =>
        bytes.set(record, index * shape.recordSize),
      );
      ops.push({
        kind: "append",
        records: bytes,
        boxNames: [packedListMetaBoxName(path), ...boxNames.values()],
      });
      slots.push(...batch.map((record) => record.slice()));
    }
  };

  const targetRecords = target?.map((record) => record.slice()) ?? null;
  if (targetRecords?.some((record) => record.length !== shape.recordSize)) {
    throw new TypeError("PackedList record size does not match the schema");
  }

  if (!current) {
    if (targetRecords === null) {
      return { ops, snapshot: null, deposit: 0n };
    }
    create();
    const slots: Array<Uint8Array | null> = [];
    append(targetRecords, slots);
    const meta = makeMeta(shape, slots);
    return {
      ops,
      snapshot: { meta, slots },
      deposit: packedListDeposit(path, meta, slots),
    };
  }

  const live = current.slots.flatMap((record, index) =>
    record === null ? [] : [{ record, index }],
  );
  const needsRebuild =
    current.meta.dropping ||
    current.meta.valueSize !== shape.recordSize ||
    current.meta.valueSchema !== shape.recordType ||
    (targetRecords !== null &&
      live.length > 0 &&
      !targetRecords.some((record) =>
        live.some((entry) => equal(record, entry.record)),
      )) ||
    (current.meta.high > 0 && current.meta.holes * 2 >= current.meta.high);

  if (targetRecords === null || needsRebuild) {
    drop(current);
    if (targetRecords === null) return { ops, snapshot: null, deposit: 0n };
    create();
    const slots: Array<Uint8Array | null> = [];
    append(targetRecords, slots);
    const meta = makeMeta(shape, slots);
    return {
      ops,
      snapshot: { meta, slots },
      deposit: packedListDeposit(path, meta, slots),
    };
  }

  const slots = current.slots.map((record) => record?.slice() ?? null);
  const common = Math.min(live.length, targetRecords.length);
  for (let index = 0; index < common; index++) {
    const slot = live[index].index;
    if (equal(live[index].record, targetRecords[index])) continue;
    slots[slot] = targetRecords[index].slice();
    ops.push({
      kind: "set",
      index: slot,
      record: targetRecords[index].slice(),
      boxNames: [
        packedListMetaBoxName(path),
        packedListDataBoxName(
          path,
          Math.floor(slot / current.meta.valuesPerBox),
        ),
      ],
    });
  }
  for (let index = targetRecords.length; index < live.length; index++) {
    const slot = live[index].index;
    slots[slot] = null;
    ops.push({
      kind: "remove",
      index: slot,
      boxNames: [
        packedListMetaBoxName(path),
        packedListFreeBoxName(path, Math.floor(slot / PER_BITMAP)),
      ],
    });
  }

  while (slots.length > 0 && slots[slots.length - 1] === null) {
    const oldHigh = slots.length;
    const dataBox = Math.floor((oldHigh - 1) / current.meta.valuesPerBox);
    const dataStart = dataBox * current.meta.valuesPerBox;
    let newHigh = oldHigh;
    while (newHigh > dataStart && slots[newHigh - 1] === null) newHigh--;
    const bitmapBoxes = new Set<number>();
    for (let index = newHigh; index < oldHigh; index++) {
      bitmapBoxes.add(Math.floor(index / PER_BITMAP));
      slots.pop();
    }
    ops.push({
      kind: "trim",
      boxes: 1,
      boxNames: [
        packedListMetaBoxName(path),
        packedListDataBoxName(path, dataBox),
        ...[...bitmapBoxes].map((box) => packedListFreeBoxName(path, box)),
      ],
    });
  }

  append(targetRecords.slice(live.length), slots);
  const meta = makeMeta(shape, slots);
  const snapshot = { meta, slots };
  return { ops, snapshot, deposit: packedListDeposit(path, meta, slots) };
}

function makeMeta(
  shape: { recordSize: number; recordType: string },
  slots: readonly (Uint8Array | null)[],
): PackedListMeta {
  return {
    valueSize: shape.recordSize,
    valuesPerBox: Math.floor(LIST_BOX_SIZE / shape.recordSize),
    high: slots.length,
    holes: slots.filter((record) => record === null).length,
    valueSchema: shape.recordType,
    dropping: false,
  };
}

function equal(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, index) => byte === b[index]);
}
