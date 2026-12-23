import { bytesToBase64 } from "algosdk";
import { expect, test, vi } from "vitest";
import { Store } from "../Store.js";
import { ChainAdapter } from "./ChainAdapter.js";
import { watchChain } from "./watch.js";

const pause = () => new Promise((resolve) => setTimeout(resolve, 20));

function makeAlgod(initialBoxes: Record<string, unknown> = { count: 1 }) {
  let round = 100n;
  const waiters: Array<() => void> = [];
  const blocks = new Map<bigint, unknown[]>();
  const counts = { statusAfterBlock: 0, block: 0, boxes: 0, box: 0 };
  const encoder = new TextEncoder();

  const algod = {
    counts,
    boxes: initialBoxes,
    failBoxReads: 0,
    status: () => ({ do: async () => ({ lastRound: round }) }),
    statusAfterBlock: (after: bigint) => ({
      do: () => {
        counts.statusAfterBlock++;
        if (round > after) {
          return Promise.resolve({ lastRound: round });
        }
        return new Promise<{ lastRound: bigint }>((resolve) => {
          waiters.push(() => resolve({ lastRound: round }));
        });
      },
    }),
    block: (at: bigint) => ({
      do: async () => {
        counts.block++;
        return {
          block: {
            payset: (blocks.get(at) ?? []).map((txn: any) =>
              txn?.txn || txn?.signedTxn || txn?.applyData || txn?.dt
                ? txn
                : { txn },
            ),
          },
        };
      },
    }),
    getApplicationBoxes: () => {
      const request: any = {
        limit: () => request,
        next: () => request,
        round: () => request,
        do: async () => {
          counts.boxes++;
          if (algod.failBoxReads > 0) {
            algod.failBoxReads--;
            throw new Error("transient box read failure");
          }
          return {
            round,
            boxes: Object.keys(initialBoxes).map((name) => ({
              name: encoder.encode(name),
            })),
          };
        },
      };
      return request;
    },
    getApplicationBoxByName: (_appId: bigint, name: Uint8Array) => ({
      do: async () => {
        counts.box++;
        const key = new TextDecoder().decode(name);
        return { value: encoder.encode(JSON.stringify(initialBoxes[key])) };
      },
    }),
    async mine(txns: unknown[] = []) {
      const next = round + 1n;
      blocks.set(next, txns);
      round = next;
      waiters.splice(0).forEach((resolve) => resolve());
      await pause();
    },
    async jump(to: bigint) {
      round = to;
      waiters.splice(0).forEach((resolve) => resolve());
      await pause();
    },
  };
  return algod;
}

function readyStore(algod: any, appId = 7n) {
  const store = new Store({ count: 1 });
  (store as any).algod = algod;
  store.appId = appId;
  store.status = "ready";
  (store as any).touch();
  return store;
}

test("watchChain shares the block poll across stores using the same algod client", async () => {
  const algod = makeAlgod();
  const first = readyStore(algod);
  const second = readyStore(algod, 8n);
  const stopFirst = watchChain(first);
  const stopSecond = watchChain(second);

  try {
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    await pause();
    expect(algod.counts.statusAfterBlock).toBe(1);
  } finally {
    stopFirst();
    stopSecond();
    await algod.mine();
  }
});

test("schema-only Crates refresh their document instead of reading object boxes", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  store.contractType = "schema";
  const refresh = vi.spyOn(store, "refreshSchemaDocument").mockResolvedValue();
  const adapter = new ChainAdapter();

  await adapter.start(store);
  try {
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    await algod.mine([{ type: "appl", apid: 7n }]);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    expect(algod.counts.boxes).toBe(0);
  } finally {
    await adapter.stop();
  }
});

test("watchChain unwraps a proxied store and stops its watcher", async () => {
  const algod = makeAlgod();
  const original = readyStore(algod);
  const wrapped = new Proxy(original, {});
  const stop = watchChain(wrapped);

  await vi.waitFor(() => expect(algod.counts.statusAfterBlock).toBe(1));
  expect(original.adapters).toHaveLength(1);

  stop();
  await vi.waitFor(() => expect(original.adapters).toHaveLength(0));
  await algod.mine();
  await pause();

  expect(algod.counts.statusAfterBlock).toBe(1);
});

