/**
 * The schema surface of a Crate on the StoreKit LocalNet
 * (`npm run localnet:up`): the `schema_hash` global, the foreign box reads
 * of AVM 13 and the version tags of a schema app.
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Crate.schema.localnet.test.ts
 */
import { TransactionComposer } from "@algosdk/transaction-composer";
import { describe, expect, test } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { APP_SPEC, CrateClient } from "@store-kit/contracts/crate";
import { schemaBoxName } from "@store-kit/objects";

const encoder = new TextEncoder();
const hashOf = (byte: number) => new Uint8Array(32).fill(byte);

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Crate schema surface on LocalNet",
  () => {
    test(
      "schema_hash, foreign reads and version tags round trip",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const creator = await localnet.generateAccount({ fund: 10_000_000n });
        const other = await localnet.generateAccount({ fund: 10_000_000n });

        const { appId, appAddress } = await CrateClient.bareCreate({
          arc56: APP_SPEC,
          algod,
          sender: creator,
          templateVariables: { DELETABLE: 1n },
          note: encoder.encode(`schema:${Date.now()}:${Math.random()}`),
        });
        const client = new CrateClient({ appId, algod });
        const funding = new TransactionComposer({
          getSuggestedParams: () => algod.getTransactionParams().do(),
        });
        funding.addPayment({
          sender: creator,
          receiver: appAddress,
          amount: 2_000_000n,
        });
        await funding.execute(algod);
        await client.call.set_contract_name({
          args: { name: encoder.encode("schema") },
          sender: creator,
        });

        // The hash is empty until the creator sets 32 bytes of it.
        const globals = async () => (await client.getState.global()).keys;
        expect((await globals()).schema_hash ?? new Uint8Array()).toEqual(
          new Uint8Array(),
        );
        await expect(
          client.call.set_schema_hash({
            args: { hash: new Uint8Array(31) },
            sender: creator,
          }),
        ).rejects.toThrow("schema_hash must be 32 bytes");
        await expect(
          client.call.set_schema_hash({
            args: { hash: hashOf(1) },
            sender: other,
          }),
        ).rejects.toThrow("only the creator can call this");
        await client.call.set_schema_hash({
          args: { hash: hashOf(1) },
          sender: creator,
        });
        expect((await globals()).schema_hash).toEqual(hashOf(1));
        await client.call.set_schema_hash({
          args: { hash: new Uint8Array() },
          sender: creator,
        });
        expect((await globals()).schema_hash ?? new Uint8Array()).toEqual(
          new Uint8Array(),
        );

        const document = encoder.encode('{"type":"object"}');
        const documentHash = hashOf(4);
        const schemaName = schemaBoxName(documentHash);
        await expect(
          client.call.set_schema({
            args: { hash: documentHash, document },
            boxes: [{ appIndex: 0, name: schemaName }],
            sender: creator,
          }),
        ).rejects.toThrow("schema documents require contract_type");
        await client.call.set_contract_type({
          args: { contract_type: encoder.encode("schema") },
          sender: creator,
        });
        await expect(
          client.call.set({
            args: { path: "field", value: "1" },
            sender: creator,
          }),
        ).rejects.toThrow("schema crates cannot store object data");
        const firstChunk = document.slice(0, 7);
        const secondChunk = document.slice(7);
        await client.call.set_schema({
          args: { hash: documentHash, document: firstChunk },
          boxes: [{ appIndex: 0, name: schemaName }],
          sender: creator,
        });
        await client.call.append_schema({
          args: { hash: documentHash, chunk: secondChunk },
          boxes: [{ appIndex: 0, name: schemaName }],
          sender: creator,
        });
        await expect(
          client.call.set_schema({
            args: { hash: documentHash, document },
            boxes: [{ appIndex: 0, name: schemaName }],
            sender: creator,
          }),
        ).rejects.toThrow("schema document already exists");
        expect(
          (await algod.getApplicationBoxByName(appId, schemaName).do()).value,
        ).toEqual(document);

        // The foreign reads flag is an application parameter of AVM 13.
        await expect(
          client.call.set_foreign_reads({
            args: { enabled: true },
            sender: other,
          }),
        ).rejects.toThrow("only the creator can call this");
        await client.call.set_foreign_reads({
          args: { enabled: true },
          sender: creator,
        });
        await client.call.set_foreign_reads({
          args: { enabled: false },
          sender: creator,
        });

        // A version tag is written once, outside the `o_` namespace.
        const tagBox = (tag: string) => ({
          appIndex: 0,
          name: encoder.encode(`v_${tag}`),
        });
        await client.call.set_version({
          args: { tag: "v1.0.0", hash: hashOf(2) },
          boxes: [tagBox("v1.0.0")],
          sender: creator,
        });
        await expect(
          client.call.set_version({
            args: { tag: "v1.0.0", hash: hashOf(3) },
            boxes: [tagBox("v1.0.0")],
            sender: creator,
          }),
        ).rejects.toThrow("version tag already exists");
        await expect(
          client.call.set_version({
            args: { tag: "v2.0.0", hash: new Uint8Array(16) },
            boxes: [tagBox("v2.0.0")],
            sender: creator,
          }),
        ).rejects.toThrow("version hash must be 32 bytes");
        expect(
          (
            await client.call.get_version({
              args: { tag: "v1.0.0" },
              boxes: [tagBox("v1.0.0")],
              sender: creator,
            })
          ).returnValue,
        ).toEqual(hashOf(2));
        const names = (await algod.getApplicationBoxes(appId).do()).boxes.map(
          (box) => new TextDecoder().decode(box.name),
        );
        expect(names.filter((name) => name.startsWith("v_"))).toEqual([
          "v_v1.0.0",
        ]);
        expect(names.filter((name) => name.startsWith("d_"))).toHaveLength(1);
        expect(
          (
            await algod
              .getApplicationBoxByName(appId, encoder.encode("v_v1.0.0"))
              .do()
          ).value,
        ).toEqual(hashOf(2));

        // Removing tags and documents frees their boxes.
        await client.call.remove_version({
          args: { tag: "v1.0.0" },
          boxes: [tagBox("v1.0.0")],
          sender: creator,
        });
        await client.call.remove_schema({
          args: { hash: documentHash },
          boxes: [{ appIndex: 0, name: schemaName }],
          sender: creator,
        });
        expect((await algod.getApplicationBoxes(appId).do()).boxes).toEqual([]);
      },
    );
  },
);
