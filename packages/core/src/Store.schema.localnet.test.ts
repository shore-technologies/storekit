/**
 * A schema app and the stores that point at it, on the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Store.schema.localnet.test.ts
 */
import { describe, expect, test } from "vitest";
import {
  CompiledSchema,
  fetchSchema,
  layoutHash,
  layoutHashHex,
  readSchemaDocument,
  resolveRefs,
  SchemaPinError,
  type JSONSchema,
  type JSONSchemaObject,
} from "@store-kit/objects/schema";
import { schemaBoxName } from "@store-kit/objects";
import { createLocalnet } from "../test/localnet.js";
import { BearReaderClient } from "../../contracts/clients/bear-reader/client.js";
import { SchemaMismatchError, Store } from "./Store.js";
import { publishSchemaVersion, readSchemaVersion } from "./schemaVersions.js";

/** The document of the schema app: a named shape and a document that uses it. */
const bearSchema = {
  type: "object",
  properties: {
    bear: { $ref: "#/$defs/Bear" },
  },
  $defs: {
    Bear: {
      type: "object",
      "x-storekit-box": "whole",
      properties: {
        species: { type: "string" },
        count: { type: "integer", format: "uint64" },
      },
    },
    Location: {
      type: "object",
      properties: {
        latitude: { type: "integer", format: "uint64" },
        longitude: { type: "integer", format: "uint64" },
      },
    },
  },
} satisfies JSONSchema;

