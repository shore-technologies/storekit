# `@store-kit/contracts`

Contract artifacts only: compiled TEAL programs and ARC-56 / ARC-32 application
specifications for the Crate and Registry applications. This package has no
JavaScript runtime dependencies.

```sh
npm install @store-kit/contracts@canary
```

```ts
import crateSpec from "@store-kit/contracts/crate.arc56.json" with { type: "json" };
```

Available subpaths include `crate.arc56.json`, `crate.arc32.json`,
`crate.approval.teal`, `crate.clear.teal`, and the corresponding `registry.*`
files. Artifacts are rebuilt from `src/` with `npm run build` and checked
against the committed output.

Crate logs two ARC-28 events, listed in its ARC-56 file:
`Written(string,uint64,byte[32])` for `set`, `set_bytes` and `concat`, and
`Removed(string)` for a `remove` that deleted a box.

The record lists of Crate (`list_create`, `list_append`, `list_set`,
`list_delete`, `list_drop`) are built on
[`@d13co/superbox`](https://github.com/tasosbit/puya-ts-superbox) 2.0.0 (MIT),
which the build copies into `src/superbox/` and compiles into the approval
program. It is a development dependency: the published package holds only the
compiled artifacts.
