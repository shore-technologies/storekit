import { MAX_KEY_SIZE, PER_BOX, PER_UNIT } from "./constants.js";
import { MaxSizeError } from "./errors.js";
import type { BoxReader } from "./state.js";

const PREFIX = "q_";
const HEADER_SIZE = 24;
const BITMAP_MASKS = [128, 64, 32, 16, 8, 4, 2, 1];
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface OrderedListPage {
  id: number;
  ids: number[];
}

export interface OrderedListMeta {
  idWidth: number;
  slotsPerBox: number;
  recordSize: number;
  pageCap: number;
  pageFill: number;
  count: number;
  slotHigh: number;
  nextPageId: number;
  dirOffset: number;
  recordType: string;
  dropping: boolean;
  pages: OrderedListPage[];
}

export interface OrderedListSnapshot {
  meta: OrderedListMeta;
  order: Array<{ id: number; record: Uint8Array }>;
  slots: Array<Uint8Array | null>;
}

export type OrderedListOp =
  | {
      kind: "create";
      recordSize: number;
      recordType: string;
      boxNames: Uint8Array[];
    }
  | {
      kind: "insert";
      pos: number;
      records: Uint8Array;
      reuse: Uint8Array;
      boxNames: Uint8Array[];
    }
  | { kind: "set"; id: number; record: Uint8Array; boxNames: Uint8Array[] }
  | { kind: "remove"; pos: number; count: number; boxNames: Uint8Array[] }
  | {
      kind: "move";
      from: number;
      to: number;
      count: number;
      boxNames: Uint8Array[];
    }
  | { kind: "drop"; boxes: number; boxNames: Uint8Array[] };

export interface OrderedListPlan {
  ops: OrderedListOp[];
  snapshot: OrderedListSnapshot | null;
  deposit: bigint;
}

export function orderedListMetaBoxName(path: string): Uint8Array {
  return checkedName(`${PREFIX}${path}.meta`);
}

export function orderedListOrderBoxName(
  path: string,
  page: number,
): Uint8Array {
  return checkedName(`${PREFIX}${path}.order[${page}]`);
}

export function orderedListSlotsBoxName(path: string, box: number): Uint8Array {
  return checkedName(`${PREFIX}${path}.slots[${box}]`);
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

function notFound(error: unknown): boolean {
  const status =
    (error as { status?: number })?.status ??
    (error as { response?: { status?: number } })?.response?.status;
  return status === 404 || /box not found/i.test(String(error));
}

function decodeId(bytes: Uint8Array, at: number, width: number): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return width === 2 ? view.getUint16(at) : view.getUint32(at);
}

function encodeId(id: number, width: number): Uint8Array {
  const bytes = new Uint8Array(width);
  const view = new DataView(bytes.buffer);
  if (width === 2) view.setUint16(0, id);
  else view.setUint32(0, id);
  return bytes;
}

function decodeHeader(bytes: Uint8Array): OrderedListMeta {
  if (bytes.length < HEADER_SIZE)
    throw new TypeError("Malformed OrderedList metadata");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const marker = view.getUint8(0);
  if ((marker & 0x7f) !== 2)
    throw new TypeError("Expected a fixed-slot OrderedList");
  const dirOffset = view.getUint16(22);
  const pageCount = view.getUint16(20);
  if (dirOffset < HEADER_SIZE || bytes.length !== dirOffset + 4 * pageCount) {
    throw new TypeError("Malformed OrderedList page directory");
  }
  const pages: OrderedListPage[] = [];
  for (let at = dirOffset; at < bytes.length; at += 4) {
    const pageId = view.getUint16(at);
    const count = view.getUint16(at + 2);
    if (count === 0 || count > view.getUint16(6)) {
      throw new TypeError("Malformed OrderedList page entry");
    }
    pages.push({ id: pageId, ids: Array.from({ length: count }, () => 0) });
  }
  const idWidth = view.getUint8(1);
  const slotsPerBox = view.getUint16(2);
  const recordSize = view.getUint16(4);
  const count = view.getUint32(10);
  const slotHigh = view.getUint32(14);
  if (
    (idWidth !== 2 && idWidth !== 4) ||
    slotsPerBox < 1 ||
    recordSize < 1 ||
    recordSize > 2047 ||
    (!((marker & 0x80) !== 0) &&
      pages.reduce((total, page) => total + page.ids.length, 0) !== count)
  ) {
    throw new TypeError("Malformed OrderedList header fields");
  }
  return {
    idWidth,
    slotsPerBox,
    recordSize,
    pageCap: view.getUint16(6),
    pageFill: view.getUint16(8),
    count,
    slotHigh,
    nextPageId: view.getUint16(18),
    dirOffset,
    recordType: decoder.decode(bytes.subarray(HEADER_SIZE, dirOffset)),
    dropping: (marker & 0x80) !== 0,
    pages,
  };
}

