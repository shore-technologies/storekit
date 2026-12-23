/**
 * The two calls of a Crate that make a box longer, on the StoreKit LocalNet
 * (`npm run localnet:up`): a box grows past the 4,096 bytes that a value on
 * the stack may have.
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Crate.append.localnet.test.ts
 */
import { TransactionComposer } from "@algosdk/transaction-composer";
import { describe, expect, test } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { APP_SPEC, CrateClient } from "@store-kit/contracts/crate";
import { schemaBoxName } from "@store-kit/objects";

const encoder = new TextEncoder();

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Crate appends on LocalNet",
  () => {
    test(
      "a schema document and a field grow past 4,096 bytes",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const creator = await localnet.generateAccount({ fund: 20_000_000n });

        const { appId, appAddress } = await CrateClient.bareCreate({
          arc56: APP_SPEC,
          algod,
          sender: creator,
          templateVariables: { DELETABLE: 1n },
          note: encoder.encode(`append:${Date.now()}:${Math.random()}`),
        });
        const client = new CrateClient({ appId, algod });
        const funding = new TransactionComposer({
          getSuggestedParams: () => algod.getTransactionParams().do(),
        });
        funding.addPayment({
          sender: creator,
          receiver: appAddress,
          amount: 10_000_000n,
        });
        await funding.execute(algod);
        await client.call.set_contract_name({
          args: { name: encoder.encode("append") },
          sender: creator,
        });
        await client.call.set_contract_type({
          args: { contract_type: encoder.encode("schema-object") },
          sender: creator,
        });

        // Four chunks of 1,800 bytes, each of another byte: 7,200 in all.
        const chunks = [1, 2, 3, 4].map((byte) =>
          new Uint8Array(1800).fill(byte),
        );
        const whole = Uint8Array.from(chunks.flatMap((chunk) => [...chunk]));
        const hash = new Uint8Array(32).fill(7);
        const documentBox = { appIndex: 0, name: schemaBoxName(hash) };
        await client.call.set_schema({
          args: { hash, document: chunks[0] },
          boxes: [documentBox],
          sender: creator,
        });
        for (const chunk of chunks.slice(1)) {
          // Each reference of the box adds 2,048 bytes to what the call may
          // write, and the call writes the box at its new length.
          await client.call.append_schema({
            args: { hash, chunk },
            boxes: [documentBox, documentBox, documentBox, documentBox],
            sender: creator,
          });
        }
        expect(
          (await algod.getApplicationBoxByName(appId, documentBox.name).do())
            .value,
        ).toEqual(whole);

        // What the asserts of the call refuse has not changed.
        await expect(
          client.call.append_schema({
            args: { hash, chunk: new Uint8Array(1801) },
            boxes: [documentBox, documentBox, documentBox, documentBox],
            sender: creator,
          }),
        ).rejects.toThrow("schema chunk is too large");
        await expect(
          client.call.append_schema({
            args: { hash: new Uint8Array(32).fill(8), chunk: chunks[0] },
            boxes: [{ appIndex: 0, name: schemaBoxName(hash.map(() => 8)) }],
            sender: creator,
          }),
        ).rejects.toThrow("schema document does not exist");

        // A field grows the same way, and each call logs what it added.
        const fieldBox = { appIndex: 0, name: encoder.encode("o_text") };
        const parts = ["a", "b", "c", "d"].map((letter) => letter.repeat(1500));
        await client.call.set({
          args: { path: "text", value: parts[0] },
          boxes: [fieldBox],
          sender: creator,
        });
        for (const part of parts.slice(1)) {
          await client.call.concat({
            args: { path: "text", value: part },
            boxes: [fieldBox, fieldBox, fieldBox],
            sender: creator,
          });
        }
        expect(
          new TextDecoder().decode(
            (await algod.getApplicationBoxByName(appId, fieldBox.name).do())
              .value,
          ),
        ).toBe(parts.join(""));
        await expect(
          client.call.concat({
            args: { path: "missing", value: "a" },
            boxes: [{ appIndex: 0, name: encoder.encode("o_missing") }],
            sender: creator,
          }),
        ).rejects.toThrow("the box does not exist");
      },
    );
  },
);