test("watchChain removes an adapter wrapped by a reactive adapter list", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  const adapters = (store as any)._adapters as any[];
  (store as any)._adapters = new Proxy(adapters, {
    get(target, property, receiver) {
      if (property === "push") {
        return (...items: any[]) =>
          Array.prototype.push.apply(
            target,
            items.map((item) => new Proxy(item, {})),
          );
      }
      return Reflect.get(target, property, receiver);
    },
  });
  const stop = watchChain(new Proxy(store, {}) as any);

  await vi.waitFor(() => expect(store.adapters).toHaveLength(1));
  stop();
  await vi.waitFor(() => expect(store.adapters).toHaveLength(0));
  await algod.mine();
  await pause();

  expect(algod.counts.statusAfterBlock).toBe(1);
});

test("watchChain does not publish state or meta for an unchanged remote snapshot", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  const stop = watchChain(store);
  const onState = vi.fn<(state: any) => void>();
  const onMeta = vi.fn<(meta: any) => void>();
  const stateSubscription = store.subscribe(onState);
  const metaSubscription = store.meta.subscribe(onMeta);

  try {
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    await algod.mine([{ type: "appl", apid: 7n }]);
    await pause();
    expect(algod.counts.box).toBe(1);
    expect(onState).not.toHaveBeenCalled();
    expect(onMeta).not.toHaveBeenCalled();
  } finally {
    stateSubscription.unsubscribe();
    metaSubscription.unsubscribe();
    stop();
    await algod.mine();
  }
});

test("stores of the same app share box reads for a block", async () => {
  const algod = makeAlgod();
  const first = readyStore(algod);
  const second = readyStore(algod);
  const stopFirst = watchChain(first);
  const stopSecond = watchChain(second);

  try {
    await vi.waitFor(() => expect(algod.counts.statusAfterBlock).toBe(1));
    algod.boxes.count = 2;
    await algod.mine([{ type: "appl", apid: 7n }]);
    await vi.waitFor(() => expect(first.state.count).toBe(2));
    await vi.waitFor(() => expect(second.state.count).toBe(2));
    expect(algod.counts.boxes).toBe(1);
    expect(algod.counts.box).toBe(1);
  } finally {
    stopFirst();
    stopSecond();
    await algod.mine();
  }
});

test("watchChain skips a self-submitted call using the transaction ID method", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  const stop = watchChain(store);
  const txID = vi.fn<() => string>(() => "local-tx");
  store.lastSubmittedTxIds.set("local-tx", 101);

  try {
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    await algod.mine([{ type: "appl", apid: 7n, txID }]);
    await pause();
    expect(txID).toHaveBeenCalledOnce();
    expect(algod.counts.boxes).toBe(0);
  } finally {
    stop();
    await algod.mine();
  }
});

test("watchChain checks self-submitted IDs after an in-flight save settles", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  (store as any).client = { appId: 7n };
  (store as any).deployer = {
    address: { toString: () => "test" },
    txnSigner: () => undefined,
  };
  const stop = watchChain(store);
  let release!: () => void;
  const saveGate = new Promise<void>((resolve) => (release = resolve));
  const txID = vi.fn<() => string>(() => "confirmed-local-tx");
  vi.spyOn(store as any, "_doSave").mockImplementation(async () => {
    await saveGate;
    store.lastSubmittedTxIds.set("confirmed-local-tx", 101);
  });
  const save = store.save();

  try {
    await vi.waitFor(() => expect(store.status).toBe("saving"));
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    await algod.mine([{ type: "appl", apid: 7n, txID }]);
    await pause();
    expect(algod.counts.boxes).toBe(0);

    release();
    await save;
    await pause();
    expect(txID).toHaveBeenCalledOnce();
    expect(algod.counts.boxes).toBe(0);
  } finally {
    release();
    stop();
    await algod.mine();
  }
});

test("watchChain detects a store call nested in an inner transaction", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  const stop = watchChain(store);
  const innerCall = {
    signedTxn: { txn: { type: "appl", apid: 7n, txID: () => "inner-tx" } },
  };

  try {
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    algod.boxes.count = 2;
    await algod.mine([
      {
        txn: { type: "pay" },
        applyData: { evalDelta: { innerTxns: [innerCall] } },
      },
    ]);
    await vi.waitFor(() => expect(store.state.count).toBe(2));
  } finally {
    stop();
    await algod.mine();
  }
});

