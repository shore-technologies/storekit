import { describe, expect, test } from "vitest";

import {
  CompiledSchema,
  compile,
  decodeARC4,
  encodeARC4,
  layoutHashHex,
  parseSchemaUri,
  schemaHashHex,
  splitPath,
} from "./index.js";
import { resolve } from "./resolve.js";
import { arc4FromTransport, arc4ToTransport } from "./codec.js";
import { SchemaCompileError } from "./compile.js";

describe("storekit/objects/schema/compile", () => {
  test("list layouts are explicit and returned with the record shape", () => {
    for (const layout of ["packedlist", "superbox"] as const) {
      const schema = new CompiledSchema({
        type: "object",
        properties: {
          rows: {
            type: "array",
            "x-storekit-list": layout,
            items: { type: "integer", format: "uint64" },
          },
        },
      });
      expect(schema.packed("rows")).toEqual({
        recordSize: 8,
        recordType: "uint64",
        layout,
      });
    }
  });

  test("the old boolean keyword is rejected with a migration hint", () => {
    expect(
      () =>
        new CompiledSchema({
          type: "object",
          properties: {
            rows: {
              type: "array",
              "x-storekit-packed": false,
              items: { type: "integer", format: "uint64" },
            },
          },
        }),
    ).toThrow("use x-storekit-list");
  });

  test("unknown list layouts are rejected", () => {
    expect(() =>
      compile({
        type: "object",
        properties: {
          rows: {
            type: "array",
            "x-storekit-list": "unknown",
            items: { type: "integer", format: "uint64" },
          },
        },
      } as any),
    ).toThrow(
      'x-storekit-list must be "packedlist", "superbox" or "orderedlist"',
    );
  });

  test("compiles the orderedlist layout for fixed-size array records", () => {
    const schema = new CompiledSchema({
      type: "object",
      properties: {
        rows: {
          type: "array",
          "x-storekit-list": "orderedlist",
          items: { type: "integer", format: "uint64" },
        },
      },
    });
    expect(schema.packed("rows")).toMatchObject({
      recordSize: 8,
      recordType: "uint64",
      layout: "orderedlist",
    });
    expect(schema.packedPaths()).toEqual(["rows"]);
  });

  test("limits list records to what one call carries", () => {
    expect(
      () =>
        new CompiledSchema({
          type: "object",
          properties: {
            rows: {
              type: "array",
              "x-storekit-list": "orderedlist",
              items: { type: "string", minLength: 1897, maxLength: 1897 },
            },
          },
        }),
    ).toThrow("between 1 and 1896 bytes");
  });

  test("accepts blob storage only on string fields", () => {
    const schema = new CompiledSchema({
      type: "object",
      properties: {
        body: { type: "string", "x-storekit-box": "blob" },
      },
    });
    expect(schema.blob("body")).toBe(true);
    expect(schema.blobPaths()).toEqual(["body"]);
    expect(
      () =>
        new CompiledSchema({
          type: "object",
          properties: {
            count: {
              type: "integer",
              format: "uint64",
              "x-storekit-box": "blob",
            },
          },
        }),
    ).toThrow('x-storekit-box: "blob" is only supported on string fields');
    expect(
      () =>
        new CompiledSchema({
          type: "object",
          properties: {
            rows: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  body: { type: "string", "x-storekit-box": "blob" },
                },
              },
            },
          },
        }),
    ).toThrow('x-storekit-box: "blob" is not supported inside arrays');
  });

  test("record lists reject records larger than one call carries", () => {
    expect(() =>
      compile(
        {
          type: "array",
          "x-storekit-list": "packedlist",
          items: { type: "string", minLength: 2049, maxLength: 2049 },
        },
        { path: "players" },
      ),
    ).toThrow("between 1 and 1896 bytes");
  });

  test("integer requires format", () => {
    expect(() =>
      // @ts-expect-error intentionally invalid for the test
      compile({ type: "integer" }),
    ).toThrow(SchemaCompileError);
  });

  test("integer uint64", () => {
    const node = compile({ type: "integer", format: "uint64" });
    expect(node.kind).toBe("uint");
    expect(node.arc4).toBe("uint64");
  });

  test("boolean", () => {
    const node = compile({ type: "boolean" });
    expect(node.kind).toBe("bool");
    expect(node.arc4).toBe("bool");
  });

  test("string dynamic", () => {
    const node = compile({ type: "string" });
    expect(node.kind).toBe("string");
    expect(node.arc4).toBe("string");
  });

  test("string static byte[N]", () => {
    const node = compile({ type: "string", minLength: 32, maxLength: 32 });
    expect(node.arc4).toBe("byte[32]");
  });

  test("array dynamic", () => {
    const node = compile({
      type: "array",
      items: { type: "integer", format: "uint8" },
    });
    expect(node.arc4).toBe("uint8[]");
  });

  test("array static", () => {
    const node = compile({
      type: "array",
      items: { type: "integer", format: "uint16" },
      minItems: 4,
      maxItems: 4,
    });
    expect(node.arc4).toBe("uint16[4]");
  });

  test("object → tuple", () => {
    const node = compile({
      type: "object",
      properties: {
        count: { type: "integer", format: "uint64" },
        flag: { type: "boolean" },
      },
    });
    expect(node.arc4).toBe("(uint64,bool)");
  });

  test("object fields are sorted alphabetically", () => {
    const node = compile({
      type: "object",
      properties: {
        zeta: { type: "integer", format: "uint64" },
        alpha: { type: "boolean" },
      },
    });
    expect(node.arc4).toBe("(bool,uint64)");
    expect(
      node.kind === "struct" && node.fields.map(({ name }) => name),
    ).toEqual(["alpha", "zeta"]);
  });

  test("local JSON Pointer references compile and inherit whole boxes", () => {
    const node = compile({
      type: "object",
      properties: {
        bear: {
          $ref: "#/definitions/Bear",
          description: "The lead bear",
        },
      },
      definitions: {
        Bear: {
          type: "object",
          "x-storekit-box": "whole",
          properties: {
            name: { type: "string" },
            count: { type: "integer", format: "uint64" },
          },
        },
      },
    });
    expect(node.arc4).toBe("((uint64,string))");
    expect(node.kind === "struct" && node.fields[0].node.box).toBe("whole");
  });

  test("local references allow a box override but reject shape siblings", () => {
    const schema = {
      type: "object" as const,
      properties: {
        bear: { $ref: "#/$defs/Bear", "x-storekit-box": "leaves" as const },
      },
      $defs: {
        Bear: {
          type: "object" as const,
          "x-storekit-box": "whole" as const,
          properties: { name: { type: "string" as const } },
        },
      },
    };
    const node = compile(schema);
    expect(node.kind === "struct" && node.fields[0].node.box).toBe("leaves");
    expect(() =>
      compile({
        ...schema,
        properties: {
          bear: {
            $ref: "#/$defs/Bear",
            type: "object",
          } as never,
        },
      }),
    ).toThrow("shape keyword 'type'");
  });

  test("local reference cycles fail with a compile error", () => {
    expect(() =>
      compile({
        type: "object",
        properties: { bear: { $ref: "#/$defs/Bear" } },
        $defs: {
          Bear: {
            type: "object",
            properties: { next: { $ref: "#/$defs/Bear" } },
          },
        },
      }),
    ).toThrow("cyclic '$ref'");
  });

  test("linked objects compile as uint64 ids and expose their object schema", () => {
    const schema = new CompiledSchema({
      type: "object",
      properties: {
        location: { $ref: "#/$defs/Location", "x-storekit-link": true },
        entries: {
          type: "array",
          "x-storekit-list": "orderedlist",
          items: { "x-storekit-link": true },
        },
      },
      $defs: {
        Location: {
          type: "object",
          properties: {
            latitude: { type: "integer", format: "uint64" },
            longitude: { type: "integer", format: "uint64" },
          },
        },
      },
    });

    expect(schema.arc4TypeOf("location")).toBe("uint64");
    expect(schema.linkPaths()).toEqual(["entries[*]", "location"]);
    expect(schema.link("location")?.schema?.arc4TypeOf("latitude")).toBe(
      "uint64",
    );
    expect(schema.link("entries.0")).toEqual({ schema: null });
  });

  test("bare links are allowed and non-object link targets are rejected", () => {
    expect(compile({ "x-storekit-link": true }).arc4).toBe("uint64");
    expect(() =>
      compile({ type: "string", "x-storekit-link": true } as never),
    ).toThrow("only supported on object schemas");
    expect(() =>
      compile({
        type: "object",
        properties: {
          location: {
            $ref: "#/$defs/Name",
            "x-storekit-link": true,
          },
        },
        $defs: { Name: { type: "string" } },
      }),
    ).toThrow("only supported on object schemas");
    expect(() =>
      compile({
        type: "object",
        properties: {
          location: {
            $ref: "#/$defs/Location",
            type: "string",
            "x-storekit-link": true,
          } as never,
        },
        $defs: {
          Location: {
            type: "object",
            properties: { latitude: { type: "integer", format: "uint64" } },
          },
        },
      }),
    ).toThrow("shape keyword 'type'");
  });

  test("nested object + array", () => {
    const node = compile({
      type: "object",
      properties: {
        items: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "integer", format: "uint32" },
              name: { type: "string" },
            },
          },
        },
      },
    });
    expect(node.arc4).toBe("((uint32,string)[])");
  });
});

