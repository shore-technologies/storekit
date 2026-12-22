import { expect, test } from "vitest";
import { Store } from "../Store.js";
import { watchChain } from "./watch.js";

// The store publishes its status when it changes it; a test that sets the
// fields by hand publishes them the same way.
const publish = (store: Store<{ count: number }>) =>
  (store as unknown as { touch(): void }).touch();

const names = (store: Store<{ count: number }>) =>
  store.adapters.map((adapter) => adapter.name);

test("watchChain attaches the adapter only while the store is ready", () => {
  const store = new Store({ count: 0 });
  const stop = watchChain(store);
  expect(names(store)).toEqual([]);

  store.appId = 42n;
  store.status = "ready";
  publish(store);
  expect(names(store)).toEqual(["chain"]);

  // A later change does not attach a second adapter.
  store.setState((state) => ({ ...state, count: 1 }));
  expect(names(store)).toEqual(["chain"]);

  store.status = "saving";
  publish(store);
  expect(names(store)).toEqual([]);

  store.status = "ready";
  publish(store);
  expect(names(store)).toEqual(["chain"]);

  stop();
  expect(names(store)).toEqual([]);

  // After the stop, the store is no longer followed.
  store.setState((state) => ({ ...state, count: 2 }));
  expect(names(store)).toEqual([]);
});

test("watchChain attaches at once to a store that is already ready", () => {
  const store = new Store({ count: 0 });
  store.appId = 7n;
  store.status = "ready";
  const stop = watchChain(store);
  expect(names(store)).toEqual(["chain"]);
  stop();
});
