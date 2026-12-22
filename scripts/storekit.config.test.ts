import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import {
  defaultNetwork,
  LOCALNET_TOKEN,
  networks,
  resolveNetwork,
} from "../storekit.config.js";

test("the default network is shorenet-v1", () => {
  expect(defaultNetwork).toBe("shorenet-v1");
  for (const name of [undefined, ""]) {
    const network = resolveNetwork(name, { SHORENET_ALGOD_TOKEN: "secret" });
    expect(network.name).toBe("shorenet-v1");
  }
  // Without the token, the error names the variable to set.
  expect(() => resolveNetwork(undefined, {})).toThrow("SHORENET_ALGOD_TOKEN");
});

test("LocalNet needs no environment", () => {
  const network = resolveNetwork("localnet");
  expect(network.name).toBe("localnet");
  expect(network.algod).toEqual({
    server: "http://localhost",
    port: 4001,
    token: LOCALNET_TOKEN,
  });
  expect(network.kmd?.port).toBe(4002);
  expect(network.indexer?.port).toBe(8980);
  expect(network.dispenser).toBeUndefined();
});

test("the LocalNet ports are the ports that the Compose file publishes", () => {
  const compose = readFileSync(
    new URL("../compose.localnet.yml", import.meta.url),
    "utf8",
  );
  const { algod, kmd, indexer } = networks.localnet;
  expect(compose).toContain(`"127.0.0.1:${algod.port}:8080"`);
  expect(compose).toContain(`"127.0.0.1:${kmd.port}:7833"`);
  expect(compose).toContain(`"127.0.0.1:${indexer.port}:8980"`);
  expect(compose).toContain(`TOKEN: ${LOCALNET_TOKEN}`);
});

test("an unknown network is rejected with the configured names", () => {
  expect(() => resolveNetwork("devnet")).toThrow(
    'Unknown network "devnet". Configured networks: localnet, shorenet-v1, testnet, fnet, mainnet',
  );
  // A property that every object inherits is not a network.
  expect(() => resolveNetwork("toString")).toThrow(
    'Unknown network "toString"',
  );
});

test("shorenet-v1 reads its token and mnemonic from the environment", () => {
  expect(() => resolveNetwork("shorenet-v1", {})).toThrow(
    'Network "shorenet-v1" needs the algod token in the environment variable SHORENET_ALGOD_TOKEN',
  );
  expect(() =>
    resolveNetwork("shorenet-v1", { SHORENET_ALGOD_TOKEN: "" }),
  ).toThrow("SHORENET_ALGOD_TOKEN");

  const network = resolveNetwork("shorenet-v1", {
    SHORENET_ALGOD_TOKEN: "secret",
    STOREKIT_MNEMONIC: "abandon ability",
  });
  expect(network.algod).toEqual({
    server: "http://10.13.37.182",
    port: 8120,
    token: "secret",
  });
  expect(network.mnemonic).toBe("abandon ability");
  expect(network.kmd).toBeUndefined();
  expect(network.indexer).toBeUndefined();
  // What a browser uses: an algod without a token, and the dispenser.
  expect(network.publicAlgod).toEqual({
    server: "https://shorenet-v1-algod.shore-tech.net",
    port: 443,
    token: "",
  });
  expect(network.dispenser).toBe(
    "https://shorenet-v1-dispenser.shore-tech.net/dispense",
  );
});

test("a public network resolves without a mnemonic; the caller decides if it needs one", () => {
  const network = resolveNetwork("testnet", {});
  expect(network.algod.token).toBe("");
  expect(network.indexer?.server).toBe("https://testnet-idx.4160.nodely.dev");
  expect(network.mnemonic).toBeUndefined();
  expect(network.mnemonicEnv).toBe("STOREKIT_MNEMONIC");
});
