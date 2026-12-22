import { describe, expect, test, vi } from "vitest";
import algosdk from "algosdk";
import { Store } from "./Store.js";
import type { WalletManager } from "@txnlab/use-wallet";
import type { WalletSource } from "./types.js";
import { WALLET_MANAGER_EXISTS, WALLET_MANAGER_REQUIRED } from "./errors.js";

type Bears = { count: number };

// The type check fails here when a release of use-wallet stops fitting.
export type UseWalletFits = WalletManager extends WalletSource ? true : never;
export const useWalletFits: UseWalletFits = true;

/** A wallet with the shape of the `WalletManager` of `@txnlab/use-wallet`. */
class FakeWallet implements WalletSource {
  activeAddress: string | null = null;
  activeNetwork = "localnet";
  algodClient = new algosdk.Algodv2("", "http://localhost", 4001);
  transactionSigner: algosdk.TransactionSigner = async () => [];
  emptyTransactionSigner?: algosdk.TransactionSigner;
  listeners = new Set<() => void>();

  subscribe(callback: () => void) {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  change(fields: Partial<FakeWallet>) {
    Object.assign(this, fields);
    for (const listener of this.listeners) listener();
  }
}

const address = () => algosdk.generateAccount().addr.toString();
const deployer = (store: Store<Bears>) =>
  (
    store as unknown as { deployer: { address: algosdk.Address } | null }
  ).deployer?.address.toString() ?? null;
const emptySigner = (store: Store<Bears>) =>
  (
    store as unknown as {
      deployer: { emptyTxnSigner?: algosdk.TransactionSigner } | null;
    }
  ).deployer?.emptyTxnSigner;

describe("Store and a wallet", () => {
  test("takes the address, the network and the Algod client of the wallet", () => {
    const wallet = new FakeWallet();
    wallet.activeAddress = address();
    wallet.activeNetwork = "shorenet-v1";
    const store = new Store<Bears>({ count: 0 }).setManager(wallet);

    expect(deployer(store)).toBe(wallet.activeAddress);
    expect(store.network).toBe("shorenet-v1");
    expect(store.getAlgod()).toBe(wallet.algodClient);
  });

  test("follows a connect, a new address and a disconnect", () => {
    const wallet = new FakeWallet();
    const store = new Store<Bears>({ count: 0 }).setManager(wallet);
    expect(deployer(store)).toBeNull();

    const first = address();
    wallet.change({ activeAddress: first });
    expect(deployer(store)).toBe(first);

    // The store of one account is not the store of the next one.
    store.appId = 7n;
    store.status = "ready";
    const second = address();
    wallet.change({ activeAddress: second });
    expect(deployer(store)).toBe(second);
    expect(store.appId).toBeNull();
    expect(store.meta.state.status).toBe("unknown");

    wallet.change({ activeAddress: null });
    expect(deployer(store)).toBeNull();
  });

  test("takes the signer for the fee simulation from the wallet", () => {
    // A Falcon-1024 account pays for the size of its signatures. The
    // composer learns the fee from a group signed with this signer.
    const first: algosdk.TransactionSigner = async () => [];
    const wallet = new FakeWallet();
    wallet.activeAddress = address();
    wallet.emptyTransactionSigner = first;
    const store = new Store<Bears>({ count: 0 }).setManager(wallet);
    expect(emptySigner(store)).toBe(first);

    const second: algosdk.TransactionSigner = async () => [];
    wallet.change({
      activeAddress: address(),
      emptyTransactionSigner: second,
    });
    expect(emptySigner(store)).toBe(second);
  });

  test("has no signer for the fee simulation when the wallet has none", () => {
    const wallet = new FakeWallet();
    wallet.activeAddress = address();
    const store = new Store<Bears>({ count: 0 }).setManager(wallet);
    expect(emptySigner(store)).toBeUndefined();
  });

  test("forgets the app when the wallet changes the network", () => {
    const wallet = new FakeWallet();
    wallet.activeAddress = address();
    const store = new Store<Bears>({ count: 0 }).setManager(wallet);
    store.appId = 7n;
    store.status = "ready";

    const algodClient = new algosdk.Algodv2("", "http://localhost", 4101);
    wallet.change({ activeNetwork: "testnet", algodClient });

    expect(store.network).toBe("testnet");
    expect(store.getAlgod()).toBe(algodClient);
    expect(store.appId).toBeNull();
    expect(store.meta.state.appId).toBeNull();
  });

  test("stops following the wallet after setManager(null)", () => {
    const wallet = new FakeWallet();
    const store = new Store<Bears>({ count: 0 }).setManager(wallet);
    store.setManager(null);
    expect(wallet.listeners.size).toBe(0);

    wallet.change({ activeAddress: address() });
    expect(deployer(store)).toBeNull();
  });

  test("accepts a subscription object", () => {
    const unsubscribe = vi.fn<() => void>();
    const wallet: WalletSource = {
      activeAddress: null,
      transactionSigner: async () => [],
      subscribe: () => ({ unsubscribe }),
    };
    new Store<Bears>({ count: 0 }).setManager(wallet).setManager(null);
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  test("refuses a second wallet and a value that is no wallet", () => {
    const store = new Store<Bears>({ count: 0 }).setManager(new FakeWallet());
    expect(() => store.setManager(new FakeWallet())).toThrow(
      WALLET_MANAGER_EXISTS,
    );
    expect(() =>
      new Store<Bears>({ count: 0 }).setManager({} as WalletSource),
    ).toThrow(WALLET_MANAGER_REQUIRED);
  });
});

describe("Store state and meta", () => {
  test("setState takes a function or a value and notifies subscribers", () => {
    const store = new Store<Bears>({ count: 0 });
    const seen: number[] = [];
    const subscription = store.subscribe((state) => seen.push(state.count));

    store.setState((state) => ({ count: state.count + 1 }));
    store.setState({ count: 5 });
    subscription.unsubscribe();
    store.setState({ count: 6 });

    expect(seen).toEqual([1, 5]);
    expect(store.state).toEqual({ count: 6 });
    expect(store.get()).toEqual({ count: 6 });
  });

  test("meta reports pending changes and notifies its subscribers", () => {
    const store = new Store<Bears>({ count: 0 });
    const dirty: boolean[] = [];
    store.meta.subscribe((meta) => dirty.push(meta.dirty));
    expect(store.meta.state.dirty).toBe(false);

    store.setState({ count: 1 });
    expect(store.meta.state.dirty).toBe(true);
    expect(store.meta.state.deltasVersion).toBe(1);
    expect(dirty.at(-1)).toBe(true);
  });

  test("meta reports a pending name without a change of the state", () => {
    const store = new Store<Bears>({ count: 0 });
    const state = vi.fn<() => void>();
    const meta = vi.fn<() => void>();
    store.subscribe(state);
    store.meta.subscribe(meta);

    store.setName("bears");

    expect(store.meta.state.schemaDirty).toBe(true);
    expect(meta).toHaveBeenCalled();
    expect(state).not.toHaveBeenCalled();
  });
});
