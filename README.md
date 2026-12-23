<p align="center">
  <img src="docs/src/assets/banner.png" alt="StoreKit: reactive state, stored on chain" width="100%" />
</p>

# StoreKit

[![CI](https://github.com/shore-technologies/storekit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/shore-technologies/storekit/actions/workflows/ci.yml) [![npm channel](https://img.shields.io/badge/npm-canary-CB3837?logo=npm)](https://www.npmjs.com/org/store-kit) [![Docs](https://img.shields.io/badge/docs-storekit.io-db5133)](https://storekit.io) [![License](https://img.shields.io/badge/license-MIT-blue)](#-license)

StoreKit is a reactive store whose state is kept in the boxes of an Algorand
application. Change the object, save, and every frontend that reads the store
follows. Each field is one box, named by its path as ARC-87 specifies, so
other contracts and indexers can read it.

> [!WARNING]
> StoreKit is experimental. The API and contracts may change. ARC-87 is still
> Draft; only the rolling `canary` channel is published until the standard and
> core API settle.

## 🚀 Quick start

Install the newest build. There is no stable release yet, so the `latest` tag
of npm points at the newest canary, as the `canary` tag does.

```sh
npm install @store-kit/core
```

To stay on one build, name its version: `@store-kit/core@0.1.0-canary.<n>`.
Each publish takes the next `<n>`.

```ts
import { Store } from "@store-kit/core";

// `manager` is a use-wallet WalletManager with a connected wallet.
const store = new Store(
  { count: 5, type: "Grizzly" },
  { name: "bear-store" },
).setManager(manager);

await store.init(); // look for the store of this account: sends nothing
await store.save(); // the first save deploys the store when there is none

store.setState((bear) => ({ ...bear, count: 6 }));
await store.save(); // one call: set the box o_count
```

The [Get started](https://storekit.io/get-started/) guide goes from an empty
project to a component that saves its state on chain, with the TanStack Store adapter
of React, Vue, Solid, Svelte or Angular.

## 📦 Packages

| Package                | Purpose                                                        |
| ---------------------- | -------------------------------------------------------------- |
| `@store-kit/core`      | Reactive Store and its wallet and chain adapters               |
| `@store-kit/objects`   | ARC-87 paths, object state, codecs, and schema utilities       |
| `@store-kit/contracts` | Crate and Registry TEAL, ARC-56, ARC-32, and the typed clients |
| `@store-kit/history`   | Indexer replay and algod time-travel helpers                   |
| `@store-kit/registry`  | Typed client for the experimental Registry contract            |

All five packages use lockstep canary versions. Add another one in the same
way, for example `npm install @store-kit/history`, and keep the versions of all
of them the same.

The Store is a [TanStack Store](https://tanstack.com/store), so there is no
StoreKit package for a framework: read the store with the TanStack Store
adapter of yours, for example `useSelector(store)` of `@tanstack/react-store`.
`store.meta` is a second store with the status, the app id and the pending
changes. Wallets come from [`@txnlab/use-wallet`](https://github.com/TxnLab/use-wallet), a peer
dependency of `@store-kit/core`: StoreKit signs with the wallet that the user
connected there, and supports every wallet that use-wallet supports.

## 🔑 On-chain key compatibility

StoreKit writes the ARC-87 `o_` box-key prefix and escapes reserved path
segments. This is a deliberate clean break: boxes written by earlier
experimental deployments are not read by the current packages, and no legacy
fallback or migration tool is provided. See the [ARC-87 notes](https://storekit.io/arc-87/).

A schema can mark an array of fixed-size records with `x-storekit-list`. The
records then live in the boxes of a list instead of one box for each field,
so the list is outside ARC-87. The choice is explicit: an array without the
keyword keeps its storage by path, and a change of layout drops the list and
writes it afresh.

| Layout          | Boxes                                                                 | Fits                                                                                        |
| --------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `"superbox"`    | `s_<path>.meta`, pages `s_<path>[n]`                                  | Records side by side: the lowest deposit and the lowest fees                                |
| `"packedlist"`  | `p_<path>.meta`, slot boxes `p_<path>.slots[n]`                       | Records in slots that do not move; a removed record leaves a hole that a later record fills |
| `"orderedlist"` | `q_<path>.meta`, pages of slot ids `q_<path>[n]`, `q_<path>.slots[n]` | Records that come, go and change place anywhere, without another record being written again |

A record is 1 to 1,896 bytes. `superbox` has the shape of
[Superbox](https://github.com/tasosbit/puya-ts-superbox), a dense list of
records over several boxes, but not its box format: that library does not
read these boxes.

For a string field that can be larger than one box, set
`x-storekit-box: "blob"`. StoreKit writes its UTF-8 bytes to `b_<path>.meta`
and the pages `b_<path>[n]`; `""` is an empty blob, while an undefined value
removes it. A blob field cannot be inside a `whole` box.

All of these are one list engine in the Crate contract, behind six
creator-only calls: `list_create`, `list_insert`, `list_remove`, `list_set`,
`list_move` and `list_drop`. The SDK says where a change goes: which page,
which offset, which slot. The contract makes the change and checks it, so no
call can leave a page that disagrees with its directory, a count that
disagrees with the pages, a slot that is allocated or freed twice, or an
ordered list whose ids and records differ. How full a page is kept, and which
free slot is used next, is the choice of the SDK. `@store-kit/history`
replays lists and blobs from these calls.

These layouts are on the canary channel, and a store that an earlier canary
deployed has other calls and other boxes: deploy it again. See
[Packed arrays](https://storekit.io/get-started/#packed-arrays).

## 📐 Schemas

A store with a JSON Schema writes the fields that the schema covers as ARC-4
bytes, with the fields of an object in alphabetical order, so two documents
with the same fields compile to the same layout. A schema names a shape once
with `$ref` and any local JSON Pointer, and a schema that lives on chain, in a
Crate lends its shapes by URI:
`storekit://<appId>/v1.0.0#/$defs/Bear`. The store keeps the SHA-256 of its
layout in the `schema_hash` global of its Crate, so a contract compiled
against a layout checks one global before it reads a box.

Schema documents live in content-addressed `d_` boxes, not user paths. Crate
types are inferred: `object` holds data, `schema-object` holds data plus its
schema, and `schema` holds only a schema document. Add
`"x-storekit-link": true` to a `$ref`-shaped object field to store another
Store's app ID as `uint64`; `Store.setLink` validates the target hash and
`Store.link` opens it lazily.

The Crate is AVM 13 bytecode and opts in to foreign box reads when it is
created, so another contract reads `o_<path>` with `app_box_get`; every write
stays behind the methods of the Crate. The network must be at consensus v42 or
later, which MainNet, TestNet, FNet and a current LocalNet are. See
[Schemas](https://storekit.io/schemas/).

## 🧰 Development

Development requires Node.js `>=22.23.4`, and Docker Compose for the LocalNet
tests. To run the documentation site:

```sh
npm install
npm run build:ts
npm run dev
```

The site has no live examples; those are in the
[playground](https://github.com/shore-technologies/storekit-playground). The
networks that the tests and the playground connect to are in
`storekit.config.ts`; see [Contributing](CONTRIBUTING.md#-networks).

The main checks are `npm run build`, `npm test`, `npm run lint`,
`npm run typecheck`, `npm run format:check`, and `npm run smoke:pack`.

## 🔗 Project links

- [Documentation](https://storekit.io/)
- [Roadmap](https://storekit.io/roadmap/)
- [ARC-87](https://github.com/algorandfoundation/arc87)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [GitHub](https://github.com/shore-technologies/storekit)

## 📄 License

Licensed under the MIT license ([LICENSE](LICENSE)).

### 🤝 Contribution

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in the work by you shall be licensed as above, without any additional terms or conditions.
