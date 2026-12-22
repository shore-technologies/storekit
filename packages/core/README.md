# `@store-kit/core`

The canary Core package provides the reactive `Store` and its wallet and chain
adapters. It is experimental while ARC-87 remains Draft.

```sh
npm install @store-kit/core@canary
```

```ts
import { Store } from "@store-kit/core";

const store = new Store({ count: 0, profile: { name: "Ada" } });
```

Give the store the `WalletManager` of `@txnlab/use-wallet` with `setManager`, or
an `algosdk` Algod client with `setAlgod` and an account with `setAccount`,
before deploying or reading an on-chain application.

```ts
await store.init("counter"); // look for the application: sends nothing
await store.save(); // the first save creates it, then writes the state
```

`init` looks for the application that the account created with the name of the
store. It binds to that application and loads its state, or, when there is
none, leaves `store.appId` as `null`. It never sends a transaction. The first
`save` of a store without an application creates the application and writes
the whole state; later saves write only what changed.

The Store is a
[TanStack Store](https://tanstack.com/store): read it with the adapter of your
framework, for example `useSelector(store)` and `useSelector(store.meta)`. Core uses the
exact-version `@store-kit/objects` and `@store-kit/contracts` workspace
packages. Its peer dependencies are:

| Peer                 | Version  |
| -------------------- | -------- |
| `algosdk`            | `^3.9.0` |
| `@txnlab/use-wallet` | `^5.4.3` |

Core builds and sends transactions with the typed Crate client of
`@store-kit/contracts/crate`, which is built on `@algosdk/app-client`, and with
`@algosdk/transaction-composer`, both from
[`algosdk-future-ts`](https://github.com/algorandfoundation/algosdk-future-ts).
Upstream describes those packages as a proof of concept, which is one reason
StoreKit is canary-only.

Core stores object paths through the
[ARC-87 `o_` namespace](https://storekit.io/arc-87/) and uses
`@store-kit/objects` for encoding and schema utilities. Existing deployments
using the former experimental box-key layout are not read by this package.

See the [Get started](https://storekit.io/get-started/) guide, [API reference](https://storekit.io/api/readme/),
and [`@store-kit/history`](https://www.npmjs.com/package/@store-kit/history) for
the history APIs.
