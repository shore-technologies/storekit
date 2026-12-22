/**
 * The Crate contract against a model, on the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Crate.fuzz.localnet.test.ts
 */
import { createHash } from "node:crypto";
import { TransactionComposer } from "@algosdk/transaction-composer";
import algosdk from "algosdk";
import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fuzz } from "../../../scripts/fuzz.js";
import { createLocalnet } from "../test/localnet.js";
import { APP_SPEC, CrateClient } from "@store-kit/contracts/crate";

type Command =
  | { kind: "set"; path: string; value: string }
  | { kind: "set_bytes"; path: string; value: Uint8Array }
  | { kind: "concat"; path: string; value: string }
  | { kind: "remove"; path: string };

const encoder = new TextEncoder();
const PREFIX = "o_";

// Few paths, so that a command often meets a box that an earlier one made.
const path = fc.constantFrom(
  "a",
  "b.c",
  "list[0]",
  "list[1]",
  "${x.y}",
  "ключ",
  "🙂",
  "",
);
const text = fc.string({ unit: "grapheme", maxLength: 120 });

const command: fc.Arbitrary<Command> = fc.oneof(
  fc.record({ kind: fc.constant("set" as const), path, value: text }),
  fc.record({
    kind: fc.constant("set_bytes" as const),
    path,
    value: fc.uint8Array({ maxLength: 200 }),
  }),
  fc.record({ kind: fc.constant("concat" as const), path, value: text }),
  fc.record({ kind: fc.constant("remove" as const), path }),
);

// The ARC-28 events of the contract: prefix and body type.
const WRITTEN = {
  prefix: "19166b93",
  type: algosdk.ABIType.from("(string,uint64,byte[32])"),
};
const REMOVED = { prefix: "4cc85896", type: algosdk.ABIType.from("(string)") };
const hexOf = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");
const sha256 = (bytes: Uint8Array) =>
  hexOf(createHash("sha256").update(bytes).digest());

/** The logs of a confirmed call, each as its prefix and decoded body. */
const eventsOf = (logs: Uint8Array[] = []) =>
  logs.map((log) => {
    const prefix = hexOf(log.slice(0, 4));
    const { type } = prefix === WRITTEN.prefix ? WRITTEN : REMOVED;
    const [at, length, digest] = type.decode(
      log.slice(4),
    ) as algosdk.ABIValue[];
    return prefix === WRITTEN.prefix
      ? {
          prefix,
          path: at,
          length,
          digest: hexOf(Uint8Array.from(digest as number[])),
        }
      : { prefix, path: at };
  });

