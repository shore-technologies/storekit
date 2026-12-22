# StoreKit TODO

This file tracks unresolved engineering work. Product stages and gates live on
the [roadmap](https://storekit.io/roadmap/).

## Engineering

- `packages/core/src/Store.ts`: calculate the minimum-balance delta on update.
- `packages/objects/src/paths.ts`: exclude parent keys from results and improve object detection.
- `packages/core/src/clients.ts`: improve upstream client exception reporting.
- `packages/core/src/Store.spec.ts`: replace the wallet mock with a reusable fixture.

## Repository maintenance

- Review the old remote `feat/crdt`, `feat/sync`, and `release/1.X` branches; no branch deletion is planned here.

## Merge history

The working tree was merged on 2026-12-20 from three distinct local copies; a fourth was byte-identical to the ARC-87 migration copy. The migration changed the historical `orm_` prefix to `o_`; current packages intentionally make a clean break, documented in `docs/src/content/docs/arc-87.mdx`.
