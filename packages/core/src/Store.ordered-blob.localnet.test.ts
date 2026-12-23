/**
 * OrderedList and BlobStorage flows against StoreKit LocalNet
 * (`npm run localnet:up`): STOREKIT_LOCALNET=1 vitest run.
 */
import { fromBoxes, readListAny } from "@store-kit/objects";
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
  "OrderedList and BlobStorage Store flows on LocalNet",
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
      "splits order pages, moves across pages, updates a slot and removes the tail",
      { timeout: 600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 100_000_000n });
        const initial = Array.from({ length: 780 }, (_, index) => index);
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
          expect(first.meta.pages).toHaveLength(2);
          expect(
            plain(
              await fromBoxes(algod, appId, {
                schema: new CompiledSchema(pagingSchema),
              }),
            ),
          ).toEqual(plain(store.state));

          const edited = initial.slice();
          const [moved] = edited.splice(770, 1);
          edited.unshift(moved);
          edited[15] = 65535;
          edited.length = 760;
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
          expect(after.meta.pages).toHaveLength(1);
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
