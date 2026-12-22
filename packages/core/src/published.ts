type Container = Record<string, unknown> | unknown[];

function isContainer(value: unknown): value is Container {
  return value !== null && typeof value === "object";
}

function copyContainer<T extends Container>(value: T): T {
  if (Array.isArray(value)) return value.slice() as T;
  if (value instanceof Date) return new Date(value.getTime()) as unknown as T;
  if (value instanceof Uint8Array) return value.slice() as unknown as T;
  return Object.assign(Object.create(Object.getPrototypeOf(value)), value);
}

export function deepCopy<T>(
  value: T,
  copies = new WeakMap<object, object>(),
): T {
  if (!isContainer(value)) return value;
  const known = copies.get(value);
  if (known) return known as T;
  if (value instanceof Date) return new Date(value.getTime()) as T;
  if (value instanceof Uint8Array) return value.slice() as T;

  const copy = Array.isArray(value)
    ? new Array(value.length)
    : Object.create(Object.getPrototypeOf(value));
  copies.set(value, copy);
  for (const key of Object.keys(value)) {
    (copy as Record<string, unknown>)[key] = deepCopy(
      (value as Record<string, unknown>)[key],
      copies,
    );
  }
  return copy;
}

/** Tracks state objects as published so in-place edits can be diffed safely. */
export class PublishedCopies {
  private readonly snapshots = new WeakMap<object, Container>();

  remember(value: unknown): void {
    if (!isContainer(value) || this.snapshots.has(value)) return;
    const snapshot = copyContainer(value);
    this.snapshots.set(value, snapshot);
    for (const key of Object.keys(snapshot)) {
      this.remember((snapshot as Record<string, unknown>)[key]);
    }
  }

  recall<T>(value: T): T {
    if (!isContainer(value)) return value;
    const snapshot = this.snapshots.get(value);
    if (!snapshot) return value;

    const previous = copyContainer(snapshot);
    for (const key of Object.keys(previous)) {
      (previous as Record<string, unknown>)[key] = this.recall(
        (previous as Record<string, unknown>)[key],
      );
    }
    return previous as T;
  }

  renew<T>(value: T): T {
    if (!isContainer(value)) return value;
    const snapshot = this.snapshots.get(value);
    const keys = Object.keys(value);
    const snapshotKeys = snapshot ? Object.keys(snapshot) : [];
    let changed =
      !!snapshot &&
      (keys.length !== snapshotKeys.length ||
        (Array.isArray(value) &&
          Array.isArray(snapshot) &&
          value.length !== snapshot.length) ||
        keys.some(
          (key) => !Object.prototype.hasOwnProperty.call(snapshot, key),
        ));
    if (
      snapshot instanceof Date &&
      value instanceof Date &&
      snapshot.getTime() !== value.getTime()
    ) {
      changed = true;
    }
    const nextValues = new Map<string, unknown>();

    for (const key of keys) {
      const current = (value as Record<string, unknown>)[key];
      const next = this.renew(current);
      nextValues.set(key, next);
      if (next !== current) changed = true;
      if (
        snapshot &&
        Object.prototype.hasOwnProperty.call(snapshot, key) &&
        !Object.is((snapshot as Record<string, unknown>)[key], current)
      ) {
        changed = true;
      }
    }

    let renewed = value;
    if (changed) {
      renewed = copyContainer(value);
      for (const [key, next] of nextValues) {
        (renewed as Record<string, unknown>)[key] = next;
      }
    }
    this.remember(renewed);
    return renewed as T;
  }
}