export async function readOrderedList(
  reader: BoxReader,
  appId: bigint,
  path: string,
): Promise<OrderedListSnapshot | null> {
  let headerBytes: Uint8Array;
  try {
    headerBytes = (
      await reader
        .getApplicationBoxByName(appId, orderedListMetaBoxName(path))
        .do()
    ).value;
  } catch (error) {
    if (notFound(error)) return null;
    throw error;
  }
  const meta = decodeHeader(headerBytes);
  if (meta.dropping) return { meta, order: [], slots: [] };
  const pages = await Promise.all(
    meta.pages.map(async (page) => {
      const bytes = (
        await reader
          .getApplicationBoxByName(
            appId,
            orderedListOrderBoxName(path, page.id),
          )
          .do()
      ).value;
      if (bytes.length !== page.ids.length * meta.idWidth) {
        throw new Error(`OrderedList "${path}" changed while it was read`);
      }
      return Array.from({ length: page.ids.length }, (_, i) =>
        decodeId(bytes, i * meta.idWidth, meta.idWidth),
      );
    }),
  );
  meta.pages.forEach((page, i) => (page.ids = pages[i]));
  const ids = pages.flat();
  if (ids.length !== meta.count || ids.some((id) => id >= meta.slotHigh)) {
    throw new TypeError(`Malformed OrderedList "${path}" order index`);
  }
  const slotBoxes = new Map<number, Uint8Array>();
  await Promise.all(
    [...new Set(ids.map((id) => Math.floor(id / meta.slotsPerBox)))].map(
      async (box) => {
        const bytes = (
          await reader
            .getApplicationBoxByName(appId, orderedListSlotsBoxName(path, box))
            .do()
        ).value;
        slotBoxes.set(box, bytes);
      },
    ),
  );
  const slots: Array<Uint8Array | null> = Array(meta.slotHigh).fill(null);
  const order = ids.map((id) => {
    const boxIndex = Math.floor(id / meta.slotsPerBox);
    const index = id % meta.slotsPerBox;
    const bytes = slotBoxes.get(boxIndex)!;
    const bitmapSize = Math.ceil(meta.slotsPerBox / 8);
    const localCount = (bytes.length - bitmapSize) / meta.recordSize;
    if (
      bytes.length < bitmapSize ||
      !Number.isInteger(localCount) ||
      index >= localCount ||
      (bytes[Math.floor(index / 8)] & BITMAP_MASKS[index % 8]) === 0
    ) {
      throw new TypeError(`OrderedList "${path}" has an invalid slot ${id}`);
    }
    const start = bitmapSize + index * meta.recordSize;
    const record = bytes.slice(start, start + meta.recordSize);
    slots[id] = record;
    return { id, record };
  });
  return { meta, order, slots };
}

export function orderedListDeposit(
  path: string,
  snapshot: OrderedListSnapshot,
): bigint {
  const { meta, slots } = snapshot;
  const metaSize = meta.dirOffset + meta.pages.length * 4;
  let total = boxMbr(orderedListMetaBoxName(path), metaSize);
  for (const page of meta.pages) {
    total += boxMbr(
      orderedListOrderBoxName(path, page.id),
      page.ids.length * meta.idWidth,
    );
  }
  const bitmapSize = Math.ceil(meta.slotsPerBox / 8);
  const slotBoxes = new Map<number, number>();
  slots.forEach((record, id) => {
    if (record)
      slotBoxes.set(
        Math.floor(id / meta.slotsPerBox),
        (id % meta.slotsPerBox) + 1,
      );
  });
  for (const [box, count] of slotBoxes) {
    total += boxMbr(
      orderedListSlotsBoxName(path, box),
      bitmapSize + count * meta.recordSize,
    );
  }
  return total;
}

export function freshOrderedListMBR(
  path: string,
  shape: { recordSize: number; recordType: string },
): bigint {
  const name = orderedListMetaBoxName(path);
  const size = HEADER_SIZE + encoder.encode(shape.recordType).length;
  return boxMbr(name, size);
}

