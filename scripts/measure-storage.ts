// Measures what it costs to store the same records in each layout, on the
// `localnet` network of storekit.config.ts (`npm run localnet:up`):
//
//   npx tsx scripts/measure-storage.ts [records...]
//
// The layouts: one box per field, one box per record, and a record list in
// each of its three layouts. Each run deploys a store, saves the records and
// reads back the deposit of the app account, the transactions and the fees.
// Then it changes one record in the middle and removes one, each in a save
// of its own, and reads the fees of those. The figures of the Justification
// page (`docs/src/data/justification.ts`, `MEASURED` and
// `LIST_CHANGE_FEES`) are the output of this script.
import type { JSONSchema } from "../packages/objects/src/schema/types.js";
import { createLocalnet } from "../packages/core/test/localnet.js";
import { Store } from "../packages/core/src/Store.js";

// One record is 48 bytes: two uint64 and 32 bytes of text.
const item: JSONSchema = {
  type: "object",
  properties: {
    at: { type: "integer", format: "uint64" },
    grams: { type: "integer", format: "uint64" },
    note: { type: "string", minLength: 32, maxLength: 32 },
  },
};
const layouts: Record<string, JSONSchema> = {
  "box per field": {
    type: "object",
    properties: { rows: { type: "array", items: item } },
  },
  "box per record": {
    type: "object",
    properties: {
      rows: { type: "array", items: { ...item, "x-storekit-box": "whole" } },
    },
  },
  ...Object.fromEntries(
    (["superbox", "packedlist", "orderedlist"] as const).map((layout) => [
      `record list (${layout})`,
      {
        type: "object",
        properties: {
          rows: { type: "array", "x-storekit-list": layout, items: item },
        },
      } satisfies JSONSchema,
    ]),
  ),
};

const record = (n: number) => ({
  at: 1_700_000_000 + n,
  grams: 100_000 + n,
  note: `sighting ${n}`.padEnd(32, "."),
});

// The Store logs every step; the result is the only output of this script.
const print = console.log;
console.log = () => {};
console.warn = () => {};

const counts = process.argv.slice(2).map(Number);
const localnet = createLocalnet();
const { algod } = localnet;
const results: object[] = [];

for (const records of counts.length ? counts : [16, 100, 1000]) {
  for (const [layout, schema] of Object.entries(layouts)) {
    const deployer = await localnet.generateAccount({
      fund: 2_000_000_000n,
    });
    const store = new Store<Record<string, unknown>>({ rows: [] }, { schema });
    store.setAlgod(algod).setAccount(deployer, false);
    await store.init(`measure-${Date.now()}-${Math.random()}`);
    await store.save();
    const app = store.client!.appAddress;

    const account = async (address: { toString(): string }) =>
      algod.accountInformation(address.toString()).do();
    const before = {
      app: await account(app),
      deployer: await account(deployer.address),
      round: (await algod.status().do()).lastRound,
    };

    const rows = Array.from({ length: records }, (_, n) => record(n));
    store.setState(() => ({ rows }));
    await store.save();

    const after = {
      app: await account(app),
      deployer: await account(deployer.address),
      round: (await algod.status().do()).lastRound,
    };
    // Transactions of the save: those of the deployer in the new blocks.
    let transactions = 0;
    for (let round = before.round + 1n; round <= after.round; round++) {
      const block = await algod.block(round).do();
      transactions += block.block.payset.length;
    }
    const deposit = after.app.minBalance - before.app.minBalance;
    const spent = before.deployer.amount - after.deployer.amount;
    const funded = after.app.amount - before.app.amount;
    const { boxes } = await algod.getApplicationBoxes(store.appId!).do();

    // One save that changes a record in the middle, one that removes it:
    // what the deployer pays beyond what comes back from the app account.
    const change = async (next: (list: typeof rows) => typeof rows) => {
      const start = {
        app: await account(app),
        deployer: await account(deployer.address),
      };
      store.setState(() => ({ rows: next(rows) }));
      await store.save();
      const end = {
        app: await account(app),
        deployer: await account(deployer.address),
      };
      return Number(
        start.deployer.amount -
          end.deployer.amount -
          (end.app.amount - start.app.amount),
      );
    };
    const middle = Math.floor(records / 2);
    const setFee = await change((list) =>
      list.map((row, n) => (n === middle ? record(1_000_000) : row)),
    );
    const removeFee = await change((list) =>
      list.filter((_, n) => n !== middle),
    );

    results.push({
      layout,
      records,
      bytes: records * 48,
      boxes: boxes.length,
      depositMicroAlgo: Number(deposit),
      feesMicroAlgo: Number(spent - funded),
      transactions,
      strandedMicroAlgo: Number(after.app.amount - after.app.minBalance),
      setOneFeeMicroAlgo: setFee,
      removeOneFeeMicroAlgo: removeFee,
    });

    // Leave nothing behind: the deposit comes back.
    await store.destroy(store.state);
  }
}

print(JSON.stringify(results, null, 2));
