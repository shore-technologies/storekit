/**
 * The record lists of the Crate contract against a model, on the StoreKit
 * LocalNet (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Crate.lists.fuzz.localnet.test.ts
 */
import { TransactionComposer } from "@algosdk/transaction-composer";
import { classifyBoxName, LIST_BOX_SIZE, readList } from "@store-kit/objects";
import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fuzz } from "../../../scripts/fuzz.js";
import { createLocalnet } from "../test/localnet.js";
import { APP_SPEC, CrateClient } from "@store-kit/contracts/crate";

// Four records fill a data box, so a few appends cross from box to box.
const RECORD = LIST_BOX_SIZE / 4;
const TYPE = "byte[512]";

type Command =
  | { kind: "create"; path: string }
  | { kind: "append"; path: string; seeds: number[] }
  | { kind: "set"; path: string; at: number; seed: number }
  | { kind: "delete"; path: string; at: number }
  | { kind: "drop"; path: string; boxes: number };

const path = fc.constantFrom("a", "b.c", "ключ");
// Often inside a short list, sometimes past its end.
const at = fc.nat({ max: 9 });
const seed = fc.nat({ max: 250 });

const command: fc.Arbitrary<Command> = fc.oneof(
  {
    weight: 2,
    arbitrary: fc.record({ kind: fc.constant("create" as const), path }),
  },
  {
    weight: 5,
    arbitrary: fc.record({
      kind: fc.constant("append" as const),
      path,
      seeds: fc.array(seed, { minLength: 1, maxLength: 3 }),
    }),
  },
  {
    weight: 2,
    arbitrary: fc.record({ kind: fc.constant("set" as const), path, at, seed }),
  },
  {
    weight: 3,
    arbitrary: fc.record({ kind: fc.constant("delete" as const), path, at }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      kind: fc.constant("drop" as const),
      path,
      boxes: fc.integer({ min: 1, max: 3 }),
    }),
  },
);