export function planOrderedList(
  path: string,
  current: OrderedListSnapshot | null,
  target: readonly Uint8Array[] | null,
  shape: { recordSize: number; recordType: string },
): OrderedListPlan {
  const ops: OrderedListOp[] = [];
  const metaName = orderedListMetaBoxName(path);
  const targetRecords = target?.map((record) => record.slice()) ?? null;
  if (targetRecords?.some((record) => record.length !== shape.recordSize)) {
    throw new TypeError("OrderedList record size does not match the schema");
  }
  const drop = (snapshot: OrderedListSnapshot) => {
    const names = [
      ...snapshot.meta.pages
        .slice()
        .reverse()
        .map((page) => orderedListOrderBoxName(path, page.id)),
      ...Array.from(
        {
          length: Math.ceil(snapshot.meta.slotHigh / snapshot.meta.slotsPerBox),
        },
        (_, index) =>
          Math.ceil(snapshot.meta.slotHigh / snapshot.meta.slotsPerBox) -
          index -
          1,
      ).map((box) => orderedListSlotsBoxName(path, box)),
    ];
    for (let at = 0; at < names.length; at += 4) {
      ops.push({
        kind: "drop",
        boxes: 4,
        boxNames: [metaName, ...names.slice(at, at + 4)],
      });
    }
    if (names.length === 0 || names.length % 4 === 0) {
      ops.push({ kind: "drop", boxes: 4, boxNames: [metaName] });
    }
  };
  const create = () =>
    ops.push({
      kind: "create",
      recordSize: shape.recordSize,
      recordType: shape.recordType,
      boxNames: [metaName],
    });

  if (
    current &&
    (current.meta.dropping ||
      current.meta.recordSize !== shape.recordSize ||
      current.meta.recordType !== shape.recordType)
  ) {
    drop(current);
    current = null;
  }
  if (!current) {
    if (targetRecords === null) return { ops, snapshot: null, deposit: 0n };
    create();
    const fresh = createSnapshot(shape);
    let offset = 0;
    const recordsPerCall = Math.max(1, Math.floor(1900 / shape.recordSize));
    while (offset < targetRecords.length) {
      const batch = targetRecords.slice(offset, offset + recordsPerCall);
      const firstId = fresh.meta.slotHigh;
      ops.push({
        kind: "insert",
        pos: offset,
        records: joinRecords(batch, shape.recordSize),
        reuse: new Uint8Array(),
        boxNames: insertBatchNames(path, fresh, firstId, batch.length),
      });
      for (const record of batch) {
        const id = fresh.meta.slotHigh++;
        fresh.order.push({ id, record: record.slice() });
        fresh.slots[id] = record.slice();
        insertPage(fresh, fresh.meta.count, id);
      }
      offset += batch.length;
    }
    return { ops, snapshot: fresh, deposit: orderedListDeposit(path, fresh) };
  }
  if (targetRecords === null) {
    drop(current);
    return { ops, snapshot: null, deposit: 0n };
  }

  const model = cloneSnapshot(current);
  const entries = model.order;
  for (let pos = 0; pos < targetRecords.length; pos++) {
    const desired = targetRecords[pos];
    if (entries[pos] && equal(entries[pos].record, desired)) continue;
    const found = entries.findIndex(
      (entry, index) => index > pos && equal(entry.record, desired),
    );
    if (found >= 0) {
      const touched = pageNamesForMove(path, model, found, pos);
      ops.push({
        kind: "move",
        from: found,
        to: pos,
        count: 1,
        boxNames: touched,
      });
      const [entry] = entries.splice(found, 1);
      entries.splice(pos, 0, entry);
      movePage(model, found, pos, entry.id);
      continue;
    }
    const existing = entries[pos];
    const retainedLater =
      existing &&
      targetRecords
        .slice(pos + 1)
        .some((record) => equal(record, existing.record));
    if (existing && !retainedLater) {
      const entry = entries[pos];
      ops.push({
        kind: "set",
        id: entry.id,
        record: desired,
        boxNames: [
          orderedListSlotsBoxName(
            path,
            Math.floor(entry.id / model.meta.slotsPerBox),
          ),
        ],
      });
      entry.record = desired;
      model.slots[entry.id] = desired;
      continue;
    }
    const { id, reused } = allocateSlot(model);
    if (!reused) model.meta.slotHigh = id + 1;
    const reuse = reused ? encodeId(id, model.meta.idWidth) : new Uint8Array();
    ops.push({
      kind: "insert",
      pos,
      records: desired,
      reuse,
      boxNames: insertNames(path, model, pos, id),
    });
    const entry = { id, record: desired };
    entries.splice(pos, 0, entry);
    model.slots[id] = desired;
    insertPage(model, pos, id);
  }
  while (entries.length > targetRecords.length) {
    const pos = entries.length - 1;
    const entry = entries[pos];
    const names = pageNamesForRemove(path, model, pos, entry.id);
    ops.push({ kind: "remove", pos, count: 1, boxNames: names });
    entries.pop();
    model.slots[entry.id] = null;
    removePage(model, pos);
    trimSlotHigh(model);
  }
  model.meta.count = entries.length;
  model.meta.dropping = false;
  return { ops, snapshot: model, deposit: orderedListDeposit(path, model) };
}

