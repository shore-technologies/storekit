import type {
  CompiledArray,
  CompiledNode,
  CompiledScalar,
  CompiledString,
  CompiledStruct,
  JSONSchema,
  JSONSchemaRef,
  StoreBoxStrategy,
  StoreListLayout,
} from "./types.js";
import { ENGINE_MAX_RECORD } from "../engine.js";

/**
 * Thrown when a schema node cannot be mapped to an ARC4 type.
 *
 * The Store treats these as fatal at construction time so misconfigured
 * schemas never silently fall through to JSON packing. If you want JSON
 * fallback for an entire subtree, simply omit the schema node: partial
 * schemas are first-class.
 */
export class SchemaCompileError extends Error {
  constructor(
    message: string,
    public path: string,
  ) {
    super(`[schema:${path || "/"}] ${message}`);
    this.name = "SchemaCompileError";
  }
}

const UINT_BITS: Record<string, number> = {
  uint8: 8,
  uint16: 16,
  uint32: 32,
  uint64: 64,
  uint128: 128,
  uint256: 256,
  uint512: 512,
};

/**
 * Compile a JSON-Schema fragment into a {@link CompiledNode}. The `box`
 * strategy is inherited from the nearest ancestor that sets
 * `x-storekit-box`; the default is `"leaves"`.
 *
 * @throws {SchemaCompileError} on unsupported nodes (e.g. `type: integer`
 *   without `format`, missing `items`, missing `properties`).
 */
