/**
 * Saving arrays against the StoreKit LocalNet (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Store.arrays.localnet.test.ts
 */
import { describe, expect, test } from "vitest";
import { createLocalnet } from "../test/localnet.js";
import { Store } from "./Store.js";

describe.runIf(process.env.STOREKIT_LOCALNET)(
  "Store arrays on LocalNet",
  () => {
    test(
      "adding an array funds every element's box",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });

        const store = new Store<Record<string, any>>({
          count: 5,
          type: "Grizzly",
        });
        store.setAlgod(localnet.algod).setAccount(deployer, false);
        await store.init(`arrays-${Date.now()}`);
        await store.save();

        store.setState(() => ({
          count: 8,
          type: "Grizzly",
          what: [1, 2, 3, 4],
        }));
        await store.save();
        expect(await store.assemble()).toEqual({
          count: 8,
          type: "Grizzly",
          what: [1, 2, 3, 4],
        });

        store.setState(() => ({ count: 8, type: "Grizzly", what: [1, 2] }));
        await store.save();
        expect(await store.assemble()).toEqual({
          count: 8,
          type: "Grizzly",
          what: [1, 2],
        });
      },
    );

    test(
      "a value that becomes an array drops its old box",
      { timeout: 120_000 },
      async () => {
        const localnet = createLocalnet();
        const deployer = await localnet.generateAccount({ fund: 10_000_000n });

        const store = new Store<Record<string, any>>({
          count: 5,
          type: "Grizzly",
          what: 1,
        });
        store.setAlgod(localnet.algod).setAccount(deployer, false);
        await store.init(`arrays-${Date.now()}`);
        await store.save();

        // Like typing `[1, 2, 3, 4]` into the JSON pane: the leaf turns into
        // an array before the next save.
        store.setState((s) => ({ ...s, what: [1] }));
        store.setState(() => ({
          count: 8,
          type: "Grizzly",
          what: [1, 2, 3, 4],
        }));
        await store.save();
        expect(await store.assemble()).toEqual({
          count: 8,
          type: "Grizzly",
          what: [1, 2, 3, 4],
        });

        // And back to a leaf.
        store.setState((s) => ({ ...s, what: "none" }));
        await store.save();
        expect(await store.assemble()).toEqual({
          count: 8,
          type: "Grizzly",
          what: "none",
        });

        // Nothing stranded or missing: the balance is exactly the MBR.
        expect(await store.balance()).toBe(store.toMBR());
      },
    );
  },
);
