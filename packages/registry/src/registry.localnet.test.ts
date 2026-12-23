import { describe, expect, test } from "vitest";
import { createLocalnet } from "../../core/test/localnet.js";
import { Store } from "../../core/src/Store.js";
import {
  APP_SPEC as CRATE_SPEC,
  CrateClient,
} from "@store-kit/contracts/crate";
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

        // An app with other programs is not a Crate, even when one byte
        // differs: a Crate that cannot be deleted.
        const { appId: fixedId } = await CrateClient.bareCreate({
          arc56: CRATE_SPEC,
          algod: localnet.algod,
          sender: deployer,
          templateVariables: { DELETABLE: 0n },
        });
        const other = await registry.call.verify_crate({
          args: { app_id: fixedId },
          appForeignApps: [fixedId],
          sender: deployer,
        });
        expect(other.returnValue).toBe(0n);

        // The AVM loads no program above 4,096 bytes, and a Crate is
        // smaller: for such an app the call fails instead of answering 0.
        // The Registry itself is one, as it holds the Crate programs.
        await expect(
          registry.call.verify_crate({
            args: { app_id: appId },
            sender: deployer,
          }),
        ).rejects.toThrow("too big");
      },
    );
  },
);
