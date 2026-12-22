import { describe, expect, test } from "vitest";
import algosdk from "algosdk";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  STORE_EVENTS,
  STORE_EVENT_SELECTORS,
  STORE_METHODS,
  STORE_SELECTORS,
  boxesFromChanges,
  changeRounds,
  decodeBoxes,
  decodeStoreCall,
  decodeStoreEvent,
  diffBoxes,
  fetchBoxChanges,
  fetchBoxVersions,
  fetchBoxesAtRound,
  fetchStoreHistory,
  inspectStoreApp,
  isNotServed,
  replay,
  replayMeta,
  stateFromBoxes,
  storeMutationsOf,
  applyListOp,
  listBytes,
  replayLists,
  verifyMutation,
  type StoreLists,
  type StoreOp,
  type IndexerTxnLike,
} from "./index.js";

const APP = 1234n;
const SENDER = "CREATOR";
const enc = new TextEncoder();

function call(
  method: keyof typeof STORE_METHODS,
  ...args: unknown[]
): Uint8Array[] {
  const m = algosdk.ABIMethod.fromSignature(STORE_METHODS[method]);
  return [
    m.getSelector(),
    ...m.args.map((a, i) => (a.type as algosdk.ABIType).encode(args[i] as any)),
  ];
}

let offset = 0;
function txn(
  round: number,
  args?: Uint8Array[],
  extra: Partial<IndexerTxnLike> = {},
): IndexerTxnLike {
  return {
    id: `TX${round}-${offset}`,
    sender: SENDER,
    confirmedRound: BigInt(round),
    intraRoundOffset: offset++,
    roundTime: 1_700_000_000 + round,
    applicationTransaction: {
      applicationId: extra.createdApplicationIndex ? 0n : APP,
      applicationArgs: args,
      onCompletion: "noop",
    },
    ...extra,
  };
}

const TXNS: IndexerTxnLike[] = [
  txn(10, undefined, { createdApplicationIndex: APP }),
  txn(10, call("set_contract_name", enc.encode("bears"))),
  txn(10, call("set", "count", "5")),
  txn(10, call("set", "species", JSON.stringify("Grizzly"))),
  txn(12, call("set", "count", "6")),
  txn(12, call("get", "count")),
  txn(15, call("set", "profile.name", JSON.stringify("Bo"))),
  txn(15, call("concat", "species", "")),
  txn(20, call("remove", "species")),
  txn(20, call("set_schema_app_id", 77n)),
  txn(25, undefined, {
    applicationTransaction: { applicationId: APP, onCompletion: "delete" },
  }),
];

