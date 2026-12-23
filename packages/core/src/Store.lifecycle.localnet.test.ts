/**
 * Discovery, deployment and teardown against the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Store.lifecycle.localnet.test.ts
 */
import { describe, expect, test, vi } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { Store } from "./Store.js";
import { watchChain } from "./adapters/watch.js";

type State = Record<string, any>;

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Store lifecycle on LocalNet",
  () => {
    test(
      "init creates no application; the first save creates exactly one",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });
        const name = `first-save-${Date.now()}`;
        const account = () => algod.accountInformation(deployer.address).do();
        const before = await account();
        expect(before.totalCreatedApps).toBe(0);

        const store = new Store<State>({ count: 1 });
        store.setAlgod(algod).setAccount(deployer, false);
        await store.init(name);
        expect(store.status).toBe("ready");
        expect(store.appId).toBeNull();
        expect(store.client).toBeNull();
        // Nothing was sent: no application, no fee, the state untouched.
        const initialized = await account();
        expect(initialized.totalCreatedApps).toBe(0);
        expect(initialized.amount).toBe(before.amount);
        expect(store.state).toEqual({ count: 1 });
        // Nothing of the state is on chain, so all of it is unsaved.
        expect(store.dirty).toBe(true);

        // Looking again finds nothing and sends nothing either.
        await store.init();
        expect(store.appId).toBeNull();
        expect((await account()).totalCreatedApps).toBe(0);

        // A local change before the first save is part of that save.
        store.setState((s) => ({ ...s, type: "Grizzly" }));
        await store.save();
        expect(store.status).toBe("ready");
        expect(store.appId).not.toBeNull();
        expect(store.dirty).toBe(false);
        const created = (await account()).createdApps ?? [];
        expect(created.map((app) => app.id)).toEqual([store.appId]);
        expect(await store.assemble()).toEqual({ count: 1, type: "Grizzly" });
        const info = await algod
          .accountInformation(store.client!.appAddress)
          .do();
        expect(info.amount).toBe(info.minBalance);

        // Later saves only write.
        store.setState((s) => ({ ...s, count: 2 }));
        await store.save();
        await store.save();
        expect((await account()).totalCreatedApps).toBe(1);
        expect(await store.assemble()).toEqual({ count: 2, type: "Grizzly" });

        // The application has the name that init looked for.
        const found = new Store<State>({});
        found.setAlgod(algod).setAccount(deployer, false);
        await found.init(name);
        expect(found.appId).toBe(store.appId);
        expect(found.state).toEqual({ count: 2, type: "Grizzly" });
        expect((await account()).totalCreatedApps).toBe(1);
      },
    );

    test(
      "two stores share chain watching and skip the writer's confirmed transaction",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });
        const name = `shared-watch-${Date.now()}`;

        const writer = new Store<State>({ count: 1 });
        writer.setAlgod(algod).setAccount(deployer, false);
        await writer.init(name);
        await writer.save();

        const reader = new Store<State>({});
        reader.setAlgod(algod).setAccount(deployer, false);
        await reader.init(name);
        expect(reader.appId).toBe(writer.appId);
        expect(reader.state).toEqual({ count: 1 });

        const applyWriterRemote = vi.spyOn(writer, "applyRemote");
        const stopWriter = watchChain(writer);
        const stopReader = watchChain(reader);
        try {
          writer.setState((state) => ({ ...state, count: 2 }));
          await writer.save();
          // Read the rounds now: the watcher forgets a confirmed transaction
          // a few rounds later, and other suites on the same LocalNet make
          // rounds while the reader catches up.
          const submittedRounds = Array.from(
            writer.lastSubmittedTxIds.values(),
          );

          await vi.waitFor(() => expect(reader.state.count).toBe(2), {
            timeout: 30_000,
            interval: 100,
          });
          expect(applyWriterRemote).not.toHaveBeenCalled();
          expect(submittedRounds.length).toBeGreaterThan(0);
          expect(
            submittedRounds.every(
              (round) => round > 0 && round < Math.floor(Date.now() / 1000),
            ),
          ).toBe(true);
        } finally {
          stopWriter();
          stopReader();
        }
      },
    );

    test(
      "a store with nothing to write and a destroyed store create nothing",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });
        const name = `empty-${Date.now()}`;
        const created = async () =>
          (await algod.accountInformation(deployer.address).do())
            .totalCreatedApps;

        const store = new Store<State>({});
        store.setAlgod(algod).setAccount(deployer, false);
        await store.init(name);
        expect(store.dirty).toBe(false);
        await store.save();
        expect(store.appId).toBeNull();
        expect(store.status).toBe("ready");
        expect(await created()).toBe(0);

        // Destroying a store that was never deployed sends nothing.
        await store.destroy({ count: 1 });
        expect(store.status).toBe("ready");
        expect(store.appId).toBeNull();
        expect(await created()).toBe(0);

        // The first save with something to write deploys.
        await store.save();
        const first = store.appId!;
        expect(await created()).toBe(1);
        expect(await store.assemble()).toEqual({ count: 1 });

        // After a destroy the store is not deployed again; the next save
        // creates a new application.
        await store.destroy({ count: 2 });
        expect(store.status).toBe("ready");
        expect(store.appId).toBeNull();
        expect(await created()).toBe(0);
        await store.save();
        expect(store.appId! > first).toBe(true);
        expect(await created()).toBe(1);
        expect(await store.assemble()).toEqual({ count: 2 });
      },
    );

    test(
      "finds a store by creator and name; the newest app wins",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });
        const name = `lifecycle-${Date.now()}`;
        const connect = (state: State) => {
          const store = new Store<State>(state);
          store.setAlgod(localnet.algod).setAccount(deployer, false);
          return store;
        };

        const first = connect({ count: 1 });
        await first.init(name);
        await first.save();
        expect(first.appId).not.toBeNull();

        const found = connect({});
        await found.init(name);
        expect(found.appId).toBe(first.appId);
        expect(found.state).toEqual({ count: 1 });

        const missing = connect({});
        await missing.init(`${name}-missing`);
        expect(missing.client).toBeNull();
        expect(missing.appId).toBeNull();
        expect(missing.status).toBe("ready");

        // A second app takes the same name after its deployment.
        const second = connect({ count: 2 });
        await second.init(`${name}-second`);
        await second.save();
        second.setName(name);
        await second.save();
        expect(second.appId! > first.appId!).toBe(true);

        const newest = connect({});
        await newest.init(name);
        expect(newest.appId).toBe(second.appId);
        expect(newest.state).toEqual({ count: 2 });
      },
    );

    test(
      "one account deploys several stores at the same time",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });
        const stamp = Date.now();

        // The application creates are alike but for the account's intent:
        // each one must still be its own transaction.
        const stores = await Promise.all(
          [1, 2, 3, 4].map(async (count) => {
            const store = new Store<State>({ count });
            store.setAlgod(localnet.algod).setAccount(deployer, false);
            await store.init(`parallel-${stamp}-${count}`);
            await store.save();
            return store;
          }),
        );

        const appIds = stores.map((store) => store.appId);
        expect(new Set(appIds).size).toBe(stores.length);
        for (const [index, store] of stores.entries()) {
          expect(await store.assemble()).toEqual({ count: index + 1 });
        }
      },
    );

    test(
      "destroy removes every box, deletes the app and returns its balance",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });
        const name = `teardown-${Date.now()}`;
        const connect = (state: State) => {
          const store = new Store<State>(state);
          store.setAlgod(localnet.algod).setAccount(deployer, false);
          return store;
        };

        // 20 boxes: more than one transaction group can remove with the delete.
        const state: State = Object.fromEntries(
          Array.from({ length: 20 }, (_, index) => [`k${index}`, index]),
        );
        const store = connect(state);
        await store.init(name);
        await store.save();
        const appId = store.appId!;
        const appAddress = store.client!.appAddress.toString();
        expect(await store.assemble()).toEqual(state);

        await store.destroy(state);
        expect(store.appId).toBeNull();
        expect(store.client).toBeNull();
        await expect(
          localnet.algod.getApplicationByID(appId).do(),
        ).rejects.toThrow("application does not exist");
        const account = await localnet.algod
          .accountInformation(appAddress)
          .do();
        expect(account.amount).toBe(0n);

        const byName = connect({});
        await byName.init(name);
        expect(byName.client).toBeNull();

        const byId = connect({});
        await byId.setAppId(appId, true);
        expect(byId.client).toBeNull();
      },
    );

    test(
      "a save where one value grows and another shrinks more",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const { algod } = localnet;
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });
        const store = new Store<State>({
          a: "y",
          b: "xxxxxxxxxxxxxxxxxxxx",
          c: "z",
        });
        store.setAlgod(algod).setAccount(deployer, false);
        await store.init(`shrink-${Date.now()}`);
        await store.save();
        const exact = async () => {
          const info = await algod
            .accountInformation(store.client!.appAddress)
            .do();
          expect(info.amount).toBe(info.minBalance);
        };
        await exact();

        // The state ends smaller, so the save sends no funds: the value
        // that grows must not be written before the others have shrunk.
        store.setState(() => ({ a: "yyyyyy", b: "x", c: "z" }));
        await store.save();
        await exact();

        // The other way round, with a new key and a removed one.
        store.setState(() => ({ a: "y", b: "xxxxxxxxxxxx", d: "new" }));
        await store.save();
        await exact();

        const reader = new Store<State>({});
        reader.setAlgod(algod).setAccount(deployer, false);
        await reader.setAppId(store.appId!, true);
        await reader.sync();
        expect(reader.state).toEqual(store.state);
      },
    );
  },
);
