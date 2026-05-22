import React from "react";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useNetwork, useWallet } from "@txnlab/use-wallet-react";
import { bearStore, isModalOpen } from "@/store.ts";
import { useStoreMeta } from "@/hooks/use-store-meta.tsx";
import { useControls } from "@/components/controls.hooks.tsx";
import { TxnPreview } from "./TxnPreview.tsx";

/**
 * State-aware toolbar that drives the Tester lifecycle. The action set
 * adapts to the current state — there are no separate onboarding screens,
 * the editor always renders and the toolbar tells the user what to do
 * next:
 *
 *   - No wallet         → **Connect Wallet**
 *   - Wallet, no app    → **Deploy**
 *   - App deployed      → **Save** (when dirty), **View on Lora**, **Delete**
 *
 * A short status hint summarises the current `meta.status` / required
 * action so a first-time user always knows the next step.
 */
export function Toolbar() {
  const meta = useStoreMeta();
  const manager = useWallet();
  const controls = useControls();
  const { activeNetwork } = useNetwork();

  const hasWallet = !!manager.activeWallet;
  const appId = meta.appId;
  const hasContract = !!appId;

  const [isDeleting, setIsDeleting] = React.useState(false);
  const [isDeploying, setIsDeploying] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);

  const onDelete = async () => {
    const confirmed = window.confirm(
      `Delete contract App ${appId}? Remaining funds in the application account will be closed out to the creator. This cannot be undone.`,
    );
    if (!confirmed) return;
    setIsDeleting(true);
    try {
      await bearStore.destroy(bearStore.state);
    } catch (err: any) {
      console.error("[StoreKit] Delete failed:", err);
      window.alert(`Delete failed: ${err?.message ?? String(err)}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const onDeploy = async () => {
    setIsDeploying(true);
    try {
      await bearStore.init(undefined, true);
      if (bearStore.appId) controls.setAppId(bearStore.appId);
    } catch (err: any) {
      console.error("[StoreKit] Deploy failed:", err);
      window.alert(`Deploy failed: ${err?.message ?? String(err)}`);
    } finally {
      setIsDeploying(false);
    }
  };

  const hint = !hasWallet
    ? "Connect a wallet to deploy a Store contract."
    : !hasContract
      ? "No contract found for this wallet. Deploy one to start testing."
      : meta.dirty
        ? "You have unsaved changes — click Save to commit them on-chain."
        : `Connected to App ${appId}. Edit the JSON or Form to make changes.`;

  return (
    <div
      className="flex items-center justify-between flex-wrap gap-2 not-content"
      style={{
        padding: "8px 12px",
        border: "1px solid var(--sl-color-gray-5, #444)",
        borderRadius: "6px",
      }}
    >
      <div className="text-sm" style={{ opacity: 0.85 }}>
        {hasContract ? (
          <>
            <strong>App ID:</strong> <code>{String(appId)}</code>
          </>
        ) : (
          <strong>Tester</strong>
        )}
        <div className="text-xs" style={{ opacity: 0.7, marginTop: 2 }}>
          {hint}
        </div>
      </div>
      <div className="flex items-center gap-2 no-underline">
        {!hasWallet && (
          <Button
            variant="default"
            size="sm"
            onClick={() => isModalOpen.setState((v) => !v)}
          >
            Connect Wallet
          </Button>
        )}
        {hasWallet && !hasContract && (
          <Button
            variant="default"
            size="sm"
            onClick={onDeploy}
            disabled={isDeploying}
          >
            {isDeploying ? <Spinner /> : "Deploy"}
          </Button>
        )}
        {hasContract && meta.dirty && (
          <Button
            variant="default"
            size="sm"
            onClick={() => setPreviewOpen(true)}
          >
            Save
          </Button>
        )}
        {hasContract && (
          <>
            <Button size="sm" role="link" asChild className="bg-stone-950 border">
              <a
                className="not-content no-underline"
                href={`https://lora.algokit.io/${activeNetwork}/application/${appId}`}
                target="_blank"
                rel="noreferrer"
              >
                View on Lora
              </a>
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={onDelete}
              disabled={isDeleting}
            >
              {isDeleting ? <Spinner /> : "Delete"}
            </Button>
          </>
        )}
      </div>
      <TxnPreview
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        onConfirm={() => setPreviewOpen(false)}
      />
    </div>
  );
}
