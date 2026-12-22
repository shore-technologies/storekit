import { ABIType } from "algosdk";

import type {
  CompiledArray,
  CompiledNode,
  CompiledString,
  CompiledStruct,
} from "./types.js";

/**
 * Convert a JS state value into the shape `algosdk`'s `ABIType.encode`
 * expects for the given compiled node.
 *
 *  - `uint`           : `bigint`
 *  - `bool`           : `boolean`
 *  - `string` dynamic : `string`
 *  - `string` static  : `Uint8Array` of fixed length (right-padded with NULs
 *                       when the input is shorter; truncated when longer)
 *  - `array`          : `unknown[]` of normalized elements
 *  - `struct`         : positional tuple matching `fields` order
 *
 * Missing fields/elements receive a deterministic zero value so a partially-
 * populated state can still be encoded. Decode round-trip restores those
 * zero values (callers needing strict shape enforcement should validate with
 * a JSON-Schema validator first: that is out of scope for store-kit).
 */
export function normalizeForEncode(
  value: unknown,
  node: CompiledNode,
): unknown {
  switch (node.kind) {
    case "uint": {
      if (value === undefined || value === null) return 0n;
      if (typeof value === "bigint") return value;
      if (typeof value === "number") return BigInt(value);
      if (typeof value === "string") return BigInt(value);
      throw new TypeError(
        `expected uint compatible value, got ${typeof value}`,
      );
    }

    case "bool": {
      return Boolean(value);
    }

    case "string": {
      const s = node as CompiledString;
      if (s.staticLength !== undefined) {
        const buf = new Uint8Array(s.staticLength);
        if (typeof value === "string") {
          const bytes = new TextEncoder().encode(value);
          buf.set(bytes.subarray(0, s.staticLength));
        } else if (value instanceof Uint8Array) {
          buf.set(value.subarray(0, s.staticLength));
        }
        return buf;
      }
      return value == null ? "" : String(value);
    }

    case "array": {
      const a = node as CompiledArray;
      const src = Array.isArray(value) ? value : [];
      if (a.staticLength !== undefined) {
        const out: unknown[] = new Array(a.staticLength);
        for (let i = 0; i < a.staticLength; i++) {
          out[i] = normalizeForEncode(src[i], a.items);
        }
        return out;
      }
      return src.map((el) => normalizeForEncode(el, a.items));
    }

    case "struct": {
      const s = node as CompiledStruct;
      const obj = (value ?? {}) as Record<string, unknown>;
      return s.fields.map((f) => normalizeForEncode(obj[f.name], f.node));
    }
  }
}

/**
 * Inverse of {@link normalizeForEncode}: take the value returned by
 * `ABIType.decode` and rebuild a plain JS object/array/scalar that mirrors
 * the JSON-Schema shape.
 *
 *  - `uint` is returned as `bigint` (callers, typically the store consumer,
 *    can downcast to `number` when they know it is safe).
 *  - Static `byte[N]` is decoded as a UTF-8 string with trailing NULs
 *    trimmed. This preserves round-tripping for the common case where the
 *    value originated as a string.
 */
