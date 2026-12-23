import { resolveLocalRef } from "./compile.js";
import type { JSONSchema } from "./types.js";
import { compile } from "./compile.js";

export interface SchemaStructField {
  name: string;
  type: string;
}

export interface SchemaStruct {
  name: string;
  fields: SchemaStructField[];
}

export interface Arc56SchemaStruct {
  name: string;
  elements: Array<{ name: string; type: string }>;
}

export interface CodegenOptions {
  /** Name assigned to the root object (defaults to `Root`). */
  name?: string;
}

/** Collect object nodes as named structs, preserving canonical field order. */
export function collectStructs(
  schema: JSONSchema,
  options: CodegenOptions = {},
): SchemaStruct[] {
  const root = schema;
  const names = new WeakMap<object, string>();
  const usedNames = new Set<string>();
  const structs: SchemaStruct[] = [];

  const uniqueName = (value: string): string => {
    const base = identifier(value || "Struct");
    let name = base;
    let suffix = 2;
    while (usedNames.has(name)) name = `${base}${suffix++}`;
    usedNames.add(name);
    return name;
  };

  const dereference = (node: JSONSchema, stack: string[] = []): JSONSchema => {
    if (!("$ref" in node)) return node;
    if (stack.includes(node.$ref)) {
      throw new TypeError(
        `cyclic '$ref' '${node.$ref}' cannot be represented by ARC4`,
      );
    }
    return dereference(resolveLocalRef(node.$ref, root), [...stack, node.$ref]);
  };

  const preferredRefName = (node: JSONSchema): string | null => {
    if (!("$ref" in node)) return null;
    const fragment = node.$ref.slice(node.$ref.lastIndexOf("/") + 1);
    return pascal(decodePointerPart(fragment));
  };

  const visit = (source: JSONSchema, proposedName: string): string | null => {
    const refName = preferredRefName(source);
    const node = dereference(source);
    if (node.type !== "object") {
      if (node.type === "array") {
        visit(node.items, `${proposedName}Item`);
      }
      return null;
    }

    const existing = names.get(node as object);
    if (existing) return existing;
    const name = uniqueName(refName || proposedName);
    names.set(node as object, name);
    const fields = Object.keys(node.properties)
      .sort()
      .map((fieldName) => ({
        name: fieldName,
        type: arc4FieldType(node.properties[fieldName]!, root),
      }));
    const struct: SchemaStruct = { name, fields };
    structs.push(struct);

    for (const [fieldName, child] of Object.entries(node.properties).sort(
      ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0),
    )) {
      visit(child, `${name}${pascal(fieldName)}`);
    }
    return name;
  };

  const visitDefinitions = (node: JSONSchema, prefix: string): void => {
    const defs = node.$defs ?? node.definitions;
    if (defs) {
      for (const [name, child] of Object.entries(defs).sort(([a], [b]) =>
        a < b ? -1 : a > b ? 1 : 0,
      )) {
        visit(child, pascal(name) || `${prefix}Definition`);
        visitDefinitions(child, pascal(name));
      }
    }
  };

  visitDefinitions(root, options.name ?? "Root");
  visit(root, options.name ?? "Root");
  return structs;
}

/** Emit the ARC-56 `structs` fragment for the schema's object nodes. */
export function toArc56Structs(
  schema: JSONSchema,
  options: CodegenOptions = {},
): Record<string, Arc56SchemaStruct> {
  return Object.fromEntries(
    collectStructs(schema, options).map((struct) => [
      struct.name,
      {
        name: struct.name,
        elements: struct.fields.map(({ name, type }) => ({ name, type })),
      },
    ]),
  );
}

