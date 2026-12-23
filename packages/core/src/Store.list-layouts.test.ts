import { describe, expect, test } from "vitest";
import {
  freshListMBR,
  PER_BOX,
  PER_UNIT,
  schemaBoxName,
} from "@store-kit/objects";
import { CompiledSchema } from "@store-kit/objects/schema";
import { Store } from "./Store.js";
import type { JSONSchema } from "@store-kit/objects/schema";

const schema: JSONSchema = {
  type: "object",
  properties: {
    players: {
      type: "array",
      "x-storekit-list": "packedlist",
      items: {
        type: "object",
        properties: {
          id: { type: "integer", format: "uint32" },
          score: { type: "integer", format: "uint64" },
        },
      },
    },
  },
};

describe("Store list-layout deltas", () => {
  test("coalesces stale item deltas when a list schema is applied", () => {
    const store = new Store({
      players: [
        { id: 1, score: 100 },
        { id: 2, score: 200 },
      ],
    });
    store.setState((state) => ({
      players: state.players.map((player, index) =>
        index === 0 ? { ...player, score: player.score + 1 } : player,
      ),
    }));
    expect(store.deltas.has("o_players[0].score")).toBe(true);

    store.setSchema(schema);

    expect(Array.from(store.deltas.keys())).toEqual(["o_players"]);
    expect(store.deltas.get("o_players")?.v).toEqual(store.state.players);
  });

  test("does not mark an unchanged list dirty just because schema was set", () => {
    const state = { players: [{ id: 1, score: 100 }] };
    const store = new Store(state);
    store.setSchema(schema);
    expect(store.deltas.size).toBe(0);
  });

  test("marks a deployed list dirty when its storage layout changes", () => {
    const state = { players: [{ id: 1, score: 100 }] };
    const store = new Store(state, { schema });
    store.appId = 42n;
    const superboxSchema = structuredClone(schema);
    const playersSchema = superboxSchema.properties!.players;
    if (playersSchema?.type !== "array") {
      throw new Error("Expected the players schema to be an array");
    }
    playersSchema["x-storekit-list"] = "superbox";

    store.setSchema(superboxSchema);

    expect(store.deltas.get("o_players")?.v).toEqual(state.players);
  });

  test("uses the selected layout for an undeployed storage estimate", () => {
    const state = { players: [{ id: 1, score: 100 }] };
    const compiled = new CompiledSchema(schema);
    const shape = compiled.packed("players")!;
    const store = new Store(state, { schema });
    const schemaMBR =
      PER_BOX +
      PER_UNIT *
        BigInt(
          schemaBoxName(compiled.layoutHash).length + compiled.bytes.length,
        );

    expect(store.toMBR()).toBe(
      100_000n + schemaMBR + freshListMBR("players", 1, shape),
    );
  });
});
