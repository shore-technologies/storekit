/**
 * The version tags of a schema app.
 *
 * A Crate of type `schema` holds a JSON Schema document in its `o_` boxes,
 * as any store does. Beside it, the creator can publish version tags: a box
 * `v_<tag>` that holds the 32-byte layout hash of the document at that
 * version. A tag is written once, so `storekit://<appId>/<tag>` always
 * resolves to the same layout.
 *
 * @module store-kit/core/schemaVersions
 */
import { TransactionComposer } from "@algosdk/transaction-composer";
import type { Algodv2 } from "algosdk";

import { CrateClient } from "@store-kit/contracts/crate";
import { PER_BOX, PER_UNIT, VERSION_PREFIX } from "@store-kit/objects";
import { layoutHash, type JSONSchema } from "@store-kit/objects/schema";

import type { Deployer } from "./types.js";

const encoder = new TextEncoder();

/** The name of the box of a version tag. */
export function versionBoxName(tag: string): Uint8Array {
  return encoder.encode(`${VERSION_PREFIX}${tag}`);
}

/** The deposit that the box of a version tag adds to the app account. */
export function versionMBR(tag: string): bigint {
  const name = versionBoxName(tag);
  return PER_BOX + PER_UNIT * (BigInt(name.length) + 32n);
}

export interface PublishSchemaVersionOptions {
  algod: Algodv2;
  /** The creator of the schema app. */
  sender: Deployer;
  /** The schema app. */
  appId: bigint;
  /** The tag, for example `v1.0.0`. */
  tag: string;
  /** The schema at that version, or its 32-byte layout hash. */
  schema: JSONSchema | Uint8Array;
}

/**
 * Publish a version tag on a schema app: one group with the payment of the
 * deposit of the box and the `set_version` call. Fails on chain when the tag
 * exists already.
 *
 * @returns the layout hash that the tag points to
 */
export async function publishSchemaVersion(
  opts: PublishSchemaVersionOptions,
): Promise<Uint8Array> {
  const { algod, sender, appId, tag } = opts;
  if (!tag) throw new TypeError("A non-empty version tag is required");
  const hash =
    opts.schema instanceof Uint8Array ? opts.schema : layoutHash(opts.schema);
  if (hash.length !== 32) {
    throw new TypeError("A version hash is 32 bytes");
  }
  const client = new CrateClient({ appId, algod });
  const composer = new TransactionComposer({
    getSuggestedParams: () => algod.getTransactionParams().do(),
  });
  composer.addPayment({
    sender,
    receiver: client.appAddress,
    amount: versionMBR(tag),
  });
  composer.addMethodCall(
    client.params.set_version({
      args: { tag, hash },
      boxes: [{ appIndex: 0, name: versionBoxName(tag) }],
      sender,
    }),
  );
  await composer.execute(algod);
  return hash;
}

/**
 * The layout hash that a version tag of a schema app points to, or `null`
 * when the app has no such tag.
 */
export async function readSchemaVersion(
  algod: Algodv2,
  appId: bigint,
  tag: string,
): Promise<Uint8Array | null> {
  try {
    const box = await algod
      .getApplicationBoxByName(appId, versionBoxName(tag))
      .do();
    return box.value.length === 32 ? box.value : null;
  } catch (error: any) {
    if (error?.status === 404 || /box not found/i.test(String(error))) {
      return null;
    }
    throw error;
  }
}
