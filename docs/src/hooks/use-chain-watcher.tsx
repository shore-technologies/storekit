import { useEffect, useRef } from "react";
import { ChainAdapter } from "@awesome-algorand/store-kit";
import { bearStore } from "@/store";
import { useStoreMeta } from "./use-store-meta";

/**
 * Hook that wires the built-in `ChainAdapter` into the docs store.
 *
 * The adapter watches the Algorand chain for application calls targeting the
 * store's `appId`, filters out self-submitted transactions (those produced by
 * the current `save()`), and applies the resulting box snapshot through
 * `store.applyRemote` — honoring pending deltas and the configured conflict
 * strategy.
 */
export function useChainWatcher() {
  const { appId, status } = useStoreMeta();
  const adapterRef = useRef<ChainAdapter | null>(null);

  useEffect(() => {
    if (status !== "ready" || !appId) return;
    if (adapterRef.current) return;

    const adapter = new ChainAdapter();
    adapterRef.current = adapter;
    bearStore.addAdapter(adapter);

    return () => {
      void bearStore.removeAdapter(adapter);
      adapterRef.current = null;
    };
  }, [appId, status]);
}
