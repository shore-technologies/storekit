# `@store-kit/registry`

Typed client for the experimental Registry contract. A Registry
maps a namespace address to named Crate application entries and verifies the
registered program bytes.

```sh
npm install @store-kit/registry@canary
```

```ts
import { APP_SPEC, RegistryClient } from "@store-kit/registry";

// `sender` is an address with a transaction signer.
const { appId } = await RegistryClient.bareCreate({
  arc56: APP_SPEC,
  algod,
  sender,
  templateVariables: { DELETABLE: 1n },
});
const registry = new RegistryClient({ appId, algod });
```

The package exports the client of the lockstep `@store-kit/contracts` package,
`@store-kit/contracts/registry`, and requires the `algosdk` peer. The client is
generated with
[`algosdk-future-ts`](https://github.com/algorandfoundation/algosdk-future-ts),
which upstream describes as a proof of concept. See the
[Registry guide](https://storekit.io/registry/) before deploying or publishing
entries.
