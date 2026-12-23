import { beforeEach, describe, expect, test, vi } from "vitest";
import algosdk, { type Algodv2 } from "algosdk";
import { TransactionComposer } from "@algosdk/transaction-composer";
import * as stateUtils from "@store-kit/objects";
import { CrateClient } from "@store-kit/contracts/crate";
import { Store } from "./Store.js";
import { ChainAdapter } from "./adapters/ChainAdapter.js";
import { watchChain } from "./adapters/watch.js";
import { CompiledSchema, layoutHashHex } from "@store-kit/objects/schema";
import type { RemoteAdapter, WalletSource } from "./types.js";

type Bears = Record<string, any>;

/** An Algod client that answers what a save reads and sends nothing. */
function makeAlgod(): Algodv2 {
  return {
    accountInformation: () => ({ do: async () => ({ amount: 0n }) }),
    status: () => ({ do: async () => ({ lastRound: 100n }) }),
    statusAfterBlock: () => ({ do: () => new Promise(() => {}) }),
    block: () => ({ do: async () => ({ block: { payset: [] } }) }),
  } as unknown as Algodv2;
}

function makeDeployer() {
  const account = algosdk.generateAccount();
  return {
    address: account.addr,
    txnSigner: algosdk.makeBasicAccountTransactionSigner(account),
  };
}

/** The client of an application that exists already. */
function makeClient(appId: bigint) {
  return new CrateClient({ appId, algod: makeAlgod() });
}

/**
 * Replaces everything that would reach the network. `find` is the search of
 * init, `create` is the application create, and `groups` holds the calls of
 * each transaction group that the store sends, by name.
 */
function mockChain(found: CrateClient | null = null) {
  const groups: string[][] = [];
  const pending = new WeakMap<object, string[]>();
  const calls = (composer: object) => {
    if (!pending.has(composer)) pending.set(composer, []);
    return pending.get(composer)!;
  };

  const create = vi
    .spyOn(CrateClient, "bareCreate")
    .mockImplementation(
      async () => ({ appId: 7n }) as Awaited<ReturnType<typeof create>>,
    );
  const find = vi
    .spyOn(Store.prototype, "findExistingClient")
    .mockImplementation(async () => found);
  // The global state of an application that init finds.
  vi.spyOn(
    Store.prototype as unknown as { _ensureContract(): Promise<void> },
    "_ensureContract",
  ).mockResolvedValue();
  vi.spyOn(TransactionComposer.prototype, "addPayment").mockImplementation(
    function (this: TransactionComposer) {
      calls(this).push("pay");
      return this;
    },
  );
  vi.spyOn(TransactionComposer.prototype, "addMethodCall").mockImplementation(
    function (this: TransactionComposer, params) {
      const { method, methodArgs } = params as unknown as {
        method: { name: string };
        methodArgs?: unknown[];
      };
      const first = methodArgs?.[0];
      const path = method.name.startsWith("set_contract")
        ? new TextDecoder().decode(first as Uint8Array)
        : first instanceof Uint8Array
          ? Array.from(first, (b) => b.toString(16).padStart(2, "0")).join("")
          : String(first);
      calls(this).push(`${method.name} ${path}`);
      return this as never;
    },
  );
  vi.spyOn(TransactionComposer.prototype, "addAppDelete").mockImplementation(
    function (this: TransactionComposer) {
      calls(this).push("delete");
      return this;
    },
  );
  const execute = vi
    .spyOn(TransactionComposer.prototype, "execute")
    .mockImplementation(async function (this: TransactionComposer) {
      groups.push(calls(this));
      return { txIDs: [`TX${groups.length}`] } as Awaited<
        ReturnType<typeof execute>
      >;
    });
  return { create, find, execute, groups };
}

function connect(
  state: Bears,
  options: ConstructorParameters<typeof Store>[1],
) {
  const store = new Store<Bears>(state, options);
  store.setAlgod(makeAlgod()).setAccount(makeDeployer(), false);
  return store;
}

