import { sha256 } from "js-sha256";

import { resolveLocalRef, SchemaCompileError } from "./compile.js";
import type { JSONSchema } from "./types.js";

/**
 * Recursively canonicalize a value so its JSON serialisation is stable
 * regardless of property insertion order. We sort object keys; arrays keep
 * their order (positions are significant in both JSON Schema and ARC4
 * tuples).
 *
 * Only used as input to {@link schemaHash}; never persisted.
 */
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) {
      out[key] = canonicalize(obj[key]);
    }
    return out;
  }
  return value;
}

/**
 * Stable sha256 of a JSON-Schema fragment, returned as 32 raw bytes.
 *
 * Used to pin the schema a store was deployed with against the on-chain
 * `schema_hash` global state. Re-running `init()` with a different schema
 * triggers a `SchemaMismatchError` instead of silently corrupting boxes.
 *
 * Determinism is achieved by sorting object keys before serialising. The
 * `x-storekit-box` vendor extension participates in the hash so a change of
 * box granularity is treated as a schema change (which it is: boxes are
 * laid out differently).
 */
export function schemaHash(schema: JSONSchema): Uint8Array {
  return new Uint8Array(sha256.arrayBuffer(canonicalSchemaJson(schema)));
}

/**
 * Resolve local references and remove annotations that do not affect ARC4
 * layout before hashing the schema's contract-facing shape.
 */
export function dereference(schema: JSONSchema): JSONSchema {
  return layoutNode(schema, schema, []);
}

/** Stable sha256 of a dereferenced, layout-only schema, returned as 32 bytes. */
export function layoutHash(schema: JSONSchema): Uint8Array {
  return new Uint8Array(
    sha256.arrayBuffer(JSON.stringify(canonicalize(dereference(schema)))),
  );
}

/** Lowercase hex representation of {@link layoutHash}. */
export function layoutHashHex(schema: JSONSchema): string {
  const bytes = layoutHash(schema);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

function layoutNode(
  schema: JSONSchema,
  root: JSONSchema,
  refStack: string[],
): JSONSchema {
  if ("$ref" in schema) {
    if (refStack.includes(schema.$ref)) {
      throw new SchemaCompileError(
        `cyclic '$ref' '${schema.$ref}' cannot be represented by ARC4`,
        "",
      );
    }
    const target = resolveLocalRef(schema.$ref, root);
    const merged = {
      ...target,
      ...(schema["x-storekit-box"] === undefined
        ? {}
        : { "x-storekit-box": schema["x-storekit-box"] }),
      ...(schema["x-storekit-link"] === undefined
        ? {}
        : { "x-storekit-link": schema["x-storekit-link"] }),
    } as JSONSchema;
    return layoutNode(merged, root, [...refStack, schema.$ref]);
  }

  const out: Record<string, unknown> = {};
  for (const key of Object.keys(schema).sort()) {
    if (
      key === "title" ||
      key === "description" ||
      key === "default" ||
      key === "examples" ||
      key === "$defs" ||
      key === "definitions"
    ) {
      continue;
    }
    if (key === "properties" && schema.type === "object") {
      const properties: Record<string, JSONSchema> = {};
      for (const name of Object.keys(schema.properties).sort()) {
        properties[name] = layoutNode(schema.properties[name]!, root, refStack);
      }
      out[key] = properties;
    } else if (key === "items" && schema.type === "array") {
      out[key] = layoutNode(schema.items, root, refStack);
    } else {
      out[key] = canonicalize(
        (schema as unknown as Record<string, unknown>)[key],
      );
    }
  }
  return out as unknown as JSONSchema;
}

/**
 * Canonical JSON serialization of a schema: the exact bytes written to the
 * on-chain `o___schema` box. Object keys are sorted (see
 * {@link canonicalize}) so re-deploying the same schema produces an
 * identical payload, enabling cheap byte-level drift detection.
 */
export function canonicalSchemaJson(schema: JSONSchema): string {
  return JSON.stringify(canonicalize(schema));
}

/**
 * UTF-8 bytes of the canonical schema JSON, ready for `set_schema(value=...)`.
 */
export function canonicalSchemaBytes(schema: JSONSchema): Uint8Array {
  return new TextEncoder().encode(canonicalSchemaJson(schema));
}

/** Byte-wise comparison helper for two `Uint8Array`s. */
export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** Lowercase hex representation of {@link schemaHash}. */
export function schemaHashHex(schema: JSONSchema): string {
  const bytes = schemaHash(schema);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

/** 32-byte all-zero sentinel meaning "no schema yet" in the on-chain slot. */
export const EMPTY_SCHEMA_HASH = new Uint8Array(32);

export function isEmptySchemaHash(bytes: Uint8Array): boolean {
  if (bytes.length !== 32) return false;
  for (let i = 0; i < 32; i++) if (bytes[i] !== 0) return false;
  return true;
}

export function schemaHashEquals(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
