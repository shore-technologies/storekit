# Contributing to StoreKit

Thank you for helping improve StoreKit. The project is experimental and
canary-only while ARC-87 remains Draft; pull requests should keep that status
clear and avoid implying a stable API.

## 🧰 Development setup

- Node.js `>=22.23.4`
- Docker with Compose 2.5 or later for contract and LocalNet builds

```sh
npm ci
npm run build
npm test
npm run lint
npm run typecheck
npm run format:check
npm run check:emoji
```

The contract artifacts are compiled with Puya TypeScript, so Python and Poetry
are not required. Start and stop the optional LocalNet integration network with
the following commands:

```sh
npm run localnet:up
STOREKIT_LOCALNET=1 npm test
npm run localnet:down
```

`npm run localnet:up` returns when algod and the Indexer answer. The LocalNet
publishes algod on port 4001, KMD on 4002 and the Indexer on 8980. These are
the usual LocalNet ports and tokens: stop any other LocalNet on the host before
you start this one, or run the tests against the other one instead.

### 🌐 Networks

The networks are in `storekit.config.ts`: `localnet`, `shorenet-v1`, `testnet`,
`fnet` and `mainnet`. The tests and the
[playground](https://github.com/shore-technologies/storekit-playground) read
their endpoints from that file, and nothing secret is kept in it.

- `shorenet-v1`, the private Shore Technologies network, is the default. A
  script reaches its algod inside the lab network with the token in
  `SHORENET_ALGOD_TOKEN`; a browser uses the public address in `publicAlgod`.
  It has no Indexer, so history and time travel do not work on it.
- Fund an account on `shorenet-v1` with the dispenser that the entry names:
  `POST` it `{"address": "…"}` and it pays 100 Algo, once a minute for each
  address.
- The LocalNet tests name `localnet` themselves.
- A script of your own selects a network with `resolveNetwork`, which reads
  `STOREKIT_NETWORK`. Without KMD, sign with the account of the mnemonic in
  `STOREKIT_MNEMONIC`.

Contract sources live in `packages/contracts/src`; generated artifacts live in
`packages/contracts/artifacts`, and the typed clients that the build generates
from the ARC-56 files live in `packages/contracts/clients`. Run `npm run build
--workspace @store-kit/contracts` after a source change, then review the ARC
specs, the TEAL and the client diff. Registry compares an app with the Crate programs that are compiled into
it, so a change to Crate changes both programs: stores deployed from an earlier
build are no longer canonical, and the Registry must be deployed again.

### 🎲 Fuzz tests

The property tests are the files named `*.fuzz.test.ts`. They use [fast-check](https://fast-check.dev/) and cover the path names, the object access functions, the boxes of a document, the ARC-4 codec, the replay of a history, the events of a write, the records and the plans of a record list, the transaction groups and, on a LocalNet, the Crate contract and its record lists against a model.

```bash
npm test                              # 100 inputs for each property
npm run fuzz                          # 2,000 inputs for each property
FUZZ_RUNS=20000 npm run fuzz          # as many as you ask for
STOREKIT_LOCALNET=1 npm run fuzz      # also the Crate contract, on LocalNet
```

The `Fuzz` workflow runs every night with 10,000 inputs. When a property fails, fast-check prints the seed, the path and the smallest failing input. Repeat the failure with `FUZZ_SEED=<seed> FUZZ_PATH=<path>`, then add the input to the package as a test of its own with the fix, so that it runs on every push.

### 📐 Storage measurements

The figures of the Justification page for the layouts of a store (one box
per field, one box per record, a record list in each of its three layouts)
are measured, not estimated. To measure them again on the LocalNet:

```sh
npm run localnet:up
npx tsx scripts/measure-storage.ts 16 100 1000
```

The script deploys a store for each layout and number of records, saves the
records, then changes one record and removes one. It prints the deposit, the
fees and the transactions as JSON, and deletes the store. Copy the output to
`MEASURED`, `LIST_CHANGE_FEES` and `OTHER_LIST_LAYOUTS` in
`docs/src/data/justification.ts` when the contract or the Store changes what
a save sends.

`npm run bench` runs the benchmarks of the objects package, the files named
`*.bench.ts`. They time functions off chain and need no network; no figure of
the site comes from them.

### 🩹 Dependency advisories

`npm audit --omit=dev` must report nothing: that is what an application
installs with the packages. The `overrides` of the root `package.json` lift
dependencies of the build tools past an advisory where the tool itself has no
release that does: `cross-spawn`, `glob`, `minimatch` and `tar` under
`@algorandfoundation/puya-ts`, and `css-what` under `svgo`. Remove an override
when the tool depends on a fixed version itself. `typedoc` needs `minimatch`
10, which has no fixed release, so `npm audit` still reports that advisory for
the tools that build the API reference.

npm applies a new override only to a lock file that it writes from nothing:
delete `package-lock.json` and every `node_modules` directory, then run
`npm install`.

### 📚 Documentation site

The docs build fails on an internal link to a page or heading that does not
exist. To check the site image as CI does before it pushes it (pages,
redirects, the 404 page, cache headers, `robots.txt` and the sitemap):

```sh
docker build -f docs/Dockerfile -t storekit-site:check .
docker run --rm -d --name storekit-site-check -p 127.0.0.1:8080:8080 storekit-site:check
node docs/scripts/check-site.mjs http://127.0.0.1:8080
docker stop storekit-site-check
```

The metrics collection reads the pages of the site from
`https://storekit.io/sitemap-index.xml`, which the build writes and
`robots.txt` names. A new page is in it without any other step.

## 🔀 Pull requests

- Keep changes focused and explain user-visible behavior or compatibility impact.
- Add or update tests for behavior changes; do not change ARC-87 key semantics
  without updating the reference vectors and documentation.
- Run the checks above and include their results in the pull request.
- Do not commit generated TypeScript `lib/` output, secrets, wallet mnemonics, or
  deployment credentials.

## 🐤 Canary publishing

All five `@store-kit/*` packages share one version and are published from `main`
to the npm `canary` dist-tag by GitHub Actions. The workflow uses npm
[trusted publishing](https://docs.npmjs.com/trusted-publishers): it exchanges
its GitHub OIDC token for a short-lived npm credential and publishes with
provenance. Do not add an npm token to GitHub secrets.

A canary has the version `0.1.0-canary.<n>`. The first one is
`0.1.0-canary.0`, and each publish takes the next number: one more than the
highest that any of the five packages has on npm
(`scripts/stamp-canary.mjs`). An application pins a build by that version.
There is no stable release yet, so the workflow also points the `latest`
dist-tag at each canary, and an install without a tag resolves.

### 🔧 One-time setup

Maintainers of the `store-kit` npm organization do this once, in order.

1. **Publish the first version by hand.** npm configures a trusted publisher in
   the settings of a package that already exists. From a clean checkout of
   `main`, signed in to npm with two-factor authentication:

   ```sh
   npm ci
   npm run build:ts
   for package in objects contracts history core registry; do
     npm publish --workspace "@store-kit/$package" --access public --tag canary
   done
   ```

   This publishes the committed version `0.1.0-canary.0`, which every later
   canary supersedes.

2. **Add the trusted publisher to each of the five packages.** On npmjs.com open
   the package, then Settings, then Trusted Publisher, and choose GitHub
   Actions:

   | Field                | Value                                  |
   | -------------------- | -------------------------------------- |
   | Organization or user | `shore-technologies`                   |
   | Repository           | `storekit`                             |
   | Workflow filename    | `ci.yml`                               |
   | Environment name     | leave empty                            |
   | Allowed actions      | allow `npm publish` and `npm dist-tag` |

   The filename is `ci.yml`, not `publish.yml`: npm validates the workflow that
   was triggered, and `ci.yml` calls `publish.yml`. A new configuration allows
   only `npm stage publish` until `npm publish` is selected, and
   `npm dist-tag` is off until it is selected; the workflow needs it to move
   `latest`. `npm trust github` of npm 12.2.3 has a flag for `npm publish`
   but none for `npm dist-tag`, so select that one on npmjs.com. npm does not
   check the values when they are saved; a mistake shows as an authentication
   error in the publish job.

3. **Publish from `main` within two days.** A new trusted publisher expires
   unless it completes a publish within two days. Push to `main`, or re-run the
   latest CI run on `main`, and check that the publish job succeeds for all five
   packages.

4. **Disallow tokens.** In the Publishing access settings of each package,
   select "Require two-factor authentication and disallow tokens". Trusted
   publishing keeps working, and every later canary comes from the workflow.

Trusted publishing needs npm 11.5.1 or later on a GitHub-hosted runner, and
moving a dist-tag with it needs npm 11.21.0. Provenance needs the repository
to stay public. The publish job checks the npm version and that all five
packages exist before it builds. A re-run of the job publishes the next
version; a version that only some packages got stays on npm and nothing
points at it.
