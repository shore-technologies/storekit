import { ABIType } from "algosdk";

import { denormalizeFromDecode, normalizeForEncode } from "./codec.js";
import { resolve } from "./resolve.js";
import type { CompiledNode } from "./types.js";

export class SchemaPathError extends Error {
  constructor(path: string) {
    super(`Schema does not cover path '${path}'`);
    this.name = "SchemaPathError";
  }
}

export type SchemaLike = CompiledNode | { root: CompiledNode };

/** Return the ARC-4 type string for a schema path. */
export function arc4TypeOf(schema: SchemaLike, path = ""): string {
  return nodeAt(schema, path).arc4;
}

/** Return the algosdk ABI type for a schema path. */
export function abiTypeOf(schema: SchemaLike, path = ""): ABIType {
  return ABIType.from(arc4TypeOf(schema, path));
}

/** Convert an object-shaped value to the positional value expected by ABIType. */
export function toABIValue(
  schema: SchemaLike,
  path: string,
  value: unknown,
): unknown {
  return normalizeForEncode(value, nodeAt(schema, path));
}

/** Convert a decoded ABI value back to the schema's object-shaped form. */
export function fromABIValue(
  schema: SchemaLike,
  path: string,
  value: unknown,
): unknown {
  return denormalizeFromDecode(value, nodeAt(schema, path));
}

function nodeAt(schema: SchemaLike, path: string): CompiledNode {
  const root = "root" in schema ? schema.root : schema;
  const result = resolve(root, path);
  if (!result) throw new SchemaPathError(path);
  return result.node;
}
