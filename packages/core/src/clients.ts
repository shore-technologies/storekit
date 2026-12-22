import algosdk, { isValidAddress, type Algodv2 } from "algosdk";
import { CrateClient } from "@store-kit/contracts/crate";

export class NotFoundError extends Error {}

interface CreatedApplication {
  id: bigint | number;
  params?: {
    globalState?: Array<{
      key: Uint8Array | string;
      value: {
        type: number;
        bytes?: Uint8Array | string;
      };
    }>;
  };
}

function toBytes(value: Uint8Array | string | undefined) {
  if (value instanceof Uint8Array) return value;
  return value ? algosdk.base64ToBytes(value) : new Uint8Array();
}

function readGlobalBytes(app: CreatedApplication, name: string) {
  const entry = app.params?.globalState?.find(
    ({ key }) => new TextDecoder().decode(toBytes(key)) === name,
  );
  if (entry?.value.type !== 1) return undefined;
  return new TextDecoder().decode(toBytes(entry.value.bytes));
}

function isMissingApplication(error: unknown) {
  if (!(error instanceof Error)) return false;
  const status = (error as Error & { status?: number }).status;
  return (
    status === 404 ||
    /application.*(not found|does not exist)/i.test(error.message)
  );
}

export async function getClient(
  algod: Algodv2,
  q?: string | bigint | null,
  name?: string,
) {
  if (typeof q === "bigint") {
    try {
      await algod.getApplicationByID(q).do();
    } catch (error) {
      if (isMissingApplication(error)) return null;
      throw error;
    }
    return new CrateClient({ appId: q, algod });
  }
  if (typeof q !== "string") return null;
  if (!isValidAddress(q)) throw new Error("Invalid address");
  if (!name) return null;

  const account = await algod.accountInformation(q).do();
  const app = ((account.createdApps ?? []) as CreatedApplication[])
    .filter(
      (candidate) =>
        readGlobalBytes(candidate, "protocol") === "storekit/1" &&
        readGlobalBytes(candidate, "contract_name") === name,
    )
    .sort((left, right) => {
      const leftId = BigInt(left.id);
      const rightId = BigInt(right.id);
      return leftId === rightId ? 0 : leftId > rightId ? -1 : 1;
    })[0];

  return app ? new CrateClient({ appId: app.id, algod }) : null;
}
