import { expect, test } from "vitest";
import { fromBoxesRaw } from "./state.js";

test("fromBoxesRaw pages over algod box names and reads each value", async () => {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const pages = [
    {
      boxes: [{ name: encoder.encode("o_count") }],
      nextToken: "next-box",
      round: 87n,
    },
    { boxes: [{ name: encoder.encode("o_enabled") }], round: 87n },
  ];
  const requests: Array<{
    limit?: number;
    next?: string;
    round?: bigint | number;
  }> = [];
  const values = new Map([
    ["o_count", encoder.encode("5")],
    ["o_enabled", encoder.encode("true")],
  ]);
  const algorand = {
    getApplicationBoxes: () => {
      const options: (typeof requests)[number] = {};
      const request = {
        limit(limit: number) {
          options.limit = limit;
          return request;
        },
        next(next: string | undefined) {
          options.next = next;
          return request;
        },
        round(round: bigint | number) {
          options.round = round;
          return request;
        },
        do: async () => {
          requests.push({ ...options });
          return pages[options.next ? 1 : 0];
        },
      };
      return request;
    },
    getApplicationBoxByName: (_appId: bigint, name: Uint8Array) => ({
      do: async () => ({ value: values.get(decoder.decode(name))! }),
    }),
  };

  await expect(fromBoxesRaw(algorand, 1n)).resolves.toEqual({
    count: 5,
    enabled: true,
  });
  expect(requests).toEqual([
    { limit: 1000 },
    { limit: 1000, next: "next-box", round: 87n },
  ]);
});

test("fromBoxesRaw rejects a client without box-reading methods", async () => {
  await expect(fromBoxesRaw({} as any, 1n)).rejects.toThrow(
    "Algod client is required",
  );
});
