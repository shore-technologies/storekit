# Discovery

This document records current boundaries and open research, distinguishing
shipped canary behavior from future design ideas.

> Create Objects in our preferred languages that can reflect their state on-chain in an addressable manner.

## Current project boundary

- `@store-kit/objects` provides ARC-87 paths, state codecs, and optional schema utilities.
- `@store-kit/core` supplies the reactive Store and its chain/wallet adapters.
- `@store-kit/contracts` contains compiled artifacts; typed clients are generated in their consumers.
- `@store-kit/history` reconstructs past state; `@store-kit/registry` is experimental.
- The docs demo is a reference surface, not a production-ready application.

## Conceptual State Flows

The `Store/Proxy` is representative of the Object or "instance of a Schema"

### Client

```mermaid
sequenceDiagram
    participant Alice
    participant Store as Store/Proxy
    participant Contract
    Alice->>Store: Updates Object
    Store-->>Store: Dirty State
    Alice->>Store: Sign/Submit
    Store->>Contract: Set State
    Contract->>Contract: Apply Mutation
    Contract->>Store: Apply Deltas

```

### Indexer

Future indexers may subset history based on schema definitions and perform range-based queries.

```mermaid
sequenceDiagram
  participant Alice
  participant Index
  participant Contract
  Index->>Contract: Poll Schema Delta
  Contract->>Index: Emit Delta
  Index-->>Index: Add Deltas/Update
  Alice->>Index: Range Query
  Index->>Alice: Subset of Object History
```

### Challenges/Thoughts:

This document remains open to discussion. The implementation is intentionally
small while the project learns which abstractions are worth stabilizing. The
demo is not production grade or highly optimized.

#### Encoding/Decoding [TBD]

Packing the data will be a fundamental requirement to preserve space on-chain,
optimizations will have downstream access/indexing effects.

- [ARC4](https://dev.algorand.co/arc-standards/arc-0004/#encoding): ABI Standard
- ~~[ARC32](https://dev.algorand.co/arc-standards/arc-0032/)~~: Deprecated by ARC56
- [ARC56](https://dev.algorand.co/arc-standards/arc-0056/): Application Specification Extension
- ARC?: Extend the specification to include addressable/public content for consumption and indexing

#### Data Access [WIP]

Extend ARC28 for object lifecycle events to all clients (delete, create)
Rely on ARC?? for object mutations and observation (update)

- [CRDT](https://en.wikipedia.org/wiki/Conflict-free_replicated_data_type)
- [differential-dataflow](https://timelydataflow.github.io/differential-dataflow/)

#### Validation [TBD]

Object validation could be done with JSON Schema or
equivalent which can produce/consume type validation.

#### Indexing [WIP]

KeyName scan operations at O(log N) for the schema keys

- [B+Tree](https://en.wikipedia.org/wiki/B%2B_tree) (CouchDB for Testing)
- [Fractal Tree Index](https://en.wikipedia.org/wiki/Fractal_tree_index) (?)
- [differential-dataflow](https://timelydataflow.github.io/differential-dataflow/) (?)

#### Out of Scope

Future work can include but is not limited to:

- Permissioned Access
- Object Relational Model
- Privacy
