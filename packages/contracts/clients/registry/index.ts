/**
 * Typed client for the Registry contract, generated from its ARC-56
 * specification. `@store-kit/registry` exports the same client and documents
 * the contract and its methods.
 *
 * > [!WARNING]
 * > Experimental MVP. Not for production. No guarantees or warranties.
 *
 * @module store-kit/contracts/registry
 *
 * @example
 * ## Basic Usage
 * ```typescript
 * import { APP_SPEC, RegistryClient } from "@store-kit/contracts/registry";
 *
 * // `sender` is an address with a transaction signer
 * const { appId } = await RegistryClient.bareCreate({
 *   arc56: APP_SPEC,
 *   algod,
 *   sender,
 *   templateVariables: { DELETABLE: 1n },
 * });
 * const registry = new RegistryClient({ appId, algod });
 * ```
 */
export * from "./client.js";
