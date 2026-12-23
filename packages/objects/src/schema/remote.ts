import { base64ToBytes, type Algodv2 } from "algosdk";

import { fromBoxes } from "../state.js";
import type { BoxReader } from "../state.js";
import { resolveLocalRef } from "./compile.js";
import { layoutHashHex } from "./hash.js";
import type { JSONSchema } from "./types.js";
import { parseSchemaUri, type SchemaUriPin } from "./uri.js";

export class SchemaPinError extends Error {
  constructor(
    public readonly appId: bigint,
    public readonly expectedHash: string,
    public readonly actualHash: string,
  ) {
    super(
      `Schema app ${appId} is pinned to ${expectedHash}, but resolves to ${actualHash}`,
    );
    this.name = "SchemaPinError";
  }
}

export type SchemaPin = string | Uint8Array;

interface CachedSchema {
  document: JSONSchema;
}

const schemaCaches = new WeakMap<Algodv2, Map<string, Promise<CachedSchema>>>();

function cacheFor(algod: Algodv2): Map<string, Promise<CachedSchema>> {
  let cache = schemaCaches.get(algod);
  if (!cache) {
    cache = new Map();
    schemaCaches.set(algod, cache);
  }
  return cache;
}

/** Drop cached floating and tag-based schema lookups after a schema-app update. */
export function invalidateSchemaApp(algod: Algodv2, appId: bigint): void {
  const cache = schemaCaches.get(algod);
  if (!cache) return;
  const prefix = `${appId}:`;
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}

/** Resolve foreign StoreKit references into local, self-contained schemas. */
export async function resolveRefs<T extends JSONSchema>(
  schema: T,
  opts: { algod: Algodv2 },
): Promise<T> {
  return (await walk(schema, schema, opts.algod, [], false)) as T;
}

/**
 * Fetch a schema Crate's document, resolve its references, and verify its
 * advertised layout hash or an optional hash/version pin.
 */
export async function fetchSchema(
  algod: Algodv2,
  appId: bigint,
  pin?: SchemaPin,
): Promise<JSONSchema> {
  const cached = await readSchema(algod, appId);
  const resolved = (await walk(
    cached.document,
    cached.document,
    algod,
    [],
    true,
  )) as JSONSchema;
  const actualHash = layoutHashHex(resolved);
  const expectedHash =
    pin === undefined
      ? await readGlobalLayoutHash(algod, appId)
      : await resolvePinHash(algod, appId, pin);
  if (expectedHash && expectedHash !== actualHash) {
    throw new SchemaPinError(appId, expectedHash, actualHash);
  }
  return resolved;
}

async function walk(
  value: unknown,
  root: JSONSchema,
  algod: Algodv2,
  stack: string[],
  dereferenceLocal: boolean,
): Promise<any> {
  if (Array.isArray(value)) {
    return Promise.all(
      value.map((item) => walk(item, root, algod, stack, dereferenceLocal)),
    );
  }
  if (!value || typeof value !== "object") return value;

  const node = value as Record<string, unknown>;
  if (typeof node.$ref === "string") {
    if (node.$ref.startsWith("storekit://")) {
      const parsed = parseSchemaUri(node.$ref);
      const identity = `${parsed.appId}:${pinKey(parsed.pin)}${parsed.pointer}`;
      if (stack.includes(identity)) {
        throw new TypeError(`Cyclic StoreKit schema reference: ${node.$ref}`);
      }
      const cached = await readSchema(algod, parsed.appId);
      const resolved = await walk(
        cached.document,
        cached.document,
        algod,
        [...stack, identity],
        true,
      );
      const actualHash = layoutHashHex(resolved as JSONSchema);
      const expectedHash = await expectedPinHash(
        algod,
        parsed.appId,
        parsed.pin,
      );
      if (expectedHash && actualHash !== expectedHash) {
        throw new SchemaPinError(parsed.appId, expectedHash, actualHash);
      }
      const target = parsed.pointer
        ? resolveLocalRef(parsed.pointer, resolved as JSONSchema)
        : resolved;
      return mergeRefSiblings(node, target as Record<string, unknown>);
    }
    if (dereferenceLocal) {
      const ref = node.$ref;
      if (typeof ref === "string" && ref.startsWith("#")) {
        if (stack.includes(ref)) {
          throw new TypeError(`Cyclic local schema reference: ${ref}`);
        }
        const target = resolveLocalRef(ref, root);
        const resolved = await walk(target, root, algod, [...stack, ref], true);
        return mergeRefSiblings(node, resolved);
      }
    }
  }

  const out: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(node)) {
    if (key === "default" || key === "examples") {
      out[key] = child;
    } else if (
      key === "properties" ||
      key === "$defs" ||
      key === "definitions"
    ) {
      const entries = child as Record<string, unknown>;
      out[key] = Object.fromEntries(
        await Promise.all(
          Object.entries(entries).map(async ([name, childSchema]) => [
            name,
            await walk(childSchema, root, algod, stack, dereferenceLocal),
          ]),
        ),
      );
    } else if (key === "items") {
      out[key] = await walk(child, root, algod, stack, dereferenceLocal);
    } else {
      out[key] = child;
    }
  }
  return out;
}

