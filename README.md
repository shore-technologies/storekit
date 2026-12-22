<p align="center">
  <img src="docs/src/assets/banner.png" alt="StoreKit: reactive state, stored on chain" width="100%" />
</p>

# StoreKit

[![CI](https://github.com/shore-technologies/storekit/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/shore-technologies/storekit/actions/workflows/ci.yml) [![npm channel](https://img.shields.io/badge/npm-canary-CB3837?logo=npm)](https://www.npmjs.com/org/store-kit) [![Docs](https://img.shields.io/badge/docs-storekit.io-db5133)](https://storekit.io) [![License](https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue)](#-license)

StoreKit is a reactive store whose state is kept in the boxes of an Algorand
application. Change the object, save, and every frontend that reads the store
follows. Each field is one box, named by its path as ARC-87 specifies, so
other contracts and indexers can read it.

> [!WARNING]
> StoreKit is experimental. The API and contracts may change. ARC-87 is still
> Draft; only the rolling `canary` channel is published until the standard and
> core API settle.

## 🚀 Quick start

Install the canary. Until the first stable release the `latest` tag points at
the same version, so an install without `@canary` resolves to it as well.

```sh
npm install @store-kit/core@canary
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

All five packages use lockstep canary versions. Install the same channel for any
package you add, for example `npm install @store-kit/history@canary`.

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

A schema can mark an array of fixed-size records as packed. Such an array is
kept as a record list in boxes named `p_<path>.meta` and `p_<path>[n]`, on
[Superbox](https://github.com/tasosbit/puya-ts-superbox). It costs less than
one box per field and has no key names, so it is outside ARC-87. See
[Packed arrays](https://storekit.io/get-started/#packed-arrays).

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

Licensed under either of

- Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE) or <http://www.apache.org/licenses/LICENSE-2.0>)
- MIT license ([LICENSE-MIT](LICENSE-MIT) or <http://opensource.org/licenses/MIT>)

at your option.

### 🤝 Contribution

Unless you explicitly state otherwise, any contribution intentionally submitted for inclusion in the work by you, as defined in the Apache-2.0 license, shall be dual licensed as above, without any additional terms or conditions.