describe("Store deployment lifecycle", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  test("init binds to an existing application and sends nothing", async () => {
    const chain = mockChain(makeClient(123n));
    vi.spyOn(stateUtils, "fromBoxesRaw").mockResolvedValue({ count: 9 });
    const store = new Store<Bears>({ count: 1 }, { name: "bears" });
    store.setAlgod(makeAlgod());
    store.appId = 123n;

    await store.init();

    expect(chain.find).toHaveBeenCalledWith("bears");
    expect(store.appId).toBe(123n);
    expect(store.client).not.toBeNull();
    expect(store.status).toBe("ready");
    expect(store.state).toEqual({ count: 9 });
    expect(store.dirty).toBe(false);
    expect(store.meta.state).toMatchObject({ appId: 123n, status: "ready" });
    expect(chain.create).not.toHaveBeenCalled();
    expect(chain.execute).not.toHaveBeenCalled();

    // A bound store does not look again.
    await store.init();
    expect(chain.find).toHaveBeenCalledOnce();
  });

  test("init without an application sends nothing and leaves appId null", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    const statuses: string[] = [];
    store.meta.subscribe((meta) => statuses.push(meta.status));

    await store.init();

    expect(store.appId).toBeNull();
    expect(store.client).toBeNull();
    expect(store.status).toBe("ready");
    expect(store.meta.state).toMatchObject({ appId: null, status: "ready" });
    expect(statuses).toContain("loading");
    // The store is usable locally and its state is kept. Nothing of it is
    // on chain, so all of it is unsaved.
    expect(store.state).toEqual({ count: 1 });
    expect(store.dirty).toBe(true);
    expect(store.meta.state.dirty).toBe(true);
    expect(store.deltas.size).toBe(0);
    expect(chain.create).not.toHaveBeenCalled();
    expect(chain.execute).not.toHaveBeenCalled();
    expect(await store.balance()).toBe(0n);
    await store.sync();
    expect(store.state).toEqual({ count: 1 });
  });

  test("init requires a name and keeps the one it looked for", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, {});
    await expect(store.init()).rejects.toThrow(TypeError);
    await expect(store.init("")).rejects.toThrow(
      "A non-empty Store name is required",
    );
    expect(store.status).toBe("unknown");

    await store.init("bears");
    expect(store.contractName).toBe("bears");
    expect(store.schemaDirty).toBe(false);
    await store.save();
    expect(chain.groups).toEqual([
      ["pay", "set_contract_name bears", "set_foreign_reads true", "set count"],
    ]);
  });

  test("a store with a schema pins its layout hash; the foreign reads flag is optional", async () => {
    const chain = mockChain();
    const schema = {
      type: "object" as const,
      properties: {
        count: { type: "integer" as const, format: "uint64" as const },
      },
    };
    const store = connect({ count: 1 }, { schema, foreignReads: false });
    await store.init("bears");
    await store.save();
    // The hash is that of the dereferenced, sorted layout of the schema.
    expect(chain.groups).toEqual([
      [
        "pay",
        "set_contract_name bears",
        "set_contract_type schema-object",
        `set_schema_hash ${layoutHashHex(schema)}`,
        `set_schema ${layoutHashHex(schema)}`,
        "set_bytes count",
      ],
    ]);
    expect(store.schemaHash).toEqual(store.schema!.layoutHash);
    expect(store.foreignReads).toBe(false);
    expect(store.schemaDirty).toBe(false);

    // Turning the flag on later is one more descriptor call.
    store.setForeignReads(true);
    expect(store.schemaDirty).toBe(true);
    await store.save();
    expect(chain.groups[1]).toEqual(["set_foreign_reads true"]);
  });

  test("a save that publishes a schema document is funded for the moment of the publish", async () => {
    const chain = mockChain();
    const pay = vi.mocked(TransactionComposer.prototype.addPayment);
    const count = { type: "integer" as const, format: "uint64" as const };
    const schema = { type: "object" as const, properties: { count } };
    // Another layout, so another document: a second box beside the first.
    const wider = {
      type: "object" as const,
      properties: { count, seen: count },
    };
    // The app account as the chain has it: it holds its minimum.
    let held = 0n;
    const store = new Store<Bears>(
      { count: 1, memo: "a field that the next save removes" },
      { schema, foreignReads: false },
    );
    store
      .setAlgod({
        ...makeAlgod(),
        accountInformation: () => ({
          do: async () => ({ amount: held, minBalance: held }),
        }),
      } as unknown as Algodv2)
      .setAccount(makeDeployer(), false);
    await store.init("bears");
    await store.save();
    held = store.toMBR();

    // The document is published first, while the box of `memo` is still
    // there: the account needs what it holds and the deposit of the document,
    // which is more than the save leaves behind.
    store.setSchema(wider);
    store.setState(({ memo: _gone, ...rest }) => rest);
    await store.save();
    const document = new CompiledSchema(wider);
    const deposit =
      stateUtils.PER_BOX +
      stateUtils.PER_UNIT *
        BigInt(
          stateUtils.schemaBoxName(document.layoutHash).length +
            document.bytes.length,
        );
    expect(pay.mock.calls.at(-1)![0].amount).toBe(deposit);
    // The last call takes back what the removed box had locked.
    const last = chain.groups.at(-1)!;
    expect(last[0]).toBe("pay");
    expect(last).toContain("remove memo");
    expect(last.at(-1)).toMatch(/^reclaim /);
    expect(store.toMBR()).toBeLessThan(held + deposit);
  });

  test("a schema document state creates a schema-only Crate automatically", async () => {
    const chain = mockChain();
    const document = {
      type: "object" as const,
      properties: {
        location: { type: "string" as const },
      },
    };
    const store = connect(document, { name: "location-schema" });
    await store.init("location-schema");
    await store.save();

    expect(store.contractType).toBe("schema");
    expect(chain.groups).toEqual([
      [
        "pay",
        "set_contract_name location-schema",
        "set_contract_type schema",
        `set_schema_hash ${layoutHashHex(document)}`,
        "set_foreign_reads true",
        `set_schema ${layoutHashHex(document)}`,
      ],
    ]);
    expect(store.dirty).toBe(false);
  });

  test("large schema documents are chunked across bounded transaction groups", async () => {
    const chain = mockChain();
    const document = {
      type: "object" as const,
      description: "x".repeat(30_000),
      properties: { location: { type: "string" as const } },
    };
    const store = connect(document, { name: "large-schema" });
    await store.init("large-schema");
    await store.save();

    expect(chain.groups.length).toBeGreaterThan(1);
    expect(chain.groups.every((group) => group.length <= 16)).toBe(true);
    const calls = chain.groups.flat();
    expect(calls.filter((call) => call.startsWith("set_schema "))).toHaveLength(
      1,
    );
    expect(
      calls.filter((call) => call.startsWith("append_schema ")).length,
    ).toBeGreaterThan(0);
    // The Crate stores a document only when it has a name: the name goes
    // out once, before the first chunk.
    const first = chain.groups[0];
    const named = first.indexOf("set_contract_name large-schema");
    expect(named).toBeGreaterThanOrEqual(0);
    expect(named).toBeLessThan(
      first.findIndex((call) => call.startsWith("set_schema ")),
    );
    expect(
      calls.filter((call) => call.startsWith("set_contract_name ")),
    ).toHaveLength(1);
    expect(store.dirty).toBe(false);
  });

  test("schema-document-shaped initial state is validated immediately", () => {
    expect(
      () =>
        new Store({
          type: "object",
          properties: { count: { type: "integer" } },
        }),
    ).toThrow("integer requires format");
  });

  test("setting foreign reads off before deploy does not send a redundant call", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { foreignReads: false });
    store.setForeignReads(false);
    await store.init("bears");
    await store.save();

    expect(chain.groups).toEqual([
      ["pay", "set_contract_name bears", "set count"],
    ]);
  });

  test("the first save creates the application, then writes; the second only writes", async () => {
    const chain = mockChain();
    const store = connect(
      { count: 1, type: "Grizzly" },
      {
        name: "bears",
        schemaAppId: 5n,
        schema: {
          type: "object",
          properties: {
            count: { type: "integer", format: "uint64" },
          },
        },
      },
    );
    await store.init();

    const appIds: Array<bigint | null> = [];
    store.meta.subscribe((meta) => appIds.push(meta.appId));
    await store.save();

    expect(chain.create).toHaveBeenCalledOnce();
    const params = chain.create.mock.calls[0][0];
    expect(params.templateVariables).toEqual({ DELETABLE: 1n });
    expect(new TextDecoder().decode(params.note as Uint8Array)).toMatch(
      /^storekit\/1:[0-9a-f]{16}$/,
    );
    // One group: the funding, the descriptor with the name first, and the
    // whole state.
    expect(chain.groups).toEqual([
      [
        "pay",
        "set_contract_name bears",
        "set_schema_app_id 5",
        `set_schema_hash ${layoutHashHex({
          type: "object",
          properties: { count: { type: "integer", format: "uint64" } },
        })}`,
        "set_foreign_reads true",
        "set_bytes count",
        "set type",
      ],
    ]);
    expect(store.appId).toBe(7n);
    expect(store.client?.appId).toBe(7n);
    expect(store.status).toBe("ready");
    expect(store.dirty).toBe(false);
    expect(store.lastSubmittedTxIds.has("TX1")).toBe(true);
    expect(appIds).toContain(7n);
    expect(store.meta.state).toMatchObject({ appId: 7n, status: "ready" });

    store.setState((bear) => ({ ...bear, count: 2 }));
    await store.save();
    await store.save();

    expect(chain.create).toHaveBeenCalledOnce();
    expect(chain.groups).toHaveLength(2);
    expect(chain.groups[1]).toEqual(["pay", "set_bytes count"]);
  });

  test("the first save writes the state as it is then, not what was removed", async () => {
    const chain = mockChain();
    const store = connect({ count: 1, type: "Grizzly" }, { name: "bears" });
    await store.init();

    store.setState(() => ({ count: 2, den: { cubs: 3 } }));
    expect(store.dirty).toBe(true);
    await store.save();

    expect(chain.groups).toEqual([
      [
        "pay",
        "set_contract_name bears",
        "set_foreign_reads true",
        "set count",
        "set den.cubs",
      ],
    ]);
    expect(store.state).toEqual({ count: 2, den: { cubs: 3 } });
    expect(store.dirty).toBe(false);
  });

  test("a save with nothing to write creates nothing", async () => {
    const chain = mockChain();
    const store = connect({}, { name: "bears" });
    await store.init();
    expect(store.dirty).toBe(false);

    await store.save();
    expect(chain.create).not.toHaveBeenCalled();
    expect(chain.execute).not.toHaveBeenCalled();
    expect(store.appId).toBeNull();
    expect(store.status).toBe("ready");
    expect(store.lastError).toBeNull();

    // A key that was added and removed again never reached the chain.
    store.setState(() => ({ count: 1 }));
    expect(store.dirty).toBe(true);
    store.setState(() => ({}));
    expect(store.dirty).toBe(false);
    await store.save();
    expect(chain.create).not.toHaveBeenCalled();
    expect(store.dirty).toBe(false);

    // A pending name is something to write.
    store.setName("polar-bears");
    await store.save();
    expect(chain.create).toHaveBeenCalledOnce();
    expect(chain.groups).toEqual([
      ["set_contract_name polar-bears", "set_foreign_reads true"],
    ]);
    expect(store.appId).toBe(7n);
    expect(store.contractName).toBe("polar-bears");
  });

  test("a save before init is refused", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    await expect(store.save()).rejects.toThrow(
      "Ensure init has been run before saving",
    );
    expect(chain.create).not.toHaveBeenCalled();
  });

  test("a failed create leaves the store not deployed; a retry creates once", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    await store.init();

    chain.create.mockRejectedValueOnce(new Error("overspend"));
    await expect(store.save()).rejects.toThrow("overspend");
    expect(store.status).toBe("error");
    expect(store.lastError?.message).toBe("overspend");
    expect(store.appId).toBeNull();

    store.clearError();
    expect(store.status).toBe("ready");
    await store.save();
    expect(chain.create).toHaveBeenCalledTimes(2);
    expect(store.appId).toBe(7n);
    expect(store.status).toBe("ready");
  });

  test("a failed write after the create keeps the application; a retry only writes", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    await store.init();

    chain.execute.mockRejectedValueOnce(new Error("rejected"));
    await expect(store.save()).rejects.toThrow("rejected");
    expect(store.status).toBe("error");
    expect(store.appId).toBe(7n);
    expect(store.dirty).toBe(true);

    await store.save();
    expect(chain.create).toHaveBeenCalledOnce();
    expect(chain.groups).toEqual([
      ["pay", "set_contract_name bears", "set_foreign_reads true", "set count"],
    ]);
    expect(store.status).toBe("ready");
    expect(store.dirty).toBe(false);
  });

  test("saves that run at once share one create", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    await store.init();

    await Promise.all([store.save(), store.save()]);
    expect(chain.create).toHaveBeenCalledOnce();
    expect(store.appId).toBe(7n);
    expect(store.status).toBe("ready");
  });

  test("a store with sync saves, and deploys, on its first change", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears", sync: true });
    await store.init();
    expect(chain.create).not.toHaveBeenCalled();

    store.setState((bear) => ({ ...bear, count: 2 }));
    await vi.waitFor(() => expect(store.dirty).toBe(false));
    expect(chain.create).toHaveBeenCalledOnce();
    expect(chain.groups).toEqual([
      ["pay", "set_contract_name bears", "set_foreign_reads true", "set count"],
    ]);
  });

  test("destroy on a store that was never deployed sends nothing", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears", sync: true });
    await store.init();
    store.setName("polar-bears");

    await store.destroy({ count: 5 });

    expect(chain.execute).not.toHaveBeenCalled();
    expect(chain.create).not.toHaveBeenCalled();
    expect(store.appId).toBeNull();
    expect(store.status).toBe("ready");
    expect(store.state).toEqual({ count: 5 });
    expect(store.deltas.size).toBe(0);
    expect(store.dirty).toBe(true);

    // The store is still initialized: the next save deploys it.
    await store.save();
    expect(chain.create).toHaveBeenCalledOnce();
    expect(chain.groups).toEqual([
      [
        "pay",
        "set_contract_name polar-bears",
        "set_foreign_reads true",
        "set count",
      ],
    ]);
  });

  test("destroy on a store that was never initialized leaves it unknown", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    await store.destroy({ count: 5 });
    expect(store.status).toBe("unknown");
    expect(store.state).toEqual({ count: 5 });
    expect(store.dirty).toBe(false);
    await expect(store.save()).rejects.toThrow(
      "Ensure init has been run before saving",
    );
    expect(chain.execute).not.toHaveBeenCalled();
  });

  test("destroy deletes the application; the next save creates a new one", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    (
      store.getAlgod() as unknown as Record<string, unknown>
    ).getApplicationBoxes = () => ({
      limit: () => ({ do: async () => ({ boxes: [], round: 1n }) }),
    });
    await store.init();
    await store.save();
    chain.groups.length = 0;

    expect(store.meta.state.appId).toBe(7n);

    await store.destroy(store.state);
    expect(chain.groups).toEqual([["delete"]]);
    expect(store.appId).toBeNull();
    expect(store.client).toBeNull();
    expect(store.status).toBe("ready");
    // The state is the one it was, so nothing but the application changed:
    // a user interface that follows `meta` must learn that it is gone.
    expect(store.meta.state.appId).toBeNull();
    expect(store.meta.state.client).toBeNull();
    // Nothing is on chain any more.
    expect(store.dirty).toBe(true);
    expect(store.deltas.size).toBe(0);

    chain.create.mockResolvedValueOnce({ appId: 8n } as never);
    await store.save();
    expect(chain.create).toHaveBeenCalledTimes(2);
    expect(store.appId).toBe(8n);
    expect(chain.groups[1]).toEqual([
      "pay",
      "set_contract_name bears",
      "set_foreign_reads true",
      "set count",
    ]);
  });

  test("a store that forgets its application without deleting it needs init again", async () => {
    const chain = mockChain(makeClient(123n));
    vi.spyOn(stateUtils, "fromBoxesRaw").mockResolvedValue({ count: 9 });
    const store = connect({ count: 1 }, { name: "bears" });
    await store.init();
    expect(store.appId).toBe(123n);

    // Without an account the application stays on chain.
    store.setAccount(null, false);
    await store.destroy({ count: 1 });
    expect(chain.execute).not.toHaveBeenCalled();
    expect(store.status).toBe("unknown");
    store.setAccount(makeDeployer(), false);
    await expect(store.save()).rejects.toThrow(
      "Ensure init has been run before saving",
    );
    expect(chain.create).not.toHaveBeenCalled();
  });

  test("init on a store that is not deployed looks again and binds", async () => {
    const chain = mockChain();
    const store = connect({ count: 1, type: "Grizzly" }, { name: "bears" });
    await store.init();
    store.setState((bear) => ({ ...bear, count: 2 }));

    // Nothing yet: the store stays as it is, with its pending change.
    await store.init();
    expect(chain.find).toHaveBeenCalledTimes(2);
    expect(store.appId).toBeNull();
    expect(store.status).toBe("ready");
    expect(store.state).toEqual({ count: 2, type: "Grizzly" });

    // Another device has deployed the store meanwhile.
    chain.find.mockResolvedValueOnce(makeClient(123n));
    vi.spyOn(stateUtils, "fromBoxesRaw").mockResolvedValue({
      count: 9,
      type: "Polar",
    });
    await store.init();

    expect(store.appId).toBe(123n);
    // The pending change is kept, the rest is what the chain has.
    expect(store.state).toEqual({ count: 2, type: "Polar" });
    await store.save();
    expect(chain.create).not.toHaveBeenCalled();
    expect(chain.groups).toEqual([["pay", "set count"]]);
  });

  test("a failed second look leaves the store ready and not deployed", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    await store.init();

    chain.find.mockRejectedValueOnce(new Error("offline"));
    await expect(store.init()).rejects.toThrow("offline");
    expect(store.status).toBe("ready");
    expect(store.appId).toBeNull();
  });

  test("a new account is looked for again before a save may create", async () => {
    const chain = mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    await store.init();
    expect(store.status).toBe("ready");

    store.setAccount(makeDeployer(), false);
    expect(store.status).toBe("unknown");
    await expect(store.save()).rejects.toThrow(
      "Ensure init has been run before saving",
    );
    expect(chain.create).not.toHaveBeenCalled();
  });
});

