// The stages of the roadmap. Roadmap.astro draws a track from them.
export interface Stage {
  title: string;
  // now: where StoreKit is. tracking: work of another project that StoreKit
  // waits for. planned: the next releases. later: not started.
  state: "now" | "tracking" | "planned" | "later";
  gate: string;
  // Text between backticks is shown as code.
  items: string[];
}

export interface Track {
  label: string;
  stages: Stage[];
}

export const stateLabels = {
  now: "Now",
  tracking: "Tracking",
  planned: "Planned",
  later: "Later",
};

// Both tracks have the same number of stages, so that their columns line up.
export const tracks = {
  standard: {
    label: "The standard and SDK track of the StoreKit roadmap",
    stages: [
      {
        title: "Canary",
        state: "now",
        gate: "Published from `main`",
        items: [
          "Five `@store-kit/*` packages on the canary channel.",
          "ARC-87 `o_` keys, reserved-character escaping, schema hashing, and schema resolution.",
          "ARC-28 events for every write of a field: path, length and SHA-256 of the bytes written.",
          "Contracts in Algorand TypeScript; clients on `algosdk` and the `@algosdk/*` packages of `algosdk-future-ts`, which their authors describe as a proof of concept.",
        ],
      },
      {
        title: "ARC-87 settles",
        state: "tracking",
        gate: "ARC-87 leaves Draft",
        items: [
          "Freeze key-name rules against the final standard.",
          "Run reference vectors from `algorandfoundation/arc87` in CI.",
        ],
      },
      {
        title: "0.1.0",
        state: "planned",
        gate: "ARC-87 settles and the `objects`/`core` APIs are frozen",
        items: [
          "Publish a stable version; until then the `latest` npm tag follows the canary.",
          "Decide whether the deprecated `get` and `get_bytes` calls of the Crate contract stay; a box is read from algod or with the box opcodes.",
          "Nightly fuzz runs of the packages and of the Crate contract pass.",
          "Add versioned documentation and release branches.",
        ],
      },
      {
        title: "1.0.0",
        state: "planned",
        gate: "Real use on MainNet",
        items: [
          "Stabilize contract behavior and support policy.",
          "Define an upgrade path between Crate versions.",
        ],
      },
    ],
  },
  platform: {
    label: "The platform track of the StoreKit roadmap",
    stages: [
      {
        title: "Signed site",
        state: "now",
        gate: "Site image signed; Terrarium follows `main`",
        items: [
          "Serve `storekit.io` from the Terrarium edge.",
          "Require cosign verification for every deploy.",
        ],
      },
      {
        title: "Experimental surfaces",
        state: "now",
        gate: "Clearly marked experimental in the docs",
        items: [
          "Registry and history/time-travel tools.",
          "Merge and conflict resolution for each field.",
          "Record lists in three layouts and blobs larger than a box, on one list engine in the contract, outside ARC-87. A page that a removal leaves small is merged with its neighbour; a list of slots is written afresh when its holes outgrow its records.",
        ],
      },
      {
        title: "Indexing",
        state: "later",
        gate: "Design accepted",
        items: [
          "A StoreKit index that follows the chain, decodes stores into their ARC-87 fields and answers filters over them, next to the Algorand Indexer.",
          "Range queries over schema keys (see `DISCOVERY.md`).",
          "Events for record lists and for the life of a store; writes of fields log events today.",
        ],
      },
      {
        title: "Access",
        state: "later",
        gate: "Not started",
        items: [
          "Permissioned access and privacy.",
          "Relations between stored objects (see `DISCOVERY.md`).",
        ],
      },
    ],
  },
} satisfies Record<string, Track>;