function createSnapshot(shape: {
  recordSize: number;
  recordType: string;
}): OrderedListSnapshot {
  const slotsPerBox = Math.floor(16384 / (8 * shape.recordSize + 1));
  const meta: OrderedListMeta = {
    idWidth: 2,
    slotsPerBox,
    recordSize: shape.recordSize,
    pageCap: 1024,
    pageFill: 768,
    count: 0,
    slotHigh: 0,
    nextPageId: 0,
    dirOffset: HEADER_SIZE + encoder.encode(shape.recordType).length,
    recordType: shape.recordType,
    dropping: false,
    pages: [],
  };
  return { meta, order: [], slots: [] };
}

function cloneSnapshot(snapshot: OrderedListSnapshot): OrderedListSnapshot {
  return {
    meta: {
      ...snapshot.meta,
      pages: snapshot.meta.pages.map((page) => ({
        id: page.id,
        ids: [...page.ids],
      })),
    },
    order: snapshot.order.map((entry) => ({
      id: entry.id,
      record: entry.record.slice(),
    })),
    slots: snapshot.slots.map((record) => record?.slice() ?? null),
  };
}

function allocateSlot(snapshot: OrderedListSnapshot): {
  id: number;
  reused: boolean;
} {
  for (let id = 0; id < snapshot.meta.slotHigh; id++) {
    if (!snapshot.slots[id]) return { id, reused: true };
  }
  return { id: snapshot.meta.slotHigh, reused: false };
}

function insertNames(
  path: string,
  snapshot: OrderedListSnapshot,
  pos: number,
  id: number,
): Uint8Array[] {
  const location = pageAt(snapshot, pos);
  const names = [
    orderedListMetaBoxName(path),
    orderedListSlotsBoxName(path, Math.floor(id / snapshot.meta.slotsPerBox)),
  ];
  if (location) {
    names.push(orderedListOrderBoxName(path, location.page.id));
  } else if (snapshot.meta.pages.length > 0) {
    names.push(
      orderedListOrderBoxName(
        path,
        snapshot.meta.pages[snapshot.meta.pages.length - 1].id,
      ),
    );
  }
  names.push(orderedListOrderBoxName(path, snapshot.meta.nextPageId));
  return uniqueNames(names).slice(0, 6);
}

function insertBatchNames(
  path: string,
  snapshot: OrderedListSnapshot,
  firstId: number,
  count: number,
): Uint8Array[] {
  const names = [orderedListMetaBoxName(path)];
  let remaining = count;
  const last = snapshot.meta.pages[snapshot.meta.pages.length - 1];
  if (last && last.ids.length < snapshot.meta.pageFill) {
    names.push(orderedListOrderBoxName(path, last.id));
    remaining -= Math.min(remaining, snapshot.meta.pageFill - last.ids.length);
  }
  let nextPageId = snapshot.meta.nextPageId;
  while (remaining > 0) {
    names.push(orderedListOrderBoxName(path, nextPageId++));
    remaining -= Math.min(remaining, snapshot.meta.pageFill);
  }
  const firstBox = Math.floor(firstId / snapshot.meta.slotsPerBox);
  const lastBox = Math.floor((firstId + count - 1) / snapshot.meta.slotsPerBox);
  for (let box = firstBox; box <= lastBox; box++) {
    names.push(orderedListSlotsBoxName(path, box));
  }
  if (names.length > 6)
    throw new MaxSizeError(
      "OrderedList batch requires more than six box references",
    );
  return uniqueNames(names);
}

function joinRecords(
  records: readonly Uint8Array[],
  recordSize: number,
): Uint8Array {
  const joined = new Uint8Array(records.length * recordSize);
  records.forEach((record, index) => joined.set(record, index * recordSize));
  return joined;
}

function pageAt(
  snapshot: OrderedListSnapshot,
  pos: number,
): { page: OrderedListPage; index: number; offset: number } | null {
  let remaining = pos;
  for (let index = 0; index < snapshot.meta.pages.length; index++) {
    const page = snapshot.meta.pages[index];
    if (remaining < page.ids.length) return { page, index, offset: remaining };
    remaining -= page.ids.length;
  }
  return null;
}