const box = (name: string) => ({
  appIndex: 0,
  name: encoder.encode(`${PREFIX}${name}`),
});

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Crate on LocalNet (fuzz)",
  () => {
    test(
      "the boxes are what the accepted calls made",
      { timeout: 3_600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const stranger = await localnet.generateAccount({ fund: 10_000_000n });

        type Account = typeof stranger;

        const deploy = async (creator: Account) => {
          const { appId, appAddress } = await CrateClient.bareCreate({
            arc56: APP_SPEC,
            algod,
            sender: creator,
            templateVariables: { DELETABLE: 1n },
            note: encoder.encode(`fuzz:${Date.now()}:${Math.random()}`),
          });
          const composer = new TransactionComposer({
            getSuggestedParams: () => algod.getTransactionParams().do(),
          });
          composer.addPayment({
            sender: creator,
            receiver: appAddress,
            amount: 5_000_000n,
          });
          await composer.execute(algod);
          return new CrateClient({ appId, algod });
        };

        const run = (client: CrateClient, entry: Command, sender: Account) => {
          const common = { boxes: [box(entry.path)], sender };
          switch (entry.kind) {
            case "set":
              return client.call.set({
                args: { path: entry.path, value: entry.value },
                ...common,
              });
            case "set_bytes":
              return client.call.set_bytes({
                args: { path: entry.path, value: entry.value },
                ...common,
              });
            case "concat":
              return client.call.concat({
                args: { path: entry.path, value: entry.value },
                ...common,
              });
            case "remove":
              return client.call.remove({
                args: { path: entry.path },
                ...common,
              });
          }
        };

        const boxesOf = async (client: CrateClient) => {
          const found = new Map<string, number[]>();
          const { boxes } = await algod.getApplicationBoxes(client.appId).do();
          for (const { name } of boxes) {
            const value = await algod
              .getApplicationBoxByName(client.appId, name)
              .do();
            found.set(new TextDecoder().decode(name), Array.from(value.value));
          }
          return found;
        };

        await fc.assert(
          fc.asyncProperty(
            fc.array(command, { minLength: 1, maxLength: 12 }),
            async (commands) => {
              // A new creator for each input: every app that an account
              // creates raises its minimum balance.
              const creator = await localnet.generateAccount({
                fund: 8_000_000n,
              });
              const client = await deploy(creator);

              // A store without a name takes no write.
              await expect(run(client, commands[0], creator)).rejects.toThrow(
                "contract_name is required",
              );
              await expect(
                client.call.set_contract_name({
                  args: { name: new Uint8Array() },
                  sender: creator,
                }),
              ).rejects.toThrow("contract_name must not be empty");
              await client.call.set_contract_name({
                args: { name: encoder.encode("fuzz") },
                sender: creator,
              });

              const model = new Map<string, number[]>();
              for (const entry of commands) {
                const key = `${PREFIX}${entry.path}`;

                // Only the creator writes; a refused call changes nothing.
                await expect(run(client, entry, stranger)).rejects.toThrow(
                  "only the creator can call this",
                );

                if (entry.kind === "concat" && !model.has(key)) {
                  await expect(run(client, entry, creator)).rejects.toThrow(
                    "the box does not exist",
                  );
                  continue;
                }
                const existed = model.has(key);
                const { result } = await run(client, entry, creator);
                const events = eventsOf(result.methodResults[0].txInfo?.logs);

                if (entry.kind === "remove") {
                  model.delete(key);
                  // A removal is logged only when there was a box.
                  expect(events).toEqual(
                    existed
                      ? [{ prefix: REMOVED.prefix, path: entry.path }]
                      : [],
                  );
                  continue;
                }

                if (entry.kind === "concat") {
                  model.set(key, [
                    ...model.get(key)!,
                    ...encoder.encode(entry.value),
                  ]);
                } else {
                  model.set(
                    key,
                    Array.from(
                      typeof entry.value === "string"
                        ? encoder.encode(entry.value)
                        : entry.value,
                    ),
                  );
                }

                // A write logs the path, the length of the box after the
                // call, and the SHA-256 of the bytes that the call sent.
                const sent =
                  typeof entry.value === "string"
                    ? encoder.encode(entry.value)
                    : entry.value;
                expect(events).toEqual([
                  {
                    prefix: WRITTEN.prefix,
                    path: entry.path,
                    length: BigInt(model.get(key)!.length),
                    digest: sha256(sent),
                  },
                ]);
              }

              const found = await boxesOf(client);
              expect([...found.keys()].sort()).toEqual(
                [...model.keys()].sort(),
              );
              for (const [key, value] of model) {
                expect(found.get(key)).toEqual(value);
              }

              // The deprecated read calls are open to any account and give
              // the bytes of the box.
              const [first] = model.keys();
              if (first !== undefined) {
                const name = first.slice(PREFIX.length);
                const read = await client.call.get_bytes({
                  args: { path: name },
                  boxes: [box(name)],
                  sender: stranger,
                });
                expect(Array.from(read.returnValue)).toEqual(model.get(first));
              }
            },
          ),
          // Each input deploys an app and sends about thirty transactions.
          fuzz(0.05),
        );
      },
    );
  },
);
