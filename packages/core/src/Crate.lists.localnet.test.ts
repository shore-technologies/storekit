/**
 * The list calls of the Crate contract, on the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Crate.lists.localnet.test.ts
 *
 * Every call is made on chain and on the model of the SDK. After each call,
 * taken or rejected, the boxes of the list and the minimum balance of the
 * app are what the model says, and a rejected call is rejected with the
 * same error code by both.
 */
import { TransactionComposer } from "@algosdk/transaction-composer";
import {
  applyEngineOp,
  cloneEngineList,
  encodeIds,
  ENGINE_GROUP_COST,
  engineCallCost,
  engineDeposit,
  engineIds,
  readEngineList,
  type EngineCall,
  type EngineList,
} from "@store-kit/objects";
import { describe, expect, test } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { addListCall, listCallOpcodes, sendListCall } from "../test/lists.js";
import { APP_SPEC, CrateClient } from "@store-kit/contracts/crate";

const encoder = new TextEncoder();
const RECORD = 16;
const TYPE = "(uint64,uint64)";
const NONE = new Uint8Array();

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
const records = (...values: number[]) => join(values.map(record));
const range = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => from + i);
/** The first uint64 of each record of the live slots, by slot id. */
const slotValues = (list: EngineList) =>
  Object.fromEntries(
    [...list.slots]
      .sort((a, b) => a[0] - b[0])
      .map(([id, bytes]) => [
        id,
        Number(new DataView(bytes.buffer, bytes.byteOffset).getBigUint64(0)),
      ]),
  );

const insert = (
  page: number,
  fresh: boolean,
  offset: number,
  items: Uint8Array,
  recordBytes: Uint8Array = NONE,
): EngineCall => ({
  kind: "insert",
  page,
  fresh,
  offset,
  items,
  records: recordBytes,
});
const remove = (
  page: number,
  offset: number,
  n: number,
  ids: Uint8Array = NONE,
): EngineCall => ({ kind: "remove", page, offset, n, ids });
const move = (
  fromPage: number,
  fromOffset: number,
  n: number,
  toPage: number,
  toFresh: boolean,
  toOffset: number,
): EngineCall => ({
  kind: "move",
  fromPage,
  fromOffset,
  n,
  toPage,
  toFresh,
  toOffset,
});

