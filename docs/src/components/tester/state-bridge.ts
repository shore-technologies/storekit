import { bearStore } from "@/store.ts";
import { diff } from "@awesome-algorand/store-kit/objects";

const TAG = "[StoreKit]";

/**
 * Single canonical write path used by both the JSON editor and the Form
 * preview. Sanitizes the incoming object, merges any keys removed by
 * partial form updates back from `bearStore.state`, and skips no-op
 * writes (stale echoes from controlled editors naturally diff-empty).
 *
 * Returning early on no-op is what keeps the editor/preview from racing
 * each other in a feedback loop.
 */
export function applyStateUpdate(next: unknown, source: string) {
  if (!next || typeof next !== "object") return;

  const live = bearStore.state as Record<string, any>;
  const incoming = next as Record<string, any>;

  // Strip `undefined`s and merge back keys the source view omitted.
  // (`JsonForms` can drop keys it doesn't render; `json-edit-react`
  // always echoes the full tree.)
  const merged: Record<string, any> = {};
  const sanitized: Record<string, any> = {};
  for (const [k, v] of Object.entries(incoming)) {
    if (v !== undefined) sanitized[k] = v;
  }
  for (const k of Object.keys(live)) {
    merged[k] = k in sanitized ? sanitized[k] : live[k];
  }
  for (const k of Object.keys(sanitized)) {
    if (!(k in merged)) merged[k] = sanitized[k];
  }

  if (diff(live as any, merged as any).length === 0) return;

  console.log(`${TAG} [${source}] Applying change:`, merged);
  bearStore.setState(() => merged as any);
}
