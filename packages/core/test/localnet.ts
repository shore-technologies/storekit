import { Localnet } from "@algosdk/localnet";
import { resolveNetwork } from "../../../storekit.config.js";

/** The `localnet` network of `storekit.config.ts` (`npm run localnet:up`). */
export const localnetConfig = resolveNetwork("localnet");

const endpoint = (service: {
  server: string;
  port: number;
  token: string;
}) => ({
  host: service.server,
  port: String(service.port),
  token: service.token,
});

export function createLocalnet() {
  return new Localnet({
    algod: endpoint(localnetConfig.algod),
    kmd: endpoint(localnetConfig.kmd!),
    indexer: endpoint(localnetConfig.indexer!),
  });
}
