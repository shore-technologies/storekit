/**
 * Ordered lists and blobs of a store against StoreKit LocalNet
 * (`npm run localnet:up`): STOREKIT_LOCALNET=1 vitest run.
 */
import {
  encodeRecords,
  engineIds,
  fromBoxes,
  planList,
  readListAny,
} from "@store-kit/objects";
import { CompiledSchema, type JSONSchema } from "@store-kit/objects/schema";
import { describe, expect, test } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { Store } from "./Store.js";

type Row = { id: number; score: number };
type State = { rows: Row[]; body: string };
type PagingState = { values: number[] };

const schema: JSONSchema = {
  type: "object",
  properties: {
    rows: {
      type: "array",
      "x-storekit-list": "orderedlist",
      items: {
        type: "object",
        properties: {
          id: { type: "integer", format: "uint32" },
          score: { type: "integer", format: "uint64" },
        },
      },
    },
    body: { type: "string", "x-storekit-box": "blob" },
  },
};

const pagingSchema: JSONSchema = {
  type: "object",
  properties: {
    values: {
      type: "array",
      "x-storekit-list": "orderedlist",
      items: { type: "integer", format: "uint16" },
    },
  },
};

const compiled = new CompiledSchema(schema);
const plain = (value: unknown) =>
  JSON.parse(
    JSON.stringify(value, (_key, item) =>
      typeof item === "bigint" ? Number(item) : item,
    ),
  );

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "ordered lists and blobs of a store on LocalNet",
  () => {
    test(
      "saves, edits, changes list layout, reloads and deletes",
      { timeout: 600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 100_000_000n });
        const store = new Store<State>(
          {
            rows: [
              { id: 1, score: 100 },
              { id: 2, score: 200 },
              { id: 3, score: 300 },
            ],
            body: "x".repeat(12_000),
          },
          { schema },
        );
        store.setAlgod(algod).setAccount(deployer, false);

        try {
          await store.init(`ordered-blob-${Date.now()}`);
          await store.save();
          const appId = store.appId!;
          const appAddress = store.client!.appAddress;
          const first = await readListAny(algod, appId, "rows", "orderedlist");
          expect(first?.layout).toBe("orderedlist");
          expect(
            plain(await fromBoxes(algod, appId, { schema: compiled })),
          ).toEqual(plain(store.state));
          const initialBalance = await algod
            .accountInformation(appAddress)
            .do();
          expect(initialBalance.amount).toBe(initialBalance.minBalance);

          const edited: State = {
            rows: [
              { id: 3, score: 300 },
              { id: 1, score: 101 },
              { id: 2, score: 200 },
              { id: 4, score: 400 },
            ],
            body: `${store.state.body.slice(0, 899)}y`,
          };
          store.setState(() => edited);
          await store.save();
          expect(
            plain(await fromBoxes(algod, appId, { schema: compiled })),
          ).toEqual(plain(edited));
          const editedBalance = await algod.accountInformation(appAddress).do();
          expect(editedBalance.amount).toBe(editedBalance.minBalance);

          const packedSchema: JSONSchema = structuredClone(schema);
          const listField = packedSchema.properties!.rows;
          if (listField?.type !== "array")
            throw new Error("rows must be an array");
          listField["x-storekit-list"] = "packedlist";
          store.setSchema(packedSchema);
          await store.save();
          const switched = await readListAny(
            algod,
            appId,
            "rows",
            "packedlist",
          );
          expect(switched?.layout).toBe("packedlist");
          const compiledPacked = new CompiledSchema(packedSchema);
          expect(
            plain(await fromBoxes(algod, appId, { schema: compiledPacked })),
          ).toEqual(plain(store.state));
          const switchedBalance = await algod
            .accountInformation(appAddress)
            .do();
          expect(switchedBalance.amount).toBe(switchedBalance.minBalance);

          await store.destroy(store.state);
          expect(store.appId).toBeNull();
          expect((await algod.accountInformation(appAddress).do()).amount).toBe(
            0n,
          );
        } catch (error) {
          if (store.client)
            await store.destroy(store.state).catch(() => undefined);
          throw error;
        }
      },
    );

    test(
      "fills two pages of ids, moves across pages, updates a slot and removes the tail",
      { timeout: 600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 100_000_000n });
        // The planner puts 950 ids of two bytes in a page, what one call
        // carries: 1,100 records are a page of 950 and a page of 150.
        const initial = Array.from({ length: 1100 }, (_, index) => index);
        const store = new Store<PagingState>(
          { values: initial },
          { schema: pagingSchema },
        );
        store.setAlgod(algod).setAccount(deployer, false);

        try {
          await store.init(`ordered-pages-${Date.now()}`);
          await store.save();
          const appId = store.appId!;
          const appAddress = store.client!.appAddress;
          const first = await readListAny(
            algod,
            appId,
            "values",
            "orderedlist",
          );
          if (!first || first.layout !== "orderedlist") {
            throw new Error("Expected the list to use OrderedList");
          }
          expect(first.list.pages.map((page) => page.items.length / 2)).toEqual(
            [950, 150],
          );
          expect(
            plain(
              await fromBoxes(algod, appId, {
                schema: new CompiledSchema(pagingSchema),
              }),
            ),
          ).toEqual(plain(store.state));

          const edited = initial.slice();
          const [moved] = edited.splice(1090, 1);
          edited.unshift(moved);
          edited[15] = 65535;
          edited.length = 1000;
          store.setState(() => ({ values: edited }));
          await store.save();
          const after = await readListAny(
            algod,
            appId,
            "values",
            "orderedlist",
          );
          if (!after || after.layout !== "orderedlist") {
            throw new Error("Expected the list to remain an OrderedList");
          }
          // The list on chain is the list that the planner said it would
          // leave: the tail went from the second page, and the record that
          // came to the front of the full first page got a page of its own.
          const compiledPaging = new CompiledSchema(pagingSchema);
          expect(after).toEqual(
            planList(
              "values",
              first,
              encodeRecords(compiledPaging, "values", edited),
              compiledPaging.packed("values")!,
            ).snapshot,
          );
          expect(after.list.pages.map((page) => page.items.length / 2)).toEqual(
            [1, 950, 49],
          );
          // The record that moved kept its slot, and so did every other.
          expect(engineIds(after.list)).toEqual([
            1090,
            ...Array.from({ length: 999 }, (_, index) => index),
          ]);
          expect(
            plain(
              await fromBoxes(algod, appId, {
                schema: new CompiledSchema(pagingSchema),
              }),
            ),
          ).toEqual(plain({ values: edited }));
          const balance = await algod.accountInformation(appAddress).do();
          expect(balance.amount).toBe(balance.minBalance);

          await store.destroy(store.state);
          expect((await algod.accountInformation(appAddress).do()).amount).toBe(
            0n,
          );
        } catch (error) {
          if (store.client)
            await store.destroy(store.state).catch(() => undefined);
          throw error;
        }
      },
    );
  },
);
