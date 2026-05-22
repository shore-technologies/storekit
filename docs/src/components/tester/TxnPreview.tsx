import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { cn } from "@/lib/utils.ts";
import { bearStore } from "@/store.ts";
import { PREFIX } from "@awesome-algorand/store-kit/objects";

/**
 * Shape of a single previewed transaction in the upcoming save group.
 *
 *   - `funding` — outer Payment from the deployer topping up the app
 *                 account when current balance < required MBR.
 *   - `set`     — `set(path, value)` ABI call writing a single box.
 *   - `remove`  — `remove(path)` ABI call deleting a single box.
 */
type PreviewTxn =
  | { kind: "funding"; amount: bigint }
  | { kind: "reclaim"; amount: bigint }
  | { kind: "set"; path: string; value: unknown }
  | { kind: "remove"; path: string };

type PreviewGroup = { index: number; txns: PreviewTxn[] };

const GROUP_SIZE = 16;

/**
 * Mirrors the chunking logic of `Store._doSave` so the user sees the exact
 * groups that will be submitted on confirm. Pure — no network calls — apart
 * from the balance/MBR lookups already exposed on `bearStore`.
 */
async function buildPreview(): Promise<{
  groups: PreviewGroup[];
  balance: bigint;
  requiredMbr: bigint;
  needsFunding: boolean;
  needsReclaim: boolean;
  reclaimAmount: bigint;
}> {
  const deltas = Array.from(bearStore.deltas.entries()).sort((a, b) => {
    const aRemoval = a[1].v === undefined;
    const bRemoval = b[1].v === undefined;
    if (aRemoval && !bRemoval) return -1;
    if (!aRemoval && bRemoval) return 1;
    return 0;
  });

  const balance = await bearStore.balance();
  const requiredMbr = bearStore.toMBR().microAlgo().microAlgos + 1000n;
  const needsFunding = balance < requiredMbr;
  const fundingAmount = needsFunding ? requiredMbr - balance : 0n;
  const reclaimAmount = balance > requiredMbr ? balance - requiredMbr : 0n;
  const needsReclaim = reclaimAmount > 0n;

  const groups: PreviewGroup[] = [];
  const totalChunks = Math.max(
    1,
    Math.ceil(deltas.length / GROUP_SIZE),
  );
  for (let i = 0; i < deltas.length; i += GROUP_SIZE) {
    const chunk = deltas.slice(i, i + GROUP_SIZE);
    const idx = groups.length;
    const txns: PreviewTxn[] = [];
    if (needsFunding && idx === 0) {
      txns.push({ kind: "funding", amount: fundingAmount });
    }
    for (const [path, data] of chunk) {
      const key = path.replace(PREFIX, "");
      if (data.v === undefined) {
        txns.push({ kind: "remove", path: key });
      } else {
        txns.push({ kind: "set", path: key, value: data.v });
      }
    }
    // Atomic reclaim: append to the LAST chunk group (mirrors _doSave).
    if (needsReclaim && idx === totalChunks - 1) {
      txns.push({ kind: "reclaim", amount: reclaimAmount });
    }
    groups.push({ index: idx, txns });
  }

  // Funding-only edge case (no deltas but needs MBR top-up — shouldn't happen
  // because _doSave short-circuits when deltas.length === 0, but kept for
  // completeness).
  if (groups.length === 0 && needsFunding) {
    const txns: PreviewTxn[] = [{ kind: "funding", amount: fundingAmount }];
    if (needsReclaim) txns.push({ kind: "reclaim", amount: reclaimAmount });
    groups.push({ index: 0, txns });
  }

  return {
    groups,
    balance,
    requiredMbr,
    needsFunding,
    needsReclaim,
    reclaimAmount,
  };
}

function formatAlgo(microAlgos: bigint): string {
  const sign = microAlgos < 0n ? "-" : "";
  const abs = microAlgos < 0n ? -microAlgos : microAlgos;
  const whole = abs / 1_000_000n;
  const frac = abs % 1_000_000n;
  return `${sign}${whole}.${frac.toString().padStart(6, "0")} ALGO`;
}

function previewValue(v: unknown): string {
  try {
    const s = JSON.stringify(v);
    return s.length > 80 ? `${s.slice(0, 77)}…` : s;
  } catch {
    return String(v);
  }
}

function TxnRow({ txn }: { txn: PreviewTxn }) {
  if (txn.kind === "funding") {
    return (
      <li className="text-sm" style={{ padding: "4px 0" }}>
        <span style={{ color: "var(--sl-color-accent, #4af)" }}>payment</span>{" "}
        — fund app account{" "}
        <code>{formatAlgo(txn.amount)}</code>
      </li>
    );
  }
  if (txn.kind === "reclaim") {
    return (
      <li className="text-sm" style={{ padding: "4px 0" }}>
        <span style={{ color: "var(--sl-color-accent, #4af)" }}>reclaim</span>{" "}
        — refund excess MBR to creator{" "}
        <code>{formatAlgo(txn.amount)}</code>
      </li>
    );
  }
  if (txn.kind === "remove") {
    return (
      <li className="text-sm" style={{ padding: "4px 0" }}>
        <span style={{ color: "var(--sl-color-red, #f66)" }}>remove</span>{" "}
        <code>{txn.path}</code>
      </li>
    );
  }
  return (
    <li className="text-sm" style={{ padding: "4px 0" }}>
      <span style={{ color: "var(--sl-color-green, #6c6)" }}>set</span>{" "}
      <code>{txn.path}</code>{" "}
      <span style={{ opacity: 0.7 }}>= {previewValue(txn.value)}</span>
    </li>
  );
}

