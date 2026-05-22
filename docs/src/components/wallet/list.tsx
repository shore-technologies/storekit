import React from "react";
import clsx from "clsx";
import { useNetwork, useWallet } from "@txnlab/use-wallet-react";
import { NetworkId, WalletId } from "@txnlab/use-wallet";
import { Button } from "@/components/ui/button.tsx";

/**
 * List of wallets available to connect, filtered by the active network.
 * Each entry renders as a full-width ghost `Button` so it follows the same
 * theming used elsewhere in the Tester UI (Starlight light/dark vars).
 */
export function List({
  className,
  onConnect,
}: {
  onConnect: () => void;
  className?: string;
}) {
  const walletManager = useWallet();
  const { activeNetwork } = useNetwork();

  const NETWORKS = [NetworkId.LOCALNET, NetworkId.FNET];
  const ALLOWED = [WalletId.KMD, WalletId.LUTE];
  return (
    <div
      className={clsx(className, "flex flex-col gap-1 not-content")}
      role="menu"
      aria-orientation="vertical"
      aria-labelledby="menu-button"
      tabIndex={-1}
    >
      {walletManager.wallets
        .filter(
          (w) =>
            (NETWORKS.includes(activeNetwork as NetworkId) &&
              ALLOWED.includes(w.id as WalletId)) ||
            !NETWORKS.includes(activeNetwork as NetworkId),
        )
        .map((wallet) => {
          const isActive = walletManager.activeWallet?.id === wallet.id;
          return (
            <Button
              key={wallet.id}
              variant={isActive ? "default" : "ghost"}
              size="sm"
              role="menuitem"
              className="justify-start gap-2 w-full"
              onClick={async () => {
                await wallet.connect();
                onConnect();
              }}
            >
              <img
                className="h-6 w-6"
                alt={`${wallet.metadata.name} logo`}
                src={wallet.metadata.icon}
              />
              <span className="text-sm font-medium">
                {wallet.metadata.name}
              </span>
              {isActive && (
                <span
                  className="ml-auto text-xs"
                  style={{ opacity: 0.7 }}
                >
                  active
                </span>
              )}
            </Button>
          );
        })}
    </div>
  );
}