describe("Store deployment lifecycle with a wallet", () => {
  class FakeWallet implements WalletSource {
    activeAddress: string | null = null;
    activeNetwork = "localnet";
    algodClient = makeAlgod();
    transactionSigner: algosdk.TransactionSigner = async () => [];
    listeners = new Set<() => void>();
    subscribe(callback: () => void) {
      this.listeners.add(callback);
      return () => {
        this.listeners.delete(callback);
      };
    }
    change(fields: Partial<FakeWallet> = {}) {
      Object.assign(this, fields);
      for (const listener of this.listeners) listener();
    }
  }
  const address = () => algosdk.generateAccount().addr.toString();
  const settled = (store: Store<Bears>) =>
    vi.waitFor(() => expect(store.status).toBe("ready"));

  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  test("a connect looks once for the application and deploys nothing", async () => {
    const chain = mockChain();
    const wallet = new FakeWallet();
    const store = new Store<Bears>({ count: 1 }, { name: "bears" });
    store.setManager(wallet);

    wallet.change({ activeAddress: address() });
    await settled(store);
    expect(store.appId).toBeNull();
    expect(chain.find).toHaveBeenCalledOnce();

    // Other changes of the wallet do not start the search again, and a
    // save in flight is not disturbed by them.
    wallet.change();
    wallet.change();
    expect(chain.find).toHaveBeenCalledOnce();
    expect(chain.create).not.toHaveBeenCalled();

    await store.save();
    expect(chain.create).toHaveBeenCalledOnce();
    expect(store.appId).toBe(7n);
  });

  test("a new address and a new network look again", async () => {
    const chain = mockChain();
    const wallet = new FakeWallet();
    wallet.activeAddress = address();
    const store = new Store<Bears>({ count: 1 }, { name: "bears" });
    store.setManager(wallet);
    await store.init();
    expect(chain.find).toHaveBeenCalledOnce();

    wallet.change({ activeAddress: address() });
    expect(store.status).not.toBe("ready");
    await settled(store);
    expect(chain.find).toHaveBeenCalledTimes(2);

    wallet.change({ activeNetwork: "testnet", algodClient: makeAlgod() });
    expect(store.status).not.toBe("ready");
    await settled(store);
    expect(chain.find).toHaveBeenCalledTimes(3);

    wallet.change({ activeAddress: null });
    expect(store.status).toBe("unknown");
    await expect(store.save()).rejects.toThrow(TypeError);
    expect(chain.create).not.toHaveBeenCalled();
  });

  test("an answer for the account before is not taken for the new one", async () => {
    const chain = mockChain();
    const wallet = new FakeWallet();
    wallet.activeAddress = address();
    const store = new Store<Bears>({ count: 1 }, { name: "bears" });
    store.setManager(wallet);

    // The first account has an application, the second has none. The
    // wallet changes the account while the node answers for the first.
    let answer!: (client: CrateClient | null) => void;
    chain.find.mockImplementationOnce(
      () => new Promise<CrateClient | null>((resolve) => (answer = resolve)),
    );
    const init = store.init();
    wallet.change({ activeAddress: address() });
    answer(makeClient(123n));
    await init;

    expect(chain.find).toHaveBeenCalledTimes(2);
    expect(store.appId).toBeNull();
    expect(store.status).toBe("ready");
  });

  test("the chain is watched once the store is deployed", async () => {
    mockChain();
    const store = connect({ count: 1 }, { name: "bears" });
    const started: string[] = [];
    const adapter: RemoteAdapter = {
      name: "test",
      start: () => void started.push("start"),
      stop: () => {},
    };
    const chainAdapter = new ChainAdapter();
    const active = () =>
      (chainAdapter as unknown as { active: boolean }).active;
    store.addAdapter(adapter);
    const stop = watchChain(store);

    await store.init();
    // Not deployed: nothing to watch, also for an adapter that is added now.
    store.addAdapter(chainAdapter);
    expect(started).toEqual([]);
    expect(active()).toBe(false);
    expect(store.adapters.map(({ name }) => name)).toEqual(["test", "chain"]);

    await store.save();
    expect(started).toEqual(["start"]);
    expect(active()).toBe(true);
    // The adapter of `watchChain` joins the two that were added by hand.
    expect(store.adapters.map(({ name }) => name)).toEqual([
      "test",
      "chain",
      "chain",
    ]);

    stop();
    await store.dispose();
    expect(active()).toBe(false);
  });
});
