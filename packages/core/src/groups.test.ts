import { describe, expect, test } from "vitest";
import { MAX_GROUP_SIZE, planGroups } from "./groups.js";

const items = (count: number) => Array.from({ length: count }, (_, i) => i);
const sizes = (groups: number[][]) => groups.map((group) => group.length);

describe("planGroups", () => {
  test("keeps room in the first group for the head transactions", () => {
    // A first save of 20 boxes: funding payment and contract name.
    expect(sizes(planGroups(items(20), 2))).toEqual([14, 6]);
    expect(sizes(planGroups(items(14), 2))).toEqual([14]);
  });

  test("adds a group when the last one has no room for the tail", () => {
    expect(sizes(planGroups(items(16), 0, 1))).toEqual([16, 0]);
    expect(sizes(planGroups(items(15), 0, 1))).toEqual([15]);
  });

  test("returns one empty group when there are only other transactions", () => {
    expect(planGroups([], 3)).toEqual([[]]);
    expect(planGroups([], 0, 1)).toEqual([[]]);
  });

  test("starts a group when the writes would weigh more than the limit", () => {
    const weights = [50, 50, 50, 200, 10, 10, 90];
    const weigh = (item: number) => weights[item];
    // 50 + 50 fit; the third would not; 200 is over the limit on its own
    // and goes alone; 10 + 10 fit, and 90 would not.
    expect(planGroups(items(7), 0, 0, weigh, 100)).toEqual([
      [0, 1],
      [2],
      [3],
      [4, 5],
      [6],
    ]);
    // Writes without weight are counted only.
    expect(sizes(planGroups(items(20), 2, 0, () => 0, 100))).toEqual([14, 6]);
    // The head and the tail weigh nothing, but still take their places.
    expect(sizes(planGroups(items(3), 15, 0, () => 60, 100))).toEqual([
      1, 1, 1,
    ]);
    expect(sizes(planGroups(items(16), 0, 1, () => 1, 100))).toEqual([16, 0]);
  });

  test("keeps the order and never exceeds the group limit", () => {
    for (const count of [0, 1, 12, 13, 16, 17, 31, 32, 33, 100]) {
      for (const head of [0, 1, 4]) {
        for (const tail of [0, 1]) {
          const groups = planGroups(items(count), head, tail);
          expect(groups.flat()).toEqual(items(count));
          groups.forEach((group, index) => {
            const others =
              (index === 0 ? head : 0) +
              (index === groups.length - 1 ? tail : 0);
            expect(group.length + others).toBeLessThanOrEqual(MAX_GROUP_SIZE);
          });
        }
      }
    }
  });

  test("rejects a head or a tail that cannot fit in a group", () => {
    expect(() => planGroups(items(1), MAX_GROUP_SIZE)).toThrow(RangeError);
    expect(() => planGroups(items(1), 0, MAX_GROUP_SIZE + 1)).toThrow(
      RangeError,
    );
  });
});