describe.runIf(process.env.STOREKIT_LOCALNET)("schema apps on LocalNet", () => {
  test(
    "a store pins its layout hash, and a foreign $ref resolves through a version tag",
    { timeout: 180_000 },
    async () => {
      const localnet = createLocalnet();
      const { algod } = localnet;
      const deployer = await localnet.generateAccount({ fund: 100_000_000n });

      // The schema app: a Crate of type `schema` whose state is the
      // document. Its own layout hash is that of the document it holds.
      const schemaStore = new Store(bearSchema as Record<string, unknown>);
      schemaStore.setAlgod(algod).setAccount(deployer, false);
      const objectStore = new Store(
        { bear: { species: "Grizzly", count: 5 } },
        { schema: bearSchema },
      );
      objectStore.setAlgod(algod).setAccount(deployer, false);

      try {
        await schemaStore.init(`bear-schema-${Date.now()}`);
        await schemaStore.save();
        const schemaAppId = schemaStore.appId!;
        expect(schemaStore.contractType).toBe("schema");
        expect(schemaStore.schemaHash).toEqual(layoutHash(bearSchema));
        // The schema document is addressable by its layout hash, not an `o_` path.
        expect(
          await readSchemaDocument(algod, schemaAppId, schemaStore.schemaHash),
        ).toEqual(bearSchema);
        const schemaGlobals = (await schemaStore.client!.getState.global())
          .keys;
        expect(schemaGlobals.schema_hash).toEqual(layoutHash(bearSchema));
        const reopenedSchema = await Store.fromApp(algod, schemaAppId);
        expect(reopenedSchema.contractType).toBe("schema");
        expect(reopenedSchema.state).toEqual(bearSchema);
        const namedSchema = new Store<Record<string, unknown>>(
          {},
          { name: schemaStore.contractName },
        );
        namedSchema.setAlgod(algod).setAccount(deployer, false);
        await namedSchema.init();
        expect(namedSchema.contractType).toBe("schema");
        expect(namedSchema.state).toEqual(bearSchema);
        expect(namedSchema.schemaDirty).toBe(false);

        // A version tag is a box beside the document, not a path of it.
        const hash = await publishSchemaVersion({
          algod,
          sender: deployer,
          appId: schemaAppId,
          tag: "v1.0.0",
          schema: bearSchema,
        });
        expect(hash).toEqual(layoutHash(bearSchema));
        expect(await readSchemaVersion(algod, schemaAppId, "v1.0.0")).toEqual(
          hash,
        );
        expect(await readSchemaVersion(algod, schemaAppId, "v9")).toBeNull();
        const fetched = await fetchSchema(algod, schemaAppId, hash);
        expect((fetched as JSONSchemaObject).properties.bear).toEqual(
          bearSchema.$defs.Bear,
        );
        await expect(
          publishSchemaVersion({
            algod,
            sender: deployer,
            appId: schemaAppId,
            tag: "v1.0.0",
            schema: new Uint8Array(32),
          }),
        ).rejects.toThrow("version tag already exists");

        // The object store writes its layout hash to global state and
        // points at the schema app.
        objectStore.setSchemaAppId(schemaAppId);
        await objectStore.init(`bears-${Date.now()}`);
        await objectStore.save();
        expect(objectStore.schemaHash).toEqual(hash);
        expect(objectStore.schemaAppId).toBe(schemaAppId);
        const globals = (await objectStore.client!.getState.global()).keys;
        expect(globals.schema_hash).toEqual(hash);
        expect(globals.schema_app_id).toBe(schemaAppId);

        const opened = await Store.fromApp(algod, objectStore.appId!);
        expect(opened.schema?.layoutHash).toEqual(hash);
        expect(opened.schemaHash).toEqual(hash);
        expect(opened.schemaOutdated).toBe(false);
        expect(opened.state).toMatchObject({
          bear: { species: "Grizzly", count: 5 },
        });

        const { appClient: reader } = await BearReaderClient.create.bare({
          algod,
          sender: deployer,
          note: new TextEncoder().encode(`bear-reader:${Date.now()}`),
        });
        const foreignResources = {
          appForeignApps: [objectStore.appId!],
          boxes: [
            {
              appIndex: objectStore.appId!,
              name: new TextEncoder().encode("o_bear"),
            },
          ],
        };
        const readResult = await reader.call.count({
          ...foreignResources,
          args: {
            storeApp: objectStore.appId!,
            expectedHash: hash,
            path: "bear",
          },
          sender: deployer,
        });
        expect(readResult.returnValue).toBe(5n);
        await expect(
          reader.call.count({
            ...foreignResources,
            args: {
              storeApp: objectStore.appId!,
              expectedHash: new Uint8Array(32),
              path: "bear",
            },
            sender: deployer,
          }),
        ).rejects.toThrow("schema hash mismatch");

        // A second client of the same store finds the hash on init.
        const again = new Store(
          { bear: { species: "", count: 0 } },
          { schema: bearSchema },
        );
        again.setAlgod(algod).setAccount(deployer, false);
        await again.init(objectStore.contractName);
        expect(again.appId).toBe(objectStore.appId);
        expect(again.schemaHash).toEqual(hash);
        expect(again.schemaDirty).toBe(false);

        const nextSchema: JSONSchema = {
          ...bearSchema,
          properties: {
            ...bearSchema.properties,
            habitat: { type: "string" as const },
          },
        };
        schemaStore.setState(nextSchema as unknown as Record<string, unknown>);
        await schemaStore.save();
        await expect(Store.fromApp(algod, objectStore.appId!)).rejects.toThrow(
          SchemaMismatchError,
        );
        const outdated = await Store.fromApp(algod, objectStore.appId!, {
          allowOutdated: true,
        });
        expect(outdated.schemaOutdated).toBe(true);
        expect(outdated.schema?.layoutHash).toEqual(hash);

        // A consumer references the shape by tag, by hash and floating.
        for (const pin of ["", `/${layoutHashHex(bearSchema)}`, "/v1.0.0"]) {
          const consumer = await resolveRefs(
            {
              type: "object",
              properties: {
                lead: {
                  $ref: `storekit://${schemaAppId}${pin}#/$defs/Bear`,
                  description: "The lead bear",
                },
              },
            } satisfies JSONSchema,
            { algod },
          );
          const compiled = new CompiledSchema(consumer);
          expect(compiled.resolve("lead")?.node.arc4).toBe("(uint64,string)");
          expect(compiled.resolve("lead")?.box).toBe("whole");
          expect(consumer.properties.lead).toMatchObject({
            type: "object",
            description: "The lead bear",
          });
        }
        // A pin to another hash is refused.
        await expect(
          resolveRefs(
            {
              type: "object",
              properties: {
                lead: {
                  $ref: `storekit://${schemaAppId}/${"ab".repeat(32)}#/$defs/Bear`,
                },
              },
            } satisfies JSONSchema,
            { algod },
          ),
        ).rejects.toThrow(SchemaPinError);

        // The schema app still holds its `v_` tag: destroy removes it too.
        await objectStore.destroy(objectStore.state);
        await schemaStore.destroy(schemaStore.state);
        await expect(
          algod.getApplicationByID(schemaAppId).do(),
        ).rejects.toThrow("application does not exist");
      } finally {
        if (objectStore.appId !== null) {
          await objectStore.destroy(objectStore.state).catch(() => {});
        }
        if (schemaStore.appId !== null) {
          await schemaStore.destroy(schemaStore.state).catch(() => {});
        }
      }
    },
  );

  test(
    "one Crate stores its schema, and a linked object opens through a foreign schema ref",
    { timeout: 180_000 },
    async () => {
      const localnet = createLocalnet();
      const { algod } = localnet;
      const deployer = await localnet.generateAccount({ fund: 100_000_000n });
      const locationShape: JSONSchema = {
        type: "object",
        properties: {
          latitude: { type: "integer", format: "uint64" },
          longitude: { type: "integer", format: "uint64" },
        },
      };
      const locationSchemaApp = new Store({
        type: "object",
        properties: {
          location: {
            $ref: "#/$defs/Location",
            "x-storekit-link": true,
          },
        },
        $defs: { Location: locationShape },
      });
      locationSchemaApp.setAlgod(algod).setAccount(deployer, false);
      const locationStore = new Store(
        { latitude: 37, longitude: 122 },
        { schema: locationShape },
      );
      locationStore.setAlgod(algod).setAccount(deployer, false);
      let linkedParent: Store<Record<string, unknown>> | null = null;
      let parent: Store<any> | null = null;

      try {
        await locationSchemaApp.init(`location-schema-${Date.now()}`);
        await locationSchemaApp.save();
        const schemaAppId = locationSchemaApp.appId!;
        await publishSchemaVersion({
          algod,
          sender: deployer,
          appId: schemaAppId,
          tag: "v1.0.0",
          schema: locationSchemaApp.state as JSONSchema,
        });
        const parentSchema = await resolveRefs(
          {
            type: "object",
            properties: {
              location: {
                $ref: `storekit://${schemaAppId}/v1.0.0#/$defs/Location`,
                "x-storekit-link": true as const,
              },
            },
          },
          { algod },
        );
        parent = new Store({ location: 0 }, { schema: parentSchema });
        parent.setAlgod(algod).setAccount(deployer, false);
        await locationStore.init(`location-${Date.now()}`);
        await locationStore.save();
        await parent.init(`map-${Date.now()}`);
        await parent.setLink("location", locationStore);
        await parent.save();

        expect(parent.contractType).toBe("schema-object");
        expect(parent.schema?.arc4TypeOf("location")).toBe("uint64");
        expect(parent.state.location).toBe(Number(locationStore.appId));
        linkedParent = await Store.fromApp(algod, parent.appId!);
        expect(
          linkedParent.schema?.link("location")?.schema?.layoutHash,
        ).toEqual(locationStore.schema!.layoutHash);
        const openedLocation = await linkedParent.link("location");
        expect(openedLocation?.appId).toBe(locationStore.appId);
        expect(openedLocation?.state).toEqual({ latitude: 37, longitude: 122 });

        await expect(
          parent.setLink("location", locationSchemaApp),
        ).rejects.toBeInstanceOf(SchemaMismatchError);

        await parent.destroy(parent.state);
        await locationStore.destroy(locationStore.state);
        await locationSchemaApp.destroy(locationSchemaApp.state);
      } finally {
        if (parent) await parent.destroy(parent.state);
        if (locationStore.appId !== null) {
          await locationStore.destroy(locationStore.state);
        }
        if (locationSchemaApp.appId !== null) {
          await locationSchemaApp.destroy(locationSchemaApp.state);
        }
      }
    },
  );

  // One group carries a document up to about 25 KiB; a longer one is
  // published in groups of its own before the save.
  test.each([
    ["in the group of the save", 120],
    ["in groups of its own", 570],
  ])(
    "a new store publishes a schema document above 4,096 bytes %s",
    { timeout: 240_000 },
    async (_how, fields) => {
      const localnet = createLocalnet();
      const { algod } = localnet;
      const deployer = await localnet.generateAccount({ fund: 80_000_000n });
      const schema = {
        type: "object" as const,
        properties: Object.fromEntries(
          Array.from({ length: fields }, (_, index) => [
            `field_number_${String(index).padStart(4, "0")}`,
            { type: "integer" as const, format: "uint64" as const },
          ]),
        ),
      };
      const document = new CompiledSchema(schema);
      expect(document.bytes.length).toBeGreaterThan(4096);
      expect(document.bytes.length).toBeLessThanOrEqual(32768);

      const store = new Store<Record<string, unknown>>(
        { field_number_0000: 1 },
        { schema },
      );
      store.setAlgod(algod).setAccount(deployer, false);
      try {
        await store.init(`large-schema-${fields}-${Date.now()}`);
        await store.save();
        expect(store.dirty).toBe(false);
        expect(store.schemaDirty).toBe(false);
        const box = await algod
          .getApplicationBoxByName(
            store.appId!,
            schemaBoxName(document.layoutHash),
          )
          .do();
        expect(box.value).toEqual(document.bytes);
        // The save leaves the app account at its minimum.
        const account = await algod
          .accountInformation(store.client!.appAddress.toString())
          .do();
        expect(account.amount).toBe(account.minBalance);
      } finally {
        if (store.appId !== null) await store.destroy(store.state);
      }
    },
  );
});
