export type SchemaUriPin =
  | { kind: "current" }
  | { kind: "hash"; value: string }
  | { kind: "version"; value: string };

export interface ParsedSchemaUri {
  appId: bigint;
  pin: SchemaUriPin;
  pointer: string;
}

/** Parse a `storekit://<appId>[/<hash-or-version>]#<JSON Pointer>` URI. */
export function parseSchemaUri(uri: string): ParsedSchemaUri {
  const match = /^storekit:\/\/([^/#?]+)(?:\/([^#?]+))?(?:#(.*))?$/.exec(uri);
  if (!match || !/^\d+$/.test(match[1])) {
    throw new TypeError(`Invalid StoreKit schema URI: ${uri}`);
  }
  const appId = BigInt(match[1]);
  if (appId <= 0n) throw new TypeError(`Invalid schema app id in URI: ${uri}`);

  let pin: SchemaUriPin = { kind: "current" };
  if (match[2] !== undefined) {
    let value: string;
    try {
      value = decodeURIComponent(match[2]);
    } catch {
      throw new TypeError(`Invalid schema pin in URI: ${uri}`);
    }
    if (!value || value.includes("/")) {
      throw new TypeError(`Invalid schema pin in URI: ${uri}`);
    }
    pin = /^[\da-fA-F]{64}$/.test(value)
      ? { kind: "hash", value: value.toLowerCase() }
      : { kind: "version", value };
  }

  const fragment = match[3];
  const pointer = fragment === undefined ? "" : `#${fragment}`;
  if (fragment !== undefined && fragment !== "" && !fragment.startsWith("/")) {
    throw new TypeError(`Invalid JSON Pointer fragment in URI: ${uri}`);
  }
  return { appId, pin, pointer };
}
