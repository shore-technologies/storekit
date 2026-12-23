/**
 * A packed array of a Store against the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Store.lists.localnet.test.ts
 */
import {
  classifyBoxName,
  fromBoxes,
  LIST_BOX_SIZE,
  readList,
} from "@store-kit/objects";
import { CompiledSchema, type JSONSchema } from "@store-kit/objects/schema";
import { describe, expect, test } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { Store } from "./Store.js";

type Sighting = { at: number; grams: number; tagged: boolean };
type State = { name: string; note?: string; sightings?: Sighting[] };

// One record is uint32 + uint32 + bool: nine bytes.
const RECORD = 9;
const schema: JSONSchema = {
  type: "object",
  properties: {
    name: { type: "string" },
    sightings: {
      type: "array",
      "x-storekit-list": "superbox",
      items: {
        type: "object",
        properties: {
          at: { type: "integer", format: "uint32" },
          grams: { type: "integer", format: "uint32" },
          tagged: { type: "boolean" },
        },
      },
    },
  },
};

const compiled = new CompiledSchema(schema);

const sighting = (n: number): Sighting => ({
  at: 1_700_000_000 + n,
  grams: n * 7,
  tagged: n % 3 === 0,
});
const range = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => sighting(from + i));

/** A state as plain JSON values: the codec gives integers as `bigint`. */
const plain = (value: unknown) =>
  JSON.parse(
    JSON.stringify(value, (_key, item) =>
      typeof item === "bigint" ? Number(item) : item,
    ),
  );

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Store with a packed array on LocalNet",
  () => {
    test(
      "saves, changes, reloads and removes a record list",
      { timeout: 600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 60_000_000n });
        const name = `lists-${Date.now()}`;
        const connect = (state: State) => {
          const store = new Store<State>(state, { schema });
          store.setAlgod(algod).setAccount(deployer, false);
          return store;
        };
        // The state as the boxes of the app give it, read afresh.
        const onChain = async (appId: bigint) =>
          plain(await fromBoxes(algod, appId, { schema: compiled }));
        // The app account holds its minimum balance and nothing more.
        const exact = async (store: Store<State>) => {
          const info = await algod
            .accountInformation(store.client!.appAddress)
            .do();
          expect(info.amount).toBe(info.minBalance);
        };
        const kinds = async (appId: bigint) =>
          (await algod.getApplicationBoxes(appId).do()).boxes
            .map(({ name: box }) => classifyBoxName(box))
            .map((found) =>
              found.kind === "list-data" ? `data ${found.box}` : found.kind,
            )
            .sort();

        // First save: two fields outside the list, three records in it.
        const store = connect({
          name: "Bo",
          note: "outside the schema",
          sightings: range(0, 3),
        });
        await store.init(name);
        await store.save();
        const appId = store.appId!;
        expect(await kinds(appId)).toEqual([
          "data 0",
          "field",
          "field",
          "list-meta",
        ]);
        expect(await onChain(appId)).toEqual(plain(store.state));
        await exact(store);
        const first = (await readList(algod, appId, "sightings"))!;
        expect(first.meta).toMatchObject({
          boxByteLengths: [3 * RECORD],
          recordSize: RECORD,
          recordType: "(uint32,uint32,bool)",
        });

        // A save with no change to the list sends no list call.
        store.setState((s) => ({ ...s, name: "Bo the bear" }));
        await store.save();
        expect((await readList(algod, appId, "sightings"))!.meta).toEqual(
          first.meta,
        );
        await exact(store);

        // Grow the list over several boxes and several groups.
        const perBox = Math.floor(LIST_BOX_SIZE / RECORD);
        const many = range(0, 3 * perBox + 10);
        store.setState((s) => ({ ...s, sightings: many }));
        await store.save();
        const grown = (await readList(algod, appId, "sightings"))!;
        expect(grown.meta.boxByteLengths).toEqual([
          perBox * RECORD,
          perBox * RECORD,
          perBox * RECORD,
          10 * RECORD,
        ]);
        expect(await onChain(appId)).toEqual(plain(store.state));
        await exact(store);

        // Remove records in the middle, change one in place, add one.
        const edited = many.filter((_, index) => index !== 5 && index !== 400);
        edited[10] = { at: 1, grams: 2, tagged: true };
        edited.push(sighting(9999));
        store.setState((s) => ({ ...s, sightings: edited }));
        await store.save();
        const after = (await readList(algod, appId, "sightings"))!;
        expect(after.meta.boxByteLengths).toEqual([
          (perBox - 1) * RECORD,
          (perBox - 1) * RECORD,
          perBox * RECORD,
          11 * RECORD,
        ]);
        expect(await onChain(appId)).toEqual(plain(store.state));
        await exact(store);

        // A second store finds the app by name and loads the list.
        const reader = connect({ name: "" });
        await reader.init(name);
        expect(reader.appId).toBe(appId);
        // The integers of the records are numbers, as the state is JSON.
        expect(reader.state).toEqual(store.state);
        expect(reader.dirty).toBe(false);
        // The loaded store saves a change of its own; the list is not sent.
        reader.setState((s) => ({ ...s, name: "Bo, seen again" }));
        await reader.save();
        expect((await readList(algod, appId, "sightings"))!.meta).toEqual(
          after.meta,
        );
        await store.sync();
        expect(store.state.name).toBe("Bo, seen again");
        expect(plain(await onChain(appId))).toEqual(plain(store.state));

        // An empty list is a list; a removed key is no list.
        store.setState((s) => ({ ...s, sightings: [] }));
        await store.save();
        expect((await readList(algod, appId, "sightings"))!.bytes.length).toBe(
          0,
        );
        expect(await onChain(appId)).toEqual(plain(store.state));
        await exact(store);

        store.setState(({ sightings: _gone, ...s }) => s);
        await store.save();
        expect(await readList(algod, appId, "sightings")).toBeNull();
        expect(await kinds(appId)).toEqual(["field", "field"]);
        await exact(store);

        // Destroy with a list of several boxes in place.
        store.setState((s) => ({ ...s, sightings: range(0, perBox + 5) }));
        await store.save();
        expect(await kinds(appId)).toEqual([
          "data 0",
          "data 1",
          "field",
          "field",
          "list-meta",
        ]);
        const address = store.client!.appAddress;
        await store.destroy(store.state);
        expect(store.appId).toBeNull();
        expect((await algod.accountInformation(address).do()).amount).toBe(0n);
      },
    );

    test(
      "a value that is not an array is refused before anything is sent",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });
        const store = new Store<any>({ name: "Bo" }, { schema });
        store.setAlgod(localnet.algod).setAccount(deployer, false);
        await store.init(`lists-bad-${Date.now()}`);
        await store.save();
        store.setState((s: any) => ({ ...s, sightings: "three" }));
        await expect(store.save()).rejects.toThrow(
          "The value of a packed array must be an array of records",
        );
        expect(
          await readList(localnet.algod, store.appId!, "sightings"),
        ).toBeNull();
      },
    );

    test(
      "saves, edits, reloads and deletes a PackedList array",
      { timeout: 600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 60_000_000n });
        const name = `packedlists-${Date.now()}`;
        const packedSchema: JSONSchema = {
          type: "object",
          properties: {
            name: { type: "string" },
            sightings: {
              type: "array",
              "x-storekit-list": "packedlist",
              items: {
                type: "object",
                properties: {
                  at: { type: "integer", format: "uint32" },
                  grams: { type: "integer", format: "uint32" },
                  tagged: { type: "boolean" },
                },
              },
            },
          },
        };
        const packedCompiled = new CompiledSchema(packedSchema);
        const store = new Store<State>(
          { name: "Bo", sightings: range(0, 3) },
          { schema: packedSchema },
        );
        store.setAlgod(algod).setAccount(deployer, false);
        await store.init(name);
        await store.save();
        const appId = store.appId!;
        const boxes = (await algod.getApplicationBoxes(appId).do()).boxes.map(
          ({ name: box }) => classifyBoxName(box),
        );
        expect(boxes).toContainEqual({
          kind: "list-meta",
          path: "sightings",
          layout: "packedlist",
        });
        expect(boxes).toContainEqual({
          kind: "list-data",
          path: "sightings",
          box: 0,
          layout: "packedlist",
        });
        expect(
          plain(await fromBoxes(algod, appId, { schema: packedCompiled })),
        ).toEqual(plain(store.state));
        const first = (await readList(
          algod,
          appId,
          "sightings",
          "packedlist",
        ))!;
        expect(first.meta).toMatchObject({
          valueSize: RECORD,
          valuesPerBox: Math.floor(LIST_BOX_SIZE / RECORD),
          high: 3,
          holes: 0,
          valueSchema: "(uint32,uint32,bool)",
        });

        const changed = range(0, 3);
        changed[1] = { at: 9, grams: 99, tagged: true };
        store.setState((state) => ({ ...state, sightings: changed }));
        await store.save();
        expect(
          plain(await fromBoxes(algod, appId, { schema: packedCompiled })),
        ).toEqual(plain(store.state));

        store.setState((state) => ({
          ...state,
          sightings: state.sightings!.slice(0, 2),
        }));
        await store.save();
        const shrunk = (await readList(
          algod,
          appId,
          "sightings",
          "packedlist",
        ))!;
        expect(shrunk.meta).toMatchObject({ high: 2, holes: 0 });
        const reader = new Store<State>({ name: "" }, { schema: packedSchema });
        reader.setAlgod(algod).setAccount(deployer, false);
        await reader.init(name);
        expect(reader.state).toEqual(store.state);
        expect(reader.dirty).toBe(false);

        const superboxSchema = structuredClone(packedSchema);
        const sightingsSchema = superboxSchema.properties!.sightings;
        if (sightingsSchema?.type !== "array") {
          throw new Error("Expected the sightings schema to be an array");
        }
        sightingsSchema["x-storekit-list"] = "superbox";
        store.setSchema(superboxSchema);
        store.setState((state) => ({
          ...state,
          sightings: state.sightings!.map((item, index) =>
            index === 0 ? { ...item, grams: item.grams + 1 } : item,
          ),
        }));
        await store.save();
        const switched = (
          await algod.getApplicationBoxes(appId).do()
        ).boxes.map(({ name: box }) => classifyBoxName(box));
        expect(switched).toContainEqual({
          kind: "list-meta",
          path: "sightings",
          layout: "superbox",
        });
        expect(
          switched.some(
            (box) =>
              box.kind.startsWith("list-") &&
              "layout" in box &&
              box.layout === "packedlist",
          ),
        ).toBe(false);
        const superboxCompiled = new CompiledSchema(superboxSchema);
        expect(
          plain(await fromBoxes(algod, appId, { schema: superboxCompiled })),
        ).toEqual(plain(store.state));

        const address = store.client!.appAddress;
        await store.destroy(store.state);
        expect(store.appId).toBeNull();
        expect((await algod.accountInformation(address).do()).amount).toBe(0n);
      },
    );
  },
);
