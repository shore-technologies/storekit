import type { Parameters } from "fast-check";

/**
 * The settings of every property test (`*.fuzz.test.ts`).
 *
 * `FUZZ_RUNS` is the number of inputs for each property: 100 with `npm test`,
 * more with `npm run fuzz` and in the nightly workflow. `FUZZ_SEED` and
 * `FUZZ_PATH` repeat a failure: fast-check prints both when a property fails.
 */
export function fuzz<T = unknown>(scale = 1): Parameters<T> {
  const runs = Number(process.env.FUZZ_RUNS ?? 100);
  if (!Number.isInteger(runs) || runs < 1) {
    throw new RangeError("FUZZ_RUNS must be a positive whole number");
  }
  const seed = process.env.FUZZ_SEED || undefined;
  if (seed !== undefined && !Number.isInteger(Number(seed))) {
    throw new RangeError("FUZZ_SEED must be a whole number");
  }
  return {
    numRuns: Math.max(1, Math.ceil(runs * scale)),
    ...(seed === undefined ? {} : { seed: Number(seed) }),
    ...(process.env.FUZZ_PATH ? { path: process.env.FUZZ_PATH } : {}),
  };
}
