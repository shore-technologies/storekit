/**
 * The namespace calls of the Registry against the StoreKit LocalNet
 * (`npm run localnet:up`): an app that is registered by the group that
 * creates it, the deletion of a namespace, and the deletion of the registry.
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/registry.namespace.localnet.test.ts
 */
import { describe, expect, test } from "vitest";
import { TransactionComposer } from "@algosdk/transaction-composer";
import { createLocalnet } from "../../core/test/localnet.js";
import { Store } from "../../core/src/Store.js";
import { APP_SPEC, RegistryClient } from "./index.js";

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Registry namespaces on LocalNet",
  () => {
    test(
      "registers the Crate of its group, deletes a namespace, and is deleted only without boxes",
      { timeout: 180_000 },
      async () => {
        const localnet = createLocalnet();
        const algod = localnet.algod;
        const owner = await localnet.generateAccount({ fund: 10_000_000n });
        const member = await localnet.generateAccount({ fund: 10_000_000n });
        const stranger = await localnet.generateAccount({ fund: 10_000_000n });
        const namespace = member.address.toString();
        const newGroup = () =>
          new TransactionComposer({
            getSuggestedParams: () => algod.getTransactionParams().do(),
          });
        const account = (address: { toString(): string }) =>
          algod.accountInformation(address.toString()).do();

        // The programs of a Crate, as a store deploys them.
        const store = new Store({ value: "registry-namespace" });
        store.setAlgod(algod).setAccount(owner, false);
        await store.init(`registry-namespace-${Date.now()}`);
        await store.save();
        const crate = (await algod.getApplicationByID(store.appId!).do())
          .params!;
        const crateCreate = {
          sender: member,
          approvalProgram: crate.approvalProgram,
          clearProgram: crate.clearStateProgram,
          numGlobalInts: Number(crate.globalStateSchema?.numUint ?? 0),
          numGlobalByteSlices: Number(
            crate.globalStateSchema?.numByteSlice ?? 0,
          ),
          numLocalInts: 0,
          numLocalByteSlices: 0,
          extraPages: Number(crate.extraProgramPages ?? 0),
        };

        const { appId } = await RegistryClient.bareCreate({
          arc56: APP_SPEC,
          algod,
          sender: owner,
          templateVariables: { DELETABLE: 1n },
        });
        const registry = new RegistryClient({ appId, algod });
        const entries = async () =>
          (
            await registry.call.entries_of({
              args: { creator: namespace },
              sender: member,
            })
          ).returnValue;
        const fund = async () => {
          const group = newGroup();
          group.addPayment({
            sender: member,
            receiver: registry.appAddress,
            amount: 300_000n,
          });
          await group.execute(algod);
        };
        const fromGroup = (sender: typeof member, withCreate: boolean) => {
          const group = newGroup();
          if (withCreate) group.addAppCreate({ ...crateCreate, sender });
          group.addMethodCall(
            registry.params.register_from_group({
              args: { name: "bear-store", index: 3n },
              sender,
            }),
          );
          return group.execute(algod);
        };

        // The payment covers the account minimum and the namespace box.
        await fund();

        // Without a create of a Crate in the group there is nothing to add.
        await expect(fromGroup(member, false)).rejects.toThrow(
          "no matching Crate app-create found in group",
        );
        expect(await entries()).toEqual([]);

        // The group creates the Crate and registers it for its creator.
        await fromGroup(member, true);
        const [[name, crateId, index]] = await entries();
        expect([name, index]).toEqual(["bear-store", 3n]);
        expect(crateId).not.toBe(store.appId);
        const created = (await algod.getApplicationByID(crateId).do()).params!;
        expect(created.creator.toString()).toBe(namespace);
        expect(created.approvalProgram).toEqual(crate.approvalProgram);

        // While public changes are off, only the creator may change entries.
        await registry.call.set_allow_self_registration({
          args: { enabled: 0n },
          sender: owner,
        });
        await expect(fromGroup(member, true)).rejects.toThrow(
          "public registrations are disabled",
        );
        await expect(
          registry.call.delete_namespace({
            args: { namespace },
            sender: member,
            feePercent: 1,
          }),
        ).rejects.toThrow("public registrations are disabled");
        await registry.call.set_allow_self_registration({
          args: { enabled: 1n },
          sender: owner,
        });

        // A namespace is deleted by its owner or by the creator of the
        // registry, and by nobody else.
        await expect(
          registry.call.delete_namespace({
            args: { namespace },
            sender: stranger,
            feePercent: 1,
          }),
        ).rejects.toThrow("registry creator or namespace owner only");

        // The registry is not deleted while a namespace is left: the box
        // would outlive the app, and its deposit would stay locked.
        const remove = () => {
          const group = newGroup();
          group.addAppDelete({ sender: owner, appID: appId, feePercent: 1 });
          return group.execute(algod);
        };
        await expect(remove()).rejects.toThrow(
          "remove every box before deleting",
        );
        expect(await entries()).toHaveLength(1);

        // The owner deletes its namespace: the deposit of the box goes to
        // the creator of the registry.
        const locked = (await account(registry.appAddress)).minBalance;
        const before = (await account(owner.address)).amount;
        await registry.call.delete_namespace({
          args: { namespace },
          sender: member,
          feePercent: 1,
        });
        expect(await entries()).toEqual([]);
        const freed = locked - (await account(registry.appAddress)).minBalance;
        expect(freed).toBeGreaterThan(0n);
        expect((await account(owner.address)).amount).toBe(before + freed);

        // Deleting a namespace that has no box does nothing.
        await registry.call.delete_namespace({
          args: { namespace },
          sender: member,
          feePercent: 1,
        });

        // The creator of the registry deletes the namespace of another.
        const again = newGroup();
        again.addMethodCall(
          registry.params.register({
            args: { name: "bear-store", app_id: crateId, index: 0n },
            sender: member,
            appForeignApps: [crateId],
          }),
        );
        await again.execute(algod);
        expect(await entries()).toEqual([["bear-store", crateId, 0n]]);
        await registry.call.delete_namespace({
          args: { namespace },
          sender: owner,
          feePercent: 1,
        });
        expect(await entries()).toEqual([]);

        // Without a box the registry is deleted, and its account is emptied
        // to the creator.
        await remove();
        await expect(algod.getApplicationByID(appId).do()).rejects.toThrow(
          "application does not exist",
        );
        expect((await account(registry.appAddress)).amount).toBe(0n);
      },
    );
  },
);
