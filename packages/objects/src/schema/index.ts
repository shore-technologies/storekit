/**
 * JSON-Schema → ARC4 packing for store-kit.
 *
 * This module is intentionally opt-in. Stores created without a `schema`
 * option continue to use the existing JSON-string-per-box packing:
 * everything here is bypassed.
 *
 * The schema document itself is compiled on the client. A store
 * advertises only the hash of its ARC4 layout in the `schema_hash` global
 * of its Crate. To share the document, deploy a sibling Crate app of
 * `type === "schema"`, point `object`-type stores at it via
 * `setSchemaAppId`, and let readers fetch it back with `fetchSchema` or
 * reference it with `storekit://` URIs that `resolveRefs` follows.
 *
 * @module store-kit/objects/schema
 *
 * @example
 * ```typescript
 * import { compile, encodeARC4, decodeARC4 } from "@store-kit/objects/schema";
 *
 * const node = compile({
 *   type: "object",
 *   properties: {
 *     count:   { type: "integer", format: "uint64" },
 *     species: { type: "string" },
 *   },
 * });
 * const bytes = encodeARC4({ count: 5n, species: "Grizzly" }, node);
 * const back  = decodeARC4(bytes, node);
 * ```
 */
export * from "./types.js";
export * from "./compile.js";
export * from "./codec.js";
export * from "./abi.js";
export * from "./codegen.js";
export * from "./resolve.js";
export * from "./hash.js";
export * from "./uri.js";
export * from "./remote.js";

/**
 * Convenience class collecting a compiled schema and the helper methods
 * store-kit needs to drive the pack/unpack pipeline. `Store` keeps an
 * instance of this so the schema is compiled exactly once.
 */
import type {
  JSONSchema,
  CompiledArray,
  CompiledNode,
  CompiledString,
  StoreListLayout,
} from "./types.js";
import { compile } from "./compile.js";
import { resolve, splitPath, type ResolveResult } from "./resolve.js";
import { decodeARC4, encodeARC4 } from "./codec.js";
import { arc4TypeOf, fromABIValue, toABIValue } from "./abi.js";
import { canonicalSchemaBytes, layoutHash, schemaHash } from "./hash.js";
import { escapeSegment } from "../paths.js";

/**
 * Optional configuration for a store's schema.
 *
 * Two shapes are accepted for backward compatibility:
 *   - A bare `JSONSchema` object (preferred).
 *   - `{schema, url?}`:  the `url` field is retained for callers that
 *     previously persisted it on-chain, but is now purely informational
 *     and no longer used by the contract.
 */
export interface SchemaConfig {
  schema: JSONSchema;
  /** @deprecated Schema URL is no longer persisted on-chain; informational only. */
  url?: string;
}

export class CompiledSchema {
  readonly raw: JSONSchema;
  readonly root: CompiledNode;
  /** sha256 of the canonical document, `$ref` strings included: 32 bytes; not persisted on-chain. */
  readonly hash: Uint8Array;
  /** sha256 of the dereferenced ARC4 layout: 32 bytes; the `schema_hash` global of a store. */
  readonly layoutHash: Uint8Array;
  /** Canonical UTF-8 JSON bytes (informational; used for local debugging). */
  readonly bytes: Uint8Array;
  /** Schema URL as a string. Informational only (no on-chain side-effect). */
  readonly url: string;

  constructor(config: SchemaConfig | JSONSchema, url?: string) {
    // Accept either a bare `JSONSchema` or a `{schema, url?}` wrapper.
    let schema: JSONSchema;
    let resolvedUrl: string | undefined;
    if (
      config &&
      typeof config === "object" &&
      "schema" in (config as any) &&
      (config as any).schema &&
      typeof (config as any).schema === "object"
    ) {
      const cfg = config as SchemaConfig;
      schema = cfg.schema;
      resolvedUrl = cfg.url;
    } else {
      schema = config as JSONSchema;
      resolvedUrl = url;
    }
    this.raw = schema;
    this.root = compile(schema);
    this.hash = schemaHash(schema);
    this.layoutHash = layoutHash(schema);
    this.bytes = canonicalSchemaBytes(schema);
    this.url = resolvedUrl ?? "";
  }

  /**
   * Resolve a state path against the compiled schema. Returns `null` when
   * the path falls outside the schema (partial-schema fallback).
   */
  resolve(path: string): ResolveResult | null {
    return resolve(this.root, path);
  }

