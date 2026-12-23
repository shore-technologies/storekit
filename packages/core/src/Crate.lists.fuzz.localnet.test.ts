/**
 * The list engine of the Crate contract against its model in the SDK, on the
 * StoreKit LocalNet (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Crate.lists.fuzz.localnet.test.ts
 *
 * Every call is made up from random numbers, so many of them are wrong. The
 * contract must reject exactly the calls that `applyEngineOp` rejects, with
 * the same error code, and after every call that it takes the boxes and the
 * minimum balance of the app must be what the model says. A call that it
 * takes must use no more opcodes than the SDK says it does at most.
 */
import { TransactionComposer } from "@algosdk/transaction-composer";
import {
  applyEngineOp,
  cloneEngineList,
  encodeIds,
  engineCallCost,
  engineDeposit,
  readEngineList,
  type EngineCall,
  type EngineList,
} from "@store-kit/objects";
import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fuzz } from "../../../scripts/fuzz.js";
import { createLocalnet } from "../test/localnet.js";
import { listCallOpcodes, sendListCall } from "../test/lists.js";
import { APP_SPEC, CrateClient } from "@store-kit/contracts/crate";

/** One list of each layout. The sizes make pages and slot boxes fill soon. */
const SHAPES = [
  // Dense list: four records fill a page.
  { stem: "s_a", itemSize: 512, recordSize: 0, recordType: "byte[512]" },
  // Blob.
  { stem: "b_b.c", itemSize: 1, recordSize: 0, recordType: "byte" },
  // Slot list: six records fill a slot box.
  { stem: "p_ключ", itemSize: 0, recordSize: 300, recordType: "byte[300]" },
  // Ordered list.
  { stem: "q_d", itemSize: 2, recordSize: 300, recordType: "byte[300]" },
];

const intent = fc.record({
  kind: fc.constantFrom(
    "create",
    "insert",
    "insert",
    "insert",
    "remove",
    "remove",
    "set",
    "move",
    "move",
    "drop",
  ),
  list: fc.nat(SHAPES.length - 1),
  a: fc.nat(1000),
  b: fc.nat(1000),
  c: fc.nat(1000),
  d: fc.nat(1000),
  n: fc.integer({ min: 1, max: 3 }),
  // One call in five is made without regard for the list.
  wrong: fc.integer({ min: 0, max: 4 }).map((roll) => roll === 0),
});
type Intent = typeof intent extends fc.Arbitrary<infer T> ? T : never;

const filled = (length: number, value: number) =>
  new Uint8Array(length).fill(value & 0xff);

