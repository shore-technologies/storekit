# `@store-kit/contracts`

The contract artifacts of the Crate and Registry applications, and their typed
clients: compiled TEAL programs, ARC-56 / ARC-32 application specifications,
and one client generated from each ARC-56 file.

```sh
npm install @store-kit/contracts
```

```ts
import crateSpec from "@store-kit/contracts/crate.arc56.json" with { type: "json" };
import { APP_SPEC, CrateClient } from "@store-kit/contracts/crate";
import { RegistryClient } from "@store-kit/contracts/registry";
```

Available artifact subpaths include `crate.arc56.json`, `crate.arc32.json`,
`crate.approval.teal`, `crate.clear.teal`, and the corresponding `registry.*`
files. Artifacts are rebuilt from `src/` with `npm run build` and checked
against the committed output.

The `crate` and `registry` subpaths are the typed clients. `npm run build`
generates them into `clients/` with
[`algosdk-future-ts`](https://github.com/algorandfoundation/algosdk-future-ts),
which upstream describes as a proof of concept, and compiles them to `lib/`.
They run on `@algosdk/app-client` and `@algosdk/transaction-composer` and
require the `algosdk` peer; the artifact files need none of them.

Crate logs two ARC-28 events, listed in its ARC-56 file:
`Written(string,uint64,byte[32])` for `set`, `set_bytes` and `concat`, and
`Removed(string)` for a `remove` that deleted a box.

Crate is AVM 13 bytecode, for a network at consensus v42 or later. Its
`schema_hash` global holds the hash of the ARC-4 layout that its boxes were
written with, `set_foreign_reads` opens its boxes to the `app_box_*` opcodes of
other applications, and `set_version`, `get_version` and `remove_version` keep
the tags of a schema app in boxes `v_<tag>`, outside the `o_` namespace. The
`bear-reader` subpath is `BearReader`, a small example of a contract that
checks `schema_hash` and reads a box of a store; see
[Schemas](https://storekit.io/schemas/).

The lists of Crate are one engine, `src/list/engine.algo.ts`, behind six
calls: `list_create`, `list_insert`, `list_remove`, `list_set`, `list_move`
and `list_drop`. A list is a meta box and up to two parts: a sequence of
items in page boxes, and a store of records in slots. A dense list of
records, a list of slots, an ordered list of slot ids and a byte string
larger than a box are choices of those two parts. The caller says where a
change goes and the contract checks it; the header of the engine source
describes the boxes and what a call cannot break.

A list call that needs more than the 700 opcodes of its transaction buys
more with inner transactions, and before it returns it leaves every later
transaction of its group the budget that it brought. It buys at checks along
the way, and each check asks for what the code up to the next check can
spend. `packages/core/src/Crate.budget.localnet.test.ts` holds the contract to
that: it reads the execution traces of simulated calls and fails when a
stretch between two checks can spend more than the earlier check guarantees.