describe("store-kit/history", () => {
  test("selectors match the compiled Crate ARC-56 spec", () => {
    const spec = JSON.parse(
      readFileSync(
        new URL("../../contracts/artifacts/Crate.arc56.json", import.meta.url),
        "utf8",
      ),
    ) as {
      methods: ConstructorParameters<typeof algosdk.ABIMethod>[0][];
    };
    expect(spec.methods.length).toBeGreaterThan(0);
    const signatures = spec.methods.map((method) =>
      new algosdk.ABIMethod(method).getSignature(),
    );
    expect(signatures).toEqual(
      expect.arrayContaining(Object.values(STORE_METHODS)),
    );
  });

  test("decodes each store call", () => {
    expect(decodeStoreCall(call("set", "a.b", "1"))).toEqual({
      kind: "set",
      path: "a.b",
      value: enc.encode("1"),
      encoding: "string",
    });
    expect(
      decodeStoreCall(call("set_bytes", "x", new Uint8Array([0, 1, 2]))),
    ).toEqual({
      kind: "set",
      path: "x",
      value: new Uint8Array([0, 1, 2]),
      encoding: "bytes",
    });
    expect(decodeStoreCall(call("remove", "a"))).toEqual({
      kind: "remove",
      path: "a",
    });
    expect(decodeStoreCall(call("set_schema_app_id", 9n))).toEqual({
      kind: "meta",
      field: "schema_app_id",
      value: 9n,
    });
    expect(decodeStoreCall(call("get", "a"))).toBeNull();
    expect(decodeStoreCall(undefined, "delete")).toEqual({ kind: "delete" });
    expect(decodeStoreCall([new Uint8Array([1, 2, 3, 4])])).toBeNull();
  });

  test("replays state at every round", async () => {
    // A paging indexer stub: pages of `limit`, the next token is the next offset.
    const indexer = {
      searchForTransactions: () => {
        const q: { next?: string; limit: number } = { limit: 1000 };
        const req: any = {
          applicationID: () => req,
          minRound: () => req,
          maxRound: () => req,
          limit: (n: number) => ((q.limit = n), req),
          nextToken: (t: string) => ((q.next = t), req),
          do: async () => {
            const start = Number(q.next ?? 0);
            const page = TXNS.slice(start, start + q.limit);
            return { transactions: page, nextToken: String(start + q.limit) };
          },
        };
        return req;
      },
    };
    const history = await fetchStoreHistory(indexer, APP, { pageSize: 3 });
    expect(history.map((m) => m.op.kind)).toEqual([
      "create",
      "meta",
      "set",
      "set",
      "set",
      "set",
      "concat",
      "remove",
      "meta",
      "delete",
    ]);
    expect(changeRounds(history)).toEqual([10n, 12n, 15n, 20n, 25n]);

    expect(stateFromBoxes(replay(history, { round: 9n }))).toEqual({});
    expect(stateFromBoxes(replay(history, { round: 10n }))).toEqual({
      count: 5,
      species: "Grizzly",
    });
    expect(stateFromBoxes(replay(history, { round: 12n }))).toEqual({
      count: 6,
      species: "Grizzly",
    });
    expect(stateFromBoxes(replay(history, { round: 15n }))).toEqual({
      count: 6,
      species: "Grizzly",
      profile: { name: "Bo" },
    });
    expect(decodeBoxes(replay(history, { round: 20n }))).toEqual({
      count: 6,
      "profile.name": "Bo",
    });
    expect(replay(history).size).toBe(0);

    expect(replayMeta(history, { round: 20n })).toMatchObject({
      exists: true,
      createdRound: 10n,
      contractName: "bears",
      schemaAppId: 77n,
    });
    expect(replayMeta(history)).toMatchObject({
      exists: false,
      deletedRound: 25n,
    });

    expect(
      diffBoxes(
        replay(history, { round: 15n }),
        replay(history, { round: 20n }),
      ).map((c) => [c.path, c.kind]),
    ).toEqual([["species", "removed"]]);
    expect(
      diffBoxes(
        replay(history, { count: 4 }),
        replay(history, { count: 5 }),
      ).map((c) => [c.path, c.kind]),
    ).toEqual([["count", "changed"]]);
  });

  test("concat appends", () => {
    const history = storeMutationsOf(
      txn(30, call("set", "s", "ab")),
      APP,
    ).concat(storeMutationsOf(txn(31, call("concat", "s", "cd")), APP));
    expect(new TextDecoder().decode(replay(history).get("s"))).toBe("abcd");
  });

  test("inner calls to the store count, other apps' don't", () => {
    const outer = txn(40, call("set", "ignored", "1"), {
      applicationTransaction: {
        applicationId: 999n,
        applicationArgs: call("set", "ignored", "1"),
      },
      innerTxns: [
        {
          sender: "APPADDR",
          applicationTransaction: {
            applicationId: APP,
            applicationArgs: call("set", "k", "1"),
          },
        },
      ],
    });
    const ms = storeMutationsOf(outer, APP);
    expect(ms).toHaveLength(1);
    expect(ms[0]).toMatchObject({
      txId: `${outer.id}/inner/1`,
      sender: "APPADDR",
      seq: 1,
      op: { kind: "set", path: "k" },
    });
  });

  test("detects stores by protocol global or by ABI", () => {
    const spec = JSON.parse(
      readFileSync(
        new URL("../../contracts/artifacts/Crate.arc56.json", import.meta.url),
        "utf8",
      ),
    );
    // The selectors live in the approval program's method router.
    const program = new Uint8Array(
      Object.values(STORE_SELECTORS).flatMap((h) =>
        Array.from(h.match(/../g)!, (x) => parseInt(x, 16)),
      ),
    );
    expect(spec.state.keys.global.protocol).toBeDefined();

    const declared = inspectStoreApp({
      approvalProgram: program,
      globalState: [
        {
          key: btoa("protocol"),
          value: { type: 1, bytes: btoa("storekit/1") },
        },
        {
          key: enc.encode("contract_name"),
          value: { type: 1, bytes: enc.encode("bears") },
        },
        { key: enc.encode("schema_app_id"), value: { type: 2, uint: 5n } },
      ],
    });
    expect(declared).toMatchObject({
      isStore: true,
      via: "protocol",
      protocol: "storekit/1",
      contractName: "bears",
      schemaAppId: 5n,
    });

    expect(inspectStoreApp({ approvalProgram: program })).toMatchObject({
      isStore: true,
      via: "abi",
      protocol: null,
    });
    expect(
      inspectStoreApp({ approvalProgram: new Uint8Array([1, 2, 3]) }),
    ).toMatchObject({ isStore: false, via: null });
  });

  test("reads boxes at a round from a time travel algod", async () => {
    const seen: string[] = [];
    const b = (s: string) => btoa(s);
    const pages: Record<string, unknown> = {
      "": {
        boxes: [{ name: b("o_count"), value: b("6") }],
        "next-token": "n1",
      },
      n1: { boxes: [{ name: b("o_profile.name"), value: b('"Bo"') }] },
    };
    const fetch = (async (url: string) => {
      seen.push(url);
      const next = new URL(url).searchParams.get("next") ?? "";
      return new Response(JSON.stringify(pages[next]), { status: 200 });
    }) as unknown as typeof globalThis.fetch;
    const boxes = await fetchBoxesAtRound(
      { baseUrl: "https://tt.example/tt/fnet-v1/", fetch },
      APP,
      15n,
    );
    expect(stateFromBoxes(boxes)).toEqual({
      count: 6,
      profile: { name: "Bo" },
    });
    expect(seen[0]).toMatch(
      /^https:\/\/tt\.example\/tt\/fnet-v1\/v2\/applications\/1234\/boxes\?round=15&include=values&prefix=b64%3Ab18%3D/,
    );
  });

  test("reads every round's box changes from a time travel algod", async () => {
    const seen: string[] = [];
    const b = (s: string) => btoa(s);
    const pages: Record<string, unknown> = {
      "": {
        round: 50,
        versions: [
          {
            round: 10,
            timestamp: 1,
            boxes: [
              { name: b("o_count"), deleted: false, value: b("1") },
              { name: b("other"), deleted: false, value: b("x") },
            ],
          },
          {
            round: 11,
            timestamp: 2,
            boxes: [{ name: b("other"), deleted: true }],
          },
        ],
        "next-token": "n1",
      },
      n1: {
        round: 50,
        versions: [
          {
            round: 12,
            timestamp: 3,
            boxes: [
              { name: b("o_count"), deleted: false, value: b("2") },
              { name: b("o_tmp"), deleted: false, value: b('"t"') },
            ],
          },
          {
            round: 13,
            timestamp: 4,
            boxes: [{ name: b("o_tmp"), deleted: true }],
          },
        ],
      },
    };
    const fetch = (async (url: string) => {
      seen.push(url);
      const next = new URL(url).searchParams.get("next") ?? "";
      return new Response(JSON.stringify(pages[next]), { status: 200 });
    }) as unknown as typeof globalThis.fetch;
    const pagesSeen: number[] = [];
    const versions = await fetchBoxChanges(
      { baseUrl: "https://tt.example/tt/fnet-v1", fetch },
      APP,
      { minRound: 5n, onPage: (v) => pagesSeen.push(v.length) },
    );
    expect(seen[0]).toMatch(
      /\/v2\/applications\/1234\/boxes\/versions\?include=values&limit=1000&min-round=5$/,
    );
    expect(seen[1]).toMatch(/&next=n1$/);
    expect(pagesSeen).toEqual([1, 3]);
    // Round 11 only touched a box outside the store's prefix.
    expect(versions.map((v) => v.round)).toEqual([10n, 12n, 13n]);
    expect(stateFromBoxes(boxesFromChanges(versions, { round: 10n }))).toEqual({
      count: 1,
    });
    expect(stateFromBoxes(boxesFromChanges(versions, { round: 12n }))).toEqual({
      count: 2,
      tmp: "t",
    });
    expect(stateFromBoxes(boxesFromChanges(versions))).toEqual({ count: 2 });
  });

  test("a node without the route is told apart from a failing one", async () => {
    const fetch = (async () =>
      new Response('{"message":"Not Found"}', {
        status: 404,
      })) as unknown as typeof globalThis.fetch;
    const err = await fetchBoxChanges(
      { baseUrl: "https://tt.example", fetch },
      APP,
    ).catch((e) => e);
    expect(isNotServed(err)).toBe(true);
    expect(isNotServed(Object.assign(new Error("boom"), { status: 502 }))).toBe(
      false,
    );
  });

  test("reads a path's versions newest first, up to a limit", async () => {
    const seen: string[] = [];
    const fetch = (async (url: string) => {
      seen.push(url);
      return new Response(
        JSON.stringify({
          versions: [
            { round: 9, deleted: false, value: btoa("2") },
            { round: 3, deleted: true },
          ],
          "next-token": "more",
        }),
        { status: 200 },
      );
    }) as unknown as typeof globalThis.fetch;
    const versions = await fetchBoxVersions(
      { baseUrl: "https://tt.example", fetch },
      APP,
      "count",
      { order: "desc", maxRound: 9n, limit: 2 },
    );
    expect(seen).toHaveLength(1);
    expect(seen[0]).toContain(
      `name=${encodeURIComponent(`b64:${btoa("o_count")}`)}&include=values&limit=2&max-round=9&order=desc`,
    );
    expect(versions).toEqual([
      {
        round: 9n,
        timestamp: undefined,
        deleted: false,
        value: enc.encode("2"),
      },
      { round: 3n, timestamp: undefined, deleted: true, value: undefined },
    ]);
  });
});

