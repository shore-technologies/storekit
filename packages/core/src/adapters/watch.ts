import type { Store } from "../Store.js";
import { ChainAdapter } from "./ChainAdapter.js";

/**
 * Follows the chain while a store is ready: attaches a {@link ChainAdapter}
 * when the store has an app and its status is `ready`, and removes the
 * adapter when the store stops being ready.
 *
 * Call it where the user interface starts to show the store, and call the
 * function that it returns where the user interface stops, for example in
 * an effect of your framework.
 *
 * @returns A function that stops following the chain.
 */
export function watchChain<TState extends object>(
  store: Store<TState>,
): () => void {
  let adapter: ChainAdapter | null = null;

  const update = () => {
    const ready = store.status === "ready" && store.appId !== null;
    if (ready && !adapter) {
      adapter = new ChainAdapter();
      store.addAdapter(adapter);
    } else if (!ready && adapter) {
      const stopped = adapter;
      adapter = null;
      void store.removeAdapter(stopped);
    }
  };

  const subscription = store.meta.subscribe(update);
  update();

  return () => {
    subscription.unsubscribe();
    if (adapter) {
      const stopped = adapter;
      adapter = null;
      void store.removeAdapter(stopped);
    }
  };
}