describe("storekit/objects/schema/codec round-trip", () => {
  test("uint64", () => {
    const n = compile({ type: "integer", format: "uint64" });
    const bytes = encodeARC4(42, n);
    expect(decodeARC4(bytes, n)).toBe(42n);
  });

  test("bool", () => {
    const n = compile({ type: "boolean" });
    expect(decodeARC4(encodeARC4(true, n), n)).toBe(true);
    expect(decodeARC4(encodeARC4(false, n), n)).toBe(false);
  });

  test("dynamic string", () => {
    const n = compile({ type: "string" });
    expect(decodeARC4(encodeARC4("Grizzly", n), n)).toBe("Grizzly");
  });

  test("static string with trim", () => {
    const n = compile({ type: "string", minLength: 16, maxLength: 16 });
    const bytes = encodeARC4("Grizzly", n);
    // 16 bytes including 9 NUL pads; decode strips them.
    expect(bytes.byteLength).toBe(16);
    expect(decodeARC4(bytes, n)).toBe("Grizzly");
  });

  test("struct", () => {
    const n = compile({
      type: "object",
      properties: {
        count: { type: "integer", format: "uint64" },
        species: { type: "string" },
        active: { type: "boolean" },
      },
    });
    const value = { count: 5, species: "Grizzly", active: true };
    const bytes = encodeARC4(value, n);
    expect(decodeARC4(bytes, n)).toEqual({
      count: 5n,
      species: "Grizzly",
      active: true,
    });
  });

  test("array of structs", () => {
    const n = compile({
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "integer", format: "uint32" },
          name: { type: "string" },
        },
      },
    });
    const value = [
      { id: 1, name: "alpha" },
      { id: 2, name: "beta" },
    ];
    const bytes = encodeARC4(value, n);
    expect(decodeARC4(bytes, n)).toEqual([
      { id: 1n, name: "alpha" },
      { id: 2n, name: "beta" },
    ]);
  });

  test("missing struct fields fill with zeros", () => {
    const n = compile({
      type: "object",
      properties: {
        count: { type: "integer", format: "uint64" },
        species: { type: "string" },
      },
    });
    const bytes = encodeARC4({ count: 7 } as never, n);
    expect(decodeARC4(bytes, n)).toEqual({ count: 7n, species: "" });
  });
});

