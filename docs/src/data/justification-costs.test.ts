import { describe, expect, it } from "vitest";
import {
  DEFAULT_SCENARIO,
  HORIZON_MONTHS,
  TOTAL_POINTS,
  duration,
  durationWords,
  scenarioCost,
  totalSeries,
} from "./justification.js";

describe("Justification total-cost model", () => {
  it("keeps the refundable StoreKit deposit fixed while fees accumulate", () => {
    const oneYear = scenarioCost("storekit", DEFAULT_SCENARIO, 12);
    const tenYears = scenarioCost("storekit", DEFAULT_SCENARIO, 120);

    expect(tenYears.storage).toBe(oneYear.storage);
    expect(tenYears.writes).toBeGreaterThan(oneYear.writes);
    expect(tenYears.refundableMicroAlgos).toBe(oneYear.refundableMicroAlgos);
  });

  it("replaces the plan of the provider with the cost of the node that is set", () => {
    const scenario = {
      ...DEFAULT_SCENARIO,
      workload: { ...DEFAULT_SCENARIO.workload, readsPerDay: 100_000 },
      months: 12,
    };
    const provider = scenarioCost("storekit", scenario, 12, false);
    const ownNode = scenarioCost("storekit", scenario, 12, true);
    const device = scenarioCost(
      "storekit",
      { ...scenario, nodeUsdPerMonth: 5 },
      12,
      true,
    );

    expect(provider.reads).toBe(0);
    expect(provider.hosting).toBeGreaterThan(0);
    expect(ownNode.reads).toBe(0);
    expect(ownNode.hosting).toBe(0);
    expect(device.hosting).toBe(60);
  });

  it("spreads the points over the length of time and applies the node only to StoreKit", () => {
    for (const months of HORIZON_MONTHS) {
      const provider = totalSeries({
        ...DEFAULT_SCENARIO,
        months,
        ownNode: false,
      });
      const ownNode = totalSeries({
        ...DEFAULT_SCENARIO,
        months,
        ownNode: true,
        nodeUsdPerMonth: 5,
      });

      expect(provider).toHaveLength(6);
      for (const entry of provider) {
        expect(entry.points).toHaveLength(TOTAL_POINTS);
        expect(entry.points.at(-1)!.x).toBe(months);
        expect(entry.points.every((point) => point.y > 0)).toBe(true);
      }
      expect(provider.slice(0, -1)).toEqual(ownNode.slice(0, -1));
      expect(DEFAULT_SCENARIO.ownNode).toBe(true);
      expect(DEFAULT_SCENARIO.nodeUsdPerMonth).toBe(0);
      expect(provider.at(-1)!.name).toBe("StoreKit + Nodely");
      expect(ownNode.at(-1)!.name).toBe("StoreKit + own node");
      expect(ownNode.at(-1)!.points.at(-1)!.y).toBeGreaterThan(
        provider.at(-1)!.points.at(-1)!.y,
      );
    }
  });

  it("writes a length of time", () => {
    expect(duration(0.25)).toBe("8 d");
    expect(duration(6)).toBe("6 mo");
    expect(duration(30)).toBe("2.5 y");
    expect(durationWords(1)).toBe("1 month");
    expect(durationWords(12)).toBe("1 year");
    expect(durationWords(240)).toBe("20 years");
  });
});
