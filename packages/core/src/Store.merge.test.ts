import { expect, test, describe, vi, beforeEach } from "vitest";
import { Store } from "./Store";
import type { Algodv2 } from "algosdk";
import * as stateUtils from "@store-kit/objects";
import { PREFIX } from "@store-kit/objects";

function makeAlgod(): Algodv2 {
  return {
    getApplicationBoxes: vi.fn<Algodv2["getApplicationBoxes"]>(),
    getApplicationBoxByName: vi.fn<Algodv2["getApplicationBoxByName"]>(),
  } as unknown as Algodv2;
}

function makeClient(appId: bigint = 123n) {
  return {
    appId,
    appAddress: "address",
    exportSourceMap: vi.fn<() => void>(),
  } as any;
}

describe("Store Merging", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test("init() prefers pending local deltas; otherwise takes remote as source of truth", async () => {
    const store = new Store({ a: 1, b: 2 });

    // Simulate a pending local change to 'a' (unsaved). 'b' has no local delta.
    store.setState((s: any) => ({ ...s, a: 10 }));
    expect((store as any).deltas.has(`${PREFIX}a`)).toBe(true);

    const remoteData: Record<string, any> = { a: 5, b: 20 };
    vi.spyOn(stateUtils, "fromBoxesRaw").mockResolvedValue(remoteData);

    store.setAlgod(makeAlgod());
    (store as any).appId = 123n;
    vi.spyOn(store as any, "findExistingClient").mockResolvedValue(
      makeClient(),
    );

    await store.init("some-name");

    // 'a' kept (local delta wins) and gains a conflict because baseline (none)
    // differs from remote `5`; 'b' takes remote.
    expect(store.state).toEqual({ a: 10, b: 20 });
    expect((store as any).deltas.has(`${PREFIX}a`)).toBe(true);
  });

  test("sync(): dirty path local-wins, clean path remote-wins", async () => {
    const store = new Store({ a: 1, b: 2 });
    store.setAlgod(makeAlgod());
    (store as any).client = makeClient();
    (store as any).appId = 123n;
    store.status = "ready";

    store.setState((s: any) => ({ ...s, a: 10 }));
    vi.spyOn(stateUtils, "fromBoxesRaw").mockResolvedValue({ a: 99, b: 77 });

    await store.sync();

    expect((store.state as any).a).toBe(10);
    expect((store.state as any).b).toBe(77);
  });

  test("sync(): remote deletion prunes clean path; ignored on dirty path", async () => {
    const store = new Store({ a: 1, b: 2 });
    store.setAlgod(makeAlgod());
    (store as any).client = makeClient();
    (store as any).appId = 123n;
    store.status = "ready";

    // Dirty 'a', clean 'b'.
    store.setState((s: any) => ({ ...s, a: 10 }));

    // Remote contains neither.
    vi.spyOn(stateUtils, "fromBoxesRaw").mockResolvedValue({});

    await store.sync();

    // Clean 'b' pruned, dirty 'a' preserved.
    expect((store.state as any).b).toBeUndefined();
    expect((store.state as any).a).toBe(10);
  });

  test("dirty flips false only after save() success, and deltasVersion bumps", async () => {
    const store = new Store({ a: 1 });
    store.setAlgod(makeAlgod());
    (store as any).deployer = {
      address: { toString: () => "X" },
      txnSigner: () => undefined,
    };
    (store as any).client = makeClient();
    (store as any).appId = 123n;
    store.status = "ready";

    store.setState((s: any) => ({ ...s, a: 9 }));
    expect(store.dirty).toBe(true);
    const versionBefore = store.deltasVersion;

    // Stub out the heavy on-chain machinery; _doSave processes deltas and
    // clears them only after groups confirm.
    vi.spyOn(store as any, "_doSave").mockImplementation(async () => {
      (store as any).clearDeltas();
    });

    await store.save();

    expect(store.dirty).toBe(false);
    expect(store.deltasVersion).toBeGreaterThan(versionBefore);
  });

  test("save() failure sets status='error', preserves deltas, populates lastError", async () => {
    const store = new Store({ a: 1 });
    store.setAlgod(makeAlgod());
    (store as any).deployer = {
      address: { toString: () => "X" },
      txnSigner: () => undefined,
    };
    (store as any).client = makeClient();
    (store as any).appId = 123n;
    store.status = "ready";

    store.setState((s: any) => ({ ...s, a: 9 }));
    expect(store.dirty).toBe(true);

    const boom = new Error("insufficient funds");
    vi.spyOn(store as any, "_doSave").mockRejectedValue(boom);

    await expect(store.save()).rejects.toThrow("insufficient funds");

    expect(store.status).toBe("error");
    expect(store.lastError).toBe(boom);
    expect(store.dirty).toBe(true);
  });

  test("applyRemote records a manual conflict on divergent baseline", async () => {
    const store = new Store({ a: 1 });

    // Seed baseline as if a prior sync observed a=1
    (store as any).remoteBaseline.set("a", { v: 1, t: Date.now() - 1000 });

    // Local edit ⇒ delta for 'a'
    store.setState((s: any) => ({ ...s, a: 10 }));
    expect(store.dirty).toBe(true);

    // Remote diverged from baseline (was 1, now 99): manual strategy default
    store.applyRemote({ a: 99 }, { source: "test" });

    expect(store.conflicts.has("a")).toBe(true);
    const c = store.conflicts.get("a")!;
    expect(c.localValue).toBe(10);
    expect(c.remoteValue).toBe(99);
    expect((store.state as any).a).toBe(10); // local retained while manual
  });

  test("resolveConflict('remote') discards delta and applies remote", () => {
    const store = new Store({ a: 1 });
    (store as any).remoteBaseline.set("a", { v: 1, t: 0 });
    store.setState((s: any) => ({ ...s, a: 10 }));
    store.applyRemote({ a: 99 });
    expect(store.conflicts.has("a")).toBe(true);

    store.resolveConflict("a", "remote");

    expect(store.conflicts.has("a")).toBe(false);
    expect(store.dirty).toBe(false);
    expect((store.state as any).a).toBe(99);
  });

  test("remote-wins strategy auto-drops delta and applies remote", () => {
    const store = new Store(
      { a: 1 },
      { conflictStrategy: { a: "remote-wins" } },
    );
    (store as any).remoteBaseline.set("a", { v: 1, t: 0 });
    store.setState((s: any) => ({ ...s, a: 10 }));

    store.applyRemote({ a: 99 });

    expect(store.conflicts.has("a")).toBe(false);
    expect(store.dirty).toBe(false);
    expect((store.state as any).a).toBe(99);
  });

  test("applyRemote preserves the state and meta references for a no-op", () => {
    const store = new Store({ a: 1 });
    const state = store.state;
    const meta = store.meta.state;
    const onState = vi.fn<(state: any) => void>();
    const onMeta = vi.fn<(meta: any) => void>();
    const stateSubscription = store.subscribe(onState);
    const metaSubscription = store.meta.subscribe(onMeta);

    store.applyRemote({ a: 1 }, { source: "chain" });

    expect(store.state).toBe(state);
    expect(store.meta.state).toBe(meta);
    expect(onState).not.toHaveBeenCalled();
    expect(onMeta).not.toHaveBeenCalled();
    stateSubscription.unsubscribe();
    metaSubscription.unsubscribe();
  });

  test("applyRemote clears a pending delta already present remotely", () => {
    const store = new Store({ a: 1 });
    (store as any).remoteBaseline.set("a", { v: 1, t: 0 });
    store.setState((state) => ({ ...state, a: 2 }));
    const state = store.state;
    const deltasVersion = store.meta.state.deltasVersion;
    const onState = vi.fn<(state: any) => void>();
    const onMeta = vi.fn<(meta: any) => void>();
    const stateSubscription = store.subscribe(onState);
    const metaSubscription = store.meta.subscribe(onMeta);

    store.applyRemote({ a: 2 }, { source: "chain" });

    expect(store.state).toBe(state);
    expect(store.deltas.has(`${PREFIX}a`)).toBe(false);
    expect(store.conflicts.has("a")).toBe(false);
    expect(store.meta.state.dirty).toBe(false);
    expect(store.meta.state.deltasVersion).toBeGreaterThan(deltasVersion);
    expect(onState).not.toHaveBeenCalled();
    expect(onMeta).toHaveBeenCalledOnce();
    stateSubscription.unsubscribe();
    metaSubscription.unsubscribe();
  });

  test("applyRemote reuses unchanged nested state references", () => {
    const store = new Store({ left: { value: 1 }, right: { value: 2 } });
    const left = store.state.left;

    store.applyRemote(
      { "left.value": 1, "right.value": 3 },
      { source: "chain" },
    );

    expect(store.state.left).toBe(left);
    expect(store.state.right).not.toBeUndefined();
    expect(store.state.right.value).toBe(3);
  });

  test("self-submitted transaction IDs expire by round, not wall-clock time", () => {
    const store = new Store({ a: 1 });
    store.lastSubmittedTxIds.set("recent", 12);
    (store as any)._activeSaves = 1;

    store.noteRound(100_000);
    expect(store.lastSubmittedTxIds.has("recent")).toBe(true);

    (store as any)._activeSaves = 0;
    store.noteRound(100_000);
    expect(store.lastSubmittedTxIds.has("recent")).toBe(false);
  });
});