  /** ARC-4 ABI type string for a covered path. */
  arc4TypeOf(path = ""): string {
    return arc4TypeOf(this, path);
  }

  /** Convert a schema-shaped value to the positional ABI value for a path. */
  toABIValue(path: string, value: unknown): unknown {
    return toABIValue(this, path, value);
  }

  /** Convert an ABI-decoded value to the schema-shaped object for a path. */
  fromABIValue(path: string, value: unknown): unknown {
    return fromABIValue(this, path, value);
  }

  /** Paths whose values are application ids linking to another Store. */
  linkPaths(): string[] {
    const found: string[] = [];
    const walk = (node: CompiledNode, path: string) => {
      if (node.kind === "uint" && node.link) {
        found.push(path);
      } else if (node.kind === "struct") {
        for (const field of node.fields) {
          const name = escapeSegment(field.name);
          walk(field.node, path ? `${path}.${name}` : name);
        }
      } else if (node.kind === "array") {
        walk(node.items, path ? `${path}[*]` : "[*]");
      }
    };
    walk(this.root, "");
    return found;
  }

  /** The linked object's schema for `path`, or `null` when the shape is unknown. */
  link(path: string): { schema: CompiledSchema | null } | null {
    const node = this.resolve(path)?.node;
    if (!node || node.kind !== "uint" || !node.link) return null;
    return {
      schema: node.link.schema ? new CompiledSchema(node.link.schema) : null,
    };
  }

  /**
   * The record list of `path`: the size in bytes and the ARC-4 type of one
   * record. `null` when the path is not an array marked `x-storekit-list`.
   */
  packed(path: string): {
    recordSize: number;
    recordType: string;
    layout: StoreListLayout;
  } | null {
    const node = this.resolve(path)?.node;
    if (!node || node.kind !== "array" || !(node as CompiledArray).layout) {
      return null;
    }
    const items = (node as CompiledArray).items;
    return {
      recordSize: encodeARC4(undefined, items).length,
      recordType: items.arc4,
      layout: (node as CompiledArray).layout!,
    };
  }

  /** The paths of every array marked `x-storekit-list`. */
  packedPaths(): string[] {
    const found: string[] = [];
    const walk = (node: CompiledNode, path: string) => {
      if (node.kind === "array") {
        if ((node as CompiledArray).layout) found.push(path);
        return;
      }
      if (node.kind === "struct") {
        for (const field of node.fields) {
          const name = escapeSegment(field.name);
          walk(field.node, path ? `${path}.${name}` : name);
        }
      }
    };
    walk(this.root, "");
    return found;
  }

  /** Whether `path` is stored as the chunks of a BlobStorage value. */
  blob(path: string): boolean {
    const node = this.resolve(path)?.node;
    return node?.kind === "string" && (node as CompiledString).box === "blob";
  }

  /** The paths of string fields stored with BlobStorage. */
  blobPaths(): string[] {
    const found: string[] = [];
    const walk = (node: CompiledNode, path: string) => {
      if (node.kind === "string") {
        if ((node as CompiledString).box === "blob") found.push(path);
        return;
      }
      if (node.kind === "array") return;
      if (node.kind === "struct") {
        for (const field of node.fields) {
          const name = escapeSegment(field.name);
          walk(field.node, path ? `${path}.${name}` : name);
        }
      }
    };
    walk(this.root, "");
    return found;
  }

  /**
   * Returns whether the given path is covered by this schema (i.e.
   * should be packed as raw ARC4 bytes and routed through `set_bytes`).
   */
  covers(path: string): boolean {
    return this.resolve(path) !== null;
  }

  /**
   * Encode `value` for the path's resolved type into raw ARC4 bytes.
   * Returns `null` when there is no schema match for the path: caller
   * should fall back to legacy JSON packing.
   *
   * When the path is inside a `whole` subtree, the caller is expected to
   * pass the value at `boxRoot` (i.e. the entire subtree), not the leaf
   * value; this is enforced by `toPaths`.
   */
  encodePathBytes(path: string, value: unknown): Uint8Array | null {
    const r = this.resolve(path);
    if (!r) return null;
    return encodeARC4(value, r.node);
  }

  /**
   * Decode raw ARC4 bytes back to a JS value for `path`. Returns `null`
   * when the path is not in the schema: caller should fall back to JSON.
   */
  decodePathBytes(path: string, bytes: Uint8Array): unknown | null {
    const r = this.resolve(path);
    if (!r) return null;
    return decodeARC4(bytes, r.node);
  }
}

export type { ResolveResult };
export { splitPath };
