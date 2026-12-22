# `@store-kit/objects`

ARC-87 object keys, path conversion, box codecs, and optional JSON-Schema to
ARC-4 utilities for Algorand applications.

```sh
npm install @store-kit/objects@canary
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

An array that a schema marks `"x-storekit-packed": true` is a record list:
fixed-size records in boxes named `p_<path>.meta` and `p_<path>[n]`, outside
ARC-87. `readList`, `encodeRecords`, `decodeRecords` and `planList` work on
them.

`PREFIX` is `o_`. Reserved path segments are escaped according to the current
ARC-87 draft. `@store-kit/objects` has no Store or wallet dependency; `algosdk`
is a peer for ARC-4 encoding.

See the [ARC-87 guide](https://storekit.io/arc-87/) and
[API reference](https://storekit.io/reference/).
