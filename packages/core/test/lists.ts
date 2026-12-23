import { TransactionComposer } from "@algosdk/transaction-composer";
import type { EngineCall } from "@store-kit/objects";
import type { CrateClient } from "@store-kit/contracts/crate";
import type { Algodv2 } from "algosdk";

type Sender = Parameters<CrateClient["call"]["list_drop"]>[0]["sender"];

let nonce = 0;

/**
 * Send one call of the list engine to a crate. The typed client simulates
 * the call first and so finds the boxes and the fee of the call itself.
 */
export function sendListCall(
  client: CrateClient,
  sender: Sender,
  name: string,
  call: EngineCall,
) {
  // Two equal calls in one round would be the same transaction.
  const common = {
    sender,
    note: new TextEncoder().encode(`list:${Date.now()}:${nonce++}`),
  };
  switch (call.kind) {
    case "create":
      return client.call.list_create({
        args: {
          name,
          item_size: BigInt(call.itemSize),
          record_size: BigInt(call.recordSize),
          record_type: call.recordType,
        },
        ...common,
      });
    case "insert":
      return client.call.list_insert({
        args: {
          name,
          page: BigInt(call.page),
          fresh: call.fresh,
          offset: BigInt(call.offset),
          items: call.items,
          records: call.records,
        },
        ...common,
      });
    case "remove":
      return client.call.list_remove({
        args: {
          name,
          page: BigInt(call.page),
          offset: BigInt(call.offset),
          n: BigInt(call.n),
          ids: call.ids,
        },
        ...common,
      });
    case "set":
      return client.call.list_set({
        args: {
          name,
          page: BigInt(call.page),
          at: BigInt(call.at),
          data: call.data,
        },
        ...common,
      });
    case "move":
      return client.call.list_move({
        args: {
          name,
          from_page: BigInt(call.fromPage),
          from_offset: BigInt(call.fromOffset),
          n: BigInt(call.n),
          to_page: BigInt(call.toPage),
          to_fresh: call.toFresh,
          to_offset: BigInt(call.toOffset),
        },
        ...common,
      });
    case "drop":
      return client.call.list_drop({
        args: { name, max_boxes: BigInt(call.maxBoxes) },
        ...common,
      });
  }
}

/** Add a list call to the group of `composer`. */
export function addListCall(
  composer: TransactionComposer,
  client: CrateClient,
  sender: Sender,
  name: string,
  call: EngineCall,
): void {
  const common = {
    sender,
    note: new TextEncoder().encode(`list:${Date.now()}:${nonce++}`),
  };
  const { params } = client;
  switch (call.kind) {
    case "create":
      composer.addMethodCall(
        params.list_create({
          args: {
            name,
            item_size: BigInt(call.itemSize),
            record_size: BigInt(call.recordSize),
            record_type: call.recordType,
          },
          ...common,
        }),
      );
      return;
    case "insert":
      composer.addMethodCall(
        params.list_insert({
          args: {
            name,
            page: BigInt(call.page),
            fresh: call.fresh,
            offset: BigInt(call.offset),
            items: call.items,
            records: call.records,
          },
          ...common,
        }),
      );
      return;
    case "remove":
      composer.addMethodCall(
        params.list_remove({
          args: {
            name,
            page: BigInt(call.page),
            offset: BigInt(call.offset),
            n: BigInt(call.n),
            ids: call.ids,
          },
          ...common,
        }),
      );
      return;
    case "set":
      composer.addMethodCall(
        params.list_set({
          args: {
            name,
            page: BigInt(call.page),
            at: BigInt(call.at),
            data: call.data,
          },
          ...common,
        }),
      );
      return;
    case "move":
      composer.addMethodCall(
        params.list_move({
          args: {
            name,
            from_page: BigInt(call.fromPage),
            from_offset: BigInt(call.fromOffset),
            n: BigInt(call.n),
            to_page: BigInt(call.toPage),
            to_fresh: call.toFresh,
            to_offset: BigInt(call.toOffset),
          },
          ...common,
        }),
      );
      return;
    case "drop":
      composer.addMethodCall(
        params.list_drop({
          args: { name, max_boxes: BigInt(call.maxBoxes) },
          ...common,
        }),
      );
      return;
  }
}

/**
 * Opcodes that a list call uses on the chain as it is: a simulation with
 * budget to spare, so that the call buys none. Nothing is sent.
 */
export async function listCallOpcodes(
  client: CrateClient,
  algod: Algodv2,
  sender: Sender,
  name: string,
  call: EngineCall,
): Promise<number> {
  const composer = new TransactionComposer({
    getSuggestedParams: () => algod.getTransactionParams().do(),
  });
  addListCall(composer, client, sender, name, call);
  const { simulateResponse } = await composer.simulate(algod, {
    extraOpcodeBudget: 300_000,
    allowUnnamedResources: true,
  });
  const [group] = simulateResponse.txnGroups;
  if (group.failureMessage) throw new Error(group.failureMessage);
  return Number(group.appBudgetConsumed ?? 0);
}
