import { test } from "vitest";
import { Orm } from "./ORM";
import algosdk from "algosdk";
import { NetworkId, WalletManager } from "@txnlab/use-wallet";
import { kmd } from "@txnlab/use-wallet-kmd";

globalThis.prompt = () => {
  return "";
};

test.skip("Orm", async () => {
  const algod = new algosdk.Algodv2("a".repeat(64), "http://localhost", "4001");
  const manager = new WalletManager({
    wallets: [kmd()],
    defaultNetwork: NetworkId.LOCALNET,
  });

  await manager.wallets[0].connect();
  const orm = new Orm({ algod, manager });

  // Create a unique ID for the store
  const store = await orm.create("com.awesomealgo.users.JohnDoe", {
    name: "test",
    new: "things",
  });
  // store.setState({name: "John Doe", age: 42})
  await store.init();
  // await store.save()
});
