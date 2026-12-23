/** Fixed-slot OrderedList operations exposed by the Crate contract. */
import type { bytes, uint64 } from "@algorandfoundation/algorand-typescript";
import * as fixed from "./fixed.algo";

export function create(
  name: string,
  recordSize: uint64,
  recordType: string,
): void {
  fixed.create(name, recordSize, 2, recordType);
}

export function insert(
  name: string,
  pos: uint64,
  records: bytes,
  reuse: bytes,
): bytes {
  return fixed.insert(name, pos, records, reuse);
}

export function remove(name: string, pos: uint64, count: uint64): uint64 {
  return fixed.remove(name, pos, count);
}

export function move(
  name: string,
  from: uint64,
  to: uint64,
  count: uint64,
): void {
  fixed.move(name, from, to, count);
}

export function set(name: string, id: uint64, record: bytes): void {
  fixed.set(name, id, record);
}

export function drop(name: string, boxes: uint64): uint64 {
  return fixed.drop(name, boxes);
}
