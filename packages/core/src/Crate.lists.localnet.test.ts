/**
 * The record lists of the Crate contract, on the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Crate.lists.localnet.test.ts
 */
import { TransactionComposer } from "@algosdk/transaction-composer";
import {
  appendBoxes,
  classifyBoxName,
  LIST_BOX_SIZE,
  listDataBoxName,
  listMBR,
  listMetaBoxName,
  locateRecord,
  readList,
  type ListMeta,
} from "@store-kit/objects";
import { describe, expect, test } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { APP_SPEC, CrateClient } from "@store-kit/contracts/crate";

const encoder = new TextEncoder();
const RECORD = 16;
const TYPE = "(uint64,uint64)";
const PER_BOX = LIST_BOX_SIZE / RECORD;

const named = (name: Uint8Array) => ({ appIndex: 0, name });

/** Record `n`: two uint64, `n` and `n * n`. */
function record(n: number): Uint8Array {
  const bytes = new Uint8Array(RECORD);
  const view = new DataView(bytes.buffer);
  view.setBigUint64(0, BigInt(n));
  view.setBigUint64(8, BigInt(n) * BigInt(n));
  return bytes;
}
const join = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
};
const numbers = (bytes: Uint8Array) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out: number[] = [];
  for (let at = 0; at < bytes.length; at += RECORD) {
    out.push(Number(view.getBigUint64(at)));
  }
  return out;
};
const range = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => from + i);

