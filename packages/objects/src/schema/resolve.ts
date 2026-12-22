import type { CompiledNode, StoreBoxStrategy } from "./types.js";
import { toSegments } from "../paths.js";

/**
 * Result of resolving a state path against a compiled schema.
 *
 *  - `node`    : the compiled node matching the path (may be a scalar, an
 *                array, or a struct).
 *  - `box`     : the resolved box strategy at this depth; it inherits from
 *                ancestors unless an explicit `x-storekit-box` overrides it.
 *  - `boxRoot` : the nearest ancestor path (including the path itself) where
 *                `box === "whole"`. `null` when the path is in pure
 *                `leaves` mode end-to-end.
 *  - `boxRootNode` : the compiled node at `boxRoot`, used when a path is
 *                inside a `whole` subtree (it must be packed/unpacked at the
 *                root, not at the descendant path).
 *
 * Behaviour for unresolvable paths (typos, dynamic indices into arrays
 * whose schema doesn't extend that far, etc.) is to return `null`. Callers
 * then fall back to legacy JSON packing for that subtree: this is what
 * "partial schemas" mean in store-kit.
 */
export interface ResolveResult {
  node: CompiledNode;
  box: StoreBoxStrategy;
  boxRoot: string | null;
  boxRootNode: CompiledNode | null;
}

/**
 * Parse a store-kit path (dot/bracket notation, e.g. `users.0.profile.name`
 * or `users[0].profile.name`) into ordered segments.
 *
 * Both forms are accepted transparently (via the shared `normalizePath`
 * logic in `toSegments`), and escaped `${...}` segments are unwrapped so the
 * literal property name is matched against the schema.
 */
export function splitPath(path: string): string[] {
  if (!path) return [];
  return toSegments(path).filter((s) => s.length > 0);
}

/**
 * Walk the compiled schema following `path`. Returns `null` when the path
 * leaves the schema (unknown property, array element past schema, scalar
 * descent, etc.).
 */
export function resolve(
  root: CompiledNode,
  path: string,
): ResolveResult | null {
  const segments = splitPath(path);
  let node: CompiledNode = root;
  let box: StoreBoxStrategy = root.box;
  let boxRoot: string | null = root.box === "whole" ? "" : null;
  let boxRootNode: CompiledNode | null = root.box === "whole" ? root : null;
  let cursorPath = "";

  for (const seg of segments) {
    if (node.kind === "struct") {
      const field = node.fields.find((f) => f.name === seg);
      if (!field) return null;
      node = field.node;
    } else if (node.kind === "array") {
      // Index must be a non-negative integer; element schema is uniform.
      if (!/^\d+$/.test(seg)) return null;
      node = node.items;
    } else {
      // Scalar nodes have no descendants: the path overshoots the schema.
      return null;
    }
    cursorPath = cursorPath ? `${cursorPath}.${seg}` : seg;
    box = node.box;
    if (node.box === "whole" && boxRoot === null) {
      boxRoot = cursorPath;
      boxRootNode = node;
    }
  }

  return { node, box, boxRoot, boxRootNode };
}
