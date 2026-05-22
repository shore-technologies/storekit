import React from "react";
import { Button } from "@/components/ui/button.tsx";
import { bearStore } from "@/store.ts";

/**
 * Renders a single unresolved-conflicts panel. Each row offers
 * Keep-Local / Accept-Remote to resolve via `bearStore.resolveConflict`.
 */
export function ConflictBanner({
  conflicts,
}: {
  conflicts: ReadonlyArray<{
    path: string;
    localValue: any;
    remoteValue: any;
  }>;
}) {
  if (conflicts.length === 0) return null;
  return (
    <div
      className="not-content"
      style={{
        marginTop: "12px",
        padding: "8px 12px",
        border: "1px solid orange",
        borderRadius: "6px",
      }}
    >
      <strong>Conflicts ({conflicts.length})</strong>
      <ul style={{ margin: "6px 0" }}>
        {conflicts.map((c) => (
          <li key={c.path} style={{ marginBottom: "4px" }}>
            <code>{c.path}</code>: local=
            <code>{JSON.stringify(c.localValue)}</code> remote=
            <code>{JSON.stringify(c.remoteValue)}</code>
            <Button
              variant="secondary"
              size="sm"
              className="ml-2"
              onClick={() => bearStore.resolveConflict(c.path, "local")}
            >
              Keep Local
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="ml-2"
              onClick={() => bearStore.resolveConflict(c.path, "remote")}
            >
              Accept Remote
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Renders the most recent `save()` failure with a Retry button.
 */
export function ErrorBanner({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <div
      className="not-content"
      style={{
        marginTop: "12px",
        padding: "8px 12px",
        border: "1px solid red",
        borderRadius: "6px",
        color: "red",
      }}
    >
      <strong>Save failed:</strong> {error.message}
      <Button
        variant="secondary"
        size="sm"
        className="ml-2"
        onClick={async () => {
          bearStore.clearError();
          try {
            await bearStore.save();
          } catch {
            /* surfaced via meta.lastError */
          }
        }}
      >
        Retry
      </Button>
    </div>
  );
}