describe("storekit/objects/schema/transport", () => {
  test("envelope round-trip", () => {
    const n = compile({ type: "integer", format: "uint64" });
    const bytes = encodeARC4(99, n);
    const wire = arc4ToTransport(bytes, n.arc4);
    const back = arc4FromTransport(wire);
    expect(back).not.toBeNull();
    expect(back!.type).toBe("uint64");
    expect(Array.from(back!.bytes)).toEqual(Array.from(bytes));
  });

  test("legacy JSON payloads are not arc4 envelopes", () => {
    expect(arc4FromTransport(JSON.stringify({ foo: "bar" }))).toBeNull();
    expect(arc4FromTransport('"hello"')).toBeNull();
    expect(arc4FromTransport("42")).toBeNull();
  });
});

describe("storekit/objects/schema/resolve", () => {
  const root = compile({
    type: "object",
    properties: {
      profile: {
        type: "object",
        "x-storekit-box": "whole",
        properties: {
          name: { type: "string" },
          age: { type: "integer", format: "uint8" },
        },
      },
      counters: {
        type: "object",
        properties: {
          a: { type: "integer", format: "uint64" },
          b: { type: "integer", format: "uint64" },
        },
      },
      tags: {
        type: "array",
        items: { type: "string" },
      },
    },
  });

  test("splitPath handles dot + bracket", () => {
    expect(splitPath("a.b.0.c")).toEqual(["a", "b", "0", "c"]);
    expect(splitPath("a.b[0].c")).toEqual(["a", "b", "0", "c"]);
    expect(splitPath("${a.b}[0].c")).toEqual(["a.b", "0", "c"]);
    expect(splitPath("")).toEqual([]);
  });

  test("leaf in 'leaves' subtree", () => {
    const r = resolve(root, "counters.a");
    expect(r).not.toBeNull();
    expect(r!.node.arc4).toBe("uint64");
    expect(r!.box).toBe("leaves");
    expect(r!.boxRoot).toBeNull();
  });

  test("'whole' subtree marks boxRoot", () => {
    const r = resolve(root, "profile.name");
    expect(r).not.toBeNull();
    expect(r!.box).toBe("whole");
    expect(r!.boxRoot).toBe("profile");
    expect(r!.boxRootNode?.arc4).toBe("(uint8,string)");
  });

  test("unknown path returns null", () => {
    expect(resolve(root, "missing")).toBeNull();
    expect(resolve(root, "counters.a.extra")).toBeNull();
  });

  test("array index", () => {
    const r = resolve(root, "tags.0");
    expect(r).not.toBeNull();
    expect(r!.node.arc4).toBe("string");
  });
});

