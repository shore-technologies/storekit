# `@store-kit/objects`

ARC-87 object keys, path conversion, box codecs, and optional JSON-Schema to
ARC-4 utilities for Algorand applications.

```sh
npm install @store-kit/objects
```

```ts
import { toPaths } from "@store-kit/objects";
import { compile } from "@store-kit/objects/schema";

const paths = toPaths({ profile: { name: "Ada" } });
const schema = compile({
  type: "object",
  properties: { count: { type: "integer", format: "uint64" } },
});
console.log(paths, schema);
```

An array that a schema marks `"x-storekit-list"` is a record list in one of
three layouts, `"superbox"`, `"packedlist"` or `"orderedlist"`: fixed-size
records in boxes with a prefix of their own (`s_`, `p_`, `q_`), outside
ARC-87. A string that a schema marks `"x-storekit-box": "blob"` is a byte
string over several boxes (`b_`). `readList`, `planList`, `readBlob`,
`planBlob`, `encodeRecords` and `decodeRecords` work on them.

Every layout is the list engine of the Crate contract. `applyEngineOp` is
that engine call for call, so a plan knows the boxes and the deposit that it
leaves, and `engineCallCost` is the most opcodes that a call uses, so a
sender can keep the calls of a group within what one group can buy.

`PREFIX` is `o_`. Reserved path segments are escaped according to the current
ARC-87 draft. `@store-kit/objects` has no Store or wallet dependency; `algosdk`
is a peer for ARC-4 encoding.

See the [ARC-87 guide](https://storekit.io/arc-87/) and
[API reference](https://storekit.io/reference/).
