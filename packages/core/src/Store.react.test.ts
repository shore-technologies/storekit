// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { useSelector, useStore } from "@tanstack/react-store";
import { afterEach, expect, test } from "vitest";
import { Store } from "./Store.js";

// The store is read with the adapter of TanStack Store itself: StoreKit has
// no hooks of its own.

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let unmount: (() => void) | null = null;
afterEach(() => {
  unmount?.();
  unmount = null;
});

function render(component: () => string) {
  const container = document.createElement("div");
  const root = createRoot(container);
  act(() => root.render(createElement(component)));
  unmount = () => act(() => root.unmount());
  return container;
}

test("useSelector follows the state and the meta of a store", () => {
  const store = new Store({ count: 5, type: "Grizzly" });
  let renders = 0;
  const container = render(() => {
    renders++;
    const count = useSelector(store, (state) => state.count);
    const dirty = useSelector(store.meta, (meta) => meta.dirty);
    const status = useSelector(store.meta, (meta) => meta.status);
    return `${count} ${dirty ? "dirty" : "clean"} ${status}`;
  });
  expect(container.textContent).toBe("5 clean unknown");

  act(() => store.setState((state) => ({ ...state, count: 6 })));
  expect(container.textContent).toBe("6 dirty unknown");

  // A change of a field that the component does not select draws nothing.
  const before = renders;
  act(() => store.setState((state) => ({ ...state, type: "Polar" })));
  expect(renders).toBe(before);

  // The status is not part of the state: it arrives through the meta.
  act(() => {
    store.status = "ready";
    (store as unknown as { touch(): void }).touch();
  });
  expect(container.textContent).toBe("6 dirty ready");
});

test("the deprecated useStore of TanStack Store reads the store as well", () => {
  const store = new Store({ count: 1 });
  const container = render(() => String(useStore(store, (s) => s.count)));
  act(() => store.setState({ count: 2 }));
  expect(container.textContent).toBe("2");
});
