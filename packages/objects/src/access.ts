const FORBIDDEN_SEGMENTS = new Set(["__proto__", "constructor", "prototype"]);

function assertSafePath(segments: readonly string[]): void {
  if (segments.some((segment) => FORBIDDEN_SEGMENTS.has(segment))) {
    throw new TypeError("Unsafe object path");
  }
}

function isContainer(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function isIndex(value: string): boolean {
  if (!/^(?:0|[1-9]\d*)$/.test(value)) return false;
  const index = Number(value);
  return Number.isSafeInteger(index) && index < Number.MAX_SAFE_INTEGER;
}

/** Reads an own property at each segment of a decoded object path. */
export function getIn<T = unknown>(
  value: unknown,
  segments: readonly string[],
): T | undefined {
  assertSafePath(segments);
  let current = value;
  for (const segment of segments) {
    if (!isContainer(current) || !hasOwn(current, segment)) return undefined;
    current = current[segment];
  }
  return current as T | undefined;
}

/** Sets a value, creating arrays for numeric path segments and objects otherwise. */
export function setIn(
  target: object,
  segments: readonly string[],
  value: unknown,
): void {
  assertSafePath(segments);
  if (segments.length === 0) return;

  let current = target as Record<string, unknown>;
  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index];
    if (index === segments.length - 1) {
      current[segment] = value;
      return;
    }

    const existing = hasOwn(current, segment) ? current[segment] : undefined;
    if (!isContainer(existing)) {
      current[segment] = isIndex(segments[index + 1]) ? [] : {};
    }
    current = current[segment] as Record<string, unknown>;
  }
}

/** Deletes the value at a path without splicing arrays. */
export function unsetIn(target: unknown, segments: readonly string[]): boolean {
  assertSafePath(segments);
  if (segments.length === 0) return true;

  let current = target;
  for (let index = 0; index < segments.length - 1; index++) {
    const segment = segments[index];
    if (!isContainer(current) || !hasOwn(current, segment)) return true;
    current = current[segment];
  }

  if (!isContainer(current)) return true;
  return delete current[segments[segments.length - 1]];
}
