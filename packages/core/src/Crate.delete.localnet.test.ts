/**
 * Deleting a Crate application, on the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Crate.delete.localnet.test.ts
 */
import { TransactionComposer } from "@algosdk/transaction-composer";
import { engineMetaName } from "@store-kit/objects";
import { describe, expect, test } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { APP_SPEC, CrateClient } from "@store-kit/contracts/crate";

const encoder = new TextEncoder();

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Crate delete on LocalNet",
  () => {
    test(
      "the app is deleted only when it has no box left",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const creator = await localnet.generateAccount({ fund: 10_000_000n });

        const { appId, appAddress } = await CrateClient.bareCreate({
          arc56: APP_SPEC,
          algod,
          sender: creator,
          templateVariables: { DELETABLE: 1n },
          note: encoder.encode(`delete:${Date.now()}:${Math.random()}`),
        });
        const client = new CrateClient({ appId, algod });
        const composer = () =>
          new TransactionComposer({
            getSuggestedParams: () => algod.getTransactionParams().do(),
          });
        const funding = composer();
        funding.addPayment({
          sender: creator,
          receiver: appAddress,
          amount: 2_000_000n,
        });
        await funding.execute(algod);
        await client.call.set_contract_name({
          args: { name: encoder.encode("delete") },
          sender: creator,
        });
        const remove = () => {
          const teardown = composer();
          teardown.addAppDelete({
            appID: appId,
            sender: creator,
            note: encoder.encode(`${Math.random()}`),
          });
          return teardown.execute(algod);
        };
        const boxes = async () =>
          (await algod.getApplicationBoxes(appId).do()).boxes.length;

        // A box of a field is left.
        await client.call.set({
          args: { path: "bear.name", value: '"Yogi"' },
          sender: creator,
        });
        expect(await boxes()).toBe(1);
        await expect(remove()).rejects.toThrow(
          "remove every box before deleting",
        );
        expect((await algod.getApplicationByID(appId).do()).id).toBe(appId);
        await client.call.remove({
          args: { path: "bear.name" },
          sender: creator,
        });

        // A box of a record list is left: an empty list is its metadata box.
        await client.call.list_create({
          args: {
            name: "s_rows",
            item_size: 16n,
            record_size: 0n,
            record_type: "(uint64,uint64)",
          },
          sender: creator,
        });
        expect(await boxes()).toBe(1);
        await expect(remove()).rejects.toThrow(
          "remove every box before deleting",
        );
        expect((await algod.getApplicationByID(appId).do()).id).toBe(appId);
        await client.call.list_drop({
          args: { name: "s_rows", max_boxes: 1n },
          boxes: [{ appIndex: 0, name: engineMetaName("s_rows") }],
          sender: creator,
        });

        // No box is left: the app goes and its account is paid out.
        expect(await boxes()).toBe(0);
        await remove();
        await expect(algod.getApplicationByID(appId).do()).rejects.toThrow(
          "application does not exist",
        );
        expect((await algod.accountInformation(appAddress).do()).amount).toBe(
          0n,
        );
      },
    );

    test(
      "an app that was never funded can be deleted",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const creator = await localnet.generateAccount({ fund: 10_000_000n });
        const { appId } = await CrateClient.bareCreate({
          arc56: APP_SPEC,
          algod,
          sender: creator,
          templateVariables: { DELETABLE: 1n },
          note: encoder.encode(`unfunded:${Date.now()}:${Math.random()}`),
        });
        const teardown = new TransactionComposer({
          getSuggestedParams: () => algod.getTransactionParams().do(),
        });
        teardown.addAppDelete({ appID: appId, sender: creator });
        await teardown.execute(algod);
        await expect(algod.getApplicationByID(appId).do()).rejects.toThrow(
          "application does not exist",
        );
      },
    );
  },
);
