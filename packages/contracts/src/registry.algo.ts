import {
  abimethod,
  Application,
  arc4,
  assert,
  baremethod,
  BoxMap,
  clone,
  compile,
  Contract,
  Global,
  GlobalState,
  gtxn,
  itxn,
  log,
  op,
  TemplateVar,
  Txn,
  Uint64,
} from "@algorandfoundation/algorand-typescript";
import type { bytes, uint64 } from "@algorandfoundation/algorand-typescript";
import { Crate } from "./crate.algo";

/**
 * A registry entry. Names may repeat within a namespace. `index` is an
 * ordering hint, 0 for unordered; the contract does not require it to be
 * unique.
 */
export class Entry extends arc4.Struct<{
  name: arc4.Str;
  app_id: arc4.Uint64;
  index: arc4.Uint64;
}> {}

/**
 * Name registry for Crate deployments.
 *
 * Each namespace is an account; its entries are one box, `reg_` followed by
 * the 32 bytes of the address. A caller writes only to its own namespace,
 * and the creator of the registry is no exception.
 *
 * An app is registered only when its programs are byte-identical to the
 * Crate programs compiled into this contract. `register` adds an existing
 * app; `register_from_group` adds an app that the same group creates.
 *
 * There are no platform fees: a caller pays network fees and the minimum
 * balance of its box.
 */
export class Registry extends Contract {
  entries = BoxMap<bytes, arc4.DynamicArray<Entry>>({ keyPrefix: "reg_" });

  /**
   * 1: any account may change its own namespace. 0: only the creator may
   * change entries, for a curated catalog.
   */
  allow_self_registration = GlobalState<uint64>({
    key: "allow_self_registration",
    initialValue: 1,
  });

  /** Set the switch for public changes, 0 or 1. Creator only. */
  @abimethod({ name: "set_allow_self_registration" })
  setAllowSelfRegistration(enabled: uint64): void {
    assert(Txn.sender === Global.creatorAddress, "registry creator only");
    assert(enabled <= 1, "enabled must be 0 or 1");
    this.allow_self_registration.value = enabled;
  }

  /** Return the switch for public changes, 0 or 1. */
  @abimethod({ name: "get_allow_self_registration", readonly: true })
  getAllowSelfRegistration(): uint64 {
    return this.allow_self_registration.value;
  }

  /** The creator may always change entries; others only while the switch is 1. */
  private canActivate(sender: bytes): boolean {
    if (sender === Global.creatorAddress.bytes) {
      return true;
    }
    return this.allow_self_registration.value === 1;
  }

  /** Append `entry` to the box of `namespace`, creating the box if needed. */
  private append(namespace: bytes, entry: Entry): void {
    if (this.entries(namespace).exists) {
      const existing = clone(this.entries(namespace).value);
      existing.push(clone(entry));
      this.entries(namespace).value = clone(existing);
    } else {
      this.entries(namespace).value = new arc4.DynamicArray<Entry>(
        clone(entry),
      );
    }
  }

  /**
   * Append an existing Crate app to the namespace of the caller.
   *
   * `app_id` must not be 0, must be among the app references of the
   * transaction, and must be a canonical Crate deployment; the creator of
   * the registry is checked too.
   */
  @abimethod()
  register(name: string, app_id: uint64, index: uint64): void {
    assert(
      this.canActivate(Txn.sender.bytes),
      "public registrations are disabled",
    );
    assert(app_id !== 0, "app_id must be non-zero");
    assert(
      this.verifyCrateApp(app_id) === 1,
      "app_id is not a canonical Crate deployment",
    );
    const entry = new Entry({
      name: new arc4.Str(name),
      app_id: new arc4.Uint64(app_id),
      index: new arc4.Uint64(index),
    });
    this.append(Txn.sender.bytes, entry);
    log("Registered name");
  }