export function compile(
  schema: JSONSchema,
  opts: {
    path?: string;
    inheritedBox?: StoreBoxStrategy;
    root?: JSONSchema;
    refStack?: string[];
  } = {},
): CompiledNode {
  const path = opts.path ?? "";
  const root = opts.root ?? schema;

  if ("$ref" in schema) {
    const ref = schema as JSONSchemaRef;
    const allowed = new Set([
      "$ref",
      "title",
      "description",
      "default",
      "examples",
      "x-storekit-box",
      "x-storekit-link",
    ]);
    const sibling = Object.keys(schema).find((key) => !allowed.has(key));
    if (sibling) {
      throw new SchemaCompileError(
        `shape keyword '${sibling}' cannot be combined with '$ref'`,
        path,
      );
    }
    const target = resolveLocalRef(ref.$ref, root, path);
    if ((opts.refStack ?? []).includes(ref.$ref)) {
      throw new SchemaCompileError(
        `cyclic '$ref' '${ref.$ref}' cannot be represented by ARC4`,
        path,
      );
    }
    const merged = {
      ...target,
      ...(ref["x-storekit-box"] === undefined
        ? {}
        : { "x-storekit-box": ref["x-storekit-box"] }),
      ...(ref["x-storekit-link"] === undefined
        ? {}
        : { "x-storekit-link": ref["x-storekit-link"] }),
    } as JSONSchema;
    return compile(merged, {
      ...opts,
      path,
      root,
      refStack: [...(opts.refStack ?? []), ref.$ref],
    });
  }

  const box: StoreBoxStrategy =
    schema["x-storekit-box"] ?? opts.inheritedBox ?? "leaves";
  if (schema["x-storekit-link"] === true) {
    if (schema.type !== undefined && schema.type !== "object") {
      throw new SchemaCompileError(
        "x-storekit-link is only supported on object schemas",
        path,
      );
    }
    if (schema.type === "object" && !schema.properties) {
      throw new SchemaCompileError("object requires 'properties'", path);
    }
    const linkedSchema =
      schema.type === "object" ? inlineLocalRefs(schema, root) : null;
    if (linkedSchema)
      delete (linkedSchema as { "x-storekit-link"?: true })["x-storekit-link"];
    return {
      kind: "uint",
      bits: 64,
      arc4: "uint64",
      box,
      link: { schema: linkedSchema },
    };
  }
  if (schema.type === undefined) {
    throw new SchemaCompileError("schema node requires 'type'", path);
  }
  if (box === "blob" && schema.type !== "string") {
    throw new SchemaCompileError(
      'x-storekit-box: "blob" is only supported on string fields',
      path,
    );
  }
  if (box === "blob" && path.includes("[*]")) {
    throw new SchemaCompileError(
      'x-storekit-box: "blob" is not supported inside arrays',
      path,
    );
  }

  switch (schema.type) {
    case "integer": {
      const bits = UINT_BITS[schema.format];
      if (!bits) {
        throw new SchemaCompileError(
          `integer requires format uint8|uint16|uint32|uint64|uint128|uint256|uint512 (got '${schema.format}')`,
          path,
        );
      }
      const node: CompiledScalar = {
        kind: "uint",
        bits,
        arc4: `uint${bits}`,
        box,
      };
      return node;
    }

    case "boolean": {
      const node: CompiledScalar = { kind: "bool", arc4: "bool", box };
      return node;
    }

    case "string": {
      if (box === "blob" && opts.inheritedBox === "whole") {
        throw new SchemaCompileError(
          'a blob field cannot be inside a "whole" box',
          path,
        );
      }
      const isStatic =
        typeof schema.minLength === "number" &&
        typeof schema.maxLength === "number" &&
        schema.minLength === schema.maxLength;
      const node: CompiledString = isStatic
        ? {
            kind: "string",
            staticLength: schema.minLength!,
            arc4: `byte[${schema.minLength}]`,
            box,
          }
        : { kind: "string", arc4: "string", box };
      return node;
    }

    case "array": {
      if (!schema.items) {
        throw new SchemaCompileError("array requires 'items'", path);
      }
      if ("x-storekit-packed" in schema) {
        throw new SchemaCompileError(
          "x-storekit-packed is no longer supported; use x-storekit-list to choose a list layout",
          path,
        );
      }
      if (schema["x-storekit-list"] !== undefined) {
        const layout = schema["x-storekit-list"];
        if (
          layout !== "packedlist" &&
          layout !== "superbox" &&
          layout !== "orderedlist"
        ) {
          throw new SchemaCompileError(
            `x-storekit-list must be "packedlist", "superbox" or "orderedlist" (got '${layout}')`,
            path,
          );
        }
        return compileList(
          schema,
          path,
          opts.inheritedBox,
          layout,
          root,
          opts.refStack,
        );
      }
      const items = compile(schema.items, {
        path: `${path}[*]`,
        inheritedBox: box,
        root,
        refStack: opts.refStack,
      });
      const isStatic =
        typeof schema.minItems === "number" &&
        typeof schema.maxItems === "number" &&
        schema.minItems === schema.maxItems;
      const node: CompiledArray = isStatic
        ? {
            kind: "array",
            items,
            staticLength: schema.minItems!,
            arc4: `${items.arc4}[${schema.minItems}]`,
            box,
          }
        : { kind: "array", items, arc4: `${items.arc4}[]`, box };
      return node;
    }

    case "object": {
      if (!schema.properties) {
        throw new SchemaCompileError("object requires 'properties'", path);
      }
      const fields: CompiledStruct["fields"] = [];
      for (const name of Object.keys(schema.properties).sort()) {
        const child = compile(schema.properties[name]!, {
          path: path ? `${path}.${name}` : name,
          inheritedBox: box,
          root,
          refStack: opts.refStack,
        });
        fields.push({ name, node: child });
      }
      const arc4 = `(${fields.map((f) => f.node.arc4).join(",")})`;
      const node: CompiledStruct = { kind: "struct", fields, arc4, box };
      return node;
    }

    default: {
      throw new SchemaCompileError(
        `unsupported type '${(schema as { type?: string }).type}'`,
        path,
      );
    }
  }
}

export function resolveLocalRef(
  ref: string,
  root: JSONSchema,
  path = "",
): JSONSchema {
  if (!ref.startsWith("#")) {
    throw new SchemaCompileError(
      `non-local '$ref' '${ref}' must be resolved with resolveRefs()`,
      path,
    );
  }

  let pointer: string;
  try {
    pointer = decodeURIComponent(ref.slice(1));
  } catch {
    throw new SchemaCompileError(`invalid JSON Pointer '${ref}'`, path);
  }
  if (pointer === "") return root;
  if (!pointer.startsWith("/")) {
    throw new SchemaCompileError(`invalid JSON Pointer '${ref}'`, path);
  }

  let value: unknown = root;
  for (const encoded of pointer.slice(1).split("/")) {
    if (/~(?:[^01]|$)/.test(encoded)) {
      throw new SchemaCompileError(`invalid JSON Pointer '${ref}'`, path);
    }
    const key = encoded.replace(/~1/g, "/").replace(/~0/g, "~");
    if (
      value === null ||
      typeof value !== "object" ||
      !Object.prototype.hasOwnProperty.call(value, key)
    ) {
      throw new SchemaCompileError(
        `'$ref' target '${ref}' was not found`,
        path,
      );
    }
    value = (value as Record<string, unknown>)[key];
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new SchemaCompileError(
      `'$ref' target '${ref}' is not a schema`,
      path,
    );
  }
  return value as JSONSchema;
}

