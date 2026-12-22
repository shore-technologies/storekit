// Waits until the algod and the Indexer of the `localnet` network in
// storekit.config.ts answer their health checks:
//
//   npx tsx scripts/wait-localnet.ts
//
// Exit status 1 when they do not answer within three minutes.
import { resolveNetwork } from "../storekit.config.js";

const { algod, indexer } = resolveNetwork("localnet");
const checks: Array<{
  name: string;
  url: string;
  headers: Record<string, string>;
}> = [
  {
    name: "algod",
    url: `${algod.server}:${algod.port}/health`,
    headers: { "X-Algo-API-Token": algod.token },
  },
  {
    name: "Indexer",
    url: `${indexer!.server}:${indexer!.port}/health`,
    headers: {},
  },
];

async function healthy(check: (typeof checks)[number]) {
  try {
    const response = await fetch(check.url, { headers: check.headers });
    return response.ok;
  } catch {
    return false;
  }
}

const deadline = Date.now() + 180_000;
let waiting = checks;
while (waiting.length > 0 && Date.now() < deadline) {
  const answers = await Promise.all(waiting.map(healthy));
  waiting = waiting.filter((_, index) => !answers[index]);
  if (waiting.length > 0) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

if (waiting.length > 0) {
  console.error(
    `LocalNet did not start: no answer from ${waiting.map((check) => `${check.name} (${check.url})`).join(" and ")}`,
  );
  process.exit(1);
}
console.log(
  `LocalNet is ready: algod on port ${algod.port}, Indexer on port ${indexer!.port}`,
);