function appendPage(snapshot: OrderedListSnapshot, id: number): void {
  const pages = snapshot.meta.pages;
  const last = pages[pages.length - 1];
  if (last && last.ids.length < snapshot.meta.pageFill) {
    last.ids.push(id);
    return;
  }
  pages.push({ id: snapshot.meta.nextPageId++, ids: [id] });
}

function insertPage(
  snapshot: OrderedListSnapshot,
  pos: number,
  id: number,
): void {
  if (pos === snapshot.meta.count) {
    appendPage(snapshot, id);
    snapshot.meta.count++;
    return;
  }
  const location = pageAt(snapshot, pos);
  if (!location) {
    appendPage(snapshot, id);
    snapshot.meta.count++;
    return;
  }
  const { page, index, offset } = location;
  const ids = [...page.ids];
  ids.splice(offset, 0, id);
  if (ids.length <= snapshot.meta.pageCap) {
    page.ids = ids;
  } else {
    const pages = Math.ceil(ids.length / snapshot.meta.pageFill);
    const each = Math.floor(ids.length / pages);
    const longer = ids.length % pages;
    const replacement: OrderedListPage[] = [];
    let at = 0;
    for (let i = 0; i < pages; i++) {
      const count = i < longer ? each + 1 : each;
      const pageId = i === 0 ? page.id : snapshot.meta.nextPageId++;
      replacement.push({ id: pageId, ids: ids.slice(at, at + count) });
      at += count;
    }
    snapshot.meta.pages.splice(index, 1, ...replacement);
  }
  snapshot.meta.count++;
}

function removePage(snapshot: OrderedListSnapshot, pos: number): void {
  const location = pageAt(snapshot, pos);
  if (!location) return;
  const { page, index, offset } = location;
  page.ids.splice(offset, 1);
  if (page.ids.length === 0) snapshot.meta.pages.splice(index, 1);
  else if (index > 0 || index + 1 < snapshot.meta.pages.length) {
    const pair = index + 1 < snapshot.meta.pages.length ? index : index - 1;
    const left = snapshot.meta.pages[pair];
    const right = snapshot.meta.pages[pair + 1];
    if (left.ids.length + right.ids.length <= snapshot.meta.pageFill) {
      left.ids.push(...right.ids);
      snapshot.meta.pages.splice(pair + 1, 1);
    }
  }
  snapshot.meta.count--;
}

function movePage(
  snapshot: OrderedListSnapshot,
  from: number,
  to: number,
  id: number,
): void {
  removePage(snapshot, from);
  insertPage(snapshot, to, id);
}

function trimSlotHigh(snapshot: OrderedListSnapshot): void {
  while (
    snapshot.meta.slotHigh > 0 &&
    !snapshot.slots[snapshot.meta.slotHigh - 1]
  ) {
    snapshot.meta.slotHigh--;
  }
  snapshot.slots.length = snapshot.meta.slotHigh;
}

function pageNamesForRemove(
  path: string,
  snapshot: OrderedListSnapshot,
  pos: number,
  id: number,
): Uint8Array[] {
  const location = pageAt(snapshot, pos);
  const names = [
    orderedListMetaBoxName(path),
    orderedListSlotsBoxName(path, Math.floor(id / snapshot.meta.slotsPerBox)),
  ];
  if (location) {
    names.push(orderedListOrderBoxName(path, location.page.id));
    const neighbor =
      snapshot.meta.pages[location.index + 1] ??
      snapshot.meta.pages[location.index - 1];
    if (neighbor) names.push(orderedListOrderBoxName(path, neighbor.id));
  }
  return uniqueNames(names).slice(0, 6);
}

function pageNamesForMove(
  path: string,
  snapshot: OrderedListSnapshot,
  from: number,
  to: number,
): Uint8Array[] {
  const names = [orderedListMetaBoxName(path)];
  for (const pos of [from, to]) {
    const page = pageAt(snapshot, pos)?.page;
    if (page) names.push(orderedListOrderBoxName(path, page.id));
  }
  return uniqueNames(names).slice(0, 6);
}

function uniqueNames(names: Uint8Array[]): Uint8Array[] {
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = decoder.decode(name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function equal(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, index) => byte === b[index]);
}

function boxMbr(name: Uint8Array, size: number): bigint {
  return PER_BOX + BigInt(name.length + size) * PER_UNIT;
}
