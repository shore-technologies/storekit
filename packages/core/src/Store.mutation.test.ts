import { expect, test, vi } from "vitest";
import { PREFIX } from "@store-kit/objects";
import { Store } from "./Store.js";

function makeStore<T extends object>(state: T) {
  return new Store(state);
}

test("setState publishes and records a mutation that returns the same object", () => {
  const initial = { count: 1 };
  const store = makeStore(initial);
  const previous = store.state;

  store.setState((state) => {
    state.count = 2;
    return state;
  });

  expect(store.state.count).toBe(2);
  expect(store.state).not.toBe(previous);
  expect(store.deltas.get(`${PREFIX}count`)?.v).toBe(2);
});

test("setState detects nested edits when the updater returns a spread object", () => {
  const store = makeStore({ nested: { value: 1 }, untouched: { value: 3 } });
  const previous = store.state;

  store.setState((state) => {
    state.nested.value = 2;
    return { ...state };
  });

  expect(store.state.nested.value).toBe(2);
  expect(store.state.nested).not.toBe(previous.nested);
  expect(store.state.untouched).toBe(previous.untouched);
  expect(store.deltas.get(`${PREFIX}nested.value`)?.v).toBe(2);
});

test("setState tracks pushes to empty arrays and array reordering", () => {
  const store = makeStore({ items: [] as number[] });

  store.setState((state) => {
    state.items.push(1);
    return state;
  });
  expect(store.state.items).toEqual([1]);
  expect(store.dirty).toBe(true);

  store.setState((state) => {
    state.items.unshift(2);
    return state;
  });
  expect(store.state.items).toEqual([2, 1]);
  expect(store.deltas.get(`${PREFIX}items[0]`)?.v).toBe(2);
  expect(store.deltas.get(`${PREFIX}items[1]`)?.v).toBe(1);
});

test("setState works with frozen states and immutable updater results", () => {
  const initial: { nested: { value: number } } = Object.freeze({
    nested: Object.freeze({ value: 1 }),
  }) as { nested: { value: number } };
  const store = makeStore(initial);

  store.setState((state) => ({
    ...state,
    nested: { ...state.nested, value: 2 },
  }));

  expect(store.state.nested.value).toBe(2);
  expect(initial.nested.value).toBe(1);
});

test("setState detects edits to JSON-serializable Date values", () => {
  const store = makeStore({ date: new Date("2026-01-01T00:00:00.000Z") });

  store.setState((state) => {
    state.date.setUTCDate(2);
    return state;
  });

  expect(store.state.date.toISOString()).toBe("2026-01-02T00:00:00.000Z");
  expect(store.dirty).toBe(true);
});

test("setState does not publish a semantic no-op", () => {
  const store = makeStore({ count: 1 });
  const state = store.state;
  const onState = vi.fn<(state: typeof store.state) => void>();
  const onMeta = vi.fn<(meta: unknown) => void>();
  const stateSubscription = store.subscribe(onState);
  const metaSubscription = store.meta.subscribe(onMeta);

  store.setState((previous) => ({ ...previous }));

  expect(store.state).toBe(state);
  expect(store.dirty).toBe(false);
  expect(onState).not.toHaveBeenCalled();
  expect(onMeta).not.toHaveBeenCalled();
  stateSubscription.unsubscribe();
  metaSubscription.unsubscribe();
});

test("in-place edits survive remote merges without aliasing the remote baseline", () => {
  const store = new Store(
    { nested: { value: 1 }, other: 1 },
    {
      schema: {
        type: "object",
        properties: {
          nested: {
            type: "object",
            "x-storekit-box": "whole",
            properties: { value: { type: "integer", format: "uint8" } },
          },
          other: { type: "integer", format: "uint8" },
        },
      },
    },
  );
  const remote = { nested: { value: 1 }, other: 1 };
  store.applyRemote(remote);

  store.setState((state) => {
    state.nested.value = 2;
    return state;
  });
  remote.nested.value = 2;
  store.applyRemote({ nested: { value: 1 }, other: 2 });

  expect(store.state).toEqual({ nested: { value: 2 }, other: 2 });
  expect(store.conflicts.has("nested")).toBe(false);
  expect(store.deltas.get(`${PREFIX}nested`)?.v).toEqual({ value: 2 });
});

test("save captures a direct mutation before writing", async () => {
  const store = makeStore({ count: 1 });
  store.setAlgod({} as any);
  (store as any).client = { appId: 7n };
  (store as any).deployer = {
    address: { toString: () => "test" },
    txnSigner: () => undefined,
  };
  vi.spyOn(store as any, "_doSave").mockResolvedValue(undefined);
  store.state.count = 4;

  await store.save();

  expect(store.deltas.get(`${PREFIX}count`)?.v).toBe(4);
});

test("applyRemote captures a direct edit before merging", () => {
  const store = makeStore({ count: 1, other: 1 });
  store.state.count = 4;

  store.applyRemote({ other: 2 });

  expect(store.state).toEqual({ count: 4, other: 2 });
  expect(store.deltas.get(`${PREFIX}count`)?.v).toBe(4);
});

test("resolveConflict captures a direct edit before applying the remote choice", () => {
  const store = makeStore({ count: 1, other: 1 });
  (store as any).remoteBaseline.set("count", { v: 1, t: 0 });
  store.setState((state) => ({ ...state, count: 2 }));
  store.applyRemote({ count: 3 });
  store.state.other = 4;

  store.resolveConflict("count", "remote");

  expect(store.state).toEqual({ count: 3, other: 4 });
  expect(store.deltas.has(`${PREFIX}count`)).toBe(false);
  expect(store.deltas.get(`${PREFIX}other`)?.v).toBe(4);
});

test("init captures a direct edit before loading remote state", async () => {
  const store = makeStore({ count: 1 });
  store.setAlgod({} as any);
  vi.spyOn(store as any, "findExistingClient").mockResolvedValue(null);
  store.state.count = 4;

  await store.init("test-store");

  expect(store.state.count).toBe(4);
  expect(store.deltas.get(`${PREFIX}count`)?.v).toBe(4);
});

test("autosave runs once for one in-place setState update", () => {
  const store = new Store({ count: 1 }, { sync: true });
  (store as any)._initialized = true;
  (store as any).client = { appId: 7n };
  const save = vi.spyOn(store, "save").mockResolvedValue(undefined);

  store.setState((state) => {
    state.count = 2;
    return state;
  });

  expect(save).toHaveBeenCalledOnce();
});