describe("store events", () => {
  const sha = (bytes: Uint8Array) =>
    new Uint8Array(createHash("sha256").update(bytes).digest());
  const selector = (signature: string) =>
    createHash("sha512-256").update(signature).digest().subarray(0, 4);
  const log = (signature: string, ...values: algosdk.ABIValue[]) => {
    const type = algosdk.ABIType.from(signature.slice(signature.indexOf("(")));
    const body = type.encode(values);
    const out = new Uint8Array(4 + body.length);
    out.set(selector(signature));
    out.set(body, 4);
    return out;
  };
  const written = (path: string, length: number, value: Uint8Array) =>
    log(STORE_EVENTS.Written, path, BigInt(length), sha(value));
  const removed = (path: string) => log(STORE_EVENTS.Removed, path);

  test("events match the compiled Crate ARC-56 spec", () => {
    const spec = JSON.parse(
      readFileSync(
        new URL("../../contracts/artifacts/Crate.arc56.json", import.meta.url),
        "utf8",
      ),
    ) as { events: { name: string; args: { type: string }[] }[] };
    const signatures = spec.events.map(
      (event) => `${event.name}(${event.args.map((a) => a.type).join(",")})`,
    );
    expect(signatures.sort()).toEqual(Object.values(STORE_EVENTS).sort());
  });

  test("the prefix of an event is fixed", () => {
    // sha512/256 of the signature, first four bytes (ARC-28).
    const prefix = (signature: string) =>
      createHash("sha512-256").update(signature).digest("hex").slice(0, 8);
    expect(STORE_EVENT_SELECTORS.Written).toBe(prefix(STORE_EVENTS.Written));
    expect(STORE_EVENT_SELECTORS.Removed).toBe(prefix(STORE_EVENTS.Removed));
  });

  test("decodes a log, and ignores what is not an event", () => {
    const value = enc.encode("5");
    expect(decodeStoreEvent(written("count", 1, value))).toEqual({
      name: "Written",
      path: "count",
      length: 1n,
      digest: sha(value),
    });
    expect(decodeStoreEvent(removed("a.b"))).toEqual({
      name: "Removed",
      path: "a.b",
    });
    expect(decodeStoreEvent(new Uint8Array())).toBeNull();
    expect(decodeStoreEvent(enc.encode("some other log"))).toBeNull();
    // The right prefix on a body that is cut short.
    expect(
      decodeStoreEvent(written("count", 1, value).slice(0, 20)),
    ).toBeNull();
  });

  test("a mutation is checked against the events of its call", () => {
    const value = enc.encode("ab");
    const [set] = storeMutationsOf(
      txn(50, call("set", "s", "ab"), { logs: [written("s", 2, value)] }),
      APP,
    );
    expect(set.events).toHaveLength(1);
    expect(verifyMutation(set)).toBe(true);
    // Another value, another path, another length, no event.
    expect(
      verifyMutation(set, [
        decodeStoreEvent(written("s", 2, enc.encode("zz")))!,
      ]),
    ).toBe(false);
    expect(
      verifyMutation(set, [decodeStoreEvent(written("t", 2, value))!]),
    ).toBe(false);
    expect(
      verifyMutation(set, [decodeStoreEvent(written("s", 3, value))!]),
    ).toBe(false);
    expect(verifyMutation(set, [])).toBe(false);

    // A concat logs the length of the whole box and the digest of what it added.
    const [concat] = storeMutationsOf(
      txn(51, call("concat", "s", "cd"), {
        logs: [written("s", 4, enc.encode("cd"))],
      }),
      APP,
    );
    expect(verifyMutation(concat)).toBe(true);
    expect(
      verifyMutation(concat, [
        decodeStoreEvent(written("s", 1, enc.encode("cd")))!,
      ]),
    ).toBe(false);

    // A remove logs only when there was a box.
    const [gone] = storeMutationsOf(
      txn(52, call("remove", "s"), { logs: [removed("s")] }),
      APP,
    );
    expect(verifyMutation(gone)).toBe(true);
    expect(verifyMutation(gone, [])).toBe(true);
    expect(verifyMutation(gone, [decodeStoreEvent(removed("t"))!])).toBe(false);

    // A call that writes no box logs no event.
    const [meta] = storeMutationsOf(
      txn(53, call("set_schema_app_id", 7n), { logs: [] }),
      APP,
    );
    expect(verifyMutation(meta)).toBe(true);
    expect(verifyMutation(meta, [decodeStoreEvent(removed("s"))!])).toBe(false);

    // A source without logs gives no events.
    const [bare] = storeMutationsOf(txn(54, call("set", "s", "ab")), APP);
    expect(bare.events).toBeUndefined();
  });

  test("an inner call carries its own events", () => {
    const value = enc.encode("1");
    const outer = txn(60, undefined, {
      applicationTransaction: { applicationId: 999n },
      logs: [enc.encode("outer log")],
      innerTxns: [
        {
          sender: "APPADDR",
          applicationTransaction: {
            applicationId: APP,
            applicationArgs: call("set", "inner", "1"),
          },
          logs: [written("inner", 1, value)],
        },
      ],
    });
    const [inner] = storeMutationsOf(outer, APP);
    expect(inner.op).toMatchObject({ kind: "set", path: "inner" });
    expect(verifyMutation(inner)).toBe(true);
  });
});

