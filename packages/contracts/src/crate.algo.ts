import {
  abimethod,
  assert,
  baremethod,
  BoxMap,
  Bytes,
  Contract,
  emit,
  ensureBudget,
  Global,
  GlobalState,
  itxn,
  op,
  OpUpFeeSource,
  TemplateVar,
  Txn,
} from "@algorandfoundation/algorand-typescript";
import type { bytes, uint64 } from "@algorandfoundation/algorand-typescript";
import * as engine from "./list/engine.algo";

/** A box was written. `digest` is the SHA-256 of the bytes that the call wrote. */
type Written = { path: string; length: uint64; digest: bytes<32> };

/** A box was deleted. */
type Removed = { path: string };

/**
 * Object Storage on Algorand
 *
 * A StoreKit crate that only its creator can write. Each box is one path of
 * the stored document: the box name is `o_<path>`.
 *
 * Every write leaves an ARC-28 event. `Written(string,uint64,byte[32])`
 * carries the path, the length of the box after the call and the SHA-256 of
 * the bytes that the call wrote; `Removed(string)` carries the path of a box
 * that the call deleted. The values themselves are in the call arguments.
 *
 * A crate also holds lists: sequences of fixed-size records and byte
 * strings larger than a box. Every list layout is the one engine of
 * `list/engine.algo.ts` behind the `list_*` calls, and its boxes are named
 * `<prefix><path>.meta`, `<prefix><path>[n]` and `<prefix><path>.slots[n]`
 * with a prefix other than `o_`. A list is read from its boxes; the list
 * calls leave no event.
 */
export class Crate extends Contract {
  /**
   * Boxes that hold a JSON-envelope value as UTF-8 text. Paths that the
   * caller's JSON Schema does not cover are written with `set` and read with
   * `get`.
   */
  public = BoxMap<string, string>({ keyPrefix: "o_" });

  /**
   * The same boxes as `public`, read and written as raw bytes. Paths that the
   * caller's JSON Schema covers hold ARC-4 bytes, written with `set_bytes`, so
   * that another contract can decode the box without a JSON envelope.
   */
  bin = BoxMap<string, bytes>({ keyPrefix: "o_" });

  /** Human-readable name of this instance, for example `bear-store`. Empty when unset. */
  contract_name = GlobalState<bytes>({
    key: "contract_name",
    initialValue: Bytes(""),
  });

  /**
   * `object` holds data, `schema-object` holds data and a local `d_`
   * document, and `schema` holds only a schema document.
   */
  contract_type = GlobalState<bytes>({
    key: "contract_type",
    initialValue: Bytes("object"),
  });

  /**
   * The Crate app of type `schema` whose boxes hold the JSON Schema of this
   * store; 0 when the store has no schema. Clients watch this value and the
   * boxes of the schema app; `schema_hash` holds the ARC4 layout hash.
   */
  schema_app_id = GlobalState<uint64>({
    key: "schema_app_id",
    initialValue: 0,
  });

  /** ARC4 layout hash bound to this crate; empty when no schema is configured. */
  schema_hash = GlobalState<bytes>({
    key: "schema_hash",
    initialValue: Bytes(""),
  });

  /** Immutable version-tag to layout-hash mapping, separate from `o_` paths. */
  versions = BoxMap<string, bytes>({ keyPrefix: "v_" });

  /** Content-addressed schema documents, keyed by their 32-byte layout hash. */
  definitions = BoxMap<bytes, bytes>({ keyPrefix: "d_" });

  /**
   * Protocol declaration, `storekit/1`: tells explorers and indexers that
   * this app is a StoreKit store whose boxes are `o_<path>` and whose
   * mutations are the `set`, `set_bytes`, `remove` and `concat` calls, so
   * its state at any round can be rebuilt by replaying them. Written on
   * create, never changed.
   */
  protocol = GlobalState<bytes>({
    key: "protocol",
    initialValue: Bytes("storekit/1"),
  });