/**
 * Modal shown before `bearStore.save()` actually runs. Builds the same
 * grouped transaction structure that `_doSave` would submit, so the user
 * can review every set/remove and any funding top-up before signing.
 *
 * - `open` — controls visibility
 * - `onClose` — dismiss without saving
 * - `onConfirm` — invoked after `bearStore.save()` resolves; receives no args
 */
export function TxnPreview({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [loading, setLoading] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<Awaited<
    ReturnType<typeof buildPreview>
  > | null>(null);

  React.useEffect(() => {
    if (!open) {
      setPreview(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    buildPreview()
      .then((p) => {
        if (!cancelled) setPreview(p);
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message ?? String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const totalTxns =
    preview?.groups.reduce((acc, g) => acc + g.txns.length, 0) ?? 0;

  const confirm = async () => {
    setConfirming(true);
    setError(null);
    try {
      await bearStore.save();
      onConfirm();
    } catch (e: any) {
      setError(e?.message ?? String(e));
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div
      className={cn("not-content relative z-10", !open && "hidden")}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={cn(
          "fixed inset-0 z-auto w-screen h-screen transition-opacity",
          open ? "opacity-70" : "opacity-0",
        )}
        style={{ background: "var(--sl-color-black, #000)" }}
        aria-hidden={!open}
        onClick={confirming ? undefined : onClose}
      />
      <div
        className={cn(
          "fixed inset-0 z-10 w-screen flex min-h-full items-center justify-center p-4",
          "transition-opacity",
          open ? "opacity-100" : "opacity-0",
        )}
      >
        <Card
          style={{
            minWidth: "min(520px, 100%)",
            maxWidth: "640px",
            maxHeight: "85vh",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <CardHeader>
            <CardTitle>Review Transactions</CardTitle>
            <CardDescription>
              {loading
                ? "Building preview…"
                : preview
                  ? `${totalTxns} transaction${totalTxns === 1 ? "" : "s"} across ${preview.groups.length} group${preview.groups.length === 1 ? "" : "s"} will be submitted on confirm.`
                  : "—"}
            </CardDescription>
          </CardHeader>
          <CardContent style={{ overflowY: "auto", flex: 1 }}>
            {loading && <Spinner />}
            {!loading && preview && (
              <>
                <div
                  className="text-xs"
                  style={{
                    opacity: 0.8,
                    marginBottom: 8,
                    display: "grid",
                    gridTemplateColumns: "auto 1fr",
                    columnGap: 8,
                    rowGap: 2,
                  }}
                >
                  <span>App balance:</span>
                  <code>{formatAlgo(preview.balance)}</code>
                  <span>Required MBR:</span>
                  <code>{formatAlgo(preview.requiredMbr)}</code>
                  {preview.needsFunding && (
                    <>
                      <span>Funding top-up:</span>
                      <code>
                        {formatAlgo(preview.requiredMbr - preview.balance)}
                      </code>
                    </>
                  )}
                  {preview.needsReclaim && (
                    <>
                      <span>MBR refund:</span>
                      <code>{formatAlgo(preview.reclaimAmount)}</code>
                    </>
                  )}
                </div>
                {preview.groups.length === 0 ? (
                  <p className="text-sm" style={{ opacity: 0.7 }}>
                    No pending changes to commit.
                  </p>
                ) : (
                  preview.groups.map((g) => (
                    <div
                      key={g.index}
                      style={{
                        border: "1px solid var(--sl-color-gray-5, #444)",
                        borderRadius: 6,
                        padding: "6px 10px",
                        marginBottom: 8,
                      }}
                    >
                      <div
                        className="text-xs"
                        style={{ opacity: 0.7, marginBottom: 4 }}
                      >
                        Group {g.index + 1} — {g.txns.length} txn
                        {g.txns.length === 1 ? "" : "s"}
                      </div>
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {g.txns.map((t, i) => (
                          <TxnRow key={i} txn={t} />
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </>
            )}
            {error && (
              <p
                className="text-sm"
                style={{ color: "var(--sl-color-red, #f66)", marginTop: 8 }}
              >
                {error}
              </p>
            )}
          </CardContent>
          <CardFooter className="flex flex-row-reverse gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={confirm}
              disabled={loading || confirming || !preview || totalTxns === 0}
            >
              {confirming ? <Spinner /> : "Confirm & Sign"}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={confirming}
            >
              Cancel
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
