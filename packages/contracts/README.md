# `@store-kit/contracts`

The contract artifacts of the Crate and Registry applications, and their typed
clients: compiled TEAL programs, ARC-56 / ARC-32 application specifications,
and one client generated from each ARC-56 file.

```sh
npm install @store-kit/contracts@canary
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

The record lists of Crate (`list_create`, `list_append`, `list_set`,
`list_delete`, `list_drop`) are built on
[`@d13co/superbox`](https://github.com/tasosbit/puya-ts-superbox) 2.0.0 (MIT),
which the build copies into `src/superbox/` and compiles into the approval
program. It is a development dependency: the published package holds only the
compiled artifacts and the clients.