describe("record lists", () => {
  const rec = (...values: number[]) => Uint8Array.from(values);

  test("decodes each list call", () => {
    expect(decodeStoreCall(call("list_create", "l", 2n, "uint16"))).toEqual({
      kind: "list_create",
      path: "l",
      recordSize: 2,
      recordType: "uint16",
    });
    expect(decodeStoreCall(call("list_append", "l", rec(1, 1, 2, 2)))).toEqual({
      kind: "list_append",
      path: "l",
      records: rec(1, 1, 2, 2),
    });
    expect(decodeStoreCall(call("list_set", "l", 1n, rec(9, 9)))).toEqual({
      kind: "list_set",
      path: "l",
      index: 1,
      record: rec(9, 9),
    });
    expect(decodeStoreCall(call("list_delete", "l", 0n))).toEqual({
      kind: "list_delete",
      path: "l",
      index: 0,
    });
    expect(decodeStoreCall(call("list_drop", "l", 6n))).toEqual({
      kind: "list_drop",
      path: "l",
      boxes: 6,
    });
  });

  test("replays a list box by box", () => {
    // Boxes of four bytes: two records of two bytes each.
    const lists: StoreLists = new Map([
      ["l", { recordSize: 2, recordType: "uint16", maxBoxSize: 4, boxes: [] }],
    ]);
    const apply = (op: StoreOp) => applyListOp(lists, op);
    const boxes = () => lists.get("l")!.boxes.map((box) => Array.from(box));

    apply({ kind: "list_append", path: "l", records: rec(1, 1, 2, 2, 3, 3) });
    expect(boxes()).toEqual([
      [1, 1, 2, 2],
      [3, 3],
    ]);
    apply({ kind: "list_delete", path: "l", index: 0 });
    expect(boxes()).toEqual([
      [2, 2],
      [3, 3],
    ]);
    // An append goes to the last box, not to the room in the first.
    apply({ kind: "list_append", path: "l", records: rec(4, 4, 5, 5) });
    expect(boxes()).toEqual([
      [2, 2],
      [3, 3, 4, 4],
      [5, 5],
    ]);
    apply({ kind: "list_set", path: "l", index: 1, record: rec(9, 9) });
    expect(Array.from(listBytes(lists.get("l")!))).toEqual([
      2, 2, 9, 9, 4, 4, 5, 5,
    ]);
    // The only record of a box: the box stays, empty.
    apply({ kind: "list_delete", path: "l", index: 3 });
    expect(boxes()).toEqual([[2, 2], [9, 9, 4, 4], []]);
    apply({ kind: "list_append", path: "l", records: rec(6, 6) });
    expect(boxes()).toEqual([
      [2, 2],
      [9, 9, 4, 4],
      [6, 6],
    ]);
    // A call that the contract refuses changes nothing.
    apply({ kind: "list_delete", path: "l", index: 9 });
    apply({ kind: "list_append", path: "none", records: rec(1, 1) });
    expect(Array.from(listBytes(lists.get("l")!))).toEqual([
      2, 2, 9, 9, 4, 4, 6, 6,
    ]);
    // A drop empties boxes from the last; the list goes with its last record.
    apply({ kind: "list_drop", path: "l", boxes: 2 });
    expect(boxes()).toEqual([[2, 2], [], []]);
    apply({ kind: "list_drop", path: "l", boxes: 2 });
    expect(lists.has("l")).toBe(false);
  });

  test("lists follow the history of the app", () => {
    const history = [
      txn(70, undefined, { createdApplicationIndex: APP }),
      txn(70, call("list_create", "l", 2n, "uint16")),
      txn(71, call("list_append", "l", rec(1, 1, 2, 2))),
      txn(72, call("list_delete", "l", 0n)),
      txn(73, undefined, {
        applicationTransaction: { applicationId: APP, onCompletion: "delete" },
      }),
    ].flatMap((item) => storeMutationsOf(item, APP));
    expect(replayLists(history, { round: 70n }).get("l")!.boxes).toEqual([]);
    expect(
      Array.from(listBytes(replayLists(history, { round: 71n }).get("l")!)),
    ).toEqual([1, 1, 2, 2]);
    expect(
      Array.from(listBytes(replayLists(history, { round: 72n }).get("l")!)),
    ).toEqual([2, 2]);
    expect(replayLists(history).size).toBe(0);
    // The boxes of the fields know nothing of the lists.
    expect(replay(history, { round: 72n }).size).toBe(0);
    // A list call logs no event.
    expect(history.every((m) => verifyMutation(m, []))).toBe(true);
  });
});
