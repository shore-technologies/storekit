import {
  abimethod,
  assert,
  baremethod,
  BoxMap,
  Bytes,
  clone,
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
import {
  sbAppend,
  sbCreate,
  sbDeleteBox,
  sbDeleteIndex,
  sbDeleteSuperbox,
  sbGetLocation,
  sbGetMeta,
} from "./superbox/superbox.algo";
import { sbDataBoxRef } from "./superbox/utils.algo";
import * as packedlist from "./packedlist/index.algo";
import * as orderedlist from "./orderedlist/index.algo";
import * as ordered from "./orderedlist/order.algo";
import * as blob from "./blob/index.algo";

/**
 * Largest data box of a record list. Two box references cover one data box,
 * so an append that fills one box and starts the next needs five: two for
 * each data box and one for the metadata box.
 */
const LIST_BOX_SIZE: uint64 = 2048;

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
 * A crate also holds fixed-size record lists and blobs. Superbox uses `s_`,
 * PackedList uses `p_`, OrderedList uses `q_`, and BlobStorage uses `b_`.
 * These layouts are read from their boxes rather than logged as events.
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
   * `object`: the boxes hold a document. `schema`: the boxes hold a JSON
   * Schema document that `object` stores point to with `schema_app_id`.
   */
  contract_type = GlobalState<bytes>({
    key: "contract_type",
    initialValue: Bytes("object"),
  });

  /**
   * The Crate app of type `schema` whose boxes hold the JSON Schema of this
   * store; 0 when the store has no schema. Clients watch this value and the
   * boxes of the schema app; the contract keeps no hash.
   */
  schema_app_id = GlobalState<uint64>({
    key: "schema_app_id",
    initialValue: 0,
  });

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

  /** Set the contract type to `object` or `schema`. Creator only. */
  @abimethod({ name: "set_contract_type" })
  setContractType(contract_type: bytes): void {
    assert(
      Txn.sender === Global.creatorAddress,
      "only the creator can call this",
    );
    assert(
      contract_type === Bytes("object") || contract_type === Bytes("schema"),
      "contract_type must be 'object' or 'schema'",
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
    assert(this.contract_name.value !== Bytes(""), "contract_name is required");
    this.public(path).value = value;
    const written = Bytes(value);
    emit<Written>({
      path,
      length: written.length,
      digest: op.sha256(written),
    });
  }

  /**
   * @deprecated Read the box with Algod or box opcodes instead.
   */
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
    assert(this.contract_name.value !== Bytes(""), "contract_name is required");
    this.bin(path).value = value;
    emit<Written>({ path, length: value.length, digest: op.sha256(value) });
  }

  /** @deprecated Read the box with Algod or box opcodes instead. */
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
    assert(this.contract_name.value !== Bytes(""), "contract_name is required");
    assert(this.public(path).exists, "the box does not exist");
    this.public(path).value = this.public(path).value + value;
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

  /**
   * Make sure the call has the opcode budget for a list of this many data
   * boxes: `base` opcodes and `perBox` more for each data box. A record is
   * found by walking the sizes of the boxes before it, so the cost of a
   * call grows with the list. What is missing is bought with inner
   * transactions, whose fees the group pays.
   */
  private budgetFor(name: string, base: uint64, perBox: uint64): void {
    const boxes: uint64 = sbGetMeta(name).boxByteLengths.length;
    ensureBudget(base + perBox * boxes, OpUpFeeSource.GroupCredit);
  }

  /**
   * Create the empty record list of `path`. Every record is `record_size`
   * bytes; `record_type` is its ARC-4 type, kept for readers. Creator only.
   */
  @abimethod({ name: "list_create" })
  listCreate(path: string, record_size: uint64, record_type: string): void {
    this.onlyNamedCreator();
    assert(
      record_size > 0 && record_size <= LIST_BOX_SIZE,
      "record_size must be between 1 and 2048",
    );
    sbCreate("s_" + path, LIST_BOX_SIZE, record_size, record_type);
  }

  /**
   * Append whole records to the list of `path` and return its length in
   * bytes. Creator only.
   */
  @abimethod({ name: "list_append" })
  listAppend(path: string, records: bytes): uint64 {
    this.onlyNamedCreator();
    const name = "s_" + path;
    this.budgetFor(name, 450, 1);
    return sbAppend(name, records);
  }

  /** Replace the record at `index` of the list of `path`. Creator only. */
  @abimethod({ name: "list_set" })
  listSet(path: string, index: uint64, record: bytes): void {
    this.onlyNamedCreator();
    const name = "s_" + path;
    assert(
      record.length === sbGetMeta(name).valueSize.asUint64(),
      "the record has the wrong size",
    );
    this.budgetFor(name, 150, 24);
    const [box, offset] = sbGetLocation(name, index);
    sbDataBoxRef(name, box).replace(offset, record);
  }

  /**
   * Delete the record at `index` of the list of `path` and return the length
   * of the list in bytes. The records after it move down by one. Creator only.
   */
  @abimethod({ name: "list_delete" })
  listDelete(path: string, index: uint64): uint64 {
    this.onlyNamedCreator();
    const name = "s_" + path;
    this.budgetFor(name, 220, 24);
    return sbDeleteIndex(name, index);
  }

  /**
   * Delete up to `boxes` data boxes of the list of `path`, from the last one,
   * and the list itself once it is empty. Returns the bytes that are left;
   * call again while that is not 0. Creator only.
   */
  @abimethod({ name: "list_drop" })
  listDrop(path: string, boxes: uint64): uint64 {
    this.onlyNamedCreator();
    assert(boxes <= 5, "list_drop is limited to five data boxes per call");
    const name = "s_" + path;
    const meta = clone(sbGetMeta(name));
    let total: uint64 = meta.totalByteLength.asUint64();
    let left: uint64 = boxes;
    let box: uint64 = meta.boxByteLengths.length;
    while (box > 0 && left > 0) {
      // Deleting one data box rewrites the metadata box.
      ensureBudget(260, OpUpFeeSource.GroupCredit);
      box -= 1;
      if (meta.boxByteLengths[box].asUint64() > 0) {
        total = sbDeleteBox(name, box);
        left -= 1;
      }
    }
    if (total === 0) {
      sbDeleteSuperbox(name);
    }
    return total;
  }

  /** Create an empty PackedList for fixed-size records. Creator only. */
  @abimethod({ name: "packedlist_create" })
  packedlistCreate(
    path: string,
    record_size: uint64,
    record_type: string,
  ): void {
    this.onlyNamedCreator();
    assert(
      record_size > 0 && record_size <= LIST_BOX_SIZE,
      "record_size must be between 1 and 2048",
    );
    packedlist.create(path, LIST_BOX_SIZE, record_size, record_type);
  }

  /** Append whole PackedList records and return the new slot high-water mark. */
  @abimethod({ name: "packedlist_append" })
  packedlistAppend(path: string, records: bytes): uint64 {
    this.onlyNamedCreator();
    const meta = packedlist.meta(path);
    const count: uint64 = records.length / meta.valueSize;
    const touched: uint64 =
      ((meta.high % meta.valuesPerBox) + count + meta.valuesPerBox - 1) /
      meta.valuesPerBox;
    ensureBudget(1000 + 500 * touched, OpUpFeeSource.GroupCredit);
    return packedlist.append(path, records);
  }

  /** Replace one live PackedList slot. Creator only. */
  @abimethod({ name: "packedlist_set" })
  packedlistSet(path: string, index: uint64, record: bytes): void {
    this.onlyNamedCreator();
    ensureBudget(1200, OpUpFeeSource.GroupCredit);
    packedlist.set(path, index, record);
  }

  /** Mark one PackedList slot deleted without shifting any later slot. */
  @abimethod({ name: "packedlist_remove" })
  packedlistRemove(path: string, index: uint64): uint64 {
    this.onlyNamedCreator();
    ensureBudget(1600, OpUpFeeSource.GroupCredit);
    return packedlist.remove(path, index);
  }

  /** Trim deleted PackedList slots at the end. Creator only. */
  @abimethod({ name: "packedlist_trim" })
  packedlistTrim(path: string, boxes: uint64): uint64 {
    this.onlyNamedCreator();
    ensureBudget(2500 + 500 * boxes, OpUpFeeSource.GroupCredit);
    return packedlist.trim(path, boxes);
  }

  /** Delete a PackedList in bounded steps; returns boxes left. */
  @abimethod({ name: "packedlist_drop" })
  packedlistDrop(path: string, boxes: uint64): uint64 {
    this.onlyNamedCreator();
    ensureBudget(2500 + 350 * boxes, OpUpFeeSource.GroupCredit);
    return packedlist.drop(path, boxes);
  }

  /** Create an empty fixed-size OrderedList for records of `record_size` bytes. */
  @abimethod({ name: "orderedlist_create" })
  orderedlistCreate(
    path: string,
    record_size: uint64,
    record_type: string,
  ): void {
    this.onlyNamedCreator();
    assert(
      record_size > 0 && record_size <= 2047,
      "record_size must be 1..2047",
    );
    orderedlist.create(path, record_size, record_type);
  }

  /** Insert whole records before `pos`, reusing the supplied free slot ids first. */
  @abimethod({ name: "orderedlist_insert" })
  orderedlistInsert(
    path: string,
    pos: uint64,
    records: bytes,
    reuse: bytes,
  ): void {
    this.onlyNamedCreator();
    const h = ordered.readHeader(Global.currentApplicationId.id, path);
    const n: uint64 = records.length / h.recordSize;
    const reused: uint64 = reuse.length / h.idWidth;
    ensureBudget(
      1000 + 28 * h.pageCount + 20 * n + 300 * reused,
      OpUpFeeSource.GroupCredit,
    );
    orderedlist.insert(path, pos, records, reuse);
  }

  /** Replace one live OrderedList record by its stable id. */
  @abimethod({ name: "orderedlist_set" })
  orderedlistSet(path: string, id: uint64, record: bytes): void {
    this.onlyNamedCreator();
    ensureBudget(900, OpUpFeeSource.GroupCredit);
    orderedlist.set(path, id, record);
  }

  /** Remove a run of records from an OrderedList. */
  @abimethod({ name: "orderedlist_remove" })
  orderedlistRemove(path: string, pos: uint64, n: uint64): uint64 {
    this.onlyNamedCreator();
    const h = ordered.readHeader(Global.currentApplicationId.id, path);
    ensureBudget(2000 + 28 * h.pageCount, OpUpFeeSource.GroupCredit);
    const result = orderedlist.remove(path, pos, n);
    return result;
  }

  /** Move a run of records without rewriting their slots. */
  @abimethod({ name: "orderedlist_move" })
  orderedlistMove(path: string, from: uint64, to: uint64, n: uint64): void {
    this.onlyNamedCreator();
    const h = ordered.readHeader(Global.currentApplicationId.id, path);
    ensureBudget(2400 + 56 * h.pageCount, OpUpFeeSource.GroupCredit);
    orderedlist.move(path, from, to, n);
  }

  /** Drop an OrderedList in bounded steps. */
  @abimethod({ name: "orderedlist_drop" })
  orderedlistDrop(path: string, max_boxes: uint64): uint64 {
    this.onlyNamedCreator();
    let left: uint64 = max_boxes;
    let rest: uint64 = 1;
    while (rest > 0) {
      const boxes: uint64 = left > 4 ? 4 : left;
      ensureBudget(1200 + 500 * boxes, OpUpFeeSource.GroupCredit);
      rest = orderedlist.drop(path, boxes);
      left -= boxes;
      if (left === 0) break;
    }
    return rest;
  }

  private blobBudgetFor(path: string, size: uint64): void {
    ensureBudget(400, OpUpFeeSource.GroupCredit);
    let chunks: uint64 = size / blob.chunkSize(path) + 2;
    if (chunks > 130) chunks = 130;
    ensureBudget(500 + 200 * chunks, OpUpFeeSource.GroupCredit);
  }

  /** Create an empty blob with chunks of `chunk_size` bytes. */
  @abimethod({ name: "blob_create" })
  blobCreate(path: string, chunk_size: uint64): void {
    this.onlyNamedCreator();
    blob.create(path, chunk_size);
  }

  /** Append bytes to a blob. */
  @abimethod({ name: "blob_append" })
  blobAppend(path: string, data: bytes): uint64 {
    this.onlyNamedCreator();
    this.blobBudgetFor(path, data.length);
    return blob.append(path, data);
  }

  /** Overwrite bytes in a blob without changing its length. */
  @abimethod({ name: "blob_write" })
  blobWrite(path: string, offset: uint64, data: bytes): void {
    this.onlyNamedCreator();
    this.blobBudgetFor(path, data.length);
    blob.write(path, offset, data);
  }

  /** Truncate a blob in bounded steps. */
  @abimethod({ name: "blob_truncate" })
  blobTruncate(path: string, length: uint64, max_boxes: uint64): uint64 {
    this.onlyNamedCreator();
    let left: uint64 = max_boxes;
    let now: uint64 = blob.length(path);
    while (left > 0 && now > length) {
      const boxes: uint64 = left > 8 ? 8 : left;
      ensureBudget(700 + 150 * boxes, OpUpFeeSource.GroupCredit);
      now = blob.truncate(path, length, boxes);
      left -= boxes;
    }
    if (now < length) return blob.truncate(path, length, 0);
    return now;
  }

  /** Delete a blob in bounded steps; returns 0 when it is gone. */
  @abimethod({ name: "blob_drop" })
  blobDrop(path: string, max_boxes: uint64): uint64 {
    this.onlyNamedCreator();
    let left: uint64 = max_boxes;
    let rest: uint64 = 1;
    while (rest > 0) {
      const boxes: uint64 = left > 8 ? 8 : left;
      ensureBudget(700 + 150 * boxes, OpUpFeeSource.GroupCredit);
      rest = blob.drop(path, boxes);
      left -= boxes;
      if (left === 0) break;
    }
    return rest;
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