/** A record that its seed fills, with the seed in its first and last byte. */
const record = (value: number) => new Uint8Array(RECORD).fill(value + 1);
const join = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};
const seedsOf = (bytes: Uint8Array) => {
  const out: number[] = [];
  for (let offset = 0; offset < bytes.length; offset += RECORD) {
    expect(bytes[offset]).toBe(bytes[offset + RECORD - 1]);
    out.push(bytes[offset] - 1);
  }
  return out;
};

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Crate record lists on LocalNet (fuzz)",
  () => {
    test(
      "the lists are what the accepted calls made",
      { timeout: 3_600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const encoder = new TextEncoder();

        await fc.assert(
          fc.asyncProperty(
            fc.array(command, { minLength: 1, maxLength: 14 }),
            async (commands) => {
              const creator = await localnet.generateAccount({
                fund: 40_000_000n,
              });
              const { appId, appAddress } = await CrateClient.bareCreate({
                arc56: APP_SPEC,
                algod,
                sender: creator,
                templateVariables: { DELETABLE: 1n },
                note: encoder.encode(`lists:${Date.now()}:${Math.random()}`),
              });
              const composer = new TransactionComposer({
                getSuggestedParams: () => algod.getTransactionParams().do(),
              });
              composer.addPayment({
                sender: creator,
                receiver: appAddress,
                amount: 30_000_000n,
              });
              await composer.execute(algod);
              const client = new CrateClient({ appId, algod });
              await client.call.set_contract_name({
                args: { name: encoder.encode("fuzz") },
                sender: creator,
              });
              const empty = (await algod.accountInformation(appAddress).do())
                .minBalance;

              // The composer finds the boxes of each call by simulating it.
              const run = (entry: Command) => {
                const common = { sender: creator };
                switch (entry.kind) {
                  case "create":
                    return client.call.list_create({
                      args: {
                        path: entry.path,
                        record_size: BigInt(RECORD),
                        record_type: TYPE,
                      },
                      ...common,
                    });
                  case "append":
                    return client.call.list_append({
                      args: {
                        path: entry.path,
                        records: join(entry.seeds.map(record)),
                      },
                      ...common,
                    });
                  case "set":
                    return client.call.list_set({
                      args: {
                        path: entry.path,
                        index: BigInt(entry.at),
                        record: record(entry.seed),
                      },
                      ...common,
                    });
                  case "delete":
                    return client.call.list_delete({
                      args: { path: entry.path, index: BigInt(entry.at) },
                      ...common,
                    });
                  case "drop":
                    return client.call.list_drop({
                      args: { path: entry.path, boxes: BigInt(entry.boxes) },
                      ...common,
                    });
                }
              };

              // The model: the records of each list, and the bytes in each
              // of its data boxes.
              const model = new Map<
                string,
                { seeds: number[]; boxes: number[] }
              >();
              for (const entry of commands) {
                const list = model.get(entry.path);
                if (entry.kind === "create") {
                  if (list) {
                    await expect(run(entry)).rejects.toThrow("ERR:SBEXISTS");
                  } else {
                    await run(entry);
                    model.set(entry.path, { seeds: [], boxes: [] });
                  }
                  continue;
                }
                if (!list) {
                  await expect(run(entry)).rejects.toThrow(
                    /ERR:(SBNEXIST|NOMETA)/,
                  );
                  continue;
                }
                if (entry.kind === "append") {
                  const { returnValue } = await run(entry);
                  list.seeds.push(...entry.seeds);
                  expect(returnValue).toBe(BigInt(list.seeds.length * RECORD));
                  // Only the last box takes records; then new boxes.
                  let left = entry.seeds.length;
                  let box = Math.max(list.boxes.length - 1, 0);
                  while (left > 0) {
                    const room = 4 - (list.boxes[box] ?? 0);
                    const taken = Math.min(room, left);
                    list.boxes[box] = (list.boxes[box] ?? 0) + taken;
                    left -= taken;
                    box++;
                  }
                  continue;
                }
                if (entry.kind === "drop") {
                  const { returnValue } = await run(entry);
                  let left = entry.boxes;
                  for (let box = list.boxes.length - 1; box >= 0; box--) {
                    if (left === 0) break;
                    if (list.boxes[box] > 0) {
                      // The records of this box leave the list.
                      const before = list.boxes
                        .slice(0, box)
                        .reduce((n, held) => n + held, 0);
                      list.seeds.splice(before, list.boxes[box]);
                      list.boxes[box] = 0;
                      left--;
                    }
                  }
                  expect(returnValue).toBe(BigInt(list.seeds.length * RECORD));
                  if (list.seeds.length === 0) model.delete(entry.path);
                  continue;
                }
                if (entry.at >= list.seeds.length) {
                  await expect(run(entry)).rejects.toThrow("ERR:OOB");
                  continue;
                }
                await run(entry);
                if (entry.kind === "set") {
                  list.seeds[entry.at] = entry.seed;
                } else {
                  list.seeds.splice(entry.at, 1);
                  // The box that held the record is one record shorter.
                  let index = entry.at;
                  for (let box = 0; box < list.boxes.length; box++) {
                    if (index < list.boxes[box]) {
                      list.boxes[box]--;
                      break;
                    }
                    index -= list.boxes[box];
                  }
                }
              }

              for (const [name, list] of model) {
                const found = (await readList(algod, appId, name))!;
                expect(seedsOf(found.bytes)).toEqual(list.seeds);
                expect(found.meta.boxByteLengths).toEqual(
                  list.boxes.map((held) => held * RECORD),
                );
                expect(found.meta.recordSize).toBe(RECORD);
                expect(found.meta.recordType).toBe(TYPE);
              }

              // The boxes on chain are those of the lists of the model.
              const { boxes } = await algod.getApplicationBoxes(appId).do();
              const names = boxes
                .map(({ name }) => classifyBoxName(name))
                .map((found) =>
                  found.kind === "list-meta"
                    ? `${found.path}/m`
                    : found.kind === "list-data"
                      ? `${found.path}/${found.box}`
                      : found.kind,
                )
                .sort();
              const expected = [...model].flatMap(([name, list]) => [
                `${name}/m`,
                ...list.boxes.flatMap((held, box) =>
                  held > 0 ? [`${name}/${box}`] : [],
                ),
              ]);
              expect(names).toEqual(expected.sort());

              // Dropping every list frees the whole deposit.
              for (const [name] of model) {
                for (;;) {
                  const { returnValue } = await client.call.list_drop({
                    args: { path: name, boxes: 3n },
                    sender: creator,
                    note: encoder.encode(`${Math.random()}`),
                  });
                  if (returnValue === 0n) break;
                }
              }
              expect(
                (await algod.accountInformation(appAddress).do()).minBalance,
              ).toBe(empty);
            },
          ),
          // Each input deploys an app and sends about twenty transactions.
          fuzz(0.05),
        );
      },
    );
  },
);