  /**
   * Register the Crate app that another transaction of this group creates.
   *
   * Takes the first application-create transaction of the group whose new
   * app is a canonical Crate deployment, and fails if there is none.
   * Returns the id of the registered app.
   */
  @abimethod({ name: "register_from_group" })
  registerFromGroup(name: string, index: uint64): uint64 {
    assert(
      this.canActivate(Txn.sender.bytes),
      "public registrations are disabled",
    );

    let newAppId: uint64 = 0;
    for (let i: uint64 = 0; i < Global.groupSize; i++) {
      if (i === Txn.groupIndex) {
        continue;
      }
      const candidate = gtxn.ApplicationCallTxn(i);
      const createdId = candidate.createdApp.id;
      // The two cheap tests come first: the transaction is a create, and
      // the create succeeded. The comparison of the programs is the costly one.
      if (
        candidate.appId.id === 0 &&
        createdId !== 0 &&
        this.verifyCrateApp(createdId) === 1
      ) {
        newAppId = createdId;
        break;
      }
    }

    assert(newAppId !== 0, "no matching Crate app-create found in group");

    const entry = new Entry({
      name: new arc4.Str(name),
      app_id: new arc4.Uint64(newAppId),
      index: new arc4.Uint64(index),
    });
    this.append(Txn.sender.bytes, entry);
    log("Sender-owned Crate registered");
    return newAppId;
  }

  /**
   * Return the id of the first app named `name` in the namespace of
   * `creator`, or 0 if there is none. `entries_of` lists entries that share
   * a name.
   */
  @abimethod({ readonly: true })
  lookup(creator: arc4.Address, name: string): uint64 {
    if (!this.entries(creator.bytes).exists) {
      return 0;
    }
    const existing = clone(this.entries(creator.bytes).value);
    for (let i: uint64 = 0; i < existing.length; i++) {
      if (existing[i].name.native === name) {
        return existing[i].app_id.asUint64();
      }
    }
    return 0;
  }

  /** Return every entry of the namespace of `creator`; empty if it has none. */
  @abimethod({ name: "entries_of", readonly: true })
  entriesOf(creator: arc4.Address): arc4.DynamicArray<Entry> {
    if (this.entries(creator.bytes).exists) {
      return clone(this.entries(creator.bytes).value);
    }
    return new arc4.DynamicArray<Entry>();
  }

  /**
   * Remove the first entry of the caller's namespace that has both `name`
   * and `app_id`. Does nothing if there is no such entry.
   *
   * The box shrinks or is deleted; the minimum balance that this frees is
   * paid to the creator of the registry.
   */
  @abimethod()
  unregister(name: string, app_id: uint64): void {
    assert(
      this.canActivate(Txn.sender.bytes),
      "public registrations are disabled",
    );
    const namespace = Txn.sender.bytes;
    if (!this.entries(namespace).exists) {
      return;
    }
    const existing = clone(this.entries(namespace).value);
    const length: uint64 = existing.length;
    for (let i: uint64 = 0; i < length; i++) {
      const entry = clone(existing[i]);
      if (entry.name.native === name && entry.app_id.asUint64() === app_id) {
        const mbrBefore: uint64 = Global.currentApplicationAddress.minBalance;
        const rebuilt = new arc4.DynamicArray<Entry>();
        for (let j: uint64 = 0; j < length; j++) {
          if (j !== i) {
            rebuilt.push(clone(existing[j]));
          }
        }
        if (rebuilt.length === 0) {
          this.entries(namespace).delete();
        } else {
          this.entries(namespace).value = clone(rebuilt);
        }
        this.refundFreedBalance(mbrBefore);
        log("Unregistered entry");
        return;
      }
    }
  }