  /** Set the required human-readable contract name. Creator only. */
  @abimethod({ name: "set_contract_name" })
  setContractName(name: bytes): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    assert(name !== Bytes(""), "contract_name must not be empty");
    this.contract_name.value = name;
  }

  /** Set the contract type. Creator only. */
  @abimethod({ name: "set_contract_type" })
  setContractType(contract_type: bytes): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    assert(
      contract_type === Bytes("object") ||
        contract_type === Bytes("schema-object") ||
        contract_type === Bytes("schema"),
      "contract_type must be 'object', 'schema-object' or 'schema'",
    );
    this.contract_type.value = contract_type;
  }

  /**
   * Bind the schema app, or clear the binding with 0. Creator only. The app
   * is expected to be a Crate instance of type `schema`.
   */
  @abimethod({ name: "set_schema_app_id" })
  setSchemaAppId(app_id: uint64): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    this.schema_app_id.value = app_id;
  }

  /** Keep the ARC4 layout hash consumers must compare before decoding. */
  @abimethod({ name: "set_schema_hash" })
  setSchemaHash(hash: bytes): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    assert(
      hash.length === 0 || hash.length === 32,
      "schema_hash must be 32 bytes",
    );
    this.schema_hash.value = hash;
  }

  /** Return the ARC4 layout hash, or empty bytes when no schema is bound. */
  @abimethod({ name: "get_schema_hash", readonly: true })
  getSchemaHash(): bytes {
    return this.schema_hash.value;
  }

  /** Store the first chunk of a canonical schema document in `d_<hash>`. */
  @abimethod({ name: "set_schema" })
  setSchema(hash: bytes<32>, document: bytes): void {
    this.onlyNamedCreator();
    this.assertCanStoreSchema();
    assert(document.length > 0, "schema document must not be empty");
    assert(document.length <= 1800, "schema chunk is too large");
    assert(!this.definitions(hash).exists, "schema document already exists");
    this.definitions(hash).value = document;
  }

  /** Append a further chunk to a schema document already stored in `d_`. */
  @abimethod({ name: "append_schema" })
  appendSchema(hash: bytes<32>, chunk: bytes): void {
    this.onlyNamedCreator();
    this.assertCanStoreSchema();
    assert(this.definitions(hash).exists, "schema document does not exist");
    assert(chunk.length > 0, "schema chunk must not be empty");
    assert(chunk.length <= 1800, "schema chunk is too large");
    // The box grows in place. A document that is read to the stack and
    // written back ends at the 4,096 bytes of a stack value.
    const current: uint64 = this.definitions(hash).length;
    assert(current + chunk.length <= 32768, "schema document is too large");
    this.definitions(hash).resize(current + chunk.length);
    this.definitions(hash).replace(current, chunk);
  }

  /** Remove a schema document in `d_`. Creator only. */
  @abimethod({ name: "remove_schema" })
  removeSchema(hash: bytes<32>): void {
    this.onlyNamedCreator();
    if (this.definitions(hash).exists) this.definitions(hash).delete();
  }

  /** Enable or disable read-only access to this app's boxes from other apps. */
  @abimethod({ name: "set_foreign_reads" })
  setForeignReads(enabled: boolean): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    op.AppParamsSet.appForeignBoxReads(enabled);
  }

  /** Publish a write-once version tag in the reserved `v_` box namespace. */
  @abimethod({ name: "set_version" })
  setVersion(tag: string, hash: bytes): void {
    this.onlyNamedCreator();
    assert(Bytes(tag).length > 0, "version tag must not be empty");
    assert(Bytes(tag).length <= 62, "version tag is too long");
    assert(hash.length === 32, "version hash must be 32 bytes");
    assert(!this.versions(tag).exists, "version tag already exists");
    this.versions(tag).value = hash;
  }

  /** Read the hash pinned to a version tag. */
  @abimethod({ name: "get_version", readonly: true })
  getVersion(tag: string): bytes {
    assert(this.versions(tag).exists, "version tag does not exist");
    return this.versions(tag).value;
  }

  /** Remove a version tag so the crate can be deleted. Creator only. */
  @abimethod({ name: "remove_version" })
  removeVersion(tag: string): void {
    this.onlyNamedCreator();
    if (this.versions(tag).exists) this.versions(tag).delete();
  }

  /** Return the human-readable contract name, or empty bytes if unset. */
  @abimethod({ name: "get_contract_name", readonly: true })
  getContractName(): bytes {
    return this.contract_name.value;
  }

  /** Return the contract type, `object` or `schema`. */
  @abimethod({ name: "get_contract_type", readonly: true })
  getContractType(): bytes {
    return this.contract_type.value;
  }

  /** Return the bound schema app id, or 0 if unbound. */
  @abimethod({ name: "get_schema_app_id", readonly: true })
  getSchemaAppId(): uint64 {
    return this.schema_app_id.value;
  }

  /**
   * Delete the application and send the whole balance of the app account to
   * the creator, including the 0.1 Algo minimum balance that `reclaim`
   * cannot release.
   *
   * Remove every box first, in an earlier call or earlier in the same group:
   * the call fails while the app account still has a box, of a field or of a
   * record list. Deleting an app does not delete its boxes, and their deposit
   * would stay locked.
   */
  @baremethod({ allowActions: "DeleteApplication" })
  onDelete(): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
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

  /** Write a JSON-envelope value to `path`. Creator only. */
  @abimethod()
  set(path: string, value: string): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    this.assertCanStoreData();
    assert(this.contract_name.value !== Bytes(""), "contract_name is required");
    this.public(path).value = value;
    const written = Bytes(value);
    emit<Written>({
      path,
      length: written.length,
      digest: op.sha256(written),
    });
  }

  /** Read a field via Algod off chain or as a fallback for older Crates. */
  @abimethod({ readonly: true })
  get(path: string): string {
    assert(this.public(path).exists, "the box does not exist");
    return this.public(path).value;
  }

  /** Delete the box at `path`, if there is one. Creator only. */
  @abimethod()
  remove(path: string): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    this.assertCanStoreData();
    assert(this.contract_name.value !== Bytes(""), "contract_name is required");
    if (this.public(path).exists) {
      this.public(path).delete();
      emit<Removed>({ path });
    }
  }

  /**
   * Write raw ARC-4 bytes to `path`, for a path that the schema covers. The
   * boxes are the ones that `set` writes; only the type of the value differs.
   */
  @abimethod({ name: "set_bytes" })
  setBytes(path: string, value: bytes): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    this.assertCanStoreData();
    assert(this.contract_name.value !== Bytes(""), "contract_name is required");
    this.bin(path).value = value;
    emit<Written>({ path, length: value.length, digest: op.sha256(value) });
  }

  /** Read raw field bytes via Algod off chain or for older Crates. */
  @abimethod({ name: "get_bytes", readonly: true })
  getBytes(path: string): bytes {
    assert(this.bin(path).exists, "the box does not exist");
    return this.bin(path).value;
  }

  /** Append `value` to the box at `path`, which must exist. Creator only. */
  @abimethod()
  concat(path: string, value: string): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    this.assertCanStoreData();
    assert(this.contract_name.value !== Bytes(""), "contract_name is required");
    assert(this.public(path).exists, "the box does not exist");
    // In place, as a schema document grows: a box can pass the 4,096 bytes
    // of a stack value.
    const current: uint64 = this.bin(path).length;
    this.bin(path).resize(current + Bytes(value).length);
    this.bin(path).replace(current, Bytes(value));
    emit<Written>({
      path,
      length: this.bin(path).length,
      digest: op.sha256(Bytes(value)),
    });
  }

  /** Fails unless the creator calls and the crate has a name. */
  private onlyNamedCreator(): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    assert(this.contract_name.value !== Bytes(""), "contract_name is required");
  }

  private assertCanStoreData(): void {
    assert(
      this.contract_type.value !== Bytes("schema"),
      "schema crates cannot store object data",
    );
  }

  private assertCanStoreSchema(): void {
    assert(
      this.contract_type.value === Bytes("schema") ||
        this.contract_type.value === Bytes("schema-object"),
      "schema documents require contract_type 'schema' or 'schema-object'",
    );
  }

  /**
   * The box-name stem of a list, as bytes. Creator only. The `o_` boxes of
   * the document are out of reach of the list calls.
   */
  private stem(name: string): bytes {
    this.onlyNamedCreator();
    this.assertCanStoreData();
    const stem = Bytes(name);
    assert(
      op.extract(stem, 0, 2) !== Bytes("o_"),
      "o_ boxes are written with set",
    );
    return stem;
  }

  /**
   * Leave every later transaction of the group the opcode budget that it
   * brought. The budget of a group is one pool: a list call that needs more
   * than its own 700 opcodes buys more, but only once the pool is low, so it
   * first spends what the later calls of the group brought. Those calls do
   * not all buy budget, and would fail. A call that used less than it
   * brought buys nothing here.
   *
   * The call itself still has to return, which takes up to 9 opcodes: the
   * last 20 are for that.
   */
  private leaveBudget(): void {
    ensureBudget(
      700 * (Global.groupSize - Txn.groupIndex - 1) + 20,
      OpUpFeeSource.GroupCredit,
    );
  }

  /**
   * Create the empty list `name`. `item_size` is the width of an item of
   * its sequence and `record_size` the size of a record of its slot store;
   * one of the two may be 0. `record_type` is the ARC-4 type of a record,
   * kept for readers. Creator only.
   */
  @abimethod({ name: "list_create" })
  listCreate(
    name: string,
    item_size: uint64,
    record_size: uint64,
    record_type: string,
  ): void {
    engine.create(this.stem(name), item_size, record_size, Bytes(record_type));
    this.leaveBudget();
  }

  /**
   * Add to the list `name`. With a sequence, `items` go to `offset` of
   * page `page` of the directory; with `fresh`, a new page is first put
   * at that place. With a slot store, `items` are slot ids and `records`
   * the records that they get. Creator only.
   */
  @abimethod({ name: "list_insert" })
  listInsert(
    name: string,
    page: uint64,
    fresh: boolean,
    offset: uint64,
    items: bytes,
    records: bytes,
  ): void {
    engine.insert(this.stem(name), page, fresh, offset, items, records);
    this.leaveBudget();
  }

  /**
   * Remove from the list `name`. With a sequence: `n` items at `offset`
   * of page `page`, and the slots that they name. Without one: the slots
   * named by `ids`. Creator only.
   */
  @abimethod({ name: "list_remove" })
  listRemove(
    name: string,
    page: uint64,
    offset: uint64,
    n: uint64,
    ids: bytes,
  ): void {
    engine.remove(this.stem(name), page, offset, n, ids);
    this.leaveBudget();
  }

  /**
   * Overwrite in the list `name`. With a slot store: the record of the
   * live slot `at`. Without one: the items at `at` of page `page`.
   * Creator only.
   */
  @abimethod({ name: "list_set" })
  listSet(name: string, page: uint64, at: uint64, data: bytes): void {
    engine.set(this.stem(name), page, at, data);
    this.leaveBudget();
  }

  /**
   * Move `n` items of the sequence of the list `name`. The target is
   * named as the directory is once the items are taken out. Creator only.
   */
  @abimethod({ name: "list_move" })
  listMove(
    name: string,
    from_page: uint64,
    from_offset: uint64,
    n: uint64,
    to_page: uint64,
    to_fresh: boolean,
    to_offset: uint64,
  ): void {
    engine.move(
      this.stem(name),
      from_page,
      from_offset,
      n,
      to_page,
      to_fresh,
      to_offset,
    );
    this.leaveBudget();
  }

  /**
   * Delete up to `max_boxes` boxes of the list `name`, the meta box last.
   * Returns 1 while boxes are left; call again until it returns 0. Creator
   * only.
   */
  @abimethod({ name: "list_drop" })
  listDrop(name: string, max_boxes: uint64): uint64 {
    const left = engine.drop(this.stem(name), max_boxes);
    this.leaveBudget();
    return left;
  }

  /** Send `amount` microAlgo from the app account to the creator. Creator only. */
  @abimethod()
  reclaim(amount: uint64): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    itxn
      .payment({
        sender: Global.currentApplicationAddress,
        receiver: Global.creatorAddress,
        amount,
        fee: 0,
      })
      .submit();
  }
}
