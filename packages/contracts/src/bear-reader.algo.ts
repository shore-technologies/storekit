import {
  abimethod,
  arc4,
  assert,
  Bytes,
  Contract,
  op,
} from "@algorandfoundation/algorand-typescript";
import type { bytes, uint64 } from "@algorandfoundation/algorand-typescript";

class Bear extends arc4.Struct<{
  count: arc4.Uint64;
  species: arc4.Str;
}> {}

/** Example consumer proving a schema-pinned foreign Crate box read. */
export class BearReader extends Contract {
  @abimethod({ readonly: true })
  count(storeApp: uint64, expectedHash: bytes<32>, path: string): uint64 {
    const [storedHash, hasSchemaHash] = op.AppGlobal.getExBytes(
      storeApp,
      Bytes("schema_hash"),
    );
    assert(
      hasSchemaHash && storedHash === expectedHash,
      "schema hash mismatch",
    );

    const [encodedBear, exists] = op.AppBox.get(storeApp, Bytes(`o_${path}`));
    assert(exists, "bear box does not exist");
    return arc4
      .convertBytes<Bear>(encodedBear, { strategy: "validate" })
      .count.asUint64();
  }
}
