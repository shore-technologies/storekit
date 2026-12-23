/** Adapted from `storekit-experimental/projects/blob/src/index.algo.ts`. */
import { assert, Bytes, op } from "@algorandfoundation/algorand-typescript";
import type { bytes, uint64 } from "@algorandfoundation/algorand-typescript";

const PREFIX = "b_";
const VERSION: uint64 = 1;
const DROPPING: uint64 = 0;
const HEADER_SIZE: uint64 = 13;
const OFF_LENGTH: uint64 = 5;
const MAX_CHUNK_SIZE: uint64 = 32768;

type Header = { chunkSize: uint64; length: uint64 };

function decimal(value: uint64): bytes {
  const digit = op.extract(Bytes("0123456789"), value % 10, 1);
  return value < 10 ? digit : decimal(value / 10).concat(digit);
}

export function metaName(name: string): bytes {
  return Bytes(PREFIX).concat(Bytes(name)).concat(Bytes(".meta"));
}

export function chunkName(name: string, n: uint64): bytes {
  return Bytes(PREFIX)
    .concat(Bytes(name))
    .concat(Bytes("["))
    .concat(decimal(n))
    .concat(Bytes("]"));
}

function header(name: string): Header {
  const box = metaName(name);
  const [, found] = op.Box.length(box);
  assert(found, "ERR:NEXIST");
  const fixed = op.Box.extract(box, 0, HEADER_SIZE);
  assert(op.getByte(fixed, 0) === VERSION, "ERR:NEXIST");
  return {
    chunkSize: op.extractUint32(fixed, 1),
    length: op.extractUint64(fixed, OFF_LENGTH),
  };
}

function writeLength(name: string, end: uint64): void {
  op.Box.replace(metaName(name), OFF_LENGTH, op.itob(end));
}

export function create(name: string, size: uint64): void {
  const box = metaName(name);
  const [, found] = op.Box.length(box);
  assert(!found, "ERR:EXISTS");
  assert(size > 0 && size <= MAX_CHUNK_SIZE, "ERR:CHUNK");
  op.Box.put(
    box,
    op
      .extract(op.itob(VERSION), 7, 1)
      .concat(op.extract(op.itob(size), 4, 4))
      .concat(op.bzero(8)),
  );
}

export function length(name: string): uint64 {
  return header(name).length;
}

export function chunkSize(name: string): uint64 {
  return header(name).chunkSize;
}

export function append(name: string, data: bytes): uint64 {
  const h = header(name);
  let end: uint64 = h.length;
  let at: uint64 = 0;
  while (at < data.length) {
    const box = chunkName(name, end / h.chunkSize);
    const used: uint64 = end % h.chunkSize;
    let take: uint64 = h.chunkSize - used;
    if (take > data.length - at) take = data.length - at;
    const part = op.substring(data, at, at + take);
    if (used === 0) op.Box.put(box, part);
    else {
      op.Box.resize(box, used + take);
      op.Box.replace(box, used, part);
    }
    end += take;
    at += take;
  }
  if (end !== h.length) writeLength(name, end);
  return end;
}

export function write(name: string, offset: uint64, data: bytes): void {
  const h = header(name);
  assert(offset + data.length <= h.length, "ERR:OOB");
  let to: uint64 = offset;
  let at: uint64 = 0;
  while (at < data.length) {
    const start: uint64 = to % h.chunkSize;
    let take: uint64 = h.chunkSize - start;
    if (take > data.length - at) take = data.length - at;
    op.Box.replace(
      chunkName(name, to / h.chunkSize),
      start,
      op.substring(data, at, at + take),
    );
    to += take;
    at += take;
  }
}

export function truncate(name: string, size: uint64, maxBoxes: uint64): uint64 {
  const h = header(name);
  assert(size <= h.length, "ERR:OOB");
  let end: uint64 = h.length;
  let left: uint64 = maxBoxes;
  while (end > size && left > 0) {
    const n: uint64 = (end - 1) / h.chunkSize;
    const base: uint64 = n * h.chunkSize;
    const box = chunkName(name, n);
    if (size <= base) {
      op.Box.delete(box);
      end = base;
    } else {
      op.Box.resize(box, size - base);
      end = size;
    }
    left -= 1;
  }
  if (end !== h.length) writeLength(name, end);
  return end;
}

export function drop(name: string, maxBoxes: uint64): uint64 {
  const box = metaName(name);
  const [, found] = op.Box.length(box);
  assert(found, "ERR:NEXIST");
  const fixed = op.Box.extract(box, 0, HEADER_SIZE);
  if (op.getByte(fixed, 0) !== DROPPING) op.Box.replace(box, 0, op.bzero(1));
  const size: uint64 = op.extractUint32(fixed, 1);
  let end: uint64 = op.extractUint64(fixed, OFF_LENGTH);
  let left: uint64 = maxBoxes;
  while (end > 0 && left > 0) {
    const n: uint64 = (end - 1) / size;
    op.Box.delete(chunkName(name, n));
    end = n * size;
    left -= 1;
  }
  if (end === 0 && left > 0) {
    op.Box.delete(box);
    return 0;
  }
  writeLength(name, end);
  return (end + size - 1) / size + 1;
}