describe("storekit/objects/schema/uri", () => {
  test("parses floating, hash-pinned, version-pinned and fragment URIs", () => {
    expect(parseSchemaUri("storekit://42")).toEqual({
      appId: 42n,
      pin: { kind: "current" },
      pointer: "",
    });
    expect(
      parseSchemaUri(`storekit://42/${"ab".repeat(32)}#/$defs/Bear`),
    ).toEqual({
      appId: 42n,
      pin: { kind: "hash", value: "ab".repeat(32) },
      pointer: "#/$defs/Bear",
    });
    expect(parseSchemaUri("storekit://42/v1.0.0#/$defs/Bear")).toEqual({
      appId: 42n,
      pin: { kind: "version", value: "v1.0.0" },
      pointer: "#/$defs/Bear",
    });
  });

  test("rejects non-StoreKit apps and malformed fragments", () => {
    expect(() => parseSchemaUri("https://example.com/schema")).toThrow(
      "Invalid StoreKit schema URI",
    );
    expect(() => parseSchemaUri("storekit://0")).toThrow(
      "Invalid schema app id",
    );
    expect(() => parseSchemaUri("storekit://42#not-a-pointer")).toThrow(
      "Invalid JSON Pointer",
    );
  });
});

describe("storekit/objects/schema/CompiledSchema", () => {
  const schema = {
    type: "object" as const,
    properties: {
      count: { type: "integer" as const, format: "uint64" as const },
    },
  };
  const URL = "https://example.com/schema.json";
  const cs = new CompiledSchema({ schema, url: URL });

  test("hash is deterministic and 32 bytes", () => {
    const cs2 = new CompiledSchema({ schema, url: URL });
    expect(cs.hash.byteLength).toBe(32);
    expect(Array.from(cs.hash)).toEqual(Array.from(cs2.hash));
  });

  test("different schema → different hash", () => {
    const csOther = new CompiledSchema({
      schema: {
        type: "object",
        properties: {
          count: { type: "integer", format: "uint32" },
        },
      },
      url: URL,
    });
    expect(schemaHashHex(schema)).not.toBe(schemaHashHex(csOther.raw as never));
  });

  test("layout hash is shared by inline and referenced shapes", () => {
    const inline = {
      type: "object" as const,
      properties: {
        bear: {
          type: "object" as const,
          properties: {
            name: { type: "string" as const, description: "The name" },
            count: { type: "integer" as const, format: "uint64" as const },
          },
        },
      },
    };
    const referenced = {
      type: "object" as const,
      properties: {
        bear: { $ref: "#/$defs/Bear", title: "A bear" },
      },
      $defs: {
        Bear: {
          type: "object" as const,
          properties: {
            count: { type: "integer" as const, format: "uint64" as const },
            name: { type: "string" as const },
          },
        },
      },
    };
    expect(layoutHashHex(inline)).toBe(layoutHashHex(referenced));
    expect(schemaHashHex(inline)).not.toBe(schemaHashHex(referenced));
    expect(new CompiledSchema(referenced).layoutHash).toHaveLength(32);
  });

  test("a linked object has a different layout identity from an inline object", () => {
    const inline = {
      type: "object" as const,
      properties: {
        location: {
          type: "object" as const,
          properties: {
            latitude: { type: "integer" as const, format: "uint64" as const },
          },
        },
      },
    };
    const linked = {
      type: "object" as const,
      properties: {
        location: {
          type: "object" as const,
          "x-storekit-link": true as const,
          properties: {
            latitude: { type: "integer" as const, format: "uint64" as const },
          },
        },
      },
    };

    expect(new CompiledSchema(inline).arc4TypeOf("location")).toBe("(uint64)");
    expect(new CompiledSchema(linked).arc4TypeOf("location")).toBe("uint64");
    expect(layoutHashHex(inline)).not.toBe(layoutHashHex(linked));
  });

  test("accepts bare JSONSchema (no url required)", () => {
    // After the schema/contract pivot, the JSON Schema document is a
    // pure client-side concern: URL is no longer required (or persisted
    // on-chain). Both shapes are accepted.
    const bare = new CompiledSchema(schema);
    expect(bare.url).toBe("");
    const withUrl = new CompiledSchema({ schema, url: "" });
    expect(withUrl.url).toBe("");
  });

  test("encodePathBytes / decodePathBytes round-trip", () => {
    const bytes = cs.encodePathBytes("count", 5);
    expect(bytes).not.toBeNull();
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(cs.decodePathBytes("count", bytes!)).toBe(5n);
  });

  test("unknown path returns null (legacy fallback)", () => {
    expect(cs.encodePathBytes("missing", 1)).toBeNull();
    expect(cs.decodePathBytes("missing", new Uint8Array([1]))).toBeNull();
  });

  test("url is exposed as string (informational only)", () => {
    expect(cs.url).toBe(URL);
  });
});
