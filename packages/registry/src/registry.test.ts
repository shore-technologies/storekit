import { expect, test } from "vitest";
import { APP_SPEC, RegistryClient } from "./index.js";

test("exports the generated Registry specification and clients", () => {
  expect(APP_SPEC.name).toBe("Registry");
  expect(RegistryClient).toBeTypeOf("function");
  expect(RegistryClient.bareCreate).toBeTypeOf("function");
});