function mergeRefSiblings(
  reference: Record<string, unknown>,
  target: Record<string, unknown>,
): Record<string, unknown> {
  const allowed = new Set([
    "$ref",
    "title",
    "description",
    "default",
    "examples",
    "x-storekit-box",
  ]);
  const sibling = Object.keys(reference).find((key) => !allowed.has(key));
  if (sibling) {
    throw new TypeError(
      `shape keyword '${sibling}' cannot be combined with '$ref'`,
    );
  }
  const out = { ...target };
  for (const key of ["title", "description", "default", "examples"]) {
    if (key in reference) out[key] = reference[key];
  }
  if ("x-storekit-box" in reference) {
    out["x-storekit-box"] = reference["x-storekit-box"];
  }
  return out;
}

function pinKey(pin: SchemaUriPin): string {
  return pin.kind === "current" ? "current" : `${pin.kind}:${pin.value}`;
}

/**
 * The document of a schema app, read once per algod client until
 * {@link invalidateSchemaApp}. A pin is checked against the document after
 * dereferencing, so the read itself does not depend on it.
 */
async function readSchema(
  algod: Algodv2,
  appId: bigint,
): Promise<CachedSchema> {
  const cache = cacheFor(algod);
  const key = `${appId}:document`;
  let pending = cache.get(key);
  if (!pending) {
    pending = fromBoxes(algod as unknown as BoxReader, appId).then(
      (document) => ({ document: document as JSONSchema }),
    );
    cache.set(key, pending);
    pending.catch(() => cache.delete(key));
  }
  return pending;
}

async function expectedPinHash(
  algod: Algodv2,
  appId: bigint,
  pin: SchemaUriPin,
): Promise<string | null> {
  if (pin.kind === "current") return null;
  if (pin.kind === "hash") return pin.value;
  const box = await algod
    .getApplicationBoxByName(appId, new TextEncoder().encode(`v_${pin.value}`))
    .do();
  if (box.value.length !== 32) {
    throw new TypeError(
      `Schema version '${pin.value}' must map to a 32-byte hash`,
    );
  }
  return toHex(box.value);
}

async function resolvePinHash(
  algod: Algodv2,
  appId: bigint,
  pin: SchemaPin,
): Promise<string> {
  if (pin instanceof Uint8Array) return toHex(pin);
  if (/^[\da-fA-F]{64}$/.test(pin)) return pin.toLowerCase();
  const box = await algod
    .getApplicationBoxByName(appId, new TextEncoder().encode(`v_${pin}`))
    .do();
  if (box.value.length !== 32) {
    throw new TypeError(`Schema version '${pin}' must map to a 32-byte hash`);
  }
  return toHex(box.value);
}

async function readGlobalLayoutHash(
  algod: Algodv2,
  appId: bigint,
): Promise<string | null> {
  const app = await algod.getApplicationByID(appId).do();
  const entry = app.params?.globalState?.find(
    ({ key }) => toText(key) === "schema_hash",
  );
  if (!entry || entry.value.type !== 1) return null;
  const bytes =
    typeof entry.value.bytes === "string"
      ? base64ToBytes(entry.value.bytes)
      : entry.value.bytes;
  return bytes?.length === 32 ? toHex(bytes) : null;
}

function toText(value: Uint8Array | string): string {
  if (typeof value === "string") {
    try {
      return new TextDecoder().decode(base64ToBytes(value));
    } catch {
      return value;
    }
  }
  return new TextDecoder().decode(value);
}

function toHex(bytes: Uint8Array): string {
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return hex;
}
