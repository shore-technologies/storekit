import { describe, expect, test } from "vitest";
import { createLocalnet } from "../../core/test/localnet.js";
import { Store } from "../../core/src/Store.js";
import { APP_SPEC, RegistryClient } from "./index.js";

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Registry bytecode verification on LocalNet",
  () => {
    test(
      "accepts a Store deployed from the TypeScript Crate artifact",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });

        const store = new Store({ value: "registry-check" });
        store.setAlgod(localnet.algod).setAccount(deployer, false);
        await store.init(`registry-check-${Date.now()}`);
        await store.save();

        const { appId } = await RegistryClient.bareCreate({
          arc56: APP_SPEC,
          algod: localnet.algod,
          sender: deployer,
          templateVariables: { DELETABLE: 1n },
        });
        const registry = new RegistryClient({ appId, algod: localnet.algod });
        const result = await registry.call.verify_crate({
          args: { app_id: store.appId! },
          appForeignApps: [store.appId!],
          sender: deployer,
        });

        expect(result.returnValue).toBe(1n);

        // An app with other programs is not a Crate: the Registry itself.
        const other = await registry.call.verify_crate({
          args: { app_id: appId },
          sender: deployer,
        });
        expect(other.returnValue).toBe(0n);
      },
    );
  },
);