/** Emit puya-ts `arc4.Struct` declarations for the schema's object nodes. */
export function toPuyaTs(
  schema: JSONSchema,
  options: CodegenOptions = {},
): string {
  const structs = collectStructs(schema, options);
  const root = schema;
  const names = new WeakMap<object, string>();

  const mapNames = (
    node: JSONSchema,
    name: string,
    stack: string[] = [],
  ): void => {
    if (node["x-storekit-link"] === true) return;
    if ("$ref" in node) {
      if (stack.includes(node.$ref)) return;
      mapNames(resolveLocalRef(node.$ref, root), name, [...stack, node.$ref]);
      return;
    }
    if (node.type === "object") {
      const struct = structs.find((item) => item.name === name);
      if (struct && !names.has(node as object))
        names.set(node as object, struct.name);
      for (const [fieldName, child] of Object.entries(node.properties)) {
        const target = "$ref" in child ? child.$ref.split("/").at(-1) : null;
        const nestedName = target
          ? pascal(decodePointerPart(target))
          : `${name}${pascal(fieldName)}`;
        mapNames(child, nestedName);
      }
    } else if (node.type === "array") {
      mapNames(node.items, `${name}Item`);
    }
  };

  for (const struct of structs) {
    const match = findObjectByName(schema, struct.name, options.name ?? "Root");
    if (match) mapNames(match.node, struct.name);
  }

  const typeOf = (node: JSONSchema, parent: string, field: string): string => {
    if (node["x-storekit-link"] === true) return "arc4.Uint64";
    if ("$ref" in node) {
      const target = resolveLocalRef(node.$ref, root);
      const name =
        names.get(target as object) ??
        pascal(decodePointerPart(node.$ref.split("/").at(-1) ?? ""));
      return name;
    }
    switch (node.type) {
      case "integer":
        return node.format === "uint512"
          ? "arc4.Uint<512>"
          : `arc4.${pascal(node.format)}`;
      case "boolean":
        return "arc4.Bool";
      case "string":
        return node.minLength !== undefined && node.minLength === node.maxLength
          ? `arc4.StaticBytes<${node.minLength}>`
          : "arc4.Str";
      case "array": {
        const itemType = typeOf(
          node.items,
          `${parent}${pascal(field)}`,
          "Item",
        );
        return node.minItems !== undefined && node.minItems === node.maxItems
          ? `arc4.StaticArray<${itemType}, ${node.minItems}>`
          : `arc4.DynamicArray<${itemType}>`;
      }
      case "object":
        return names.get(node as object) ?? `${parent}${pascal(field)}`;
      default:
        throw new TypeError("A schema link requires an object type or '$ref'");
    }
  };

  const declarations = structs.map((struct) => {
    const source = findObjectByName(
      schema,
      struct.name,
      options.name ?? "Root",
    )?.node;
    if (!source) return "";
    const fields = Object.keys(source.properties)
      .sort()
      .map(
        (field) =>
          `  ${JSON.stringify(field)}: ${typeOf(source.properties[field]!, struct.name, field)};`,
      )
      .join("\n");
    return `export class ${struct.name} extends arc4.Struct<{\n${fields}\n}> {}`;
  });
  return `import { arc4 } from "@algorandfoundation/algorand-typescript";\n\n${declarations.filter(Boolean).join("\n\n")}\n`;
}

function arc4FieldType(schema: JSONSchema, root: JSONSchema): string {
  return compile(schema, { root }).arc4;
}

function findObjectByName(
  schema: JSONSchema,
  name: string,
  rootName: string,
): { node: Extract<JSONSchema, { type: "object" }>; name: string } | null {
  const objects = new WeakMap<object, string>();
  const visit = (
    node: JSONSchema,
    proposed: string,
    stack: string[] = [],
  ): void => {
    if ("$ref" in node) {
      if (stack.includes(node.$ref)) return;
      const targetName = pascal(
        decodePointerPart(node.$ref.split("/").at(-1) ?? ""),
      );
      visit(resolveLocalRef(node.$ref, schema), targetName || proposed, [
        ...stack,
        node.$ref,
      ]);
      return;
    }
    if (node.type === "object") {
      objects.set(node as object, proposed);
      for (const [key, child] of Object.entries(node.properties)) {
        visit(child, `${proposed}${pascal(key)}`);
      }
    } else if (node.type === "array") {
      visit(node.items, `${proposed}Item`);
    }
  };

  const defs = schema.$defs ?? schema.definitions;
  if (defs) {
    for (const [key, node] of Object.entries(defs)) visit(node, pascal(key));
  }
  visit(schema, rootName);
  let found: Extract<JSONSchema, { type: "object" }> | null = null;
  const locate = (node: JSONSchema, seen = new Set<object>()): void => {
    if ("$ref" in node) {
      if (seen.has(node as object)) return;
      seen.add(node as object);
      try {
        locate(resolveLocalRef(node.$ref, schema), seen);
      } catch {
        return;
      }
    } else if (node.type === "object") {
      if (objects.get(node as object) === name && !found) found = node;
      for (const child of Object.values(node.properties)) locate(child, seen);
      for (const child of Object.values(node.$defs ?? node.definitions ?? {}))
        locate(child, seen);
    } else if (node.type === "array") {
      locate(node.items, seen);
    }
  };
  locate(schema);
  if (found) return { node: found, name };
  return null;
}

function identifier(value: string): string {
  const normalized = pascal(value).replace(/[^A-Za-z0-9_$]/g, "");
  return /^[A-Za-z_$]/.test(normalized) ? normalized : `Schema${normalized}`;
}

function pascal(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9_$]+/)
    .filter(Boolean)
    .map((part) => part[0]!.toUpperCase() + part.slice(1))
    .join("");
}

function decodePointerPart(value: string): string {
  return value.replace(/~1/g, "/").replace(/~0/g, "~");
}
