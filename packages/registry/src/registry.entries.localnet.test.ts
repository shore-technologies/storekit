/**
 * The calls of the Registry page against the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/registry.entries.localnet.test.ts
 */
import { describe, expect, test } from "vitest";
import { TransactionComposer } from "@algosdk/transaction-composer";
import { createLocalnet } from "../../core/test/localnet.js";
import { Store } from "../../core/src/Store.js";
import { APP_SPEC, RegistryClient } from "./index.js";

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Registry entries on LocalNet",
  () => {
    test(
      "registers a store, finds it, lists it and unregisters it",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const algod = localnet.algod;
        const sender = await localnet.generateAccount({ fund: 10_000_000n });
        const creator = sender.address.toString();
        const newGroup = () =>
          new TransactionComposer({
            getSuggestedParams: () => algod.getTransactionParams().do(),
          });

        const store = new Store({ value: "registry-entry" });
        store.setAlgod(algod).setAccount(sender, false);
        await store.init(`registry-entry-${Date.now()}`);
        await store.save();
        const storeId = store.appId!;

        const { appId } = await RegistryClient.bareCreate({
          arc56: APP_SPEC,
          algod,
          sender,
          templateVariables: { DELETABLE: 1n },
        });
        const registry = new RegistryClient({ appId, algod });

        const lookup = async () =>
          (
            await registry.call.lookup({
              args: { creator, name: "bear-store" },
              sender,
            })
          ).returnValue;
        const entries = async () =>
          (await registry.call.entries_of({ args: { creator }, sender }))
            .returnValue;

        expect(await lookup()).toBe(0n);
        expect(await entries()).toEqual([]);

        // The payment covers the account minimum and the namespace box.
        const register = newGroup();
        register.addPayment({
          sender,
          receiver: registry.appAddress,
          amount: 300_000n,
        });
        register.addMethodCall(
          registry.params.register({
            args: { name: "bear-store", app_id: storeId, index: 0n },
            sender,
            appForeignApps: [storeId],
          }),
        );
        await register.execute(algod);

        expect(await lookup()).toBe(storeId);
        expect(await entries()).toEqual([["bear-store", storeId, 0n]]);

        // The contract refunds the box's balance with an inner payment.
        const unregister = newGroup();
        unregister.addMethodCall(
          registry.params.unregister({
            args: { name: "bear-store", app_id: storeId },
            sender,
            feePercent: 1,
          }),
        );
        await unregister.execute(algod);

        expect(await lookup()).toBe(0n);
        expect(await entries()).toEqual([]);
      },
    );
  },
);
