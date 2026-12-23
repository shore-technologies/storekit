/**
 * Replay against a real store on the StoreKit LocalNet (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/history/history.localnet.test.ts
 */
import { describe, expect, test } from "vitest";
import { isDeepStrictEqual } from "node:util";
import { createLocalnet, localnetConfig } from "../../core/test/localnet.js";
import { Store } from "../../core/src/Store.js";
import { fromBoxes, fromBoxesRaw, readEngineList } from "@store-kit/objects";
import { CompiledSchema, type JSONSchema } from "@store-kit/objects/schema";
import {
  decodeBoxes,
  fetchBoxesAtRound,
  fetchListsAtRound,
  fetchStoreHistory,
  inspectStoreApp,
  replay,
  replayLists,
  replayMeta,
  stateFromBoxes,
  verifyMutation,
} from "./index.js";

const LOCALNET = {
  baseUrl: `${localnetConfig.algod.server}:${localnetConfig.algod.port}`,
  token: localnetConfig.algod.token,
};

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "store-kit/history on LocalNet",
  () => {
    test(
      "replayed state equals the boxes after every save",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });

        const store = new Store<Record<string, any>>({
          count: 1,
          bear: { name: "Grizzly", age: 3 },
          tags: "a",
        });
        store.setAlgod(localnet.algod).setAccount(deployer, false);
        await store.init(`history-${Date.now()}`);
        await store.save();
        const appId = store.appId!;

        const lastRound = async () =>
          (await localnet.algod.status().do()).lastRound;
        const snapshots: Array<[bigint, Record<string, any>]> = [
          [await lastRound(), await fromBoxesRaw(localnet.algod, appId)],
        ];
        const step = async (
          fn: (s: Record<string, any>) => Record<string, any>,
        ) => {
          store.setState(fn);
          await store.save();
          snapshots.push([
            await lastRound(),
            await fromBoxesRaw(localnet.algod, appId),
          ]);
        };
        await step((s) => ({ ...s, count: 2 }));
        await step((s) => ({
          ...s,
          bear: { ...s.bear, age: 4 },
          extra: "new",
        }));
        await step((s) => ({ ...s, count: 3, tags: "b" }));
        await step(({ extra: _extra, ...s }) => s);

        // Wait for the indexer to see the last save.
        const tip = snapshots[snapshots.length - 1][0];
        for (let i = 0; i < 60; i++) {
          const h = await localnet.indexer.makeHealthCheck().do();
          if (BigInt(h.round) >= tip) break;
          await new Promise((r) => setTimeout(r, 500));
        }

        const history = await fetchStoreHistory(localnet.indexer, appId);
        expect(history[0].op.kind).toBe("create");
        expect(replayMeta(history).exists).toBe(true);

        // Every write logged an event that agrees with its arguments. The
        // Indexer leaves `logs` out of a call that logged nothing.
        const writes = history.filter((m) => m.op.kind === "set");
        expect(writes.length).toBeGreaterThan(0);
        for (const m of history) {
          expect(verifyMutation(m)).toBe(true);
        }
        for (const m of writes) {
          expect(m.events).toHaveLength(1);
          expect(m.events![0].name).toBe("Written");
        }
        const removals = history.filter((m) => m.op.kind === "remove");
        expect(removals.length).toBeGreaterThan(0);
        for (const m of removals) {
          expect(m.events?.map((e) => e.name)).toEqual(["Removed"]);
        }
        for (const [round, boxes] of snapshots) {
          expect(decodeBoxes(replay(history, { round }))).toEqual(boxes);
        }

        // A stock algod answers `?round=` for its recent rounds: the same boxes.
        const [round, boxes] = snapshots[1];
        const atRound = await fetchBoxesAtRound(LOCALNET, appId, round).catch(
          () => null,
        );
        expect(
          atRound === null || isDeepStrictEqual(decodeBoxes(atRound), boxes),
        ).toBe(true);

        const app = await localnet.indexer.lookupApplications(appId).do();
        expect(inspectStoreApp(app.application!.params)).toMatchObject({
          isStore: true,
          via: "protocol",
          protocol: "storekit/1",
        });
      },
    );

    test(
      "replayed lists and blobs equal the boxes after every save",
      { timeout: 600_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 80_000_000n });
        const item: JSONSchema = {
          type: "object",
          properties: {
            id: { type: "integer", format: "uint32" },
            // 196 bytes: ten records fill a page, and nine a slot box.
            text: { type: "string", minLength: 196, maxLength: 196 },
          },
        };
        const schema: JSONSchema = {
          type: "object",
          properties: {
            title: { type: "string" },
            dense: {
              type: "array",
              "x-storekit-list": "superbox",
              items: item,
            },
            slots: {
              type: "array",
              "x-storekit-list": "packedlist",
              items: item,
            },
            ordered: {
              type: "array",
              "x-storekit-list": "orderedlist",
              items: item,
            },
            story: { type: "string", "x-storekit-box": "blob" },
          },
        };
        const compiled = new CompiledSchema(schema);
        const STEMS = ["s_dense", "p_slots", "q_ordered", "b_story"];
        const row = (id: number) => ({
          id,
          text: `row ${id}`.padEnd(196, "."),
        });
        const rows = (from: number, to: number) =>
          Array.from({ length: to - from }, (_, i) => row(from + i));
        const text = (length: number, seed: string) =>
          Array.from({ length }, (_, i) => seed[i % seed.length]).join("");
        // The same rows in each of the three layouts.
        const all = (list: unknown[] | undefined) =>
          list === undefined ? {} : { dense: list, slots: list, ordered: list };

        const store = new Store<Record<string, any>>(
          { title: "log", ...all(rows(0, 4)), story: "once" },
          { schema },
        );
        store.setAlgod(localnet.algod).setAccount(deployer, false);
        await store.init(`history-lists-${Date.now()}`);
        await store.save();
        const appId = store.appId!;

        const lastRound = async () =>
          (await localnet.algod.status().do()).lastRound;
        const snapshot = async () =>
          [
            await lastRound(),
            new Map(
              await Promise.all(
                STEMS.map(
                  async (stem) =>
                    [
                      stem,
                      await readEngineList(localnet.algod, appId, stem),
                    ] as const,
                ),
              ),
            ),
            await fromBoxes(localnet.algod, appId, { schema: compiled }),
          ] as const;
        const snapshots = [await snapshot()];
        const step = async (
          fn: (s: Record<string, any>) => Record<string, any>,
        ) => {
          store.setState(fn);
          await store.save();
          snapshots.push(await snapshot());
        };
        // Over three pages, and a blob over three; removals in two pages, a
        // change in place and bytes put in the middle; a record that only
        // changed place; a field beside the lists; shorter lists; the lists
        // and the blob deleted; new ones.
        await step((s) => ({
          ...s,
          ...all(rows(0, 25)),
          story: text(5000, "abcdefg"),
        }));
        await step((s) => ({
          ...s,
          title: "log 2",
          ...all([
            ...s.dense
              .filter((_: unknown, i: number) => i !== 2 && i !== 13)
              .map((r: any, i: number) => (i === 20 ? row(777) : r)),
            row(100),
          ]),
          story: `${s.story.slice(0, 2500)}[in the middle]${s.story.slice(2500)}`,
        }));
        await step((s) => ({
          ...s,
          ...all([s.dense[s.dense.length - 1], ...s.dense.slice(0, -1)]),
        }));
        await step((s) => ({
          ...s,
          ...all(s.dense.slice(0, 10)),
          story: s.story.slice(0, 300),
        }));
        await step(
          ({ dense: _d, slots: _s, ordered: _o, story: _b, ...s }) => s,
        );
        await step((s) => ({ ...s, ...all(rows(50, 52)), story: "again" }));

        const tip = snapshots[snapshots.length - 1][0];
        for (let i = 0; i < 60; i++) {
          const h = await localnet.indexer.makeHealthCheck().do();
          if (BigInt(h.round) >= tip) break;
          await new Promise((r) => setTimeout(r, 500));
        }
        const history = await fetchStoreHistory(localnet.indexer, appId);
        for (const kind of [
          "create",
          "insert",
          "remove",
          "set",
          "move",
          "drop",
        ]) {
          // Named, so that a failure says which call is missing.
          expect({
            kind,
            seen: history.some(
              (m) => m.op.kind === "list" && m.op.call.kind === kind,
            ),
          }).toEqual({ kind, seen: true });
        }
        expect(history.every((m) => verifyMutation(m))).toBe(true);

        for (const [round, lists, state] of snapshots) {
          const replayed = replayLists(history, { round });
          for (const stem of STEMS) {
            // The same pages, slots and counters as the boxes hold.
            expect({ stem, round, list: replayed.get(stem) ?? null }).toEqual({
              stem,
              round,
              list: lists.get(stem),
            });
          }
          expect([...replayed.keys()].sort()).toEqual(
            STEMS.filter((stem) => lists.get(stem)).sort(),
          );
          // The whole state: fields, lists and the blob.
          expect(
            stateFromBoxes(replay(history, { round }), {
              schema: compiled,
              lists: replayed,
            }),
          ).toEqual(state);
        }

        // A stock algod answers `?round=` for its recent rounds.
        const [round, lists] = snapshots[2];
        const atRound = await fetchListsAtRound(LOCALNET, appId, round).catch(
          () => null,
        );
        expect(
          atRound === null ||
            isDeepStrictEqual(
              atRound,
              new Map([...lists].filter(([, list]) => list !== null)),
            ),
        ).toBe(true);
      },
    );
  },
);
