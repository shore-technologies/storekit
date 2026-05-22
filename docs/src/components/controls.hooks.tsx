import React, {
  createContext,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { bearStore } from "@/store.ts";
import { useStore } from "@tanstack/react-store";
import type { AlgoAmount } from "@algorandfoundation/algokit-utils/types/amount";
import type { Address } from "algosdk";
import { useNetwork, useWallet } from "@txnlab/use-wallet-react";
import { deepMerge, toMBR } from "@awesome-algorand/store-kit/objects";
import { useStoreMeta } from "@/hooks/use-store-meta.tsx";

export type ControlState = {
  balance: bigint;
  address: string | null;
  network: string | null;
  contract: {
    appId: bigint | null;
    address: Address | null;
    balance: bigint | null;
    stats: {
      mbr: AlgoAmount | null;
      keys: number | null;
    };
  };
};

export type ControlsContextState = {
  isError: Error | null;
  setError: (error: Error) => void;
  state: ControlState;
  setAppId: (appId: bigint) => void;
};
export const ControlsContext = createContext<ControlsContextState | null>(null);

export function useControls() {
  const context = React.useContext(ControlsContext);
  if (!context)
    throw new Error("useControls must be used within a ControlsProvider");
  return context;
}

export function UseControls({ children }: { children: ReactNode }) {
  const bears = useStore(bearStore);
  const meta = useStoreMeta();
  const manager = useWallet();
  const [error, setError] = useState<Error | null>(null);

  const [mbr, setMBR] = useState<AlgoAmount>(0n as unknown as AlgoAmount);
  const [appId, setAppId] = useState<bigint | null>(null);
  const [walletBalance, setWalletBalance] = useState(0n);
  const [appBalance, setAppBalance] = useState(0n);
  const { activeNetwork, activeNetworkConfig } = useNetwork();

  useEffect(() => {
    if (!manager.isReady || !meta.appId) return;
    if (meta.appId !== appId) {
      setAppId(meta.appId);
    }

    // Only refetch the app balance when the appId changes or after a
    // lifecycle transition that may have moved funds (save / destroy /
    // init). Depending on `bears` would refetch on every keystroke.
    bearStore.balance().then((b) => {
      setAppBalance(b);
    });
  }, [manager.isReady, meta.appId, meta.status]);

  useEffect(() => {
    if (!manager.isReady) return;
    // TODO: Handle network changes
  }, [activeNetwork]);

  // Update MBR Data
  useEffect(() => {
    if (!manager.activeAddress || !manager.isReady || !meta.client) return;
    bearStore.assemble().then((boxData) => {
      // Clone `bears` before passing to `deepMerge` — `deepMerge` mutates
      // its target in place, and `bears` is the live store state object.
      // Mutating it here would clobber the user's pending local edits with
      // remote box values and visually revert the form.
      const merged = deepMerge(
        JSON.parse(JSON.stringify(bears)),
        boxData,
      );
      const result = toMBR(merged).microAlgo();
      setMBR(result);
    });
  }, [bears, meta.client]);

  // Update Wallet
  useEffect(() => {
    if (!manager.activeAddress || !manager.isReady) return;
    manager.algodClient
      .accountInformation(manager.activeAddress)
      .do()
      .then((r) => {
        setWalletBalance(r.amount);
      });
    // `manager` is a fresh object every render; depend on the stable
    // primitives instead to avoid refetching on every parent re-render.
  }, [manager.activeAddress, manager.isReady, meta.status]);

  return (
    <ControlsContext.Provider
      value={{
        isError: error,
        setError,
        state: {
          address: manager.activeAddress,
          balance: walletBalance,
          network: activeNetwork,
          contract: {
            appId: meta.appId,
            balance: appBalance,
            address: meta.client?.appAddress || null,
            stats: {
              mbr: mbr,
              keys: bearStore.toChunks().flatMap((v) => v).length,
            },
          },
        },
        setAppId: (appId: bigint) => {
          setAppId(appId);
        },
      }}
    >
      {children}
    </ControlsContext.Provider>
  );
}
