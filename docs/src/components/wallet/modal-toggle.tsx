import React from "react";
import type { ReactNode } from "react";

import { useStore } from "@tanstack/react-store";
import { useWallet } from "@txnlab/use-wallet-react";
import { isModalOpen } from "@/store";
import { UseWallet } from "@/hooks/use-wallet.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useLoading } from "@/hooks/use-loading.tsx";
import { Button } from "@/components/ui/button.tsx";

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-center not-content">
      {children}
    </div>
  );
}

function shortAddr(addr?: string | null) {
  if (!addr) return "";
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}

function ReactModalToggle() {
  const manager = useWallet();
  const $isModalOpen = useStore(isModalOpen);
  const isLoading = useLoading();

  if (isLoading) {
    return (
      <Wrapper>
        <Spinner />
      </Wrapper>
    );
  }

  const connected = manager.isReady && !!manager.activeWallet;

  return (
    <Wrapper>
      <Button
        variant={connected ? "secondary" : "default"}
        size="sm"
        className="gap-2"
        onClick={() => {
          isModalOpen.setState(() => !$isModalOpen);
        }}
      >
        {connected ? (
          <>
            <img
              src={manager.activeWallet!.metadata.icon}
              alt={`${manager.activeWallet!.id} icon`}
              className="h-4 w-4"
            />
            <span className="text-sm font-medium">
              {shortAddr(manager.activeAddress)}
            </span>
          </>
        ) : (
          <span className="text-sm font-medium">Connect Wallet</span>
        )}
      </Button>
    </Wrapper>
  );
}

export function ModalToggle() {
  return (
    <UseWallet>
      <ReactModalToggle />
    </UseWallet>
  );
}
