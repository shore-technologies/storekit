/**
 * The networks that the tests, the scripts and the playground connect to.
 * `shorenet-v1` is the default; the LocalNet tests name `localnet`.
 *
 * Nothing secret is kept here. A network that needs a token names the
 * environment variable that holds it, and so does a network whose account
 * comes from a mnemonic. Select a network for a script with
 * `STOREKIT_NETWORK`, for example `STOREKIT_NETWORK=shorenet-v1`.
 */

/** One service of a network: algod, Indexer or KMD. */
export interface Endpoint {
  /** Scheme and host, for example `http://localhost`. */
  server: string;
  port: number;
  /** A token that is public knowledge. Omit it when `tokenEnv` names one. */
  token?: string;
  /** The environment variable that holds a token that is not. */
  tokenEnv?: string;
}

export interface NetworkConfig {
  label: string;
  algod: Endpoint;
  /** History and time travel need an Indexer. */
  indexer?: Endpoint;
  /** With KMD, a script funds a new account from the network's own wallet. */
  kmd?: Endpoint;
  /**
   * Without KMD, the environment variable that holds the mnemonic of a funded
   * account.
   */
  mnemonicEnv?: string;
  /**
   * An algod that a browser reaches from anywhere, without a token. A
   * network without one is for scripts only, unless its `algod` is public.
   */
  publicAlgod?: Endpoint;
  /**
   * The address of a dispenser: `POST` it `{ "address": "…" }` and it pays
   * test funds to that address. A network with KMD needs none.
   */
  dispenser?: string;
}

/** The token of every service in `compose.localnet.yml`. */
export const LOCALNET_TOKEN = "a".repeat(64);

export const networks = {
  /**
   * `npm run localnet:up`; the ports are those of `compose.localnet.yml`.
   * They are the usual LocalNet ports and tokens, so any standard LocalNet
   * serves as well.
   */
  localnet: {
    label: "LocalNet",
    algod: { server: "http://localhost", port: 4001, token: LOCALNET_TOKEN },
    indexer: { server: "http://localhost", port: 8980, token: "" },
    kmd: { server: "http://localhost", port: 4002, token: LOCALNET_TOKEN },
  },
  /**
   * The Shore Technologies private network (genesis `shore-net-v1`), the
   * default. It has no Indexer, so history and time travel do not work on it.
   *
   * `algod` is the node inside the lab network, for scripts; it needs a
   * token. `publicAlgod` and `dispenser` are the addresses for a browser.
   * Fund a new account with the dispenser.
   */
  "shorenet-v1": {
    label: "ShoreNet",
    algod: {
      server: "http://10.13.37.182",
      port: 8120,
      tokenEnv: "SHORENET_ALGOD_TOKEN",
    },
    mnemonicEnv: "STOREKIT_MNEMONIC",
    publicAlgod: {
      server: "https://shorenet-v1.algod.shore-tech.net",
      port: 443,
      token: "",
    },
    dispenser: "https://shorenet-v1.dispenser.shore-tech.net/dispense",
  },
  testnet: {
    label: "TestNet",
    algod: {
      server: "https://testnet-api.4160.nodely.dev",
      port: 443,
      token: "",
    },
    indexer: {
      server: "https://testnet-idx.4160.nodely.dev",
      port: 443,
      token: "",
    },
    mnemonicEnv: "STOREKIT_MNEMONIC",
  },
  fnet: {
    label: "FNet",
    algod: { server: "https://fnet-api.4160.nodely.dev", port: 443, token: "" },
    indexer: {
      server: "https://fnet-idx.4160.nodely.dev",
      port: 443,
      token: "",
    },
    mnemonicEnv: "STOREKIT_MNEMONIC",
  },
  mainnet: {
    label: "MainNet",
    algod: {
      server: "https://mainnet-api.4160.nodely.dev",
      port: 443,
      token: "",
    },
    indexer: {
      server: "https://mainnet-idx.4160.nodely.dev",
      port: 443,
      token: "",
    },
    mnemonicEnv: "STOREKIT_MNEMONIC",
  },
} satisfies Record<string, NetworkConfig>;

export type NetworkName = keyof typeof networks;

export const defaultNetwork: NetworkName = "shorenet-v1";

/** An endpoint whose token is known. */
export interface ResolvedEndpoint {
  server: string;
  port: number;
  token: string;
}

export interface ResolvedNetwork {
  name: NetworkName;
  label: string;
  algod: ResolvedEndpoint;
  indexer?: ResolvedEndpoint;
  kmd?: ResolvedEndpoint;
  /** The mnemonic from `mnemonicEnv`, when the variable is set. */
  mnemonic?: string;
  mnemonicEnv?: string;
  publicAlgod?: ResolvedEndpoint;
  dispenser?: string;
}

type Environment = Record<string, string | undefined>;

function resolveEndpoint(
  network: string,
  service: string,
  endpoint: Endpoint,
  env: Environment,
): ResolvedEndpoint {
  const { server, port } = endpoint;
  if (endpoint.tokenEnv === undefined) {
    return { server, port, token: endpoint.token ?? "" };
  }
  const token = env[endpoint.tokenEnv];
  if (!token) {
    throw new Error(
      `Network "${network}" needs the ${service} token in the environment variable ${endpoint.tokenEnv}`,
    );
  }
  return { server, port, token };
}

/**
 * Looks a network up by name and reads its tokens and mnemonic from `env`.
 *
 * @param name - A key of {@link networks}; {@link defaultNetwork} when empty.
 * @param env - The environment to read from, for example `process.env`.
 * @throws When the name is not a configured network or a token is not set.
 */
export function resolveNetwork(
  name: string | undefined,
  env: Environment = {},
): ResolvedNetwork {
  const key = name || defaultNetwork;
  if (!Object.hasOwn(networks, key)) {
    throw new Error(
      `Unknown network "${key}". Configured networks: ${Object.keys(networks).join(", ")}`,
    );
  }
  const config: NetworkConfig = networks[key as NetworkName];
  return {
    name: key as NetworkName,
    label: config.label,
    algod: resolveEndpoint(key, "algod", config.algod, env),
    indexer:
      config.indexer && resolveEndpoint(key, "Indexer", config.indexer, env),
    kmd: config.kmd && resolveEndpoint(key, "KMD", config.kmd, env),
    mnemonic: config.mnemonicEnv ? env[config.mnemonicEnv] : undefined,
    mnemonicEnv: config.mnemonicEnv,
    publicAlgod:
      config.publicAlgod &&
      resolveEndpoint(key, "public algod", config.publicAlgod, env),
    dispenser: config.dispenser,
  };
}
