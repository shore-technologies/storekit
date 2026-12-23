/**
 * JSON-Schema types supported by store-kit's ARC4 mapping.
 *
 * This is intentionally a *subset* of JSON Schema: only the constructs that
 * map cleanly to an ARC4 type are honored. Unsupported nodes are simply
 * ignored: the corresponding state subtree falls back to the legacy
 * JSON-string-per-box packing.
 *
 * Supported keywords
 * ------------------
 * - `type`        : `"integer" | "boolean" | "string" | "array" | "object"`
 * - `format`      : `"uint8" | "uint16" | "uint32" | "uint64" | "uint128" |
 *                    "uint256" | "uint512"` (required for `type: integer`)
 * - `properties`  : object struct fields (ordered alphabetically)
 * - `required`    : ignored at encode time (all fields encoded); presence is
 *                    informational only
 * - `items`       : array element schema
 * - `minItems`/`maxItems`        : when equal => static array
 * - `minLength`/`maxLength`      : when equal => static byte[N] for strings
 *
 * Vendor extension
 * ----------------
 * - `x-storekit-box`: `"whole" | "leaves" | "blob"` (default `"leaves"`).
 * - `x-storekit-list`: `"packedlist" | "superbox" | "orderedlist"` on a fixed-size array.
 *   - `whole`: pack the entire subtree (object / array / scalar) into a
 *             single box, ARC4-encoded as the corresponding type.
 *   - `leaves`: descend into the subtree and box each leaf path individually
 *             (today's default behavior). Each leaf is still ARC4-encoded if
 *             a matching scalar schema exists for it.
 *
 * Array indices in `whole` subtrees are NOT addressable as separate paths.
 * Array indices in `leaves` subtrees are flattened to `parent.0`, `parent.1`,
 * ..., one box per index, matching the existing store-kit behaviour.
 */
export type StoreBoxStrategy = "whole" | "leaves" | "blob";

export interface JSONSchemaBase {
  /** Optional vendor extension controlling box granularity for this subtree. */
  "x-storekit-box"?: StoreBoxStrategy;
  /** Store this field as the application id of a separately managed object. */
  "x-storekit-link"?: true;
  /** Free-form description; unused at encode time. */
  description?: string;
  /** Free-form title; unused at encode time. */
  title?: string;
  /** Annotation keywords, unused at encode time. */
  default?: unknown;
  examples?: unknown[];
  /** Named schema fragments addressable by local JSON Pointers. */
  $defs?: Record<string, JSONSchema>;
  /** Draft-07 name for named schema fragments. */
  definitions?: Record<string, JSONSchema>;
}

export interface JSONSchemaRef extends JSONSchemaBase {
  $ref: string;
  "x-storekit-link"?: true;
  type?: never;
  properties?: never;
  items?: never;
  format?: never;
  required?: never;
  minItems?: never;
  maxItems?: never;
  minLength?: never;
  maxLength?: never;
  "x-storekit-packed"?: never;
  "x-storekit-list"?: never;
}

export interface JSONSchemaInteger extends JSONSchemaBase {
  type: "integer";
  format:
    | "uint8"
    | "uint16"
    | "uint32"
    | "uint64"
    | "uint128"
    | "uint256"
    | "uint512";
}

export interface JSONSchemaBoolean extends JSONSchemaBase {
  type: "boolean";
}

export interface JSONSchemaString extends JSONSchemaBase {
  type: "string";
  /** When equal to `maxLength`, the field is encoded as a static `byte[N]`. */
  minLength?: number;
  /** When equal to `minLength`, the field is encoded as a static `byte[N]`. */
  maxLength?: number;
}

export interface JSONSchemaArray extends JSONSchemaBase {
  type: "array";
  items: JSONSchema;
  /** Select the on-chain record-list layout for a fixed-size item array. */
  "x-storekit-list"?: StoreListLayout;
  /** @deprecated Use `x-storekit-list` to choose a list layout. */
  "x-storekit-packed"?: boolean;
  /** When equal to `maxItems`, the array is encoded as ARC4 `T[N]`. */
  minItems?: number;
  /** When equal to `minItems`, the array is encoded as ARC4 `T[N]`. */
  maxItems?: number;
}

export type StoreListLayout = "packedlist" | "superbox" | "orderedlist";

export interface JSONSchemaObject extends JSONSchemaBase {
  type: "object";
  properties: Record<string, JSONSchema>;
  required?: string[];
  "x-storekit-link"?: true;
}

/** A link without an inline or referenced object shape. */
export interface JSONSchemaLink extends JSONSchemaBase {
  "x-storekit-link": true;
  type?: never;
}

export type JSONSchema =
  | JSONSchemaRef
  | JSONSchemaLink
  | JSONSchemaInteger
  | JSONSchemaBoolean
  | JSONSchemaString
  | JSONSchemaArray
  | JSONSchemaObject;

/**
 * Compiled descriptor produced by `compile()`. Each node carries both the
 * canonical ARC4 type-string (for algosdk's `ABIType.from`) and the box
 * strategy resolved for the node (with inheritance from ancestors).
 */
export type CompiledNode =
  | CompiledScalar
  | CompiledString
  | CompiledArray
  | CompiledStruct;

export interface CompiledNodeBase {
  /** Canonical ARC4 type string, e.g. `"uint64"`, `"(uint64,bool)"`, `"uint8[]"`. */
  arc4: string;
  /** Resolved box granularity for this node (inherited from nearest ancestor). */
  box: StoreBoxStrategy;
}

export interface CompiledScalar extends CompiledNodeBase {
  kind: "uint" | "bool";
  /** Bit width for `uint`. */
  bits?: number;
  /** Link metadata for a uint64 application id. */
  link?: { schema: JSONSchema | null };
}

export interface CompiledString extends CompiledNodeBase {
  kind: "string";
  /** Set when the schema fixes the byte length (encoded as `byte[N]`). */
  staticLength?: number;
}

export interface CompiledArray extends CompiledNodeBase {
  kind: "array";
  items: CompiledNode;
  /** Set when the schema fixes the element count (encoded as `T[N]`). */
  staticLength?: number;
  /** The array is kept as a record list with this layout. */
  layout?: StoreListLayout;
}

export interface CompiledStruct extends CompiledNodeBase {
  kind: "struct";
  /** Ordered list of fields, sorted by name using code-unit order. */
  fields: Array<{ name: string; node: CompiledNode }>;
}