/** A crate with a name and funds, and the calls of a test against it. */
async function deploy(fund: bigint, named = true) {
  const localnet = createLocalnet();
  const { algod } = localnet;
  const creator = await localnet.generateAccount({ fund: fund + 5_000_000n });
  const { appId, appAddress } = await CrateClient.bareCreate({
    arc56: APP_SPEC,
    algod,
    sender: creator,
    templateVariables: { DELETABLE: 1n },
    note: encoder.encode(`lists:${Date.now()}:${Math.random()}`),
  });
  const client = new CrateClient({ appId, algod });
  const funding = new TransactionComposer({
    getSuggestedParams: () => algod.getTransactionParams().do(),
  });
  funding.addPayment({ sender: creator, receiver: appAddress, amount: fund });
  await funding.execute(algod);
  if (named) {
    await client.call.set_contract_name({
      args: { name: encoder.encode("lists") },
      sender: creator,
    });
  }
  const minBalance = async () =>
    (await algod.accountInformation(appAddress).do()).minBalance;
  const empty = await minBalance();

  const model = new Map<string, EngineList>();
  /** The boxes and the deposit on chain are those of the model. */
  const agree = async (stem: string) => {
    expect({ stem, list: await readEngineList(algod, appId, stem) }).toEqual({
      stem,
      list: model.get(stem) ?? null,
    });
    const deposit = [...model].reduce(
      (sum, [name, list]) => sum + engineDeposit(name, list),
      0n,
    );
    expect(await minBalance()).toBe(empty + deposit);
  };
  /**
   * A call that the model and the contract both take. It uses no more
   * opcodes than the SDK says it does at most.
   */
  const run = async (stem: string, call: EngineCall) => {
    const before = model.get(stem);
    const { list } = applyEngineOp(
      before ? cloneEngineList(before) : null,
      stem,
      call,
    );
    const used = await listCallOpcodes(client, algod, creator, stem, call);
    expect({
      call: call.kind,
      within: engineCallCost(before ?? null, call) >= used,
    }).toEqual({ call: call.kind, within: true });
    const { returnValue } = await sendListCall(client, creator, stem, call);
    if (list) model.set(stem, list);
    else model.delete(stem);
    await agree(stem);
    return returnValue;
  };
  /** A call that the model and the contract both reject, with `code`. */
  const refused = async (stem: string, call: EngineCall, code: string) => {
    const before = model.get(stem);
    expect(() =>
      applyEngineOp(before ? cloneEngineList(before) : null, stem, call),
    ).toThrow(code);
    await expect(sendListCall(client, creator, stem, call)).rejects.toThrow(
      code,
    );
    await agree(stem);
  };
  /** What the creator pays for a call: its fee and those of its budget. */
  const paid = async (call: () => Promise<unknown>) => {
    const amount = async () =>
      (await algod.accountInformation(creator.address.toString()).do()).amount;
    const before = await amount();
    await call();
    return before - (await amount());
  };
  const teardown = async () => {
    for (const stem of [...model.keys()]) {
      while ((await run(stem, { kind: "drop", maxBoxes: 3 })) !== 0n);
    }
    expect((await algod.getApplicationBoxes(appId).do()).boxes).toEqual([]);
    expect(await minBalance()).toBe(empty);
    const group = new TransactionComposer({
      getSuggestedParams: () => algod.getTransactionParams().do(),
    });
    group.addAppDelete({ appID: appId, sender: creator });
    await group.execute(algod);
    expect((await algod.accountInformation(appAddress).do()).amount).toBe(0n);
  };
  /** The model after a call that was sent in a group by hand. */
  const note = (stem: string, call: EngineCall) => {
    const before = model.get(stem);
    const { list } = applyEngineOp(
      before ? cloneEngineList(before) : null,
      stem,
      call,
    );
    if (list) model.set(stem, list);
    else model.delete(stem);
  };
  return {
    localnet,
    algod,
    creator,
    client,
    appId,
    model,
    run,
    refused,
    paid,
    teardown,
    agree,
    note,
  };
}

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "the list calls of the Crate contract on LocalNet",
  () => {
    test(
      "only the creator of a named crate calls them, and never on a field",
      { timeout: 300_000 },
      async () => {
        const { localnet, algod, creator, client, appId } = await deploy(
          2_000_000n,
          false,
        );
        const stranger = await localnet.generateAccount({ fund: 2_000_000n });
        const create: EngineCall = {
          kind: "create",
          itemSize: RECORD,
          recordSize: 0,
          recordType: TYPE,
        };
        const calls: EngineCall[] = [
          create,
          insert(0, true, 0, records(1)),
          remove(0, 0, 1),
          { kind: "set", page: 0, at: 0, data: record(2) },
          move(0, 0, 1, 0, true, 0),
          { kind: "drop", maxBoxes: 1 },
        ];

        // A crate without a name takes no list.
        await expect(
          sendListCall(client, creator, "s_rows", create),
        ).rejects.toThrow("contract_name is required");
        await client.call.set_contract_name({
          args: { name: encoder.encode("lists") },
          sender: creator,
        });
        await sendListCall(client, creator, "s_rows", create);
        await sendListCall(
          client,
          creator,
          "s_rows",
          insert(0, true, 0, records(1, 2)),
        );
        const before = await readEngineList(algod, appId, "s_rows");

        // No call is for anyone but the creator.
        for (const call of calls) {
          await expect(
            sendListCall(client, stranger, "s_rows", call),
          ).rejects.toThrow("only the creator can call this");
        }
        expect(await readEngineList(algod, appId, "s_rows")).toEqual(before);

        // No call reaches the box of a field, by its name or by a name
        // whose list boxes would start like one.
        await client.call.set({
          args: { path: "bear.name", value: '"Yogi"' },
          sender: creator,
        });
        for (const name of ["o_bear.name", "o_", "o_new"]) {
          for (const call of calls) {
            await expect(
              sendListCall(client, creator, name, call),
            ).rejects.toThrow("o_ boxes are written with set");
          }
        }
        expect(
          (
            await client.call.get({
              args: { path: "bear.name" },
              sender: creator,
            })
          ).returnValue,
        ).toBe('"Yogi"');
        const names = (await algod.getApplicationBoxes(appId).do()).boxes
          .map(({ name }) => new TextDecoder().decode(name))
          .sort();
        expect(names).toEqual(["o_bear.name", "s_rows.meta", "s_rows[0]"]);
      },
    );

    test(
      "a list is created with the parts of a layout, once",
      { timeout: 300_000 },
      async () => {
        const { run, refused, model, teardown } = await deploy(5_000_000n);
        const shape = (itemSize: number, recordSize: number): EngineCall => ({
          kind: "create",
          itemSize,
          recordSize,
          recordType: TYPE,
        });
        // Neither part; an item or a record larger than a box; ids wider
        // than four bytes.
        await refused("s_x", shape(0, 0), "ERR:SIZE");
        await refused("s_x", shape(2049, 0), "ERR:SIZE");
        await refused("p_x", shape(0, 2048), "ERR:SIZE");
        await refused("q_x", shape(8, RECORD), "ERR:SIZE");

        await run("s_x", shape(2048, 0));
        await run("p_x", shape(0, 2047));
        await run("q_x", shape(4, RECORD));
        await run("b_x", shape(1, 0));
        await refused("s_x", shape(RECORD, 0), "ERR:EXISTS");
        await refused("q_x", shape(2, RECORD), "ERR:EXISTS");
        // A list that holds something is not created again either.
        await run("s_x", insert(0, true, 0, new Uint8Array(2048)));
        await refused("s_x", shape(2048, 0), "ERR:EXISTS");
        expect([...model.keys()].sort()).toEqual(["b_x", "p_x", "q_x", "s_x"]);

        // A list that is not there takes no call.
        await refused("s_none", insert(0, true, 0, records(1)), "ERR:NEXIST");
        await refused("s_none", remove(0, 0, 1), "ERR:NEXIST");
        await refused("s_none", move(0, 0, 1, 0, true, 0), "ERR:NEXIST");
        await refused(
          "s_none",
          { kind: "set", page: 0, at: 0, data: record(1) },
          "ERR:NEXIST",
        );
        await refused("s_none", { kind: "drop", maxBoxes: 1 }, "ERR:NEXIST");
        await teardown();
      },
    );

    test(
      "a dense list keeps its pages and its count",
      { timeout: 300_000 },
      async () => {
        const { run, refused, model, teardown } = await deploy(10_000_000n);
        const stem = "s_bear.sightings";
        // 128 records of 16 bytes fill a page.
        await run(stem, {
          kind: "create",
          itemSize: RECORD,
          recordSize: 0,
          recordType: TYPE,
        });
        const values = () => {
          const list = model.get(stem)!;
          return list.pages.map((page) =>
            range(0, page.items.length / RECORD).map((i) =>
              Number(
                new DataView(
                  page.items.buffer,
                  page.items.byteOffset + i * RECORD,
                ).getBigUint64(0),
              ),
            ),
          );
        };

        // The first page must be asked for.
        await refused(stem, insert(0, false, 0, records(1)), "ERR:OOB");
        await run(stem, insert(0, true, 0, records(...range(0, 100))));
        // Bytes that are not whole items; a place past the end of the page;
        // a page past the end of the directory.
        await refused(
          stem,
          insert(0, false, 0, new Uint8Array(RECORD + 1)),
          "ERR:DATALEN",
        );
        await refused(stem, insert(0, false, 101, records(1)), "ERR:OOB");
        await refused(stem, insert(1, false, 0, records(1)), "ERR:OOB");
        await refused(stem, insert(2, true, 0, records(1)), "ERR:OOB");
        // A dense list has no records beside its items.
        await refused(
          stem,
          insert(0, false, 0, records(1), records(1)),
          "ERR:DATALEN",
        );

        // The page takes 28 more records and not one beyond.
        await run(stem, insert(0, false, 100, records(...range(100, 128))));
        await refused(stem, insert(0, false, 128, records(1)), "ERR:FULL");
        await refused(stem, insert(0, false, 5, records(1)), "ERR:FULL");

        // A full page is split by a move into a fresh page; then the
        // insert in its middle fits.
        await run(stem, move(0, 64, 64, 1, true, 0));
        await run(stem, insert(0, false, 10, records(1000, 1001)));
        expect(values()).toEqual([
          [...range(0, 10), 1000, 1001, ...range(10, 64)],
          range(64, 128),
        ]);
        // A fresh page takes no place but its start.
        await refused(stem, insert(1, true, 1, records(1)), "ERR:OOB");

        // Overwrite in place: the same count, inside one page.
        await run(stem, {
          kind: "set",
          page: 1,
          at: 0,
          data: records(640, 650),
        });
        await refused(
          stem,
          { kind: "set", page: 1, at: 63, data: records(1, 2) },
          "ERR:OOB",
        );
        await refused(
          stem,
          { kind: "set", page: 2, at: 0, data: records(1) },
          "ERR:OOB",
        );

        // Remove: inside the page only, and no ids are named.
        await refused(stem, remove(0, 60, 7), "ERR:OOB");
        await refused(stem, remove(0, 0, 1, encodeIds([0], 4)), "ERR:DATALEN");
        await run(stem, remove(0, 0, 60));
        // More than is there; into a page that would overflow.
        await refused(stem, move(0, 0, 7, 1, false, 0), "ERR:OOB");
        await run(stem, insert(1, false, 64, records(...range(200, 264))));
        await refused(stem, move(0, 0, 1, 1, false, 0), "ERR:FULL");
        // A page that loses its last item goes, and with it its place in
        // the directory: the target is named as the directory is then.
        await run(stem, remove(1, 0, 122));
        await run(stem, move(0, 0, 6, 0, false, 2));
        expect(values()).toEqual([
          [258, 259, 58, 59, 60, 61, 62, 63, 260, 261, 262, 263],
        ]);
        expect(model.get(stem)!.pages.map((page) => page.id)).toEqual([1]);

        // A drop that started is finished; nothing else is taken.
        expect(await run(stem, { kind: "drop", maxBoxes: 1 })).toBe(1n);
        await refused(stem, insert(0, true, 0, records(1)), "ERR:NEXIST");
        await refused(stem, remove(0, 0, 1), "ERR:NEXIST");
        expect(await run(stem, { kind: "drop", maxBoxes: 1 })).toBe(0n);
        expect(model.has(stem)).toBe(false);
        await teardown();
      },
    );

    test(
      "a slot list allocates and frees each slot once",
      { timeout: 300_000 },
      async () => {
        const { run, refused, model, teardown } = await deploy(10_000_000n);
        const stem = "p_bear.sightings";
        const ids = (...list: number[]) => encodeIds(list, 4);
        const put = (list: number[], values: number[]) =>
          insert(0, false, 0, ids(...list), records(...values));
        const free = (...list: number[]) => remove(0, 0, 0, ids(...list));
        await run(stem, {
          kind: "create",
          itemSize: 0,
          recordSize: RECORD,
          recordType: TYPE,
        });

        // The first id is 0: no id skips past the next unused one.
        await refused(stem, put([1], [1]), "ERR:SKIP");
        await run(stem, put([0, 1, 2, 3], [10, 11, 12, 13]));
        await refused(stem, put([5], [1]), "ERR:SKIP");
        // A live slot is not allocated again, in another call or in one.
        await refused(stem, put([2], [1]), "ERR:INUSE");
        await refused(stem, put([4, 4], [1, 2]), "ERR:INUSE");
        // As many records as ids, and whole ids.
        await refused(stem, put([4, 5], [1]), "ERR:DATALEN");
        await refused(
          stem,
          insert(0, false, 0, new Uint8Array(5), records(1)),
          "ERR:DATALEN",
        );

        // A slot is freed once, and a free slot is no record to overwrite.
        await run(stem, free(1, 3));
        await refused(stem, free(1), "ERR:DEAD");
        await refused(stem, free(0, 0), "ERR:DEAD");
        await refused(stem, free(9), "ERR:DEAD");
        await refused(
          stem,
          { kind: "set", page: 0, at: 1, data: record(1) },
          "ERR:DEAD",
        );
        await refused(
          stem,
          { kind: "set", page: 0, at: 0, data: new Uint8Array(RECORD - 1) },
          "ERR:DATALEN",
        );
        await run(stem, { kind: "set", page: 0, at: 2, data: record(120) });
        // The box ends after its last live slot; a freed id is used again.
        expect(slotValues(model.get(stem)!)).toEqual({ 0: 10, 2: 120 });
        await run(stem, put([1, 4], [111, 14]));
        expect(slotValues(model.get(stem)!)).toEqual({
          0: 10,
          1: 111,
          2: 120,
          4: 14,
        });

        // No sequence: nothing to move, and a removal names its slots.
        await refused(stem, move(0, 0, 1, 0, true, 0), "ERR:DATALEN");

        // Past the first slot box: 127 records of 16 bytes fill one.
        const perBox = model.get(stem)!.perBox;
        expect(perBox).toBe(127);
        // The arguments of one call hold some ninety records and their ids.
        await run(stem, put(range(5, 70), range(5, 70)));
        await run(stem, put(range(70, perBox + 3), range(70, perBox + 3)));
        expect(model.get(stem)!.slots.has(perBox + 2)).toBe(true);
        await run(stem, free(...range(100, perBox + 3)));
        expect(model.get(stem)!.slots.size).toBe(99);
        await teardown();
      },
    );

    test(
      "an ordered list links every id to a record",
      { timeout: 300_000 },
      async () => {
        const { run, refused, model, teardown } = await deploy(10_000_000n);
        const stem = "q_bear.sightings";
        const ids = (...list: number[]) => encodeIds(list, 2);
        const link = (
          page: number,
          fresh: boolean,
          offset: number,
          list: number[],
          values: number[],
        ) => insert(page, fresh, offset, ids(...list), records(...values));
        await run(stem, {
          kind: "create",
          itemSize: 2,
          recordSize: RECORD,
          recordType: TYPE,
        });
        const order = () => engineIds(model.get(stem)!);

        await run(stem, link(0, true, 0, [0, 1, 2], [10, 11, 12]));
        // An id without a record, a record without an id, an id in use, an
        // id that skips, and a place that is not there. A call that is
        // rejected at its place has stored no record.
        await refused(stem, insert(0, false, 0, ids(3)), "ERR:DATALEN");
        await refused(
          stem,
          insert(0, false, 0, ids(3), records(1, 2)),
          "ERR:DATALEN",
        );
        await refused(stem, link(0, false, 0, [1], [1]), "ERR:INUSE");
        await refused(stem, link(0, false, 0, [4], [1]), "ERR:SKIP");
        await refused(stem, link(1, false, 0, [3], [1]), "ERR:OOB");
        await refused(stem, link(0, false, 4, [3], [1]), "ERR:OOB");
        expect(slotValues(model.get(stem)!)).toEqual({ 0: 10, 1: 11, 2: 12 });

        // In the middle: no other record is touched.
        await run(stem, link(0, false, 1, [3], [13]));
        expect(order()).toEqual([0, 3, 1, 2]);

        // A removed id is freed with its record; the removal names a
        // place, not ids.
        await refused(stem, remove(0, 3, 2), "ERR:OOB");
        await refused(stem, remove(0, 0, 1, ids(0)), "ERR:DATALEN");
        await run(stem, remove(0, 2, 1));
        expect(order()).toEqual([0, 3, 2]);
        expect(slotValues(model.get(stem)!)).toEqual({ 0: 10, 2: 12, 3: 13 });
        await refused(
          stem,
          { kind: "set", page: 0, at: 1, data: record(1) },
          "ERR:DEAD",
        );
        // The freed id is used again, at another place.
        await run(stem, link(0, false, 0, [1], [111]));
        expect(order()).toEqual([1, 0, 3, 2]);

        // A record changes in place by its id, and changes place by a move:
        // the slots stay as they are.
        await run(stem, { kind: "set", page: 0, at: 3, data: record(130) });
        const before = slotValues(model.get(stem)!);
        await run(stem, move(0, 3, 1, 0, false, 0));
        await run(stem, move(0, 0, 2, 1, true, 0));
        expect(order()).toEqual([0, 3, 2, 1]);
        expect(model.get(stem)!.pages).toHaveLength(2);
        expect(slotValues(model.get(stem)!)).toEqual(before);
        await refused(stem, move(0, 1, 2, 1, false, 0), "ERR:OOB");
        await refused(stem, move(0, 0, 1, 2, false, 0), "ERR:OOB");

        // Dropped page by page, then slot box by slot box.
        expect(await run(stem, { kind: "drop", maxBoxes: 2 })).toBe(1n);
        await refused(stem, link(0, true, 0, [4], [1]), "ERR:NEXIST");
        expect(await run(stem, { kind: "drop", maxBoxes: 2 })).toBe(0n);
        await teardown();
      },
    );

    test("a blob is a dense list of bytes", { timeout: 300_000 }, async () => {
      const { run, refused, model, teardown } = await deploy(10_000_000n);
      const stem = "b_bear.story";
      const bytes = (length: number, value: number) =>
        new Uint8Array(length).fill(value);
      await run(stem, {
        kind: "create",
        itemSize: 1,
        recordSize: 0,
        recordType: "byte",
      });
      await run(stem, insert(0, true, 0, bytes(1800, 1)));
      await refused(stem, insert(0, false, 1800, bytes(249, 2)), "ERR:FULL");
      await run(stem, insert(0, false, 1800, bytes(248, 2)));
      await run(stem, insert(1, true, 0, bytes(1000, 3)));
      await run(stem, { kind: "set", page: 0, at: 1799, data: bytes(2, 9) });
      await run(stem, remove(0, 10, 1500));
      // The two pages fit one box together: a merge is a move of a page.
      await run(stem, move(1, 0, 1000, 0, false, 548));
      const list = model.get(stem)!;
      expect(list.pages.map((page) => page.items.length)).toEqual([1548]);
      expect(Array.from(list.pages[0].items.slice(288, 302))).toEqual([
        1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 9, 9, 2,
      ]);
      await teardown();
    });

    test(
      "the largest calls stay within what one group can buy",
      { timeout: 900_000 },
      async () => {
        const { run, model, teardown } = await deploy(60_000_000n);
        const range4 = (from: number, to: number) =>
          encodeIds(range(from, to), 4);
        const bytes = (length: number) => new Uint8Array(length).fill(7);
        // Records of one byte: 1,820 slots in a box, and a call carries
        // hundreds of them.
        const slots = "p_small";
        await run(slots, {
          kind: "create",
          itemSize: 0,
          recordSize: 1,
          recordType: "byte",
        });
        // The longest run that the arguments of a call hold.
        for (let from = 0; from < 1520; from += 380) {
          await run(
            slots,
            insert(0, false, 0, range4(from, from + 380), bytes(380)),
          );
        }
        // 200 slots that are each a run of their own: the most that the
        // SDK puts in a call.
        await run(
          slots,
          remove(
            0,
            0,
            0,
            encodeIds(
              range(0, 200).map((i) => 1 + 2 * i),
              4,
            ),
          ),
        );
        // All but the first and the last slot, a run at a time.
        const live = [...model.get(slots)!.slots.keys()]
          .filter((id) => id !== 0 && id !== 1519)
          .sort((a, b) => a - b);
        for (let from = 0; from < live.length; from += 300) {
          await run(
            slots,
            remove(0, 0, 0, encodeIds(live.slice(from, from + 300), 4)),
          );
        }
        // The last slot goes: the 1,518 free slots before it are cut from
        // the box, one by one.
        await run(slots, remove(0, 0, 0, range4(1519, 1520)));
        expect([...model.get(slots)!.slots.keys()]).toEqual([0]);

        // An ordered list whose ids run down its page: 200 of them go in
        // one call, each a run of its own.
        const ordered = "q_small";
        await run(ordered, {
          kind: "create",
          itemSize: 2,
          recordSize: 1,
          recordType: "byte",
        });
        await run(
          ordered,
          insert(0, true, 0, encodeIds(range(0, 200), 2), bytes(200)),
        );
        for (let id = 199; id > 0; id--) {
          // Each id in turn to the front: the page ends up turned around.
          await run(ordered, move(0, 199, 1, 0, false, 199 - id));
        }
        expect(engineIds(model.get(ordered)!).slice(0, 3)).toEqual([
          199, 198, 197,
        ]);
        const before = model.get(ordered)!;
        const call = remove(0, 0, 200);
        // The estimate counts 200 runs, and is under the limit of a group.
        expect(engineCallCost(before, call)).toBe(
          400 + 650 + 200 * 200 + 200 * 50 + 200 * 35,
        );
        expect(engineCallCost(before, call)).toBeLessThanOrEqual(
          ENGINE_GROUP_COST,
        );
        await run(ordered, call);
        expect(model.get(ordered)!.slots.size).toBe(0);
        await teardown();
      },
    );

    test(
      "a heavy call leaves the later calls of its group their budget",
      { timeout: 600_000 },
      async () => {
        const { algod, creator, client, run, model, agree, note, teardown } =
          await deploy(60_000_000n);
        const stem = "p_bear.sightings";
        await run(stem, {
          kind: "create",
          itemSize: 0,
          recordSize: 1,
          recordType: "byte",
        });
        for (let from = 0; from < 760; from += 380) {
          await run(
            stem,
            insert(
              0,
              false,
              0,
              encodeIds(range(from, from + 380), 4),
              new Uint8Array(380).fill(1),
            ),
          );
        }
        // One call that needs some twenty times its own budget, and then
        // fourteen calls that buy none: thirteen of a field and one of a
        // slot. They brought 700 opcodes each, and the first call may not
        // leave them less.
        const heavy = remove(
          0,
          0,
          0,
          encodeIds(
            range(0, 100).map((i) => 2 * i),
            4,
          ),
        );
        const light: EngineCall = {
          kind: "set",
          page: 0,
          at: 1,
          data: Uint8Array.of(9),
        };
        const group = new TransactionComposer({
          getSuggestedParams: () => algod.getTransactionParams().do(),
        });
        addListCall(group, client, creator, stem, heavy);
        for (let n = 0; n < 13; n++) {
          group.addMethodCall(
            client.params.set({
              args: { path: `field${n}`, value: `"${n}"` },
              sender: creator,
            }),
          );
        }
        addListCall(group, client, creator, stem, light);
        await group.execute(algod);
        note(stem, heavy);
        note(stem, light);
        expect(model.get(stem)!.slots.get(1)).toEqual(Uint8Array.of(9));
        expect(model.get(stem)!.slots.size).toBe(660);
        // The list is what the two calls made of it.
        expect(await readEngineList(algod, client.appId, stem)).toEqual(
          model.get(stem),
        );
        const { boxes } = await algod.getApplicationBoxes(client.appId).do();
        expect(
          boxes.filter(({ name }) =>
            new TextDecoder().decode(name).startsWith("o_field"),
          ),
        ).toHaveLength(13);

        // The fields go, and then the list: nothing is left.
        const cleanup = new TransactionComposer({
          getSuggestedParams: () => algod.getTransactionParams().do(),
        });
        for (let n = 0; n < 13; n++) {
          cleanup.addMethodCall(
            client.params.remove({
              args: { path: `field${n}` },
              sender: creator,
            }),
          );
        }
        await cleanup.execute(algod);
        // `agree` counts the deposit of the lists alone.
        await agree(stem);
        await teardown();
      },
    );

    test(
      "a call buys the opcode budget that its records need",
      { timeout: 600_000 },
      async () => {
        const { run, model, paid, teardown } = await deploy(20_000_000n);
        const dense = "s_long";
        const ordered = "q_long";
        await run(dense, {
          kind: "create",
          itemSize: RECORD,
          recordSize: 0,
          recordType: TYPE,
        });
        await run(ordered, {
          kind: "create",
          itemSize: 2,
          recordSize: RECORD,
          recordType: TYPE,
        });

        // Items side by side are one write, whatever their number: one fee.
        expect(
          await paid(() =>
            run(dense, insert(0, true, 0, records(...range(0, 118)))),
          ),
        ).toBe(1000n);
        // Each slot is checked and written on its own: 100 records in one
        // call need more than the budget of one transaction.
        const first = range(0, 100);
        expect(
          await paid(() =>
            run(
              ordered,
              insert(0, true, 0, encodeIds(first, 2), records(...first)),
            ),
          ),
        ).toBeGreaterThan(1000n);
        // So does freeing them: every slot is looked at.
        expect(
          await paid(() => run(ordered, remove(0, 0, 100))),
        ).toBeGreaterThan(1000n);
        expect(model.get(ordered)!.slots.size).toBe(0);
        expect(model.get(ordered)!.pages).toEqual([]);
        await teardown();
      },
    );
  },
);