test("watchChain matches inner calls against the outer submitted transaction ID", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  const stop = watchChain(store);
  const outerTxID = vi.fn<() => string>(() => "outer-local-tx");
  store.lastSubmittedTxIds.set("outer-local-tx", 101);

  try {
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    await algod.mine([
      {
        txn: { type: "appl", apid: 9n, txID: outerTxID },
        applyData: {
          evalDelta: {
            innerTxns: [{ signedTxn: { txn: { type: "appl", apid: 7n } } }],
          },
        },
      },
    ]);
    await pause();
    expect(outerTxID).toHaveBeenCalledOnce();
    expect(algod.counts.boxes).toBe(0);
  } finally {
    stop();
    await algod.mine();
  }
});

test("watchChain does not apply a block after it has been stopped", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  const stop = watchChain(store);

  await vi.waitFor(() =>
    expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
  );
  stop();
  algod.boxes.count = 2;
  await algod.mine([{ type: "appl", apid: 7n }]);
  expect(store.state.count).toBe(1);
});

test("remounting while the shared poll is waiting does not start another poll", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  const stopFirst = watchChain(store);

  await vi.waitFor(() => expect(algod.counts.statusAfterBlock).toBe(1));
  stopFirst();
  const stopSecond = watchChain(store);
  await pause();

  try {
    expect(algod.counts.statusAfterBlock).toBe(1);
    algod.boxes.count = 2;
    await algod.mine([{ type: "appl", apid: 7n }]);
    await vi.waitFor(() => expect(store.state.count).toBe(2));
    expect(algod.counts.statusAfterBlock).toBe(2);
  } finally {
    stopSecond();
    await algod.mine();
  }
});

test("ChainAdapter marks a linked schema outdated when its global hash changes", async () => {
  const algod = makeAlgod() as any;
  const store = readyStore(algod);
  const schemaAppId = 88n;
  const originalHash = new Uint8Array(32).fill(1);
  let schemaHash = originalHash;
  store.schemaAppId = schemaAppId;
  store.schemaHash = originalHash;
  algod.getApplicationByID = () => ({
    do: async () => ({
      params: {
        globalState: [
          {
            key: bytesToBase64(new TextEncoder().encode("schema_hash")),
            value: { type: 1, bytes: bytesToBase64(schemaHash) },
          },
        ],
      },
    }),
  });

  const adapter = new ChainAdapter();
  await adapter.start(store);
  try {
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    schemaHash = new Uint8Array(32).fill(2);
    await algod.mine([{ type: "appl", apid: schemaAppId }]);
    await vi.waitFor(() => expect(store.schemaOutdated).toBe(true));

    schemaHash = originalHash;
    await algod.mine([{ type: "appl", apid: schemaAppId }]);
    await vi.waitFor(() => expect(store.schemaOutdated).toBe(false));
  } finally {
    await adapter.stop();
    await algod.mine();
  }
});

test("watchChain keeps a foreign update that arrives while save is in flight", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  (store as any).client = { appId: 7n };
  (store as any).deployer = {
    address: { toString: () => "test" },
    txnSigner: () => undefined,
  };
  const stop = watchChain(store);
  let release!: () => void;
  const saveGate = new Promise<void>((resolve) => (release = resolve));
  vi.spyOn(store as any, "_doSave").mockImplementation(() => saveGate);
  const save = store.save();

  try {
    await vi.waitFor(() => expect(store.status).toBe("saving"));
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    algod.boxes.count = 2;
    await algod.mine([{ type: "appl", apid: 7n }]);
    await pause();
    expect(store.state.count).toBe(1);

    release();
    await save;
    await vi.waitFor(() => expect(store.state.count).toBe(2));
  } finally {
    release();
    stop();
    await algod.mine();
  }
});

test("watchChain catches up with a canonical read after a long gap", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  const stop = watchChain(store);

  try {
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    algod.boxes.count = 2;
    await algod.jump(250n);
    await vi.waitFor(() => expect(store.state.count).toBe(2));
    expect(algod.counts.block).toBe(0);
    expect(algod.counts.boxes).toBe(1);
  } finally {
    stop();
    await algod.mine();
  }
});

test("watchChain retries a transient box read failure", async () => {
  const algod = makeAlgod();
  const store = readyStore(algod);
  const stop = watchChain(store);

  try {
    await vi.waitFor(() =>
      expect(algod.counts.statusAfterBlock).toBeGreaterThan(0),
    );
    algod.boxes.count = 2;
    algod.failBoxReads = 1;
    await algod.mine([{ type: "appl", apid: 7n }]);
    await vi.waitFor(() => expect(store.state.count).toBe(2), {
      timeout: 4000,
    });
    expect(algod.counts.boxes).toBeGreaterThanOrEqual(2);
  } finally {
    stop();
    await algod.mine();
  }
});
