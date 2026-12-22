import type { Algodv2 } from "algosdk";
import type { WalletSource } from "./types.js";
import { Store } from "./Store.js";
import { fromBoxes } from "@store-kit/objects";

export class Orm {
  private readonly _algod: Algodv2;
  private readonly _manager: WalletSource;

  private readonly stores: Map<bigint, bigint[]> = new Map<bigint, bigint[]>();

  constructor({ algod, manager }: { algod: Algodv2; manager: WalletSource }) {
    this._algod = algod;
    this._manager = manager;
  }
  async add<T extends object>(
    appId: bigint,
    refs?: bigint[],
  ): Promise<Store<T>> {
    if (this.stores.has(appId)) {
      throw new Error(`Store with appId ${appId} already exists`);
    }
    const store = new Store<T>(await fromBoxes<T>(this._algod, appId));
    await store
      .setAlgod(this._algod)
      .setManager(this._manager)
      .setAppId(appId, true);
    await store.init();
    this.stores.set(appId, refs || []);
    return store;
  }

  async create<T extends object>(
    name: string,
    initialState: T,
    refs?: bigint[],
  ): Promise<Store<T>> {
    console.log(refs);
    const store = new Store<T>(initialState);
    store.setAlgod(this._algod).setManager(this._manager);
    await store.init(name);
    if (typeof store.appId === "undefined") {
      throw new Error(`Failed to initialize store with name ${name}`);
    }
    return store;
  }
}
