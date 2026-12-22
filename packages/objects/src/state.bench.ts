import { describe, test } from "vitest";
import { ASSEMBLE } from "./state.fixtures";

import { assemble, diff, deepMerge } from "./state";

const left = { another: "key", hello: "world" };
const right = { another: "key", hello: "world" };

describe("storekit/objects/state", () => {
  test("assemble", async ({ bench }) => {
    await bench("empty", () => {
      assemble([]);
    }).run();
    await bench("fixtures", () => {
      for (const { args } of ASSEMBLE) {
        assemble(args);
      }
    }).run();
  });
  test("diff", async ({ bench }) => {
    await bench("one", () => {
      diff(left, right);
    }).run();
    await bench("many", () => {
      for (const _ of ASSEMBLE) {
        diff(left, right);
      }
    }).run();
  });
  test("deepMerge", async ({ bench }) => {
    await bench("one", () => {
      deepMerge(left, right);
    }).run();
    await bench("many", () => {
      for (const _ of ASSEMBLE) {
        deepMerge(left, right);
      }
    }).run();
  });
});
