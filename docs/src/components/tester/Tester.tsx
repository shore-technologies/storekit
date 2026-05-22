import React from "react";
import { useStore } from "@tanstack/react-store";

import { bearStore } from "@/store.ts";
import { useStoreMeta } from "@/hooks/use-store-meta.tsx";
import { useLoading } from "@/hooks/use-loading.tsx";
import { useControls } from "@/components/controls.hooks.tsx";
import { toPaths } from "@awesome-algorand/store-kit/objects";
import { Spinner } from "@/components/ui/spinner.tsx";

import { StatsHeader, type ContractSnapshot } from "./Stats.tsx";
import { Toolbar } from "./Toolbar.tsx";
import { JsonView } from "./JsonView.tsx";
import { FormView } from "./FormView.tsx";
import { ConflictBanner, ErrorBanner } from "./Banners.tsx";
import { ReactStoreCode } from "@/components/code.island.tsx";

/**
 * Top-level "Tester" island — the single entry point for the docs homepage
 * interactive demo.
 *
 * The editor (Stats + JSON + Form) is always rendered. State transitions
 * (Connect → Deploy → Test) are surfaced inside the `Toolbar` rather than
 * gating the entire UI, so users always see what they're editing and the
 * toolbar tells them what to do next via its status hint.
 *
 * Both views write through `applyStateUpdate` (in `state-bridge.ts`), so
 * there is exactly one path into `bearStore.setState`.
 */
export function Tester() {
  const isLoading = useLoading();
  const meta = useStoreMeta();
  const controls = useControls();
  const state = useStore(bearStore);

  const contract: ContractSnapshot = React.useMemo(
    () => ({
      appId: meta.appId ? Number(meta.appId) : null,
      address: meta.client?.appAddress?.toString() || null,
      balance: controls.state.contract.balance
        ? Number(controls.state.contract.balance.microAlgo().algos)
        : null,
      mbr: Number(bearStore.toMBR().microAlgo().algos),
      keys: toPaths(state).length,
    }),
    [state, meta.appId, meta.client, controls.state.contract.balance],
  );

  if (isLoading) {
    return (
      <div className="not-content min-h-64 flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div
      className="not-content"
      style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "12px" }}
    >
      <StatsHeader contract={contract} meta={meta} />
      <TwoPaneLayout
        left={<Pane title="JSON" subtitle="Direct tree edit" body={<JsonView />} />}
        right={<Pane title="Form" subtitle="Schema-driven form" body={<FormView />} />}
      />
      <Toolbar />
      <ConflictBanner conflicts={meta.conflicts} />
      <ErrorBanner error={meta.lastError} />
      <Pane
        title="Code"
        subtitle="Live usage — reflects your current wallet + state"
        body={<ReactStoreCode type="txnlab" />}
      />
    </div>
  );
}

function TwoPaneLayout({
  left,
  right,
}: {
  left: React.ReactNode;
  right: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 not-content">
      {left}
      {right}
    </div>
  );
}

function Pane({
  title,
  subtitle,
  body,
}: {
  title: string;
  subtitle?: string;
  body: React.ReactNode;
}) {
  return (
    <div
      style={{
        padding: "8px 12px",
        border: "1px solid var(--sl-color-gray-5, #444)",
        borderRadius: "6px",
        minHeight: 200,
      }}
    >
      <div
        className="flex items-baseline justify-between"
        style={{ marginBottom: "6px" }}
      >
        <div className="text-sm uppercase tracking-wide" style={{ opacity: 0.8 }}>
          {title}
        </div>
        {subtitle && (
          <div className="text-xs" style={{ opacity: 0.6 }}>
            {subtitle}
          </div>
        )}
      </div>
      {body}
    </div>
  );
}