/** The call that an intent means for a list as it is. */
function callOf(
  { kind, a, b, c, d, n, wrong }: Intent,
  shape: (typeof SHAPES)[number],
  list: EngineList | null,
): EngineCall {
  const w = shape.itemSize;
  const r = shape.recordSize;
  const pages = list?.pages.length ?? 0;
  const count = (page: number) =>
    w > 0 && list && page < pages ? list.pages[page].items.length / w : 0;
  const live = list ? [...list.slots.keys()].sort((x, y) => x - y) : [];
  const high = list?.high ?? 0;
  const free = (many: number) => {
    const ids: number[] = [];
    for (let id = 0; ids.length < many; id++) {
      if (!list?.slots.has(id)) ids.push(id);
    }
    return ids;
  };
  const anyIds = Array.from({ length: n }, (_, i) => (d + i * 7) % (high + 3));
  const width = w === 0 ? 4 : w;

  switch (kind) {
    case "create":
      return { kind, ...shape };
    case "insert": {
      const fresh = pages === 0 ? !wrong : b % 3 === 0;
      const page = pages === 0 ? 0 : a % (pages + 1);
      const offset = fresh
        ? Number(wrong)
        : c % (count(page) + 1 + Number(wrong));
      if (r === 0) {
        // A blob takes a few hundred bytes a call.
        const items = filled(w === 1 ? n * 350 : n * w, d);
        return { kind, page, fresh, offset, items, records: new Uint8Array() };
      }
      const ids = wrong ? anyIds : free(n);
      return {
        kind,
        page,
        fresh,
        offset,
        items: encodeIds(ids, width),
        records: filled(ids.length * r - Number(wrong && d % 5 === 0), d),
      };
    }
    case "remove": {
      if (w === 0) {
        const ids = wrong
          ? anyIds
          : live.slice(a % (live.length + 1)).slice(0, n);
        return { kind, page: 0, offset: 0, n: 0, ids: encodeIds(ids, 4) };
      }
      const page = a % Math.max(pages, 1);
      const offset = c % (count(page) + 1);
      const many = (w === 1 ? n * 350 : n) + Number(wrong);
      return {
        kind,
        page,
        offset,
        n: wrong ? many : Math.min(many, count(page) - offset),
        ids: new Uint8Array(),
      };
    }
    case "set": {
      if (r > 0) {
        const at =
          wrong || live.length === 0 ? d % (high + 2) : live[a % live.length];
        return {
          kind,
          page: 0,
          at,
          data: filled(r - Number(wrong && d % 4 === 0), d),
        };
      }
      const page = a % Math.max(pages, 1);
      const at = c % Math.max(count(page), 1);
      const many = wrong ? n : Math.min(n, count(page) - at);
      return { kind, page, at, data: filled(Math.max(many, 0) * w, d) };
    }
    case "move": {
      const fromPage = a % Math.max(pages, 1);
      const fromOffset = c % Math.max(count(fromPage), 1);
      const many = (w === 1 ? n * 350 : n) + Number(wrong);
      const taken = wrong ? many : Math.min(many, count(fromPage) - fromOffset);
      // The target is named as the directory is once the items are out.
      const left = (list?.pages ?? []).map((_, page) => count(page));
      if (fromPage < left.length) left[fromPage] -= Math.max(taken, 0);
      if (left[fromPage] === 0) left.splice(fromPage, 1);
      const toFresh = d % 3 === 0;
      const toPage = b % Math.max(left.length + Number(toFresh), 1);
      return {
        kind,
        fromPage,
        fromOffset,
        n: Math.max(taken, 0),
        toPage,
        toFresh,
        // A wrong call may take more than the page holds.
        toOffset: toFresh
          ? Number(wrong)
          : d % (Math.max(left[toPage] ?? 0, 0) + 1 + Number(wrong)),
      };
    }
    default:
      return { kind: "drop", maxBoxes: 1 + (a % 3) };
  }
}

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "the list engine of the Crate contract on LocalNet (fuzz)",
  () => {
    test(
      "the contract takes and rejects the calls that the model does",
      { timeout: 3_600_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const encoder = new TextEncoder();
        let accepted = 0;
        let rejected = 0;
        const outcomes = new Map<string, number>();

        await fc.assert(
          fc.asyncProperty(
            fc.array(intent, { minLength: 30, maxLength: 60 }),
            async (intents) => {
              const creator = await localnet.generateAccount({
                fund: 60_000_000n,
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
                amount: 40_000_000n,
              });
              await composer.execute(algod);
              const client = new CrateClient({ appId, algod });
              await client.call.set_contract_name({
                args: { name: encoder.encode("fuzz") },
                sender: creator,
              });
              const empty = (await algod.accountInformation(appAddress).do())
                .minBalance;

              const model = new Map<string, EngineList>();
              for (const entry of intents) {
                const shape = SHAPES[entry.list];
                const before = model.get(shape.stem) ?? null;
                // Most calls go to a list that can take them: a list that
                // is not there is created, a drop that started is finished.
                const usual = !before
                  ? "create"
                  : before.dropping
                    ? "drop"
                    : entry.kind;
                const kind = entry.c % 4 === 0 ? entry.kind : usual;
                const call = callOf({ ...entry, kind }, shape, before);

                let after: EngineList | null | undefined;
                let code = "";
                try {
                  after = applyEngineOp(
                    before ? cloneEngineList(before) : null,
                    shape.stem,
                    call,
                  ).list;
                } catch (error) {
                  after = undefined;
                  code = /ERR:[A-Z]+/.exec(String(error))?.[0] ?? "";
                }
                // What the call uses, before it is sent: the estimate of the
                // SDK, which groups calls by it, may never be below that.
                const used =
                  after === undefined
                    ? 0
                    : await listCallOpcodes(
                        client,
                        algod,
                        creator,
                        shape.stem,
                        call,
                      );
                const sent = sendListCall(client, creator, shape.stem, call);
                const outcome = `${shape.stem} ${call.kind} ${after === undefined ? "rejected" : "accepted"}`;
                outcomes.set(outcome, (outcomes.get(outcome) ?? 0) + 1);
                if (after === undefined) {
                  // The contract rejects the call for the reason that the
                  // model gives: the same error code.
                  expect(code).toMatch(/^ERR:[A-Z]+$/);
                  await expect(sent).rejects.toThrow(code);
                  rejected += 1;
                  continue;
                }
                const { returnValue } = await sent;
                accepted += 1;
                expect(used).toBeGreaterThan(0);
                expect(engineCallCost(before, call)).toBeGreaterThanOrEqual(
                  used,
                );
                if (call.kind === "drop") {
                  expect(returnValue).toBe(after === null ? 0n : 1n);
                }
                if (after) model.set(shape.stem, after);
                else model.delete(shape.stem);

                // The boxes of the list are those of the model, byte for byte.
                expect(await readEngineList(algod, appId, shape.stem)).toEqual(
                  after,
                );
                const deposit = [...model].reduce(
                  (sum, [stem, list]) => sum + engineDeposit(stem, list),
                  0n,
                );
                expect(
                  (await algod.accountInformation(appAddress).do()).minBalance,
                ).toBe(empty + deposit);
              }

              // No box is on chain that the model does not know.
              const { boxes } = await algod.getApplicationBoxes(appId).do();
              const names = boxes
                .map(({ name }) => new TextDecoder().decode(name))
                .sort();
              const known = [...model.keys()].sort();
              expect(names.filter((name) => name.endsWith(".meta"))).toEqual(
                known.map((stem) => `${stem}.meta`),
              );
              expect(
                names.every((name) =>
                  known.some((stem) => name.startsWith(stem)),
                ),
              ).toBe(true);

              // Dropping every list frees the whole deposit.
              for (const [stem] of model) {
                for (;;) {
                  const { returnValue } = await sendListCall(
                    client,
                    creator,
                    stem,
                    { kind: "drop", maxBoxes: 3 },
                  );
                  if (returnValue === 0n) break;
                }
              }
              expect(
                (await algod.accountInformation(appAddress).do()).minBalance,
              ).toBe(empty);
              expect(
                (await algod.getApplicationBoxes(appId).do()).boxes,
              ).toEqual([]);

              // A list that is gone cannot be dropped again.
              const gone = { kind: "drop", maxBoxes: 1 } as const;
              expect(() => applyEngineOp(null, SHAPES[0].stem, gone)).toThrow(
                "ERR:NEXIST",
              );
              await expect(
                sendListCall(client, creator, SHAPES[0].stem, gone),
              ).rejects.toThrow("ERR:NEXIST");
            },
          ),
          // Each input deploys an app and sends about fifty transactions,
          // so a failure is reported as it is found, not shrunk.
          { ...fuzz(0.1), endOnFailure: true },
        );
        // The inputs must exercise both outcomes, or the property says
        // little. About half of the calls are accepted, and each of these
        // is seen some ten times or more in a run of ten inputs; a drop is
        // rejected only for a list that is not there, which is checked
        // above for every input.
        expect(accepted * 2).toBeGreaterThan(rejected);
        expect(rejected * 10).toBeGreaterThan(accepted);
        const seen = (kind: string, outcome: string) =>
          [...outcomes].some(([key]) => key.endsWith(` ${kind} ${outcome}`));
        for (const kind of ["insert", "remove", "set", "move", "drop"]) {
          expect(seen(kind, "accepted"), `${kind} accepted`).toBe(true);
        }
        for (const kind of ["insert", "remove", "set", "move"]) {
          expect(seen(kind, "rejected"), `${kind} rejected`).toBe(true);
        }
      },
    );
  },
);
