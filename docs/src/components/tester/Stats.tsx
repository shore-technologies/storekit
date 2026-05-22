import React from "react";
import { useStoreMeta } from "@/hooks/use-store-meta.tsx";

/**
 * Read-only stats header for the Tester. Two cards side-by-side:
 *
 *   - **Contract** — on-chain identity, address, balance, key count
 *   - **Store**    — local store status, dirty flag, pending deltas, required MBR
 *
 * Values are derived from the live `bearStore` via `useStoreMeta` plus the
 * pre-computed `contract` snapshot built in the controller.
 */
export type ContractSnapshot = {
  appId?: number | null;
  address?: string | null;
  balance?: number | null;
  mbr?: number | null;
  keys?: number | null;
};

export function StatsHeader({
  contract,
  meta,
}: {
  contract: ContractSnapshot;
  meta: ReturnType<typeof useStoreMeta>;
}) {
  return (
    <div
      className="grid grid-cols-1 md:grid-cols-2 gap-3 not-content"
      style={{ marginBottom: "12px" }}
    >
      <StatsSection title="Contract">
        <StatItem label="App ID" value={contract.appId ?? "—"} />
        <StatItem label="Address" value={truncate(contract.address)} mono />
        <StatItem
          label="Balance"
          value={contract.balance != null ? `${contract.balance} ALGO` : "—"}
        />
        <StatItem label="Keys" value={contract.keys ?? 0} />
      </StatsSection>
      <StatsSection title="Store">
        <StatItem
          label="Dirty"
          value={meta.dirty ? "yes" : "no"}
          tone={meta.dirty ? "warn" : "ok"}
        />
        <StatItem label="Deltas" value={meta.deltasVersion} />
        <StatItem
          label="Required MBR"
          value={contract.mbr != null ? `${contract.mbr} ALGO` : "—"}
        />
        <StatItem label="Status" value={meta.status ?? "unknown"} />
      </StatsSection>
    </div>
  );
}

function StatsSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        padding: "8px 12px",
        border: "1px solid var(--sl-color-gray-5, #444)",
        borderRadius: "6px",
      }}
    >
      <div
        className="text-sm uppercase tracking-wide"
        style={{ opacity: 0.7, marginBottom: "6px" }}
      >
        {title}
      </div>
      <dl
        className="grid grid-cols-2 gap-x-3 gap-y-1"
        style={{ margin: 0, fontSize: "0.9rem" }}
      >
        {children}
      </dl>
    </div>
  );
}

function StatItem({
  label,
  value,
  mono,
  tone,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  tone?: "ok" | "warn";
}) {
  const color =
    tone === "warn"
      ? "orange"
      : tone === "ok"
        ? "var(--sl-color-green, #4ade80)"
        : undefined;
  return (
    <>
      <dt style={{ opacity: 0.7 }}>{label}</dt>
      <dd
        style={{
          margin: 0,
          textAlign: "right",
          fontFamily: mono
            ? "var(--sl-font-mono, ui-monospace, monospace)"
            : undefined,
          color,
        }}
      >
        {value}
      </dd>
    </>
  );
}

function truncate(s?: string | null, n = 8) {
  if (!s) return "—";
  return s.length > n * 2 + 3 ? `${s.slice(0, n)}…${s.slice(-n)}` : s;
}
