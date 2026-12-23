import type { Store, StoreStatus } from "./Store.js";
import type { Conflict } from "./types.js";

/** What a user interface shows of a store besides its state. */
export interface StoreMeta<TState extends object> {
  /**
   * The id of the application of the store, or `null` while it has none.
   * A store with the status `ready` and no `appId` is initialized but not
   * deployed: its first save creates the application.
   */
  appId: bigint | null;
  status: StoreStatus;
  client: Store<TState>["client"];
  /**
   * Whether a save has something to write. A store that is not deployed is
   * dirty unless its state is empty: its first save writes all of it.
   */
  dirty: boolean;
  deltasVersion: number;
  conflicts: Conflict[];
  conflictsVersion: number;
  hasConflicts: boolean;
  lastError: Error | null;
  schemaDirty: boolean;
  schemaVersion: number;
  schemaHash: Uint8Array;
  schemaOutdated: boolean;
}

/**
 * Reads the {@link StoreMeta} of a store. The store publishes the result on
 * `store.meta` after each change, so subscribe to that instead of calling
 * this function yourself.
 */
export function readStoreMeta<TState extends object>(
  store: Store<TState>,
  previous?: StoreMeta<TState>,
): StoreMeta<TState> {
  const next = {
    appId: store.appId,
    status: store.status,
    client: store.client,
    dirty: store.dirty,
    deltasVersion: store.deltasVersion,
    conflicts:
      previous?.conflictsVersion === store.conflictsVersion
        ? previous.conflicts
        : Array.from(store.conflicts.values()),
    conflictsVersion: store.conflictsVersion,
    hasConflicts: store.hasConflicts,
    lastError: store.lastError,
    schemaDirty: store.schemaDirty,
    schemaVersion: store.schemaVersion,
    schemaHash: store.schemaHash,
    schemaOutdated: store.schemaOutdated,
  };

  if (
    previous &&
    previous.appId === next.appId &&
    previous.status === next.status &&
    previous.client === next.client &&
    previous.dirty === next.dirty &&
    previous.deltasVersion === next.deltasVersion &&
    previous.conflicts === next.conflicts &&
    previous.conflictsVersion === next.conflictsVersion &&
    previous.hasConflicts === next.hasConflicts &&
    previous.lastError === next.lastError &&
    previous.schemaDirty === next.schemaDirty &&
    previous.schemaVersion === next.schemaVersion &&
    previous.schemaHash === next.schemaHash &&
    previous.schemaOutdated === next.schemaOutdated
  ) {
    return previous;
  }
  return next;
}
