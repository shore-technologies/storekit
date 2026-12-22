import { createHash } from "node:crypto";
import algosdk from "algosdk";
import * as fc from "fast-check";
import { describe, expect, test } from "vitest";
import { fuzz } from "../../../scripts/fuzz.js";
import {
  decodeStoreCall,
  decodeStoreEvent,
  replay,
  STORE_EVENT_SELECTORS,
  STORE_METHODS,
  verifyMutation,
  type StoreMutation,
  type StoreOp,
} from "./index.js";

type Write =
  | { kind: "set"; path: string; value: string }
  | { kind: "set_bytes"; path: string; value: Uint8Array }
  | { kind: "concat"; path: string; value: string }
  | { kind: "remove"; path: string };

const encoder = new TextEncoder();
const path = fc.constantFrom("a", "b", "c.d", "list[0]", "${x.y}");

const write: fc.Arbitrary<Write> = fc.oneof(
  fc.record({
    kind: fc.constant("set" as const),
    path,
    value: fc.string({ unit: "grapheme", maxLength: 12 }),
  }),
  fc.record({
    kind: fc.constant("set_bytes" as const),
    path,
    value: fc.uint8Array({ maxLength: 12 }),
  }),
  fc.record({
    kind: fc.constant("concat" as const),
    path,
    value: fc.string({ unit: "grapheme", maxLength: 12 }),
  }),
  fc.record({ kind: fc.constant("remove" as const), path }),
);

/** The application args of the call that makes `write`, as the chain holds them. */
function argsOf(entry: Write): Uint8Array[] {
  const method = algosdk.ABIMethod.fromSignature(STORE_METHODS[entry.kind]);
  const values = entry.kind === "remove" ? [] : [entry.value];
  return [
    method.getSelector(),
    ...method.args.map((arg, index) =>
      (arg.type as algosdk.ABIType).encode(
        index === 0 ? entry.path : values[index - 1],
      ),
    ),
  ];
}

const bytesOf = (value: string | Uint8Array) =>
  typeof value === "string" ? encoder.encode(value) : value;

const WRITTEN_BODY = algosdk.ABIType.from("(string,uint64,byte[32])");

/** The log that the contract writes for a write of `value` to `path`. */
function writtenLog(path: string, length: number, value: Uint8Array) {
  const body = WRITTEN_BODY.encode([
    path,
    BigInt(length),
    new Uint8Array(createHash("sha256").update(value).digest()),
  ]);
  const log = new Uint8Array(4 + body.length);
  log.set(Buffer.from(STORE_EVENT_SELECTORS.Written, "hex"));
  log.set(body, 4);
  return log;
}

describe("history (fuzz)", () => {
  test("a write agrees with its own event and with no other", async () => {
    await fc.assert(
      fc.property(
        path,
        fc.uint8Array({ maxLength: 64 }),
        fc.uint8Array({ maxLength: 64 }),
        fc.nat({ max: 64 }),
        (at, value, other, before) => {
          const base = {
            round: 1n,
            offset: 0,
            seq: 0,
            txId: "tx",
            sender: "c",
          };
          const eventOf = (p: string, length: number, bytes: Uint8Array) =>
            decodeStoreEvent(writtenLog(p, length, bytes))!;

          const set: StoreMutation = {
            ...base,
            op: { kind: "set", path: at, value, encoding: "bytes" },
          };
          expect(verifyMutation(set, [eventOf(at, value.length, value)])).toBe(
            true,
          );
          expect(
            verifyMutation(set, [eventOf(at, value.length + 1, value)]),
          ).toBe(false);
          expect(
            verifyMutation(set, [eventOf(`${at}x`, value.length, value)]),
          ).toBe(false);

          // A concat to a box of `before` bytes.
          const concat: StoreMutation = {
            ...base,
            op: { kind: "concat", path: at, value },
          };
          expect(
            verifyMutation(concat, [eventOf(at, before + value.length, value)]),
          ).toBe(true);

          const same =
            other.length === value.length &&
            other.every((x, i) => x === value[i]);
          if (!same) {
            expect(
              verifyMutation(set, [eventOf(at, value.length, other)]),
            ).toBe(false);
          }
        },
      ),
      fuzz(),
    );
  });

  test("a log that is not an event decodes to nothing", async () => {
    await fc.assert(
      fc.property(
        fc.uint8Array({ maxLength: 80 }),
        fc.boolean(),
        (bytes, known) => {
          const log = known
            ? Uint8Array.from([
                ...Buffer.from(STORE_EVENT_SELECTORS.Written, "hex"),
                ...bytes,
              ])
            : bytes;
          // Either nothing, or one of the two events: never an error.
          const event = decodeStoreEvent(log);
          expect([undefined, "Written", "Removed"]).toContain(event?.name);
        },
      ),
      fuzz(),
    );
  });

  test("replaying the calls of a store gives the boxes that the calls made", async () => {
    await fc.assert(
      fc.property(fc.array(write, { maxLength: 40 }), (writes) => {
        const model = new Map<string, Uint8Array>();
        const mutations: StoreMutation[] = [];
        for (const entry of writes) {
          // The contract refuses a concat to a box that does not exist, so
          // the chain never holds one.
          if (entry.kind === "concat" && !model.has(entry.path)) continue;

          const op = decodeStoreCall(argsOf(entry), "noop");
          expect(op).not.toBeNull();
          mutations.push({
            round: BigInt(1 + Math.floor(mutations.length / 3)),
            offset: mutations.length % 3,
            seq: 0,
            txId: `tx-${mutations.length}`,
            sender: "creator",
            op: op as StoreOp,
          });

          if (entry.kind === "remove") {
            model.delete(entry.path);
          } else if (entry.kind === "concat") {
            const before = model.get(entry.path)!;
            const added = bytesOf(entry.value);
            const joined = new Uint8Array(before.length + added.length);
            joined.set(before);
            joined.set(added, before.length);
            model.set(entry.path, joined);
          } else {
            model.set(entry.path, bytesOf(entry.value));
          }
        }

        const boxes = replay(mutations);
        expect([...boxes.keys()].sort()).toEqual([...model.keys()].sort());
        for (const [key, value] of model) {
          expect(Array.from(boxes.get(key)!)).toEqual(Array.from(value));
        }

        // A history can be stepped through: the first `count` calls alone.
        const count = Math.floor(mutations.length / 2);
        expect(replay(mutations, { count })).toEqual(
          replay(mutations.slice(0, count)),
        );
      }),
      fuzz(),
    );
  });

  test("application args that are not a store call are ignored or refused", async () => {
    await fc.assert(
      fc.property(
        fc.array(fc.uint8Array({ maxLength: 40 }), { maxLength: 4 }),
        fc.constantFrom(...Object.values(STORE_METHODS)),
        fc.boolean(),
        (args, signature, known) => {
          const selector =
            algosdk.ABIMethod.fromSignature(signature).getSelector();
          const callArgs = known ? [selector, ...args] : args;
          try {
            decodeStoreCall(callArgs, "noop");
          } catch (error) {
            expect(error).toBeInstanceOf(Error);
            expect((error as Error).message).toMatch(/ABI .* argument/);
          }
        },
      ),
      fuzz(),
    );
  });
});
