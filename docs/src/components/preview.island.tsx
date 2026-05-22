import { UseControls } from "@/components/controls.hooks.tsx";
import { useChainWatcher } from "@/hooks/use-chain-watcher.tsx";
import { UseWallet } from "@/hooks/use-wallet.tsx";
import { Tester } from "@/components/tester/Tester.tsx";

/**
 * Mounted from the docs homepage as the interactive Store-Kit demo island.
 * Composes the wallet + controls providers, attaches the on-chain watcher,
 * and renders the unified `<Tester/>` (Connect → Deploy → JSON+Form test
 * surface). This replaces the previous side-by-side `EditorController` +
 * `PreviewController` pair to give first-time users a single guided flow.
 */
export const PreviewIsland = () => {
  useChainWatcher();
  return (
    <UseWallet>
      <UseControls>
        <Tester />
      </UseControls>
    </UseWallet>
  );
};
export default PreviewIsland;
