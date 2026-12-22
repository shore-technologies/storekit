/**
 * Typed client for the Registry contract.
 *
 * Registry maps a namespace address to a `DynamicArray[Entry]` of
 * `{ name, app_id, index }` ARC4 structs. Duplicate names are
 * allowed; `index` is an optional ordering hint (`0n` = unordered).
 * Callers only ever write to their own namespace.
 *
 * Two registration paths, no platform fees:
 *
 * - **`register(name, app_id, index)`**:  append an existing Crate
 *   app id (must be a foreign-app reference).
 * - **`register_from_group(name, index)`**:  group with an
 *   `ApplicationCreate` of a Crate; the first matching create in
 *   the group is registered.
 *
 * Both dispatch through the shared private `verifyCrateApp` helper,
 * which byte-compares the target app's programs against the Crate
 * bytecode embedded at compile time (via Puya's
 * `compile(Crate)`). Roll forward to a new Crate by
 * redeploying the Registry.
 *
 * All public mutations (`register`, `register_from_group`,
 * `unregister`, `delete_namespace` namespace-owner branch) are gated
 * by `canActivate(sender)`: the creator always passes; others
 * only when `allow_self_registration == 1`. Flip via
 * `set_allow_self_registration(0)` to pause community writes. Creator
 * endpoints (`set_allow_self_registration`, `reclaim`, creator branch
 * of `delete_namespace`, `on_delete`) bypass the gate.
 *
 * The client is generated from the ARC-56 specification with
 * `@algosdk/typed-client-generator`. In the examples, `sender` is an
 * address with a transaction signer and `algod` is an `algosdk`
 * `Algodv2` client. The transaction composer simulates a group before it
 * sends it and adds the app references that the contract reads, so
 * `appForeignApps` is optional; the examples name it to be explicit.
 *
 * > [!WARNING]
 * > Experimental MVP. Not for production. No guarantees or warranties.
 *
 * @module store-kit/registry
 *
 * @example
 * ## Deploy a Registry
 * ```typescript
 * import { APP_SPEC, RegistryClient } from "@store-kit/registry";
 *
 * const { appId } = await RegistryClient.bareCreate({
 *   arc56: APP_SPEC,
 *   algod,
 *   sender,
 *   templateVariables: { DELETABLE: 1n },
 * });
 * const registry = new RegistryClient({ appId, algod });
 * ```
 *
 * @example
 * ## Public registration of an existing Crate
 * Any sender can register an app they already deployed; the contract
 * verifies it is a canonical Crate via `app_params_get`. The target
 * app must be supplied as a foreign-app reference so the contract
 * can read its programs:
 * ```typescript
 * await registry.call.register({
 *   args: { name: "bear-store", app_id: crateAppId, index: 0n },
 *   appForeignApps: [crateAppId], // the contract reads this app's programs
 *   sender,
 * });
 * ```
 * The bytecode check applies uniformly: there is no creator
 * bypass.
 *
 * @example
 * ## Sender self-registration (group with appl-create)
 * `register_from_group` scans the group for any appl-create whose
 * approval/clear program pages byte-match the embedded Crate. Put the
 * Crate application create and the method call in one
 * `TransactionComposer` group:
 * ```typescript
 * import { TransactionComposer } from "@algosdk/transaction-composer";
 *
 * const group = new TransactionComposer({
 *   getSuggestedParams: () => algod.getTransactionParams().do(),
 * });
 * // The user's own Crate deployment: they will be its on-chain creator.
 * // `crateCreate` holds the compiled Crate programs and state schema.
 * group.addAppCreate(crateCreate);
 * group.addMethodCall(
 *   registry.params.register_from_group({
 *     args: { name: "bear-store", index: 0n },
 *     sender,
 *   }),
 * );
 * await group.execute(algod);
 * ```
 *
 * @example
 * ## Lookup (first match) and full list
 * ```typescript
 * // First entry whose name matches under userAddr's namespace, or 0n.
 * // Read-only methods are simulated; no transaction is submitted.
 * const { returnValue: appId } = await registry.call.lookup({
 *   args: { creator: userAddr.toString(), name: "bear-store" },
 *   sender,
 * });
 *
 * // Full list: useful when duplicate names exist; sort/filter by `index`.
 * const { returnValue: entries } = await registry.call.entries_of({
 *   args: { creator: userAddr.toString() },
 *   sender,
 * });
 * // entries: Array<[name: string, appId: bigint, index: bigint]>
 * ```
 *
 * @example
 * ## Pre-flight bytecode verification
 * `register` always enforces the bytecode check, but the readonly
 * `verify_crate` lets clients pre-flight a candidate `app_id` (e.g.
 * to display a UI indicator) without submitting a write txn:
 * ```typescript
 * const { returnValue: ok } = await registry.call.verify_crate({
 *   args: { app_id: candidate },
 *   appForeignApps: [candidate], // the contract reads this app's programs
 *   sender,
 * });
 * // ok === 1n  →  canonical Crate; safe to call `register`.
 * // ok === 0n  →  not a Crate; `register` would assert.
 * ```
 * All three entry points (`verify_crate`, `register`, and
 * `register_from_group`) dispatch to the same
 * private `verifyCrateApp` helper, so the bytecode-match guarantee is
 * byte-identical across them.
 *
 * @example
 * ## Teardown
 * Algorand fails `DeleteApplication` while the app still owns any
 * boxes, so every outstanding namespace box must be removed before
 * `on_delete`. The Registry creator (or each individual namespace
 * owner) calls `delete_namespace(namespace)` to drop a whole
 * namespace box in one shot:
 * ```typescript
 * // Creator wipes a foreign namespace before deleting the registry.
 * await registry.call.delete_namespace({
 *   args: { namespace: someUser.toString() },
 *   sender,
 * });
 *
 * // Once every namespace is gone, the creator can delete the app.
 * const teardown = new TransactionComposer({
 *   getSuggestedParams: () => algod.getTransactionParams().do(),
 * });
 * teardown.addAppDelete({ appID: registry.appId, sender });
 * await teardown.execute(algod);
 * ```
 */
export * from "@store-kit/contracts/registry";