export function denormalizeFromDecode(
  value: unknown,
  node: CompiledNode,
): unknown {
  switch (node.kind) {
    case "uint": {
      // algosdk returns `bigint` for uint64+ and `number` for smaller widths
      // depending on version. Normalize to `bigint` so callers get a stable
      // shape regardless of width.
      if (typeof value === "bigint") return value;
      if (typeof value === "number") return BigInt(value);
      return BigInt(value as string | number);
    }

    case "bool": {
      return Boolean(value);
    }

    case "string": {
      const s = node as CompiledString;
      if (s.staticLength !== undefined) {
        // algosdk's `ABIType('byte[N]').decode` may return either a
        // `Uint8Array` (newer versions) or a string of comma-separated byte
        // values (older). Normalize both to a `Uint8Array`, then strip the
        // trailing NUL padding `normalizeForEncode` adds.
        let buf: Uint8Array;
        if (value instanceof Uint8Array) {
          buf = value;
        } else if (Array.isArray(value)) {
          buf = Uint8Array.from(value as number[]);
        } else if (typeof value === "string") {
          if (value.includes(",")) {
            buf = Uint8Array.from(value.split(",").map((x) => parseInt(x, 10)));
          } else {
            return value;
          }
        } else {
          return String(value ?? "");
        }
        let end = buf.length;
        while (end > 0 && buf[end - 1] === 0) end--;
        return new TextDecoder().decode(buf.subarray(0, end));
      }
      return String(value ?? "");
    }

    case "array": {
      const a = node as CompiledArray;
      const src = (value as unknown[] | undefined) ?? [];
      return src.map((el) => denormalizeFromDecode(el, a.items));
    }

    case "struct": {
      const s = node as CompiledStruct;
      const tuple = (value as unknown[] | undefined) ?? [];
      const out: Record<string, unknown> = {};
      s.fields.forEach((f, idx) => {
        out[f.name] = denormalizeFromDecode(tuple[idx], f.node);
      });
      return out;
    }
  }
}

/**
 * Encode a JS value to ARC4 bytes using `node.arc4` as the type string.
 *
 * Returns raw bytes: callers decide how to persist them (today, store-kit
 * persists everything via `JSON.stringify(packed)` for backwards compat;
 * see {@link arc4ToTransport} / {@link arc4FromTransport}).
 */
export function encodeARC4(value: unknown, node: CompiledNode): Uint8Array {
  const t = ABIType.from(node.arc4);
  const normalized = normalizeForEncode(value, node);
  return t.encode(normalized as never);
}

/**
 * Decode ARC4 bytes back to a JS value matching the schema shape.
 */
export function decodeARC4(bytes: Uint8Array, node: CompiledNode): unknown {
  const t = ABIType.from(node.arc4);
  const decoded = t.decode(bytes);
  return denormalizeFromDecode(decoded, node);
}

/**
 * The transport envelope (`{__arc4, b}`) was the previous scheme used to
 * ferry binary ARC4 bytes through a `String`-typed box. The contract now
 * exposes `set_bytes`/`get_bytes` so typed paths persist as raw ARC4
 * bytes: no envelope needed for new writes.
 *
 * The envelope helpers are retained so external consumers (and tests)
 * reading legacy boxes written by `store-kit` versions ≤ 0.0.3 can still
 * detect and decode the old format. They are NOT used by the current
 * pack/unpack pipeline.
 *
 * @deprecated Prefer raw ARC4 bytes via {@link encodeARC4} /
 * {@link decodeARC4} and the contract's `set_bytes` / `get_bytes` ABI.
 */
export const ARC4_ENVELOPE_TAG = "__arc4";

/**
 * Legacy: wrap ARC4 bytes into the old transport-safe JSON envelope.
 * Retained for tests and possible re-export; new code should write raw
 * ARC4 bytes via the contract's `set_bytes` ABI.
 *
 * @deprecated See {@link ARC4_ENVELOPE_TAG}.
 */
export function arc4ToTransport(bytes: Uint8Array, arc4Type: string): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 =
    typeof btoa === "function"
      ? btoa(bin)
      : Buffer.from(bytes).toString("base64");
  return JSON.stringify({ [ARC4_ENVELOPE_TAG]: arc4Type, b: b64 });
}

/**
 * Returns the ARC4 bytes if `packed` is an ARC4 envelope, otherwise `null`,
 * letting callers fall back to the legacy JSON path transparently.
 */
export function arc4FromTransport(
  packed: string,
): { type: string; bytes: Uint8Array } | null {
  try {
    const parsed = JSON.parse(packed);
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed[ARC4_ENVELOPE_TAG] === "string" &&
      typeof parsed.b === "string"
    ) {
      const bin =
        typeof atob === "function"
          ? atob(parsed.b)
          : Buffer.from(parsed.b, "base64").toString("binary");
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return { type: parsed[ARC4_ENVELOPE_TAG] as string, bytes: out };
    }
  } catch {
    // not JSON: definitely not an envelope
  }
  return null;
}
