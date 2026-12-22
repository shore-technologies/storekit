import { Store } from "../Store.js";
import { ChainAdapter } from "./ChainAdapter.js";

/**
 * Follows the chain while a store has an app and is ready, saving, or in an
 * error state. The adapter stays attached during saves so it cannot miss
 * another writer's update.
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
  store = Store.unwrap(store);
  let adapter: ChainAdapter | null = null;
  let watchedAlgod = store.getAlgod();
  let watchedAppId = store.appId;

  const update = () => {
    const algod = store.getAlgod();
    const appId = store.appId;
    const shouldWatch =
      (store.status === "ready" ||
        store.status === "saving" ||
        store.status === "error") &&
      appId !== null &&
      algod !== null;

    if (
      adapter &&
      (!shouldWatch || watchedAlgod !== algod || watchedAppId !== appId)
    ) {
      const stopped = adapter;
      adapter = null;
      void store.removeAdapter(stopped);
    }

    if (shouldWatch && !adapter) {
      adapter = new ChainAdapter();
      watchedAlgod = algod;
      watchedAppId = appId;
      store.addAdapter(adapter);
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
    watchedAlgod = null;
    watchedAppId = null;
  };
}
