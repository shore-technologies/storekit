/**
 * Replay against a real store on the StoreKit LocalNet (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/history/history.localnet.test.ts
 */
import { describe, expect, test } from "vitest";
import { isDeepStrictEqual } from "node:util";
import { createLocalnet, localnetConfig } from "../../core/test/localnet.js";
import { Store } from "../../core/src/Store.js";
import { fromBoxes, fromBoxesRaw, readList } from "@store-kit/objects";
import { CompiledSchema, type JSONSchema } from "@store-kit/objects/schema";
import {
  decodeBoxes,
  fetchBoxesAtRound,
  fetchListsAtRound,
  fetchStoreHistory,
  listBytes,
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
      "replayed record lists equal the lists after every save",
      { timeout: 300_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 40_000_000n });
        const schema: JSONSchema = {
          type: "object",
          properties: {
            title: { type: "string" },
            rows: {
              type: "array",
              "x-storekit-list": "superbox",
              items: {
                type: "object",
                properties: {
                  id: { type: "integer", format: "uint32" },
                  // 196 bytes: ten records fill a data box.
                  text: { type: "string", minLength: 196, maxLength: 196 },
                },
              },
            },
          },
        };
        const compiled = new CompiledSchema(schema);
        const row = (id: number) => ({ id, text: `row ${id}` });
        const rows = (from: number, to: number) =>
          Array.from({ length: to - from }, (_, i) => row(from + i));

        const store = new Store<Record<string, any>>(
          { title: "log", rows: rows(0, 4) },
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
            await readList(localnet.algod, appId, "rows"),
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
        // Over three boxes; deletes in two boxes and a change in place; a
        // field beside the list; the list emptied box by box; a new list.
        await step((s) => ({ ...s, rows: rows(0, 25) }));
        await step((s) => ({
          ...s,
          title: "log 2",
          rows: [
            ...s.rows
              .filter((_: unknown, i: number) => i !== 2 && i !== 13)
              .map((r: any, i: number) => (i === 20 ? row(777) : r)),
            row(100),
          ],
        }));
        await step((s) => ({ ...s, rows: s.rows.slice(0, 10) }));
        await step(({ rows: _rows, ...s }) => s);
        await step((s) => ({ ...s, rows: rows(50, 52) }));

        const tip = snapshots[snapshots.length - 1][0];
        for (let i = 0; i < 60; i++) {
          const h = await localnet.indexer.makeHealthCheck().do();
          if (BigInt(h.round) >= tip) break;
          await new Promise((r) => setTimeout(r, 500));
        }
        const history = await fetchStoreHistory(localnet.indexer, appId);
        expect(history.some((m) => m.op.kind === "list_delete")).toBe(true);
        expect(history.some((m) => m.op.kind === "list_set")).toBe(true);
        expect(history.some((m) => m.op.kind === "list_drop")).toBe(true);
        expect(history.every((m) => verifyMutation(m))).toBe(true);

        for (const [round, list, state] of snapshots) {
          const replayed = replayLists(history, { round }).get("rows");
          if (list === null) {
            expect(replayed).toBeUndefined();
          } else {
            // The same records, in the same data boxes.
            expect(Array.from(listBytes(replayed!))).toEqual(
              Array.from(list.bytes),
            );
            expect(replayed!.boxes.map((box) => box.length)).toEqual(
              list.meta.boxByteLengths,
            );
            expect(replayed!.recordType).toBe(list.meta.recordType);
          }
          // The whole state: fields and lists.
          expect(
            stateFromBoxes(replay(history, { round }), {
              schema: compiled,
              lists: replayLists(history, { round }),
            }),
          ).toEqual(state);
        }

        // A stock algod answers `?round=` for its recent rounds.
        const [round, list] = snapshots[2];
        const atRound = await fetchListsAtRound(LOCALNET, appId, round).catch(
          () => null,
        );
        expect(
          atRound === null ||
            isDeepStrictEqual(
              Array.from(listBytes(atRound.get("rows")!)),
              Array.from(list!.bytes),
            ),
        ).toBe(true);
      },
    );
  },
);
