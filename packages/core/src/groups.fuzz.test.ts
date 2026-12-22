import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fuzz } from "../../../scripts/fuzz.js";
import { MAX_GROUP_SIZE, planGroups } from "./groups.js";

describe("transaction groups (fuzz)", () => {
  test("every write is sent once, in order, and no group is too large", async () => {
    await fc.assert(
      fc.property(
        fc.array(fc.nat(), { maxLength: 120 }),
        fc.integer({ min: 0, max: MAX_GROUP_SIZE - 1 }),
        fc.integer({ min: 0, max: MAX_GROUP_SIZE }),
        (items, head, tail) => {
          const groups = planGroups(items, head, tail);

          expect(groups.flat()).toEqual(items);
          expect(groups.length).toBeGreaterThan(0);

          const last = groups.length - 1;
          groups.forEach((group, index) => {
            const size =
              group.length +
              (index === 0 ? head : 0) +
              (index === last ? tail : 0);
            expect(size).toBeLessThanOrEqual(MAX_GROUP_SIZE);
            // A group without writes holds the head or the tail alone.
            if (group.length === 0 && groups.length > 1) {
              expect(index === 0 || index === last).toBe(true);
              expect(index === 0 ? head : tail).toBeGreaterThan(0);
            }
          });
        },
      ),
      fuzz(),
    );
  });

  test("a head or a tail that cannot fit is refused", async () => {
    await fc.assert(
      fc.property(
        fc.oneof(
          fc.integer({ min: MAX_GROUP_SIZE, max: 1000 }),
          fc.integer({ min: -1000, max: -1 }),
        ),
        (count) => {
          expect(() => planGroups([1], count, 0)).toThrow(RangeError);
          if (count !== MAX_GROUP_SIZE) {
            expect(() => planGroups([1], 0, count)).toThrow(RangeError);
          }
        },
      ),
      fuzz(0.2),
    );
  });
});
