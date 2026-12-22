/**
 * Default export includes the contract class and the types used by the contract class.
 *
 * > [!WARNING]
 * > This contract is experimental and may be subject to change.
 * > It is the minimal viable product (MVP) for the Crate application.
 * > It is not recommended for production use, it does not include any guarantees or warranties.
 *
 * @module store-kit/contracts/crate
 *
 * @example
 * ## Basic Usage
 * ```typescript
 * // Example Imports
 * import {APP_SPEC, CrateClient} from "@store-kit/contracts/crate";
 * import algosdk from "algosdk";
 *
 * const algod = new algosdk.Algodv2(token, server, port)
 *
 * // Create the application; `deployer` is an address with a transaction signer
 * const {appId} = await CrateClient.bareCreate({
 *   arc56: APP_SPEC,
 *   algod,
 *   sender: deployer,
 *   templateVariables: {DELETABLE: 1n},
 * })
 *
 * // Bind the typed client to the application
 * const client = new CrateClient({appId, algod})
 * ```
 */
export * from "./client.js";
