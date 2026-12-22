import type { KeyValueMap } from "./type.js";
import { PREFIX, RESERVED_CHARACTERS } from "./constants.js";
import type { CompiledSchema } from "./schema/index.js";

/**
 * Matches a single escaped span `${...}`. The span ends at the first `}`;
 * `}` alone is not reserved, so a literal may never contain a `}` that is
 * followed by more escaped text.
 *
 * @protected
 */
const ESCAPED_SPAN = /\$\{[^}]*\}?/g;

/**
 * Matches a bracketed numeric index `[N]`.
 *
 * @protected
 */
const BRACKET_INDEX = /\[(\d+)\]/g;

/**
 * Checks whether a path segment contains a reserved character and must be escaped.
 *
 * @param {string} segment The raw path segment.
 * @return {boolean} `true` when the segment needs to be wrapped as `${...}`.
 */
export function isReserved(segment: string): boolean {
  for (const char of RESERVED_CHARACTERS) {
    if (segment.includes(char)) return true;
  }
  return false;
}

/**
 * Wraps a single path segment as `${...}` when it contains any reserved character
 * (`.`, `[`, `]`, `$`, `{`). Segments without reserved characters are returned unchanged.
 *
 * @example
 * ```TypeScript
 * escapeSegment("a.b") // "${a.b}"
 * escapeSegment("alice") // "alice"
 * ```
 *
 * @param {string} segment The raw path segment.
 * @return {string} The escaped segment.
 */
export function escapeSegment(segment: string): string {
  return isReserved(segment) ? `\${${segment}}` : segment;
}

/**
 * Reverses {@link escapeSegment}. A segment of the form `${...}` is unwrapped,
 * anything else is returned unchanged.
 *
 * @param {string} segment The (possibly) escaped path segment.
 * @return {string} The original segment.
 */
export function unescapeSegment(segment: string): string {
  if (segment.startsWith("${") && segment.endsWith("}")) {
    return segment.slice(2, -1);
  }
  return segment;
}

/**
 * Applies `fn` to every stretch of text that lies outside of an escaped `${...}` span.
 *
 * @protected
 */
function mapOutsideSpans(path: string, fn: (text: string) => string): string {
  let result = "";
  let last = 0;
  for (const match of path.matchAll(ESCAPED_SPAN)) {
    result += fn(path.slice(last, match.index)) + match[0];
    last = match.index + match[0].length;
  }
  return result + fn(path.slice(last));
}

/**
 * Normalizes a key or path so that the canonical `[N]` index form and the
 * dotted `.N` form resolve to the same slot: every `[N]` outside of an escaped
 * `${...}` span is rewritten as `.N`. The function is idempotent and works on
 * both prefixed keys and bare paths.
 *
 * @example
 * ```TypeScript
 * normalizePath("o_blobs[1]") // "o_blobs.1"
 * normalizePath("o_${a[1]}[2]") // "o_${a[1]}.2"
 * ```
 *
 * @param {string} path The key or path to normalize.
 * @return {string} The normalized key or path.
 */
export function normalizePath(path: string): string {
  return mapOutsideSpans(path, (text) => text.replace(BRACKET_INDEX, ".$1"));
}

/**
 * Splits a (prefix-less) path into its unescaped segments. Indices are
 * normalized first, so `a[1].b`, `a.1.b` and `${a}.1.b` all yield `["a", "1", "b"]`.
 * The result is suitable for the object path access helpers, which avoid
 * reparsing escaped segments.
 *
 * @param {string} path The path to split.
 * @return {string[]} The raw (unescaped) segments.
 */
export function toSegments(path: string): string[] {
  const normalized = normalizePath(path);
  const segments: string[] = [];
  let current = "";
  let last = 0;
  const push = (text: string) => {
    const parts = text.split(".");
    current += parts[0];
    for (let i = 1; i < parts.length; i++) {
      segments.push(current);
      current = parts[i];
    }
  };
  for (const match of normalized.matchAll(ESCAPED_SPAN)) {
    push(normalized.slice(last, match.index));
    current += match[0];
    last = match.index + match[0].length;
  }
  push(normalized.slice(last));
  segments.push(current);
  return segments.map(unescapeSegment);
}

/**
 * Strips the standard {@link PREFIX} from a box key.
 *
 * @param {string} key The full box key.
 * @return {string} The path without prefix.
 */
export function stripPrefix(key: string): string {
  return key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key;
}

/**
 * Recursively generates the paths for all keys in an object or array,
 * formatted as dot notation. Arrays are indexed with the canonical `[N]`
 * form and object keys containing reserved characters are escaped as `${...}`.
 *
 * When a `CompiledSchema` is supplied, descent stops at any subtree the
 * schema marks `x-storekit-box: "whole"`:  the box-root path is returned as
 * a leaf so callers pack/unpack the entire subtree as a single ARC4 value.
 * Without a schema, the original per-leaf behavior is preserved.
 *
 * @param {any} obj The object or array for which to generate key paths.
 * @param {string} parentKey The key or path of the parent object, used to build the complete key paths.
 * @param {CompiledSchema} schema Optional compiled schema for `whole`-subtree detection.
 * @return {string[]} An array of strings representing the paths of the keys in dot notation.
 */
export function toPaths(
  obj: unknown,
  parentKey?: string,
  schema?: CompiledSchema | null,
): string[] {
  // If this path is the root of a `whole` subtree, stop descending: the
  // entire subtree is packed into a single box at `parentKey`.
  if (schema && parentKey) {
    // The resolver works on the dotted form; `[N]` and `.N` are equivalent.
    const dotted = normalizePath(parentKey);
    const r = schema.resolve(dotted);
    if (r && r.boxRoot !== null && r.boxRoot === dotted) {
      return [parentKey];
    }
  }

  let result: string[];

  // TODO: exclude the parent key from the result
  if (Array.isArray(obj)) {
    // Map the Array to paths
    result = obj.flatMap((value, idx) =>
      toPaths(value, (parentKey || "") + "[" + idx++ + "]", schema),
    );
  }
  // TODO: better object detection
  else if (Object.prototype.toString.call(obj) === "[object Object]") {
    // Map the Object Keys to paths
    // The child gets its whole path, so that the schema can resolve it.
    result = Object.keys(obj as object).flatMap((key) =>
      toPaths(
        (obj as KeyValueMap)[key],
        (parentKey ? parentKey + "." : "") + escapeSegment(key),
        schema,
      ),
    );
  }
  // If the object is not an array or object, return an empty array
  else {
    result = [];
  }

  // Return the result array with the parent key appended
  if (parentKey && result.length === 0) return [parentKey];
  else return result;
}
