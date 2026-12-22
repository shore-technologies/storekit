import { expect, test, describe, beforeAll } from "vitest";
import { Store } from "./Store";
import algosdk from "algosdk";
import { NetworkId, WalletManager } from "@txnlab/use-wallet";
import { kmd } from "@txnlab/use-wallet-kmd";

globalThis.prompt = () => {
  return "";
};

describe.skip("Store", async () => {
  let _algod: algosdk.Algodv2;
  let _manager: WalletManager;

  // Connect to the KMD Wallet
  // TODO: Mock Wallet
  beforeAll(async () => {
    _algod = new algosdk.Algodv2("a".repeat(64), "http://localhost", "4001");
    _manager = new WalletManager({
      wallets: [kmd()],
      defaultNetwork: NetworkId.LOCALNET,
    });
    await _manager.wallets[0].connect();
  });

  test("new Store()", async () => {
    const store = new Store({ anything: "is", possible: "here" });
    store.subscribe(() => {
      console.log("Triggered");
    });
    store.setState(() => ({ anything: "is", possible: "herez" }));
    expect(store).toBeDefined();
    store.setAlgod(_algod);
    store.setManager(_manager);
    await store.init();
  });
});
