# `@store-kit/history`

Indexer replay and algod time-travel helpers for StoreKit boxes. History is
read-only and depends on `@store-kit/objects`, not the Store or wallet package.

```sh
npm install @store-kit/history
```

```ts
import { fetchStoreHistory, replay, stateFromBoxes } from "@store-kit/history";

const history = await fetchStoreHistory(algorand.client.indexer, appId);
const stateAtRound = stateFromBoxes(replay(history, { round: 1234n }));
```

Every write of a field also logs an ARC-28 event. `decodeStoreEvent` reads one
from a log, and `verifyMutation` checks a replayed write against the events of
its call. Record lists of every layout and blobs are replayed with
`replayLists`, by the box-name stem of each (`s_rows`, `b_story`), and pass
to `stateFromBoxes` as `lists`.

Use the indexer APIs for deterministic replay, or `fetchBoxesAtRound` and
related helpers with a node built with time-travel support. This package is
experimental and requires `algosdk` as a peer.

See [Time Travel](https://storekit.io/time-travel/) for a runnable walkthrough.
