/**
 * The record lists of a Store against the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Store.lists.localnet.test.ts
 */
import {
  classifyBoxName,
  encodeRecords,
  engineBoxes,
  fromBoxes,
  listRecords,
  listShape,
  listStem,
  planList,
  readList,
  type BoxNameKind,
  type StoreListSnapshot,
} from "@store-kit/objects";
import {
  CompiledSchema,
  type JSONSchema,
  type StoreListLayout,
} from "@store-kit/objects/schema";
import { describe, expect, test } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { Store } from "./Store.js";

type Sighting = { at: number; grams: number; tagged: boolean };
type State = { name: string; note?: string; sightings?: Sighting[] };

// One record is uint32 + uint32 + bool: nine bytes.
const RECORD = 9;
const LAYOUTS: StoreListLayout[] = ["superbox", "packedlist", "orderedlist"];
const schemaOf = (layout: StoreListLayout): JSONSchema => ({
  type: "object",
  properties: {
    name: { type: "string" },
    sightings: {
      type: "array",
      "x-storekit-list": layout,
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
});
const schema = schemaOf("superbox");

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

/** What a box is, in a word: `field`, `list-meta`, `page 0`, `slots 2`. */
const word = (found: BoxNameKind) =>
  found.kind === "list-data" ? `${found.part} ${found.box}` : found.kind;

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Store with a record list on LocalNet",
  () => {
    test.each(LAYOUTS)(
      "saves, changes, reloads and removes a %s list",
      { timeout: 900_000 },
      async (layout) => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 80_000_000n });
        const name = `lists-${layout}-${Date.now()}`;
        const layoutSchema = schemaOf(layout);
        const compiled = new CompiledSchema(layoutSchema);
        const shape = compiled.packed("sightings")!;
        const connect = (state: State) => {
          const store = new Store<State>(state, { schema: layoutSchema });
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
            .map(({ name: box }) => word(classifyBoxName(box)))
            .sort();
        /**
         * The list on chain is the list that the planner said the save
         * would leave: the same pages, slots and counters. Returns it.
         */
        const saved = async (
          appId: bigint,
          before: StoreListSnapshot | null,
          items: Sighting[],
        ) => {
          const planned = planList(
            "sightings",
            before,
            encodeRecords(compiled, "sightings", items),
            shape,
          ).snapshot!;
          const found = await readList(algod, appId, "sightings", layout);
          expect(found).toEqual(planned);
          // And its boxes are the boxes of the app, beside the two fields
          // and the schema document that the store publishes.
          expect(await kinds(appId)).toEqual(
            [
              "field",
              "field",
              "schema",
              ...engineBoxes(listStem(layout, "sightings"), planned.list).map(
                (box) => word(classifyBoxName(box.name)),
              ),
            ].sort(),
          );
          return found!;
        };

        // First save: two fields outside the list, three records in it.
        const store = connect({
          name: "Bo",
          note: "outside the schema",
          sightings: range(0, 3),
        });
        await store.init(name);
        await store.save();
        const appId = store.appId!;
        const first = await saved(appId, null, range(0, 3));
        expect(listShape(first)).toEqual({
          layout,
          recordSize: RECORD,
          recordType: "(uint32,uint32,bool)",
        });
        expect(listRecords(first)).toHaveLength(3);
        expect(await onChain(appId)).toEqual(plain(store.state));
        await exact(store);

        // A save with no change to the list sends no list call.
        store.setState((s) => ({ ...s, name: "Bo the bear" }));
        await store.save();
        expect(await readList(algod, appId, "sightings", layout)).toEqual(
          first,
        );
        await exact(store);

        // Grow the list over several boxes and several groups.
        const many = range(0, 691);
        store.setState((s) => ({ ...s, sightings: many }));
        await store.save();
        const grown = await saved(appId, first, many);
        expect(
          engineBoxes(listStem(layout, "sightings"), grown.list).length,
        ).toBeGreaterThan(3);
        expect(await onChain(appId)).toEqual(plain(store.state));
        await exact(store);

        // Remove records in the middle, change one in place, add one.
        const edited = many.filter((_, index) => index !== 5 && index !== 400);
        edited[10] = { at: 1, grams: 2, tagged: true };
        edited.push(sighting(9999));
        store.setState((s) => ({ ...s, sightings: edited }));
        await store.save();
        const after = await saved(appId, grown, edited);
        expect(await onChain(appId)).toEqual(plain(store.state));
        await exact(store);

        // Put a record in the middle and bring the last record to the front.
        const moved = [
          edited[edited.length - 1],
          ...edited.slice(0, 300),
          sighting(5000),
          ...edited.slice(300, -1),
        ];
        store.setState((s) => ({ ...s, sightings: moved }));
        await store.save();
        const reordered = await saved(appId, after, moved);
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
        expect(await readList(algod, appId, "sightings", layout)).toEqual(
          reordered,
        );
        await store.sync();
        expect(store.state.name).toBe("Bo, seen again");
        expect(plain(await onChain(appId))).toEqual(plain(store.state));

        // An empty list is a list; a removed key is no list.
        store.setState((s) => ({ ...s, sightings: [] }));
        await store.save();
        const emptied = await saved(appId, reordered, []);
        expect(listRecords(emptied)).toEqual([]);
        expect(await onChain(appId)).toEqual(plain(store.state));
        await exact(store);

        store.setState(({ sightings: _gone, ...s }) => s);
        await store.save();
        expect(await readList(algod, appId, "sightings", layout)).toBeNull();
        expect(await kinds(appId)).toEqual(["field", "field", "schema"]);
        await exact(store);

        // Destroy with a list of several boxes in place.
        store.setState((s) => ({ ...s, sightings: range(0, 300) }));
        await store.save();
        await saved(appId, null, range(0, 300));
        const address = store.client!.appAddress;
        await store.destroy(store.state);
        expect(store.appId).toBeNull();
        expect((await algod.accountInformation(address).do()).amount).toBe(0n);
      },
    );

    test.each(["packedlist", "orderedlist"] as const)(
      "a long %s of small records is saved in groups that can buy their budget",
      { timeout: 900_000 },
      async (layout) => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 200_000_000n });
        // Records of two bytes: a call carries hundreds of them, and each
        // slot costs opcodes that the call buys with inner transactions.
        const smallSchema: JSONSchema = {
          type: "object",
          properties: {
            values: {
              type: "array",
              "x-storekit-list": layout,
              items: { type: "integer", format: "uint16" },
            },
          },
        };
        const compiledSmall = new CompiledSchema(smallSchema);
        const onChain = async (appId: bigint) =>
          plain(await fromBoxes(algod, appId, { schema: compiledSmall }));
        const many = Array.from({ length: 6000 }, (_, n) => n);
        const store = new Store<{ values: number[] }>(
          { values: many },
          { schema: smallSchema },
        );
        store.setAlgod(algod).setAccount(deployer, false);
        await store.init(`lists-small-${layout}-${Date.now()}`);
        try {
          await store.save();
          const appId = store.appId!;
          expect(await onChain(appId)).toEqual({ values: many });

          // Every other record goes: each freed slot is a run of its own.
          const half = many.filter((n) => n % 2 === 0);
          store.setState(() => ({ values: half }));
          await store.save();
          expect(await onChain(appId)).toEqual({ values: half });

          // The rest, back to front: on an ordered list, records that only
          // change place.
          const reversed = [...half].reverse();
          store.setState(() => ({ values: reversed }));
          await store.save();
          expect(await onChain(appId)).toEqual({ values: reversed });
          const info = await algod
            .accountInformation(store.client!.appAddress)
            .do();
          expect(info.amount).toBe(info.minBalance);
        } finally {
          if (store.client) await store.destroy(store.state);
        }
        expect(store.appId).toBeNull();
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
      "a packedlist keeps its slots, and a list changes layout",
      { timeout: 600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 60_000_000n });
        const name = `packedlists-${Date.now()}`;
        const packedSchema = schemaOf("packedlist");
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
          part: "slots",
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
        // No sequence: the records are in slots 0, 1 and 2.
        expect(first.list).toMatchObject({
          itemSize: 0,
          recordSize: RECORD,
          recordType: "(uint32,uint32,bool)",
          high: 3,
          pages: [],
        });
        expect([...first.list.slots.keys()].sort()).toEqual([0, 1, 2]);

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
        // The last slot is free again; the other two did not move.
        expect([...shrunk.list.slots.keys()].sort()).toEqual([0, 1]);
        expect(shrunk.list.slots.get(1)).toEqual(
          encodeRecords(packedCompiled, "sightings", [changed[1]])[0],
        );
        const reader = new Store<State>({ name: "" }, { schema: packedSchema });
        reader.setAlgod(algod).setAccount(deployer, false);
        await reader.init(name);
        expect(reader.state).toEqual(store.state);
        expect(reader.dirty).toBe(false);

        const superboxSchema = schemaOf("superbox");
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