  /**
   * Return 1 if the programs of `appId` are byte-identical to the Crate
   * programs compiled into this contract, else 0. It does not fail, so a
   * group can test several apps. `appId` must be among the app references
   * of the transaction.
   */
  private verifyCrateApp(appId: uint64): uint64 {
    const app = Application(appId);
    const compiled = compile(Crate, {
      templateVars: { DELETABLE: Uint64(1) },
    });
    const expectedPages = compiled.approvalProgram;
    let expectedLength: uint64 = 0;
    for (const page of expectedPages) expectedLength += page.length;
    const actualApproval = app.approvalProgram;
    if (actualApproval.length !== expectedLength) return 0;
    let actualOffset: uint64 = 0;
    for (const page of expectedPages) {
      let pageOffset: uint64 = 0;
      while (pageOffset < page.length) {
        let length: uint64 = page.length - pageOffset;
        if (length > 2048) length = 2048;
        if (
          op.extract(actualApproval, actualOffset, length) !==
          op.extract(page, pageOffset, length)
        ) {
          return 0;
        }
        actualOffset += length;
        pageOffset += length;
      }
    }
    const expectedClear = compiled.clearStateProgram[0];
    if (
      actualOffset === expectedLength &&
      app.clearStateProgram === expectedClear
    ) {
      return 1;
    }
    return 0;
  }

  /** Return 1 if `app_id` is a canonical Crate deployment, else 0. */
  @abimethod({ name: "verify_crate", readonly: true })
  verifyCrate(app_id: uint64): uint64 {
    return this.verifyCrateApp(app_id);
  }

  /** Send `amount` microAlgo from the app account to the creator. Creator only. */
  @abimethod()
  reclaim(amount: uint64): void {
    assert(Txn.sender === Global.creatorAddress);
    itxn
      .payment({
        sender: Global.currentApplicationAddress,
        receiver: Global.creatorAddress,
        amount,
        fee: 0,
      })
      .submit();
  }

  /**
   * Delete the box of a namespace; the minimum balance that this frees is
   * paid to the creator of the registry. Does nothing if there is no box.
   *
   * The creator of the registry may delete any namespace. The owner may
   * delete its own while public changes are allowed.
   */
  @abimethod({ name: "delete_namespace" })
  deleteNamespace(namespace: arc4.Address): void {
    if (Txn.sender !== Global.creatorAddress) {
      assert(
        Txn.sender.bytes === namespace.bytes,
        "registry creator or namespace owner only",
      );
      assert(
        this.canActivate(Txn.sender.bytes),
        "public registrations are disabled",
      );
    }
    if (this.entries(namespace.bytes).exists) {
      const mbrBefore: uint64 = Global.currentApplicationAddress.minBalance;
      this.entries(namespace.bytes).delete();
      this.refundFreedBalance(mbrBefore);
      log("Namespace box deleted");
    }
  }

  /** Pay the creator the drop in the app account's minimum balance since `mbrBefore`. */
  private refundFreedBalance(mbrBefore: uint64): void {
    const mbrAfter: uint64 = Global.currentApplicationAddress.minBalance;
    if (mbrBefore > mbrAfter) {
      itxn
        .payment({
          sender: Global.currentApplicationAddress,
          receiver: Global.creatorAddress,
          amount: mbrBefore - mbrAfter,
          fee: 0,
        })
        .submit();
    }
  }

  /**
   * Delete the registry and send the whole balance of the app account to
   * the creator. Delete every namespace box first: the call fails while the
   * app account still has a box. Deleting an app does not delete its boxes,
   * and their deposit would stay locked.
   */
  @baremethod({ allowActions: "DeleteApplication" })
  onDelete(): void {
    assert(Txn.sender === Global.creatorAddress);
    assert(TemplateVar<uint64>("DELETABLE"));
    // An app account that was never funded has no boxes and reads as 0.
    const [boxes] = op.AcctParams.acctTotalBoxes(
      Global.currentApplicationAddress,
    );
    assert(boxes === 0, "remove every box before deleting");
    itxn
      .payment({
        sender: Global.currentApplicationAddress,
        receiver: Global.creatorAddress,
        amount: 0,
        closeRemainderTo: Global.creatorAddress,
        fee: 0,
      })
      .submit();
  }
}