/** Expand local references in a schema fragment so it can compile alone. */
export function inlineLocalRefs(
  schema: JSONSchema,
  root: JSONSchema = schema,
  refStack: string[] = [],
): JSONSchema {
  if ("$ref" in schema) {
    const allowed = new Set([
      "$ref",
      "title",
      "description",
      "default",
      "examples",
      "x-storekit-box",
      "x-storekit-link",
    ]);
    const sibling = Object.keys(schema).find((key) => !allowed.has(key));
    if (sibling) {
      throw new SchemaCompileError(
        `shape keyword '${sibling}' cannot be combined with '$ref'`,
        "",
      );
    }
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
    return inlineLocalRefs(merged, root, [...refStack, schema.$ref]);
  }

  if (!("type" in schema)) return schema;
  const out = { ...schema } as Record<string, unknown>;
  if (schema.type === "object") {
    out.properties = Object.fromEntries(
      Object.entries(schema.properties).map(([name, child]) => [
        name,
        inlineLocalRefs(child, root, refStack),
      ]),
    );
  } else if (schema.type === "array") {
    out.items = inlineLocalRefs(schema.items, root, refStack);
  }
  delete out.$defs;
  delete out.definitions;
  return out as unknown as JSONSchema;
}

/** Whether every value of the node has the same number of bytes. */
export function isFixedSize(node: CompiledNode): boolean {
  return fixedSize(node) !== null;
}

/** The encoded size of a fixed-size node, or `null` when it is dynamic. */
export function fixedSize(node: CompiledNode): number | null {
  switch (node.kind) {
    case "uint":
      return (node.bits ?? 0) / 8;
    case "bool":
      return 1;
    case "string":
      return node.staticLength ?? null;
    case "array": {
      if (node.staticLength === undefined) return null;
      const itemSize = fixedSize(node.items);
      return itemSize === null ? null : node.staticLength * itemSize;
    }
    case "struct": {
      let size = 0;
      for (const field of node.fields) {
        const fieldSize = fixedSize(field.node);
        if (fieldSize === null) return null;
        size += fieldSize;
      }
      return size;
    }
  }
}

/**
 * Compile an array marked `x-storekit-list`. The array is one unit to the
 * path helpers, as a `whole` subtree is, but it is stored as a record list.
 */
function compileList(
  schema: Extract<JSONSchema, { type: "array" }>,
  path: string,
  inheritedBox: StoreBoxStrategy | undefined,
  layout: StoreListLayout,
  root: JSONSchema,
  refStack: string[] | undefined,
): CompiledArray {
  if (path === "") {
    throw new SchemaCompileError("the root cannot be a packed array", path);
  }
  if (path.includes("[*]")) {
    throw new SchemaCompileError(
      "a packed array cannot be inside another array",
      path,
    );
  }
  if (inheritedBox === "whole") {
    throw new SchemaCompileError(
      "a packed array cannot be inside a 'whole' box",
      path,
    );
  }
  if (
    typeof schema.minItems === "number" &&
    schema.minItems === schema.maxItems
  ) {
    throw new SchemaCompileError(
      "a packed array cannot have a fixed number of items",
      path,
    );
  }
  const items = compile(schema.items, {
    path: `${path}[*]`,
    inheritedBox: "whole",
    root,
    refStack,
  });
  const recordSize = fixedSize(items);
  if (recordSize === null) {
    throw new SchemaCompileError(
      `the items of a ${layout} array must have a fixed size (got '${items.arc4}')`,
      path,
    );
  }
  if (recordSize < 1 || recordSize > ENGINE_MAX_RECORD) {
    throw new SchemaCompileError(
      `a ${layout} record must be between 1 and ${ENGINE_MAX_RECORD} bytes (got ${recordSize})`,
      path,
    );
  }
  return {
    kind: "array",
    items,
    arc4: `${items.arc4}[]`,
    box: "whole",
    layout,
  };
}
