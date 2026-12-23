/** Adapted from `storekit-experimental/projects/orderedlist/src/fixed.algo.ts`. */
import { Global } from "@algorandfoundation/algorand-typescript";
import type { bytes, uint64 } from "@algorandfoundation/algorand-typescript";
import {
  count as orderCount,
  exists as orderExists,
  idAt as orderIdAt,
  move as orderMove,
} from "./order.algo";
import * as fixed from "./fixed-core.algo";

export function create(
  name: string,
  recordSize: uint64,
  idWidth: uint64,
  recordType: string,
): void {
  fixed.create(
    Global.currentApplicationId.id,
    name,
    recordSize,
    idWidth,
    recordType,
  );
}

export function exists(name: string): boolean {
  return orderExists(Global.currentApplicationId.id, name);
}

export function count(name: string): uint64 {
  return orderCount(Global.currentApplicationId.id, name);
}

export function insert(
  name: string,
  pos: uint64,
  records: bytes,
  reuse: bytes,
): bytes {
  return fixed.insert(
    Global.currentApplicationId.id,
    name,
    pos,
    records,
    reuse,
  );
}

export function get(name: string, id: uint64): bytes {
  return fixed.get(Global.currentApplicationId.id, name, id);
}

export function remove(name: string, pos: uint64, n: uint64): uint64 {
  return fixed.remove(Global.currentApplicationId.id, name, pos, n);
}

export function set(name: string, id: uint64, record: bytes): void {
  fixed.set(Global.currentApplicationId.id, name, id, record);
}

export function firstFree(name: string, slotBox: uint64): uint64 {
  return fixed.firstFree(Global.currentApplicationId.id, name, slotBox);
}

export function drop(name: string, maxBoxes: uint64): uint64 {
  return fixed.drop(Global.currentApplicationId.id, name, maxBoxes);
}

export function idAt(name: string, pos: uint64): uint64 {
  return orderIdAt(Global.currentApplicationId.id, name, pos);
}

export function getAt(name: string, pos: uint64): bytes {
  const app = Global.currentApplicationId.id;
  return fixed.get(app, name, orderIdAt(app, name, pos));
}

export function move(name: string, from: uint64, to: uint64, n: uint64): void {
  orderMove(Global.currentApplicationId.id, name, from, to, n);
}
