import { useStore } from "@tanstack/react-store";
import { bearStore } from "@/store";

/**
 * Reactive subscription to the `Store`'s class-field metadata
 * (`appId`, `status`, `client`, `dirty`).
 *
 * `useStore(bearStore)` returns the user state which is shallow-compared,
 * so renders are skipped when the underlying user data is unchanged.
 * However, the lifecycle internally calls `setState((s) => ({...s}))` to
 * notify listeners about class-field changes — so we use a selector that
 * captures those fields. Primitive comparisons under shallow then yield
 * fresh re-renders whenever the metadata changes.
 */
export function useStoreMeta() {
  return useStore(bearStore, () => ({
    appId: bearStore.appId,
    status: bearStore.status,
    client: bearStore.client,
    dirty: bearStore.dirty,
    deltasVersion: bearStore.deltasVersion,
    conflicts: Array.from(bearStore.conflicts.values()),
    conflictsVersion: bearStore.conflictsVersion,
    hasConflicts: bearStore.hasConflicts,
    lastError: bearStore.lastError,
  }));
}
