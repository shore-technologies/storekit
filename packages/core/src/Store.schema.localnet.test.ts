/**
 * A schema app and the stores that point at it, on the StoreKit LocalNet
 * (`npm run localnet:up`):
 *
 *   STOREKIT_LOCALNET=1 npx vitest run src/Store.schema.localnet.test.ts
 */
import { describe, expect, test } from "vitest";
import { fromBoxes } from "@store-kit/objects";
import {
  CompiledSchema,
  layoutHash,
  layoutHashHex,
  resolveRefs,
  SchemaPinError,
  type JSONSchema,
} from "@store-kit/objects/schema";
import { createLocalnet } from "../test/localnet.js";
import { BearReaderClient } from "../../contracts/clients/bear-reader/client.js";
import { Store } from "./Store.js";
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
      const schemaStore = new Store(bearSchema as Record<string, unknown>, {
        contractType: "schema",
      });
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
        // The document comes back from the boxes as it was written.
        expect(await fromBoxes(algod, schemaAppId)).toEqual(bearSchema);
        const schemaGlobals = (await schemaStore.client!.getState.global())
          .keys;
        expect(schemaGlobals.schema_hash).toEqual(layoutHash(bearSchema));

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
        expect(await fromBoxes(algod, schemaAppId)).toEqual(bearSchema);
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
});
