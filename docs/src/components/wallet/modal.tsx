import React from "react";
import { useStore } from "@tanstack/react-store";
import { useWallet, useNetwork } from "@txnlab/use-wallet-react";
import { bearStore, DEFAULT_STATE, isModalOpen } from "@/store";
import { UseWallet } from "@/hooks/use-wallet.tsx";
import { List } from "./list.tsx";
import { Button } from "../ui/button.tsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils.ts";

function shortAddr(addr?: string | null) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-6)}`;
}

function ReactModal() {
  const $isModalOpen = useStore(isModalOpen);
  const manager = useWallet();
  const { activeNetwork } = useNetwork();
  const isConnected = !!manager.activeWallet?.isConnected;
  const close = () => isModalOpen.setState(() => false);
  return (
    <div
      className={cn("not-content relative z-10", !$isModalOpen && "hidden")}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={cn(
          "fixed inset-0 z-auto w-screen h-screen transition-opacity",
          $isModalOpen ? "opacity-70" : "opacity-0",
        )}
        style={{ background: "var(--sl-color-black, #000)" }}
        aria-hidden={!$isModalOpen}
        onClick={close}
      />
      <div
        className={cn(
          "fixed inset-0 z-10 w-screen flex min-h-full items-center justify-center p-4",
          "transition-opacity",
          $isModalOpen ? "opacity-100" : "opacity-0",
        )}
      >
        <Card
          style={{
            minWidth: "min(420px, 100%)",
            maxWidth: "480px",
          }}
        >
          <CardHeader>
            <CardTitle>Wallet</CardTitle>
            <CardDescription>
              Network: <code>{activeNetwork}</code>
              {isConnected && manager.activeAddress && (
                <>
                  <br />
                  Connected:{" "}
                  <code title={manager.activeAddress}>
                    {shortAddr(manager.activeAddress)}
                  </code>
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <List
              onConnect={async () => {
                await bearStore.init();
                close();
              }}
            />
          </CardContent>
          <CardFooter className="flex flex-row-reverse gap-2">
            {isConnected && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  manager.activeWallet?.disconnect().then(async () => {
                    close();
                    await bearStore.destroy(DEFAULT_STATE);
                  });
                }}
              >
                Disconnect
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={close}>
              Cancel
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

export function Modal() {
  return (
    <UseWallet>
      <ReactModal />
    </UseWallet>
  );
}