const EMPTY: ListMeta = {
  boxByteLengths: [],
  totalByteLength: 0,
  maxBoxSize: LIST_BOX_SIZE,
  recordSize: RECORD,
  recordType: TYPE,
};

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Crate record lists on LocalNet",
  () => {
    test(
      "a list spans boxes, shifts on delete, and gives its deposit back",
      { timeout: 300_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const creator = await localnet.generateAccount({ fund: 20_000_000n });
        const stranger = await localnet.generateAccount({ fund: 1_000_000n });
        const path = "bear.sightings";

        const { appId, appAddress } = await CrateClient.bareCreate({
          arc56: APP_SPEC,
          algod,
          sender: creator,
          templateVariables: { DELETABLE: 1n },
          note: encoder.encode(`lists:${Date.now()}:${Math.random()}`),
        });
        const client = new CrateClient({ appId, algod });
        const pay = async (amount: bigint) => {
          const composer = new TransactionComposer({
            getSuggestedParams: () => algod.getTransactionParams().do(),
          });
          composer.addPayment({
            sender: creator,
            receiver: appAddress,
            amount,
          });
          await composer.execute(algod);
        };
        const balance = async () => {
          const info = await algod.accountInformation(appAddress).do();
          return { amount: info.amount, min: info.minBalance };
        };
        const meta = async () => (await readList(algod, appId, path))?.meta;

        // References of a call: the metadata box and the data boxes that
        // the call touches. Naming them was enough for every call that was
        // measured without the composer; the composer adds what is missing.
        const refs = (boxes: number[]) => [
          named(listMetaBoxName(path)),
          ...boxes.map((box) => named(listDataBoxName(path, box))),
        ];

        await pay(100_000n);

        // A crate without a name takes no list.
        await expect(
          client.call.list_create({
            args: { path, record_size: BigInt(RECORD), record_type: TYPE },
            boxes: refs([]),
            sender: creator,
          }),
        ).rejects.toThrow("contract_name is required");
        await client.call.set_contract_name({
          args: { name: encoder.encode("lists") },
          sender: creator,
        });

        const before = await balance();
        const expected = 300;
        await pay(listMBR(path, expected, RECORD, TYPE));

        await expect(
          client.call.list_create({
            args: { path, record_size: BigInt(RECORD), record_type: TYPE },
            boxes: refs([]),
            sender: stranger,
          }),
        ).rejects.toThrow("only the creator can call this");
        await client.call.list_create({
          args: { path, record_size: BigInt(RECORD), record_type: TYPE },
          boxes: refs([]),
          sender: creator,
        });
        expect(await meta()).toEqual(EMPTY);

        // 300 records in calls of 100: the list ends up in three boxes.
        const model: number[] = [];
        for (let from = 0; from < expected; from += 100) {
          const batch = range(from, from + 100);
          const current = (await meta())!;
          const touched = appendBoxes(current, batch.length * RECORD);
          const result = await client.call.list_append({
            args: { path, records: join(batch.map(record)) },
            boxes: refs(touched),
            sender: creator,
          });
          model.push(...batch);
          expect(result.returnValue).toBe(BigInt(model.length * RECORD));
          // `appendBoxes` names the boxes that grew.
          const after = (await meta())!;
          const grew = after.boxByteLengths.flatMap((length, box) =>
            length !== (current.boxByteLengths[box] ?? 0) ? [box] : [],
          );
          expect(touched).toEqual(expect.arrayContaining(grew));
        }
        let list = (await readList(algod, appId, path))!;
        expect(list.meta.boxByteLengths).toEqual([
          PER_BOX * RECORD,
          PER_BOX * RECORD,
          (expected - 2 * PER_BOX) * RECORD,
        ]);
        expect(numbers(list.bytes)).toEqual(model);

        // The deposit is what `listMBR` said, to the microAlgo.
        const full = await balance();
        expect(full.min - before.min).toBe(
          listMBR(path, expected, RECORD, TYPE),
        );

        // The boxes of the list, by name.
        const { boxes } = await algod.getApplicationBoxes(appId).do();
        expect(
          boxes
            .map(({ name }) => classifyBoxName(name))
            .map((found) =>
              found.kind === "list-data"
                ? `${found.path}#${found.box}`
                : `${found.kind}`,
            )
            .sort(),
        ).toEqual(["list-meta", `${path}#0`, `${path}#1`, `${path}#2`].sort());

        // Only whole records, and only from the creator.
        await expect(
          client.call.list_append({
            args: { path, records: new Uint8Array(RECORD + 1) },
            boxes: refs([2]),
            sender: creator,
          }),
        ).rejects.toThrow("ERR:DATALEN");
        await expect(
          client.call.list_append({
            args: { path, records: record(1) },
            boxes: refs([2]),
            sender: stranger,
          }),
        ).rejects.toThrow("only the creator can call this");

        // Delete in the middle of the first box: the later records move down.
        const remove = async (index: number) => {
          const { box } = locateRecord((await meta())!, index);
          const result = await client.call.list_delete({
            args: { path, index: BigInt(index) },
            boxes: refs([box]),
            sender: creator,
          });
          model.splice(index, 1);
          expect(result.returnValue).toBe(BigInt(model.length * RECORD));
        };
        await remove(5);
        await remove(200);
        await remove(model.length - 1);
        list = (await readList(algod, appId, path))!;
        expect(numbers(list.bytes)).toEqual(model);
        expect(list.meta.boxByteLengths).toEqual([
          (PER_BOX - 1) * RECORD,
          (PER_BOX - 1) * RECORD,
          (expected - 2 * PER_BOX - 1) * RECORD,
        ]);
        // The space that the deletes freed is no longer in the deposit.
        expect(full.min - (await balance()).min).toBe(BigInt(3 * RECORD * 400));
        await expect(
          client.call.list_delete({
            args: { path, index: BigInt(model.length) },
            boxes: refs([2]),
            sender: creator,
          }),
        ).rejects.toThrow("ERR:OOB");

        // Replace a record where it is; nothing moves.
        const replace = async (index: number, value: number) => {
          const { box } = locateRecord((await meta())!, index);
          await client.call.list_set({
            args: { path, index: BigInt(index), record: record(value) },
            boxes: refs([box]),
            sender: creator,
          });
          model[index] = value;
        };
        await replace(0, 9000);
        await replace(130, 9001);
        await replace(model.length - 1, 9002);
        await expect(
          client.call.list_set({
            args: { path, index: 0n, record: new Uint8Array(RECORD - 1) },
            boxes: refs([0]),
            sender: creator,
          }),
        ).rejects.toThrow("the record has the wrong size");
        list = (await readList(algod, appId, path))!;
        expect(numbers(list.bytes)).toEqual(model);

        // An append goes to the last box only: the room in the first two
        // boxes stays unused.
        const current = (await meta())!;
        await client.call.list_append({
          args: { path, records: record(777) },
          boxes: refs(appendBoxes(current, RECORD)),
          sender: creator,
        });
        model.push(777);
        list = (await readList(algod, appId, path))!;
        expect(numbers(list.bytes)).toEqual(model);
        expect(list.meta.boxByteLengths.slice(0, 2)).toEqual([
          (PER_BOX - 1) * RECORD,
          (PER_BOX - 1) * RECORD,
        ]);

        // Drop: two data boxes, then the last one and the list itself.
        const left = await client.call.list_drop({
          args: { path, boxes: 2n },
          boxes: refs([2, 1]),
          sender: creator,
        });
        expect(left.returnValue).toBe(BigInt((PER_BOX - 1) * RECORD));
        expect(numbers((await readList(algod, appId, path))!.bytes)).toEqual(
          model.slice(0, PER_BOX - 1),
        );
        const gone = await client.call.list_drop({
          args: { path, boxes: 2n },
          boxes: refs([0]),
          sender: creator,
        });
        expect(gone.returnValue).toBe(0n);
        expect(await readList(algod, appId, path)).toBeNull();
        expect((await algod.getApplicationBoxes(appId).do()).boxes).toEqual([]);
        expect((await balance()).min).toBe(before.min);

        // With no box left, the app is deleted and pays its balance back.
        const teardown = new TransactionComposer({
          getSuggestedParams: () => algod.getTransactionParams().do(),
        });
        teardown.addAppDelete({ appID: appId, sender: creator });
        await teardown.execute(algod);
        expect((await algod.accountInformation(appAddress).do()).amount).toBe(
          0n,
        );
      },
    );

    test(
      "a list of many boxes buys the opcode budget that its calls need",
      { timeout: 600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const creator = await localnet.generateAccount({ fund: 80_000_000n });
        const path = "long";
        const { appId, appAddress } = await CrateClient.bareCreate({
          arc56: APP_SPEC,
          algod,
          sender: creator,
          templateVariables: { DELETABLE: 1n },
          note: encoder.encode(`long:${Date.now()}:${Math.random()}`),
        });
        const client = new CrateClient({ appId, algod });
        const funding = new TransactionComposer({
          getSuggestedParams: () => algod.getTransactionParams().do(),
        });
        funding.addPayment({
          sender: creator,
          receiver: appAddress,
          amount: 60_000_000n,
        });
        await funding.execute(algod);
        await client.call.set_contract_name({
          args: { name: encoder.encode("long") },
          sender: creator,
        });
        const note = () => encoder.encode(`${Math.random()}`);
        const paid = async (call: () => Promise<unknown>) => {
          const amount = async () =>
            (await algod.accountInformation(creator.address.toString()).do())
              .amount;
          const before = await amount();
          await call();
          return before - (await amount());
        };

        // Sixty full data boxes: one call of opcode budget finds a record
        // in about the first twenty.
        const BOXES = 60;
        await client.call.list_create({
          args: { path, record_size: BigInt(RECORD), record_type: TYPE },
          sender: creator,
        });
        const model: number[] = [];
        for (let from = 0; from < BOXES * PER_BOX; from += 120) {
          const batch = range(from, Math.min(from + 120, BOXES * PER_BOX));
          await client.call.list_append({
            args: { path, records: join(batch.map(record)) },
            sender: creator,
            note: note(),
          });
          model.push(...batch);
        }
        expect(
          (await readList(algod, appId, path))!.meta.boxByteLengths,
        ).toEqual(Array.from({ length: BOXES }, () => PER_BOX * RECORD));

        // The last record: replaced, then deleted. Each call pays for the
        // inner transactions that give it more budget.
        const last = model.length - 1;
        const setFee = await paid(() =>
          client.call.list_set({
            args: { path, index: BigInt(last), record: record(4242) },
            sender: creator,
          }),
        );
        model[last] = 4242;
        expect(setFee > 1000n).toBe(true);
        const deleteFee = await paid(() =>
          client.call.list_delete({
            args: { path, index: BigInt(last - 1) },
            sender: creator,
          }),
        );
        model.splice(last - 1, 1);
        expect(deleteFee > 1000n).toBe(true);
        // An append does not look for a record: one fee.
        expect(
          await paid(() =>
            client.call.list_append({
              args: { path, records: record(1) },
              sender: creator,
              note: note(),
            }),
          ),
        ).toBe(1000n);
        model.push(1);
        expect(numbers((await readList(algod, appId, path))!.bytes)).toEqual(
          model,
        );

        // A transaction names eight boxes at most: the metadata box and
        // seven data boxes. More in one call is refused before it is sent.
        await expect(
          client.call.list_drop({
            args: { path, boxes: 16n },
            sender: creator,
          }),
        ).rejects.toThrow("reference limit");
        for (;;) {
          const { returnValue } = await client.call.list_drop({
            args: { path, boxes: 7n },
            sender: creator,
            note: note(),
          });
          if (returnValue === 0n) break;
        }
        expect((await algod.getApplicationBoxes(appId).do()).boxes).toEqual([]);
      },
    );
  },
);
