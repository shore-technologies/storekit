/* eslint-disable */
import algosdk from "algosdk";
import {
  ARC56AppClient,
  type AppClientMethodParams,
  type BareCreateParams,
  type BareExecutionResult,
  type CreateMethodParams,
  type MethodExecutionResult,
  type SimulateMethodParams,
  type MethodSimulationResult,
} from "@algosdk/app-client";
import {
  type MethodParams,
  type PaymentParams,
  type ARC56Contract,
} from "@algosdk/transaction-composer";

type TypedMethodParams<TArgs = undefined> = Omit<
  AppClientMethodParams,
  "method" | "methodArgs"
> &
  (TArgs extends undefined ? { args?: undefined } : { args: TArgs });
type TypedCreateMethodParams<TArgs = undefined> = Omit<
  CreateMethodParams,
  "method" | "methodArgs"
> &
  (TArgs extends undefined ? { args?: undefined } : { args: TArgs });
type TypedSimulateMethodParams<TArgs = undefined> = Omit<
  SimulateMethodParams,
  "method" | "methodArgs"
> &
  (TArgs extends undefined ? { args?: undefined } : { args: TArgs });
type TypedBareCreateParams = Omit<
  BareCreateParams,
  "arc56" | "algod" | "getSuggestedParams" | "templateVariables"
>;

export const ARC56_JSON =
  '{"name":"Crate","structs":{},"methods":[{"name":"set_contract_name","args":[{"type":"byte[]","name":"name"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Set the required human-readable contract name. Creator only.","events":[],"recommendations":{}},{"name":"set_contract_type","args":[{"type":"byte[]","name":"contract_type"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Set the contract type to `object` or `schema`. Creator only.","events":[],"recommendations":{}},{"name":"set_schema_app_id","args":[{"type":"uint64","name":"app_id"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Bind the schema app, or clear the binding with 0. Creator only. The app\\nis expected to be a Crate instance of type `schema`.","events":[],"recommendations":{}},{"name":"set_schema_hash","args":[{"type":"byte[]","name":"hash"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Keep the ARC4 layout hash consumers must compare before decoding.","events":[],"recommendations":{}},{"name":"get_schema_hash","args":[],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the ARC4 layout hash, or empty bytes when no schema is bound.","events":[],"recommendations":{}},{"name":"set_foreign_reads","args":[{"type":"bool","name":"enabled"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Enable or disable read-only access to this app\'s boxes from other apps.","events":[],"recommendations":{}},{"name":"set_version","args":[{"type":"string","name":"tag"},{"type":"byte[]","name":"hash"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Publish a write-once version tag in the reserved `v_` box namespace.","events":[],"recommendations":{}},{"name":"get_version","args":[{"type":"string","name":"tag"}],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Read the hash pinned to a version tag.","events":[],"recommendations":{}},{"name":"remove_version","args":[{"type":"string","name":"tag"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Remove a version tag so the crate can be deleted. Creator only.","events":[],"recommendations":{}},{"name":"get_contract_name","args":[],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the human-readable contract name, or empty bytes if unset.","events":[],"recommendations":{}},{"name":"get_contract_type","args":[],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the contract type, `object` or `schema`.","events":[],"recommendations":{}},{"name":"get_schema_app_id","args":[],"returns":{"type":"uint64"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the bound schema app id, or 0 if unbound.","events":[],"recommendations":{}},{"name":"set","args":[{"type":"string","name":"path"},{"type":"string","name":"value"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Write a JSON-envelope value to `path`. Creator only.","events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]}],"recommendations":{}},{"name":"get","args":[{"type":"string","name":"path"}],"returns":{"type":"string"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Read a field via Algod off chain or as a fallback for older Crates.","events":[],"recommendations":{}},{"name":"remove","args":[{"type":"string","name":"path"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Delete the box at `path`, if there is one. Creator only.","events":[{"name":"Removed","args":[{"type":"string","name":"path"}]}],"recommendations":{}},{"name":"set_bytes","args":[{"type":"string","name":"path"},{"type":"byte[]","name":"value"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Write raw ARC-4 bytes to `path`, for a path that the schema covers. The\\nboxes are the ones that `set` writes; only the type of the value differs.","events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]}],"recommendations":{}},{"name":"get_bytes","args":[{"type":"string","name":"path"}],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Read raw field bytes via Algod off chain or for older Crates.","events":[],"recommendations":{}},{"name":"concat","args":[{"type":"string","name":"path"},{"type":"string","name":"value"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Append `value` to the box at `path`, which must exist. Creator only.","events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]}],"recommendations":{}},{"name":"list_create","args":[{"type":"string","name":"name"},{"type":"uint64","name":"item_size"},{"type":"uint64","name":"record_size"},{"type":"string","name":"record_type"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Create the empty list `name`. `item_size` is the width of an item of\\nits sequence and `record_size` the size of a record of its slot store;\\none of the two may be 0. `record_type` is the ARC-4 type of a record,\\nkept for readers. Creator only.","events":[],"recommendations":{}},{"name":"list_insert","args":[{"type":"string","name":"name"},{"type":"uint64","name":"page"},{"type":"bool","name":"fresh"},{"type":"uint64","name":"offset"},{"type":"byte[]","name":"items"},{"type":"byte[]","name":"records"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Add to the list `name`. With a sequence, `items` go to `offset` of\\npage `page` of the directory; with `fresh`, a new page is first put\\nat that place. With a slot store, `items` are slot ids and `records`\\nthe records that they get. Creator only.","events":[],"recommendations":{}},{"name":"list_remove","args":[{"type":"string","name":"name"},{"type":"uint64","name":"page"},{"type":"uint64","name":"offset"},{"type":"uint64","name":"n"},{"type":"byte[]","name":"ids"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Remove from the list `name`. With a sequence: `n` items at `offset`\\nof page `page`, and the slots that they name. Without one: the slots\\nnamed by `ids`. Creator only.","events":[],"recommendations":{}},{"name":"list_set","args":[{"type":"string","name":"name"},{"type":"uint64","name":"page"},{"type":"uint64","name":"at"},{"type":"byte[]","name":"data"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Overwrite in the list `name`. With a slot store: the record of the\\nlive slot `at`. Without one: the items at `at` of page `page`.\\nCreator only.","events":[],"recommendations":{}},{"name":"list_move","args":[{"type":"string","name":"name"},{"type":"uint64","name":"from_page"},{"type":"uint64","name":"from_offset"},{"type":"uint64","name":"n"},{"type":"uint64","name":"to_page"},{"type":"bool","name":"to_fresh"},{"type":"uint64","name":"to_offset"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Move `n` items of the sequence of the list `name`. The target is\\nnamed as the directory is once the items are taken out. Creator only.","events":[],"recommendations":{}},{"name":"list_drop","args":[{"type":"string","name":"name"},{"type":"uint64","name":"max_boxes"}],"returns":{"type":"uint64"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Delete up to `max_boxes` boxes of the list `name`, the meta box last.\\nReturns 1 while boxes are left; call again until it returns 0. Creator\\nonly.","events":[],"recommendations":{}},{"name":"reclaim","args":[{"type":"uint64","name":"amount"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Send `amount` microAlgo from the app account to the creator. Creator only.","events":[],"recommendations":{}}],"arcs":[22,28],"desc":"Object Storage on Algorand\\n\\nA StoreKit crate that only its creator can write. Each box is one path of\\nthe stored document: the box name is `o_<path>`.\\n\\nEvery write leaves an ARC-28 event. `Written(string,uint64,byte[32])`\\ncarries the path, the length of the box after the call and the SHA-256 of\\nthe bytes that the call wrote; `Removed(string)` carries the path of a box\\nthat the call deleted. The values themselves are in the call arguments.\\n\\nA crate also holds lists: sequences of fixed-size records and byte\\nstrings larger than a box. Every list layout is the one engine of\\n`list/engine.algo.ts` behind the `list_*` calls, and its boxes are named\\n`<prefix><path>.meta`, `<prefix><path>[n]` and `<prefix><path>.slots[n]`\\nwith a prefix other than `o_`. A list is read from its boxes; the list\\ncalls leave no event.","networks":{},"state":{"schema":{"global":{"ints":1,"bytes":4},"local":{"ints":0,"bytes":0}},"keys":{"global":{"contract_name":{"keyType":"AVMString","valueType":"AVMBytes","key":"Y29udHJhY3RfbmFtZQ==","desc":"Human-readable name of this instance, for example `bear-store`. Empty when unset."},"contract_type":{"keyType":"AVMString","valueType":"AVMBytes","key":"Y29udHJhY3RfdHlwZQ==","desc":"`object`: the boxes hold a document. `schema`: the boxes hold a JSON\\nSchema document that `object` stores point to with `schema_app_id`."},"schema_app_id":{"keyType":"AVMString","valueType":"AVMUint64","key":"c2NoZW1hX2FwcF9pZA==","desc":"The Crate app of type `schema` whose boxes hold the JSON Schema of this\\nstore; 0 when the store has no schema. Clients watch this value and the\\nboxes of the schema app; `schema_hash` holds the ARC4 layout hash."},"schema_hash":{"keyType":"AVMString","valueType":"AVMBytes","key":"c2NoZW1hX2hhc2g=","desc":"ARC4 layout hash bound to this crate; empty when no schema is configured."},"protocol":{"keyType":"AVMString","valueType":"AVMBytes","key":"cHJvdG9jb2w=","desc":"Protocol declaration, `storekit/1`: tells explorers and indexers that\\nthis app is a StoreKit store whose boxes are `o_<path>` and whose\\nmutations are the `set`, `set_bytes`, `remove` and `concat` calls, so\\nits state at any round can be rebuilt by replaying them. Written on\\ncreate, never changed."}},"local":{},"box":{}},"maps":{"global":{},"local":{},"box":{"public":{"keyType":"AVMString","valueType":"AVMString","desc":"Boxes that hold a JSON-envelope value as UTF-8 text. Paths that the\\ncaller\'s JSON Schema does not cover are written with `set` and read with\\n`get`.","prefix":"b18="},"bin":{"keyType":"AVMString","valueType":"AVMBytes","desc":"The same boxes as `public`, read and written as raw bytes. Paths that the\\ncaller\'s JSON Schema covers hold ARC-4 bytes, written with `set_bytes`, so\\nthat another contract can decode the box without a JSON envelope.","prefix":"b18="},"versions":{"keyType":"AVMString","valueType":"AVMBytes","desc":"Immutable version-tag to layout-hash mapping, separate from `o_` paths.","prefix":"dl8="}}}},"bareActions":{"create":["NoOp"],"call":["DeleteApplication"]},"sourceInfo":{"approval":{"sourceInfo":[{"pc":[474,1996,2369,2522,2804,2942],"errorMessage":"ERR:DATALEN"},{"pc":[2588,2606,2686,2979,2994],"errorMessage":"ERR:DEAD"},{"pc":[812,1747],"errorMessage":"ERR:EXISTS"},{"pc":[404,582],"errorMessage":"ERR:FULL"},{"pc":[2167],"errorMessage":"ERR:INUSE"},{"pc":[431,440,3166],"errorMessage":"ERR:NEXIST"},{"pc":[514,555,739],"errorMessage":"ERR:OOB"},{"pc":[753],"errorMessage":"ERR:PAGEID"},{"pc":[1717,1731],"errorMessage":"ERR:SIZE"},{"pc":[2047],"errorMessage":"ERR:SKIP"},{"pc":[977,1158,1177,1196,1245,1360,1441,1571,3415],"errorMessage":"check GlobalState exists"},{"pc":[1248,1363,1444,1574,3418],"errorMessage":"contract_name is required"},{"pc":[848],"errorMessage":"contract_name must not be empty"},{"pc":[895],"errorMessage":"contract_type must be \'object\' or \'schema\'"},{"pc":[828,859,931,1017,1033,1085,1126,1209,1225,1298,1339,1405,1421,1494,1535,1551,1637,1676,1837,1884,1901,2381,2428,2827,2863,3019,3131],"errorMessage":"invalid array length header"},{"pc":[999,1865,3073],"errorMessage":"invalid number of bytes for arc4.bool"},{"pc":[835,866,938,1024,1040,1092,1133,1216,1232,1305,1346,1412,1428,1501,1542,1558,1644,1683,1844,1891,1908,2388,2435,2834,2870,3026,3138],"errorMessage":"invalid number of bytes for arc4.dynamic_array<arc4.uint8>"},{"pc":[912,1655,1667,1855,1876,2399,2409,2419,2845,2855,3037,3046,3055,3064,3083,3149,3376],"errorMessage":"invalid number of bytes for arc4.uint64"},{"pc":[3433],"errorMessage":"o_ boxes are written with set"},{"pc":[258,844,876,919,948,1007,1241,1356,1437,1567,3383,3411],"errorMessage":"only the creator can call this"},{"pc":[268],"errorMessage":"remove every box before deleting"},{"pc":[963],"errorMessage":"schema_hash must be 32 bytes"},{"pc":[1317,1513,1584],"errorMessage":"the box does not exist"},{"pc":[1061],"errorMessage":"version hash must be 32 bytes"},{"pc":[1072],"errorMessage":"version tag already exists"},{"pc":[1104],"errorMessage":"version tag does not exist"},{"pc":[1055],"errorMessage":"version tag is too long"},{"pc":[1051],"errorMessage":"version tag must not be empty"}],"pcOffsetMethod":"cblocks"},"clear":{"sourceInfo":[],"pcOffsetMethod":"none"}},"source":{"approval":"I3ByYWdtYSB2ZXJzaW9uIDEzCiNwcmFnbWEgdHlwZXRyYWNrIGZhbHNlCiNwcmFnbWEgYXV0b3NhbHQgZmFsc2UKCi8vIEBhbGdvcmFuZGZvdW5kYXRpb24vYWxnb3JhbmQtdHlwZXNjcmlwdC9hcmM0L2luZGV4LmQudHM6OkNvbnRyYWN0LmFwcHJvdmFsUHJvZ3JhbSgpIC0+IHVpbnQ2NDoKbWFpbjoKICAgIGludGNibG9jayAwIDEgMiA4IDIwNDggVE1QTF9ERUxFVEFCTEUKICAgIGJ5dGVjYmxvY2sgMHggImNvbnRyYWN0X25hbWUiIDB4MTUxZjdjNzUgIl0iICJvXyIgIi5zbG90c1siICJjb250cmFjdF90eXBlIiAic2NoZW1hX2FwcF9pZCIgInNjaGVtYV9oYXNoIiAiLm1ldGEiICJbIiAidl8iIDB4MDAyYSAweDE5MTY2YjkzICJvYmplY3QiIDB4MDY4MTAxCiAgICB0eG4gQXBwbGljYXRpb25JRAogICAgYm56IG1haW5fYWZ0ZXJfaWZfZWxzZUAyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYzCiAgICAvLyBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIGJ5dGVjXzAgLy8gIiIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NzAtNzMKICAgIC8vIGNvbnRyYWN0X3R5cGUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF90eXBlIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICAvLyB9KTsKICAgIGJ5dGVjIDYgLy8gImNvbnRyYWN0X3R5cGUiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo3MgogICAgLy8gaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICBieXRlYyAxNCAvLyAib2JqZWN0IgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NzAtNzMKICAgIC8vIGNvbnRyYWN0X3R5cGUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF90eXBlIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICAvLyB9KTsKICAgIGFwcF9nbG9iYWxfcHV0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4MC04MwogICAgLy8gc2NoZW1hX2FwcF9pZCA9IEdsb2JhbFN0YXRlPHVpbnQ2ND4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfYXBwX2lkIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiAwLAogICAgLy8gfSk7CiAgICBieXRlYyA3IC8vICJzY2hlbWFfYXBwX2lkIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6ODIKICAgIC8vIGluaXRpYWxWYWx1ZTogMCwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4MC04MwogICAgLy8gc2NoZW1hX2FwcF9pZCA9IEdsb2JhbFN0YXRlPHVpbnQ2ND4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfYXBwX2lkIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiAwLAogICAgLy8gfSk7CiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6ODYtODkKICAgIC8vIHNjaGVtYV9oYXNoID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAic2NoZW1hX2hhc2giLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWMgOCAvLyAic2NoZW1hX2hhc2giCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4OAogICAgLy8gaW5pdGlhbFZhbHVlOiBCeXRlcygiIiksCiAgICBieXRlY18wIC8vICIiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4Ni04OQogICAgLy8gc2NoZW1hX2hhc2ggPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfaGFzaCIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTAxLTEwNAogICAgLy8gcHJvdG9jb2wgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJwcm90b2NvbCIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoInN0b3Jla2l0LzEiKSwKICAgIC8vIH0pOwogICAgcHVzaGJ5dGVzcyAicHJvdG9jb2wiICJzdG9yZWtpdC8xIgogICAgYXBwX2dsb2JhbF9wdXQKCm1haW5fYWZ0ZXJfaWZfZWxzZUAyOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDUKICAgIC8vIGV4cG9ydCBjbGFzcyBDcmF0ZSBleHRlbmRzIENvbnRyYWN0IHsKICAgIHR4biBOdW1BcHBBcmdzCiAgICBieiBtYWluX2JhcmVfcm91dGluZ0AzNAogICAgdHhuIE9uQ29tcGxldGlvbgogICAgIQogICAgYXNzZXJ0CiAgICB0eG4gQXBwbGljYXRpb25JRAogICAgYXNzZXJ0CiAgICBwdXNoYnl0ZXNzIDB4MDRkNTZhMWEgMHhmMmNjYzZmMiAweDBmMDY1NmVhIDB4MjUzZmIyMGIgMHg2ZGRhYTAzMyAweGZkZmQ4NGU0IDB4MjQxOGVhYTYgMHhhYmU1YzMyMSAweDcyZmEyMDViIDB4ZDJhNjIyOWEgMHg1YTQ3Y2Q1MyAweDVjZjkzZDlmIDB4YTg2MTdjY2QgMHhjMDg1MGFlZSAweDhlODkwMGI5IDB4NmU3Yjc4YmEgMHg1Mzg2YzkyNyAweDUzMDEzYmRiIDB4NzcwZjAzNDMgMHhmYzQxMzJiZCAweGJmOTkyNzA4IDB4OGNmYThiMzggMHhmMzQwNDViYSAweDE4OWNmZGQ0IDB4NGVmZjUxNmQgLy8gbWV0aG9kICJzZXRfY29udHJhY3RfbmFtZShieXRlW10pdm9pZCIsIG1ldGhvZCAic2V0X2NvbnRyYWN0X3R5cGUoYnl0ZVtdKXZvaWQiLCBtZXRob2QgInNldF9zY2hlbWFfYXBwX2lkKHVpbnQ2NCl2b2lkIiwgbWV0aG9kICJzZXRfc2NoZW1hX2hhc2goYnl0ZVtdKXZvaWQiLCBtZXRob2QgImdldF9zY2hlbWFfaGFzaCgpYnl0ZVtdIiwgbWV0aG9kICJzZXRfZm9yZWlnbl9yZWFkcyhib29sKXZvaWQiLCBtZXRob2QgInNldF92ZXJzaW9uKHN0cmluZyxieXRlW10pdm9pZCIsIG1ldGhvZCAiZ2V0X3ZlcnNpb24oc3RyaW5nKWJ5dGVbXSIsIG1ldGhvZCAicmVtb3ZlX3ZlcnNpb24oc3RyaW5nKXZvaWQiLCBtZXRob2QgImdldF9jb250cmFjdF9uYW1lKClieXRlW10iLCBtZXRob2QgImdldF9jb250cmFjdF90eXBlKClieXRlW10iLCBtZXRob2QgImdldF9zY2hlbWFfYXBwX2lkKCl1aW50NjQiLCBtZXRob2QgInNldChzdHJpbmcsc3RyaW5nKXZvaWQiLCBtZXRob2QgImdldChzdHJpbmcpc3RyaW5nIiwgbWV0aG9kICJyZW1vdmUoc3RyaW5nKXZvaWQiLCBtZXRob2QgInNldF9ieXRlcyhzdHJpbmcsYnl0ZVtdKXZvaWQiLCBtZXRob2QgImdldF9ieXRlcyhzdHJpbmcpYnl0ZVtdIiwgbWV0aG9kICJjb25jYXQoc3RyaW5nLHN0cmluZyl2b2lkIiwgbWV0aG9kICJsaXN0X2NyZWF0ZShzdHJpbmcsdWludDY0LHVpbnQ2NCxzdHJpbmcpdm9pZCIsIG1ldGhvZCAibGlzdF9pbnNlcnQoc3RyaW5nLHVpbnQ2NCxib29sLHVpbnQ2NCxieXRlW10sYnl0ZVtdKXZvaWQiLCBtZXRob2QgImxpc3RfcmVtb3ZlKHN0cmluZyx1aW50NjQsdWludDY0LHVpbnQ2NCxieXRlW10pdm9pZCIsIG1ldGhvZCAibGlzdF9zZXQoc3RyaW5nLHVpbnQ2NCx1aW50NjQsYnl0ZVtdKXZvaWQiLCBtZXRob2QgImxpc3RfbW92ZShzdHJpbmcsdWludDY0LHVpbnQ2NCx1aW50NjQsdWludDY0LGJvb2wsdWludDY0KXZvaWQiLCBtZXRob2QgImxpc3RfZHJvcChzdHJpbmcsdWludDY0KXVpbnQ2NCIsIG1ldGhvZCAicmVjbGFpbSh1aW50NjQpdm9pZCIKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDAKICAgIG1hdGNoIHNldENvbnRyYWN0TmFtZSBzZXRDb250cmFjdFR5cGUgc2V0U2NoZW1hQXBwSWQgc2V0U2NoZW1hSGFzaCBnZXRTY2hlbWFIYXNoIHNldEZvcmVpZ25SZWFkcyBzZXRWZXJzaW9uIGdldFZlcnNpb24gcmVtb3ZlVmVyc2lvbiBnZXRDb250cmFjdE5hbWUgZ2V0Q29udHJhY3RUeXBlIGdldFNjaGVtYUFwcElkIHNldCBnZXQgcmVtb3ZlIHNldEJ5dGVzIGdldEJ5dGVzIGNvbmNhdCBsaXN0Q3JlYXRlIGxpc3RJbnNlcnQgbGlzdFJlbW92ZSBsaXN0U2V0IGxpc3RNb3ZlIGxpc3REcm9wIHJlY2xhaW0KICAgIGVycgoKbWFpbl9iYXJlX3JvdXRpbmdAMzQ6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NQogICAgLy8gZXhwb3J0IGNsYXNzIENyYXRlIGV4dGVuZHMgQ29udHJhY3QgewogICAgaW50Y18wIC8vIE5vT3AKICAgIHB1c2hpbnQgNSAvLyBEZWxldGVBcHBsaWNhdGlvbgogICAgdHhuIE9uQ29tcGxldGlvbgogICAgbWF0Y2ggbWFpbl9fX2FsZ290c19fLmRlZmF1bHRDcmVhdGVAMzUgbWFpbl9vbkRlbGV0ZUAzNgogICAgZXJyCgptYWluX29uRGVsZXRlQDM2OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjI3CiAgICAvLyBAYmFyZW1ldGhvZCh7IGFsbG93QWN0aW9uczogIkRlbGV0ZUFwcGxpY2F0aW9uIiB9KQogICAgdHhuIEFwcGxpY2F0aW9uSUQKICAgIGFzc2VydAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjMwCiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMjktMjMyCiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjMzCiAgICAvLyBhc3NlcnQoVGVtcGxhdGVWYXI8dWludDY0PigiREVMRVRBQkxFIikpOwogICAgaW50YyA1IC8vIFRNUExfREVMRVRBQkxFCiAgICBhc3NlcnQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIzNgogICAgLy8gR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICBnbG9iYWwgQ3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjM1LTIzNwogICAgLy8gY29uc3QgW2JveGVzXSA9IG9wLkFjY3RQYXJhbXMuYWNjdFRvdGFsQm94ZXMoCiAgICAvLyAgIEdsb2JhbC5jdXJyZW50QXBwbGljYXRpb25BZGRyZXNzLAogICAgLy8gKTsKICAgIGFjY3RfcGFyYW1zX2dldCBBY2N0VG90YWxCb3hlcwogICAgcG9wCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMzgKICAgIC8vIGFzc2VydChib3hlcyA9PT0gMCwgInJlbW92ZSBldmVyeSBib3ggYmVmb3JlIGRlbGV0aW5nIik7CiAgICAhCiAgICBhc3NlcnQgLy8gcmVtb3ZlIGV2ZXJ5IGJveCBiZWZvcmUgZGVsZXRpbmcKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIzOS0yNDcKICAgIC8vIGl0eG4KICAgIC8vICAgLnBheW1lbnQoewogICAgLy8gICAgIHNlbmRlcjogR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICAvLyAgICAgcmVjZWl2ZXI6IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgICBhbW91bnQ6IDAsCiAgICAvLyAgICAgY2xvc2VSZW1haW5kZXJUbzogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGZlZTogMCwKICAgIC8vICAgfSkKICAgIC8vICAgLnN1Ym1pdCgpOwogICAgaXR4bl9iZWdpbgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjQxCiAgICAvLyBzZW5kZXI6IEdsb2JhbC5jdXJyZW50QXBwbGljYXRpb25BZGRyZXNzLAogICAgZ2xvYmFsIEN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI0MgogICAgLy8gcmVjZWl2ZXI6IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjQ0CiAgICAvLyBjbG9zZVJlbWFpbmRlclRvOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICBkdXAKICAgIGl0eG5fZmllbGQgQ2xvc2VSZW1haW5kZXJUbwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjQzCiAgICAvLyBhbW91bnQ6IDAsCiAgICBpbnRjXzAgLy8gMAogICAgaXR4bl9maWVsZCBBbW91bnQKICAgIGl0eG5fZmllbGQgUmVjZWl2ZXIKICAgIGl0eG5fZmllbGQgU2VuZGVyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMzktMjQ2CiAgICAvLyBpdHhuCiAgICAvLyAgIC5wYXltZW50KHsKICAgIC8vICAgICBzZW5kZXI6IEdsb2JhbC5jdXJyZW50QXBwbGljYXRpb25BZGRyZXNzLAogICAgLy8gICAgIHJlY2VpdmVyOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICAgYW1vdW50OiAwLAogICAgLy8gICAgIGNsb3NlUmVtYWluZGVyVG86IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgICBmZWU6IDAsCiAgICAvLyAgIH0pCiAgICBpbnRjXzEgLy8gMQogICAgaXR4bl9maWVsZCBUeXBlRW51bQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjQ1CiAgICAvLyBmZWU6IDAsCiAgICBpbnRjXzAgLy8gMAogICAgaXR4bl9maWVsZCBGZWUKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIzOS0yNDcKICAgIC8vIGl0eG4KICAgIC8vICAgLnBheW1lbnQoewogICAgLy8gICAgIHNlbmRlcjogR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICAvLyAgICAgcmVjZWl2ZXI6IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgICBhbW91bnQ6IDAsCiAgICAvLyAgICAgY2xvc2VSZW1haW5kZXJUbzogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGZlZTogMCwKICAgIC8vICAgfSkKICAgIC8vICAgLnN1Ym1pdCgpOwogICAgaXR4bl9zdWJtaXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIyNwogICAgLy8gQGJhcmVtZXRob2QoeyBhbGxvd0FjdGlvbnM6ICJEZWxldGVBcHBsaWNhdGlvbiIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCm1haW5fX19hbGdvdHNfXy5kZWZhdWx0Q3JlYXRlQDM1OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDUKICAgIC8vIGV4cG9ydCBjbGFzcyBDcmF0ZSBleHRlbmRzIENvbnRyYWN0IHsKICAgIHR4biBBcHBsaWNhdGlvbklECiAgICAhCiAgICByZXR1cm4KCgovLyBfcHV5YV9saWIudXRpbC5lbnN1cmVfYnVkZ2V0KHJlcXVpcmVkX2J1ZGdldDogdWludDY0LCBmZWVfc291cmNlOiB1aW50NjQpIC0+IHZvaWQ6CmVuc3VyZV9idWRnZXQ6CiAgICBwcm90byAyIDAKICAgIGZyYW1lX2RpZyAtMgogICAgcHVzaGludCAxMAogICAgKwoKZW5zdXJlX2J1ZGdldF93aGlsZV90b3BAMToKICAgIGR1cAogICAgZ2xvYmFsIE9wY29kZUJ1ZGdldAogICAgPgogICAgYnogZW5zdXJlX2J1ZGdldF9hZnRlcl93aGlsZUA2CiAgICBpdHhuX2JlZ2luCiAgICBwdXNoaW50IDYgLy8gYXBwbAogICAgaXR4bl9maWVsZCBUeXBlRW51bQogICAgcHVzaGludCA1IC8vIERlbGV0ZUFwcGxpY2F0aW9uCiAgICBpdHhuX2ZpZWxkIE9uQ29tcGxldGlvbgogICAgYnl0ZWMgMTUgLy8gMHgwNjgxMDEKICAgIGl0eG5fZmllbGQgQXBwcm92YWxQcm9ncmFtCiAgICBieXRlYyAxNSAvLyAweDA2ODEwMQogICAgaXR4bl9maWVsZCBDbGVhclN0YXRlUHJvZ3JhbQogICAgZnJhbWVfZGlnIC0xCiAgICBzd2l0Y2ggZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV8wQDMgZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV8xQDQKCmVuc3VyZV9idWRnZXRfc3dpdGNoX2Nhc2VfbmV4dEA1OgogICAgaXR4bl9zdWJtaXQKICAgIGIgZW5zdXJlX2J1ZGdldF93aGlsZV90b3BAMQoKZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV8xQDQ6CiAgICBnbG9iYWwgTWluVHhuRmVlCiAgICBpdHhuX2ZpZWxkIEZlZQogICAgYiBlbnN1cmVfYnVkZ2V0X3N3aXRjaF9jYXNlX25leHRANQoKZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV8wQDM6CiAgICBpbnRjXzAgLy8gMAogICAgaXR4bl9maWVsZCBGZWUKICAgIGIgZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV9uZXh0QDUKCmVuc3VyZV9idWRnZXRfYWZ0ZXJfd2hpbGVANjoKICAgIHJldHN1YgoKCi8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjpkZWNpbWFsKHZhbHVlOiB1aW50NjQpIC0+IGJ5dGVzOgpkZWNpbWFsOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTgKICAgIC8vIGZ1bmN0aW9uIGRlY2ltYWwodmFsdWU6IHVpbnQ2NCk6IGJ5dGVzIHsKICAgIHByb3RvIDEgMQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTkKICAgIC8vIGNvbnN0IGRpZ2l0ID0gb3AuZXh0cmFjdChCeXRlcygiMDEyMzQ1Njc4OSIpLCB2YWx1ZSAlIDEwLCAxKTsKICAgIGZyYW1lX2RpZyAtMQogICAgcHVzaGludCAxMAogICAgJQogICAgcHVzaGJ5dGVzICIwMTIzNDU2Nzg5IgogICAgc3dhcAogICAgaW50Y18xIC8vIDEKICAgIGV4dHJhY3QzCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMDAKICAgIC8vIHJldHVybiB2YWx1ZSA8IDEwID8gZGlnaXQgOiBkZWNpbWFsKHZhbHVlIC8gMTApLmNvbmNhdChkaWdpdCk7CiAgICBmcmFtZV9kaWcgLTEKICAgIHB1c2hpbnQgMTAKICAgIDwKICAgIGJ6IGRlY2ltYWxfdGVybmFyeV9mYWxzZUAyCiAgICByZXRzdWIKCmRlY2ltYWxfdGVybmFyeV9mYWxzZUAyOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTAwCiAgICAvLyByZXR1cm4gdmFsdWUgPCAxMCA/IGRpZ2l0IDogZGVjaW1hbCh2YWx1ZSAvIDEwKS5jb25jYXQoZGlnaXQpOwogICAgZnJhbWVfZGlnIC0xCiAgICBwdXNoaW50IDEwCiAgICAvCiAgICBjYWxsc3ViIGRlY2ltYWwKICAgIHN3YXAKICAgIGNvbmNhdAogICAgcmV0c3ViCgoKLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OndyaXRlMzIobWV0YTogYnl0ZXMsIGF0OiB1aW50NjQsIHZhbHVlOiB1aW50NjQpIC0+IHZvaWQ6CndyaXRlMzI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTkKICAgIC8vIGZ1bmN0aW9uIHdyaXRlMzIobWV0YTogYnl0ZXMsIGF0OiB1aW50NjQsIHZhbHVlOiB1aW50NjQpOiB2b2lkIHsKICAgIHByb3RvIDMgMAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTIwCiAgICAvLyBhc3NlcnQodmFsdWUgPCA0Mjk0OTY3Mjk2LCAiRVJSOkZVTEwiKTsKICAgIGZyYW1lX2RpZyAtMQogICAgcHVzaGludCA0Mjk0OTY3Mjk2CiAgICA8CiAgICBhc3NlcnQgLy8gRVJSOkZVTEwKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEyMQogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgYXQsIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDQsIDQpKTsKICAgIGZyYW1lX2RpZyAtMQogICAgaXRvYgogICAgZXh0cmFjdCA0IDQKICAgIGZyYW1lX2RpZyAtMwogICAgZnJhbWVfZGlnIC0yCiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICByZXRzdWIKCgovLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo6b3BlbihzdGVtOiBieXRlcykgLT4gYnl0ZXM6Cm9wZW46CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMjUKICAgIC8vIGZ1bmN0aW9uIG9wZW4oc3RlbTogYnl0ZXMpOiBieXRlcyB7CiAgICBwcm90byAxIDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEyNgogICAgLy8gY29uc3QgbWV0YSA9IHN0ZW0uY29uY2F0KEJ5dGVzKCIubWV0YSIpKTsKICAgIGZyYW1lX2RpZyAtMQogICAgYnl0ZWMgOSAvLyAiLm1ldGEiCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEyNwogICAgLy8gY29uc3QgWywgZm91bmRdID0gb3AuQm94Lmxlbmd0aChtZXRhKTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMjgKICAgIC8vIGFzc2VydChmb3VuZCwgIkVSUjpORVhJU1QiKTsKICAgIGFzc2VydCAvLyBFUlI6TkVYSVNUCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMjkKICAgIC8vIGFzc2VydChvcC5Cb3guZXh0cmFjdChtZXRhLCAwLCAxKSA9PT0gQnl0ZXMuZnJvbUhleCgiMDEiKSwgIkVSUjpORVhJU1QiKTsKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGludGNfMSAvLyAxCiAgICBib3hfZXh0cmFjdAogICAgcHVzaGJ5dGVzIDB4MDEKICAgID09CiAgICBhc3NlcnQgLy8gRVJSOk5FWElTVAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTMwCiAgICAvLyByZXR1cm4gbWV0YTsKICAgIHJldHN1YgoKCi8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjpzcGxpY2Uoc3RlbTogYnl0ZXMsIG1ldGE6IGJ5dGVzLCBwYWdlOiB1aW50NjQsIGZyZXNoOiB1aW50NjQsIG9mZnNldDogdWludDY0LCBjdXQ6IHVpbnQ2NCwgZGF0YTogYnl0ZXMpIC0+IGJ5dGVzOgpzcGxpY2U6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNzAtMTc4CiAgICAvLyBmdW5jdGlvbiBzcGxpY2UoCiAgICAvLyAgIHN0ZW06IGJ5dGVzLAogICAgLy8gICBtZXRhOiBieXRlcywKICAgIC8vICAgcGFnZTogdWludDY0LAogICAgLy8gICBmcmVzaDogYm9vbGVhbiwKICAgIC8vICAgb2Zmc2V0OiB1aW50NjQsCiAgICAvLyAgIGN1dDogdWludDY0LAogICAgLy8gICBkYXRhOiBieXRlcywKICAgIC8vICk6IGJ5dGVzIHsKICAgIHByb3RvIDcgMQogICAgaW50Y18wIC8vIDAKICAgIGJ5dGVjXzAgLy8gIiIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE3OQogICAgLy8gZW5zdXJlQnVkZ2V0KEJVREdFVF9TUExJQ0UsIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQpOwogICAgcHVzaGludCA1MDAKICAgIGludGNfMCAvLyAwCiAgICBjYWxsc3ViIGVuc3VyZV9idWRnZXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4MAogICAgLy8gY29uc3QgdzogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfVywgMik7CiAgICBpbnRjXzEgLy8gMQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODEKICAgIC8vIGFzc2VydCh3ID4gMCAmJiBkYXRhLmxlbmd0aCAlIHcgPT09IDAsICJFUlI6REFUQUxFTiIpOwogICAgYnogc3BsaWNlX2Jvb2xfZmFsc2VAMwogICAgZnJhbWVfZGlnIC0xCiAgICBsZW4KICAgIGRpZyAxCiAgICAlCiAgICBibnogc3BsaWNlX2Jvb2xfZmFsc2VAMwogICAgaW50Y18xIC8vIDEKCnNwbGljZV9ib29sX21lcmdlQDQ6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODEKICAgIC8vIGFzc2VydCh3ID4gMCAmJiBkYXRhLmxlbmd0aCAlIHcgPT09IDAsICJFUlI6REFUQUxFTiIpOwogICAgYXNzZXJ0IC8vIEVSUjpEQVRBTEVOCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZnJhbWVfZGlnIC02CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODIKICAgIC8vIGxldCBwYWdlczogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfUEFHRVMsIDIpOwogICAgcHVzaGludCAxNwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTgzCiAgICAvLyBjb25zdCBbbWV0YUxlbmd0aF0gPSBvcC5Cb3gubGVuZ3RoKG1ldGEpOwogICAgZnJhbWVfZGlnIC02CiAgICBib3hfbGVuCiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4NAogICAgLy8gY29uc3QgZW50cnlBdDogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfRElSLCAyKSArIDQgKiBwYWdlOwogICAgcHVzaGludCAxOQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTg0CiAgICAvLyBjb25zdCBlbnRyeUF0OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9ESVIsIDIpICsgNCAqIHBhZ2U7CiAgICBwdXNoaW50IDQKICAgIGZyYW1lX2RpZyAtNQogICAgKgogICAgKwogICAgY292ZXIgMwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTg2CiAgICAvLyBpZiAoZnJlc2gpIHsKICAgIGZyYW1lX2RpZyAtNAogICAgYm56IHNwbGljZV9pZl9ib2R5QDUKICAgIGNvdmVyIDMKCnNwbGljZV9hZnRlcl9pZl9lbHNlQDY6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTcKICAgIC8vIGFzc2VydChwYWdlIDwgcGFnZXMsICJFUlI6T09CIik7CiAgICBmcmFtZV9kaWcgLTUKICAgIGRpZyAyCiAgICA8CiAgICBhc3NlcnQgLy8gRVJSOk9PQgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTk4CiAgICAvLyBjb25zdCBlbnRyeSA9IG9wLkJveC5leHRyYWN0KG1ldGEsIGVudHJ5QXQsIDQpOwogICAgZnJhbWVfZGlnIC02CiAgICBkaWcgMwogICAgcHVzaGludCA0CiAgICBib3hfZXh0cmFjdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTk5CiAgICAvLyBjb25zdCBib3ggPSBwYWdlTmFtZShzdGVtLCBvcC5leHRyYWN0VWludDE2KGVudHJ5LCAwKSk7CiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTA0CiAgICAvLyByZXR1cm4gc3RlbS5jb25jYXQoQnl0ZXMoIlsiKSkuY29uY2F0KGRlY2ltYWwoaWQpKS5jb25jYXQoQnl0ZXMoIl0iKSk7CiAgICBmcmFtZV9kaWcgLTcKICAgIGJ5dGVjIDEwIC8vICJbIgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjYWxsc3ViIGRlY2ltYWwKICAgIGNvbmNhdAogICAgYnl0ZWNfMyAvLyAiXSIKICAgIGNvbmNhdAogICAgZHVwCiAgICBjb3ZlciAyCiAgICBmcmFtZV9idXJ5IDAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIwMAogICAgLy8gY29uc3QgYzogdWludDY0ID0gb3AuZXh0cmFjdFVpbnQxNihlbnRyeSwgMik7CiAgICBpbnRjXzIgLy8gMgogICAgZXh0cmFjdF91aW50MTYKICAgIGR1cAogICAgY292ZXIgNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjAxCiAgICAvLyBhc3NlcnQob2Zmc2V0ICsgY3V0IDw9IGMsICJFUlI6T09CIik7CiAgICBmcmFtZV9kaWcgLTMKICAgIGZyYW1lX2RpZyAtMgogICAgKwogICAgZGlnIDEKICAgIDw9CiAgICBhc3NlcnQgLy8gRVJSOk9PQgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjAyCiAgICAvLyBjb25zdCBuZXh0OiB1aW50NjQgPSBjIC0gY3V0ICsgZGF0YS5sZW5ndGggLyB3OwogICAgZnJhbWVfZGlnIC0yCiAgICAtCiAgICBmcmFtZV9kaWcgLTEKICAgIGxlbgogICAgdW5jb3ZlciAzCiAgICBkdXAKICAgIGNvdmVyIDMKICAgIC8KICAgICsKICAgIGR1cAogICAgY292ZXIgNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjAzCiAgICAvLyBhc3NlcnQobmV4dCAqIHcgPD0gQk9YLCAiRVJSOkZVTEwiKTsKICAgIGR1cAogICAgZGlnIDIKICAgICoKICAgIGR1cAogICAgZnJhbWVfYnVyeSAxCiAgICBpbnRjIDQgLy8gMjA0OAogICAgPD0KICAgIGFzc2VydCAvLyBFUlI6RlVMTAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjA0CiAgICAvLyBjb25zdCByZW1vdmVkID0gb3AuQm94LmV4dHJhY3QoYm94LCBvZmZzZXQgKiB3LCBjdXQgKiB3KTsKICAgIGZyYW1lX2RpZyAtMwogICAgZGlnIDIKICAgICoKICAgIGR1cAogICAgY292ZXIgMgogICAgY292ZXIgNwogICAgZnJhbWVfZGlnIC0yCiAgICB1bmNvdmVyIDMKICAgICoKICAgIGR1cAogICAgY292ZXIgNwogICAgdW5jb3ZlciAzCiAgICB1bmNvdmVyIDMKICAgIHVuY292ZXIgMgogICAgYm94X2V4dHJhY3QKICAgIGNvdmVyIDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIwNQogICAgLy8gaWYgKG5leHQgPT09IDApIHsKICAgIGJueiBzcGxpY2VfZWxzZV9ib2R5QDgKICAgIHVuY292ZXIgNAogICAgcG9wCiAgICB1bmNvdmVyIDQKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjA2CiAgICAvLyBvcC5Cb3guZGVsZXRlKGJveCk7CiAgICBmcmFtZV9kaWcgMAogICAgYm94X2RlbAogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDcKICAgIC8vIG9wLkJveC5zcGxpY2UobWV0YSwgZW50cnlBdCwgNCwgQnl0ZXMoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIHVuY292ZXIgMgogICAgcHVzaGludCA0CiAgICBieXRlY18wIC8vIDB4CiAgICBib3hfc3BsaWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDgKICAgIC8vIG9wLkJveC5yZXNpemUobWV0YSwgbGVuZ3RoIC0gNCk7CiAgICBzd2FwCiAgICBwdXNoaW50IDQKICAgIC0KICAgIGZyYW1lX2RpZyAtNgogICAgc3dhcAogICAgYm94X3Jlc2l6ZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjA5CiAgICAvLyBwYWdlcyAtPSAxOwogICAgaW50Y18xIC8vIDEKICAgIC0KCnNwbGljZV9hZnRlcl9pZl9lbHNlQDEzOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTUKICAgIC8vIHJldHVybiBvcC5leHRyYWN0KG9wLml0b2IodmFsdWUpLCA2LCAyKTsKICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTYKICAgIC8vIG9wLkJveC5yZXBsYWNlKG1ldGEsIGF0LCB1MTYodmFsdWUpKTsKICAgIGZyYW1lX2RpZyAtNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjE2CiAgICAvLyB3cml0ZTE2KG1ldGEsIE9GRl9QQUdFUywgcGFnZXMpOwogICAgcHVzaGludCAxNwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTE2CiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCBhdCwgdTE2KHZhbHVlKSk7CiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZnJhbWVfZGlnIC02CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTcKICAgIC8vIHdyaXRlMzIobWV0YSwgT0ZGX0NPVU5ULCByZWFkKG1ldGEsIE9GRl9DT1VOVCwgNCkgKyBuZXh0IC0gYyk7CiAgICBwdXNoaW50cyA3IDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjE3CiAgICAvLyB3cml0ZTMyKG1ldGEsIE9GRl9DT1VOVCwgcmVhZChtZXRhLCBPRkZfQ09VTlQsIDQpICsgbmV4dCAtIGMpOwogICAgdW5jb3ZlciAyCiAgICArCiAgICB1bmNvdmVyIDIKICAgIC0KICAgIGZyYW1lX2RpZyAtNgogICAgcHVzaGludCA3CiAgICB1bmNvdmVyIDIKICAgIGNhbGxzdWIgd3JpdGUzMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjE4CiAgICAvLyByZXR1cm4gcmVtb3ZlZDsKICAgIGZyYW1lX2J1cnkgMAogICAgcmV0c3ViCgpzcGxpY2VfZWxzZV9ib2R5QDg6CiAgICB1bmNvdmVyIDIKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjExCiAgICAvLyBpZiAobmV4dCA+IGMpIG9wLkJveC5yZXNpemUoYm94LCBuZXh0ICogdyk7CiAgICBkaWcgNQogICAgZGlnIDcKICAgID4KICAgIGJ6IHNwbGljZV9hZnRlcl9pZl9lbHNlQDEwCiAgICBmcmFtZV9kaWcgMAogICAgZnJhbWVfZGlnIDEKICAgIGJveF9yZXNpemUKCnNwbGljZV9hZnRlcl9pZl9lbHNlQDEwOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjEyCiAgICAvLyBvcC5Cb3guc3BsaWNlKGJveCwgb2Zmc2V0ICogdywgY3V0ICogdywgZGF0YSk7CiAgICBmcmFtZV9kaWcgMAogICAgdW5jb3ZlciA1CiAgICB1bmNvdmVyIDUKICAgIGZyYW1lX2RpZyAtMQogICAgYm94X3NwbGljZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjEzCiAgICAvLyBpZiAobmV4dCA8IGMpIG9wLkJveC5yZXNpemUoYm94LCBuZXh0ICogdyk7CiAgICBkaWcgMwogICAgZGlnIDUKICAgIDwKICAgIGJ6IHNwbGljZV9hZnRlcl9pZl9lbHNlQDEyCiAgICBmcmFtZV9kaWcgMAogICAgZnJhbWVfZGlnIDEKICAgIGJveF9yZXNpemUKCnNwbGljZV9hZnRlcl9pZl9lbHNlQDEyOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjE0CiAgICAvLyB3cml0ZTE2KG1ldGEsIGVudHJ5QXQgKyAyLCBuZXh0KTsKICAgIHN3YXAKICAgIGludGNfMiAvLyAyCiAgICArCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgZGlnIDMKICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTYKICAgIC8vIG9wLkJveC5yZXBsYWNlKG1ldGEsIGF0LCB1MTYodmFsdWUpKTsKICAgIGZyYW1lX2RpZyAtNgogICAgY292ZXIgMgogICAgYm94X3JlcGxhY2UKICAgIGIgc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTMKCnNwbGljZV9pZl9ib2R5QDU6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODcKICAgIC8vIGFzc2VydChwYWdlIDw9IHBhZ2VzLCAiRVJSOk9PQiIpOwogICAgZnJhbWVfZGlnIC01CiAgICB1bmNvdmVyIDMKICAgIGR1cAogICAgY292ZXIgMgogICAgPD0KICAgIGFzc2VydCAvLyBFUlI6T09CCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZnJhbWVfZGlnIC02CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODgKICAgIC8vIGNvbnN0IGlkOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9ORVhULCAyKTsKICAgIHB1c2hpbnQgMTUKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4OQogICAgLy8gYXNzZXJ0KGlkIDwgNjU1MzUsICJFUlI6UEFHRUlEIik7CiAgICBkdXAKICAgIHB1c2hpbnQgNjU1MzUKICAgIDwKICAgIGFzc2VydCAvLyBFUlI6UEFHRUlECiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTAKICAgIC8vIGxlbmd0aCArPSA0OwogICAgdW5jb3ZlciAyCiAgICBwdXNoaW50IDQKICAgICsKICAgIGR1cAogICAgY292ZXIgNQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTkxCiAgICAvLyBvcC5Cb3gucmVzaXplKG1ldGEsIGxlbmd0aCk7CiAgICBmcmFtZV9kaWcgLTYKICAgIHN3YXAKICAgIGJveF9yZXNpemUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjk1CiAgICAvLyByZXR1cm4gb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNiwgMik7CiAgICBkdXAKICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTIKICAgIC8vIG9wLkJveC5zcGxpY2UobWV0YSwgZW50cnlBdCwgMCwgdTE2KGlkKS5jb25jYXQoQnl0ZXMuZnJvbUhleCgiMDAwMCIpKSk7CiAgICBwdXNoYnl0ZXMgMHgwMDAwCiAgICBjb25jYXQKICAgIGZyYW1lX2RpZyAtNgogICAgZGlnIDUKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDMKICAgIGJveF9zcGxpY2UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE5MwogICAgLy8gd3JpdGUxNihtZXRhLCBPRkZfTkVYVCwgaWQgKyAxKTsKICAgIGR1cAogICAgaW50Y18xIC8vIDEKICAgICsKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjk1CiAgICAvLyByZXR1cm4gb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNiwgMik7CiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTE2CiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCBhdCwgdTE2KHZhbHVlKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE5MwogICAgLy8gd3JpdGUxNihtZXRhLCBPRkZfTkVYVCwgaWQgKyAxKTsKICAgIHB1c2hpbnQgMTUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExNgogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgYXQsIHUxNih2YWx1ZSkpOwogICAgdW5jb3ZlciAyCiAgICBib3hfcmVwbGFjZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTA0CiAgICAvLyByZXR1cm4gc3RlbS5jb25jYXQoQnl0ZXMoIlsiKSkuY29uY2F0KGRlY2ltYWwoaWQpKS5jb25jYXQoQnl0ZXMoIl0iKSk7CiAgICBmcmFtZV9kaWcgLTcKICAgIGJ5dGVjIDEwIC8vICJbIgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjYWxsc3ViIGRlY2ltYWwKICAgIGNvbmNhdAogICAgYnl0ZWNfMyAvLyAiXSIKICAgIGNvbmNhdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTk0CiAgICAvLyBhc3NlcnQob3AuQm94LmNyZWF0ZShwYWdlTmFtZShzdGVtLCBpZCksIDApLCAiRVJSOkVYSVNUUyIpOwogICAgaW50Y18wIC8vIDAKICAgIGJveF9jcmVhdGUKICAgIGFzc2VydCAvLyBFUlI6RVhJU1RTCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTUKICAgIC8vIHBhZ2VzICs9IDE7CiAgICBpbnRjXzEgLy8gMQogICAgKwogICAgc3dhcAogICAgYiBzcGxpY2VfYWZ0ZXJfaWZfZWxzZUA2CgpzcGxpY2VfYm9vbF9mYWxzZUAzOgogICAgaW50Y18wIC8vIDAKICAgIGIgc3BsaWNlX2Jvb2xfbWVyZ2VANAoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zZXRDb250cmFjdE5hbWVbcm91dGluZ10oKSAtPiB2b2lkOgpzZXRDb250cmFjdE5hbWU6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMDcKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X2NvbnRyYWN0X25hbWUiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTEwCiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMDktMTEyCiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTEzCiAgICAvLyBhc3NlcnQobmFtZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBtdXN0IG5vdCBiZSBlbXB0eSIpOwogICAgZHVwCiAgICBieXRlY18wIC8vICIiCiAgICAhPQogICAgYXNzZXJ0IC8vIGNvbnRyYWN0X25hbWUgbXVzdCBub3QgYmUgZW1wdHkKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlY18xIC8vICJjb250cmFjdF9uYW1lIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTE0CiAgICAvLyB0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgPSBuYW1lOwogICAgc3dhcAogICAgYXBwX2dsb2JhbF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjEwNwogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfY29udHJhY3RfbmFtZSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc2V0Q29udHJhY3RUeXBlW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0Q29udHJhY3RUeXBlOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTE4CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9jb250cmFjdF90eXBlIiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIGR1cAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTIxCiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMjAtMTIzCiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTI1CiAgICAvLyBjb250cmFjdF90eXBlID09PSBCeXRlcygib2JqZWN0IikgfHwgY29udHJhY3RfdHlwZSA9PT0gQnl0ZXMoInNjaGVtYSIpLAogICAgYnl0ZWMgMTQgLy8gIm9iamVjdCIKICAgID09CiAgICBibnogc2V0Q29udHJhY3RUeXBlX2Jvb2xfdHJ1ZUAzCiAgICBkdXAKICAgIHB1c2hieXRlcyAic2NoZW1hIgogICAgPT0KICAgIGJ6IHNldENvbnRyYWN0VHlwZV9ib29sX2ZhbHNlQDQKCnNldENvbnRyYWN0VHlwZV9ib29sX3RydWVAMzoKICAgIGludGNfMSAvLyAxCgpzZXRDb250cmFjdFR5cGVfYm9vbF9tZXJnZUA1OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTI0LTEyNwogICAgLy8gYXNzZXJ0KAogICAgLy8gICBjb250cmFjdF90eXBlID09PSBCeXRlcygib2JqZWN0IikgfHwgY29udHJhY3RfdHlwZSA9PT0gQnl0ZXMoInNjaGVtYSIpLAogICAgLy8gICAiY29udHJhY3RfdHlwZSBtdXN0IGJlICdvYmplY3QnIG9yICdzY2hlbWEnIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gY29udHJhY3RfdHlwZSBtdXN0IGJlICdvYmplY3QnIG9yICdzY2hlbWEnCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo3MC03MwogICAgLy8gY29udHJhY3RfdHlwZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X3R5cGUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCJvYmplY3QiKSwKICAgIC8vIH0pOwogICAgYnl0ZWMgNiAvLyAiY29udHJhY3RfdHlwZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjEyOAogICAgLy8gdGhpcy5jb250cmFjdF90eXBlLnZhbHVlID0gY29udHJhY3RfdHlwZTsKICAgIHN3YXAKICAgIGFwcF9nbG9iYWxfcHV0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMTgKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X2NvbnRyYWN0X3R5cGUiIH0pCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgpzZXRDb250cmFjdFR5cGVfYm9vbF9mYWxzZUA0OgogICAgaW50Y18wIC8vIDAKICAgIGIgc2V0Q29udHJhY3RUeXBlX2Jvb2xfbWVyZ2VANQoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zZXRTY2hlbWFBcHBJZFtyb3V0aW5nXSgpIC0+IHZvaWQ6CnNldFNjaGVtYUFwcElkOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTM1CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9zY2hlbWFfYXBwX2lkIiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTM4CiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMzctMTQwCiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6ODAtODMKICAgIC8vIHNjaGVtYV9hcHBfaWQgPSBHbG9iYWxTdGF0ZTx1aW50NjQ+KHsKICAgIC8vICAga2V5OiAic2NoZW1hX2FwcF9pZCIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogMCwKICAgIC8vIH0pOwogICAgYnl0ZWMgNyAvLyAic2NoZW1hX2FwcF9pZCIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE0MQogICAgLy8gdGhpcy5zY2hlbWFfYXBwX2lkLnZhbHVlID0gYXBwX2lkOwogICAgc3dhcAogICAgYXBwX2dsb2JhbF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjEzNQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfc2NoZW1hX2FwcF9pZCIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc2V0U2NoZW1hSGFzaFtyb3V0aW5nXSgpIC0+IHZvaWQ6CnNldFNjaGVtYUhhc2g6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNDUKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X3NjaGVtYV9oYXNoIiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIGR1cAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTQ4CiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNDctMTUwCiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTUyCiAgICAvLyBoYXNoLmxlbmd0aCA9PT0gMCB8fCBoYXNoLmxlbmd0aCA9PT0gMzIsCiAgICBsZW4KICAgIGR1cAogICAgY292ZXIgMgogICAgYnogc2V0U2NoZW1hSGFzaF9ib29sX3RydWVAMwogICAgZGlnIDEKICAgIHB1c2hpbnQgMzIKICAgID09CiAgICBieiBzZXRTY2hlbWFIYXNoX2Jvb2xfZmFsc2VANAoKc2V0U2NoZW1hSGFzaF9ib29sX3RydWVAMzoKICAgIGludGNfMSAvLyAxCgpzZXRTY2hlbWFIYXNoX2Jvb2xfbWVyZ2VANToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE1MS0xNTQKICAgIC8vIGFzc2VydCgKICAgIC8vICAgaGFzaC5sZW5ndGggPT09IDAgfHwgaGFzaC5sZW5ndGggPT09IDMyLAogICAgLy8gICAic2NoZW1hX2hhc2ggbXVzdCBiZSAzMiBieXRlcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIHNjaGVtYV9oYXNoIG11c3QgYmUgMzIgYnl0ZXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjg2LTg5CiAgICAvLyBzY2hlbWFfaGFzaCA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogInNjaGVtYV9oYXNoIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygiIiksCiAgICAvLyB9KTsKICAgIGJ5dGVjIDggLy8gInNjaGVtYV9oYXNoIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTU1CiAgICAvLyB0aGlzLnNjaGVtYV9oYXNoLnZhbHVlID0gaGFzaDsKICAgIHN3YXAKICAgIGFwcF9nbG9iYWxfcHV0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNDUKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X3NjaGVtYV9oYXNoIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKc2V0U2NoZW1hSGFzaF9ib29sX2ZhbHNlQDQ6CiAgICBpbnRjXzAgLy8gMAogICAgYiBzZXRTY2hlbWFIYXNoX2Jvb2xfbWVyZ2VANQoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRTY2hlbWFIYXNoW3JvdXRpbmddKCkgLT4gdm9pZDoKZ2V0U2NoZW1hSGFzaDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE2MQogICAgLy8gcmV0dXJuIHRoaXMuc2NoZW1hX2hhc2gudmFsdWU7CiAgICBpbnRjXzAgLy8gMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6ODYtODkKICAgIC8vIHNjaGVtYV9oYXNoID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAic2NoZW1hX2hhc2giLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWMgOCAvLyAic2NoZW1hX2hhc2giCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNjEKICAgIC8vIHJldHVybiB0aGlzLnNjaGVtYV9oYXNoLnZhbHVlOwogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE1OQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJnZXRfc2NoZW1hX2hhc2giLCByZWFkb25seTogdHJ1ZSB9KQogICAgZHVwCiAgICBsZW4KICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjXzIgLy8gMHgxNTFmN2M3NQogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc2V0Rm9yZWlnblJlYWRzW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0Rm9yZWlnblJlYWRzOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTY1CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9mb3JlaWduX3JlYWRzIiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBsZW4KICAgIGludGNfMSAvLyAxCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmJvb2wKICAgIGludGNfMCAvLyAwCiAgICBnZXRiaXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE2OAogICAgLy8gVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTY3LTE3MAogICAgLy8gYXNzZXJ0KAogICAgLy8gICBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICJvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3MQogICAgLy8gb3AuQXBwUGFyYW1zU2V0LmFwcEZvcmVpZ25Cb3hSZWFkcyhlbmFibGVkKTsKICAgIGFwcF9wYXJhbXNfc2V0IEFwcEZvcmVpZ25Cb3hSZWFkcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTY1CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9mb3JlaWduX3JlYWRzIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zZXRWZXJzaW9uW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0VmVyc2lvbjoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3NQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfdmVyc2lvbiIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTc3CiAgICAvLyB0aGlzLm9ubHlOYW1lZENyZWF0b3IoKTsKICAgIGNhbGxzdWIgb25seU5hbWVkQ3JlYXRvcgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTc4CiAgICAvLyBhc3NlcnQoQnl0ZXModGFnKS5sZW5ndGggPiAwLCAidmVyc2lvbiB0YWcgbXVzdCBub3QgYmUgZW1wdHkiKTsKICAgIGRpZyAxCiAgICBsZW4KICAgIGR1cAogICAgYXNzZXJ0IC8vIHZlcnNpb24gdGFnIG11c3Qgbm90IGJlIGVtcHR5CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNzkKICAgIC8vIGFzc2VydChCeXRlcyh0YWcpLmxlbmd0aCA8PSA2MiwgInZlcnNpb24gdGFnIGlzIHRvbyBsb25nIik7CiAgICBwdXNoaW50IDYyCiAgICA8PQogICAgYXNzZXJ0IC8vIHZlcnNpb24gdGFnIGlzIHRvbyBsb25nCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODAKICAgIC8vIGFzc2VydChoYXNoLmxlbmd0aCA9PT0gMzIsICJ2ZXJzaW9uIGhhc2ggbXVzdCBiZSAzMiBieXRlcyIpOwogICAgZHVwCiAgICBsZW4KICAgIHB1c2hpbnQgMzIKICAgID09CiAgICBhc3NlcnQgLy8gdmVyc2lvbiBoYXNoIG11c3QgYmUgMzIgYnl0ZXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjkyCiAgICAvLyB2ZXJzaW9ucyA9IEJveE1hcDxzdHJpbmcsIGJ5dGVzPih7IGtleVByZWZpeDogInZfIiB9KTsKICAgIGJ5dGVjIDExIC8vICJ2XyIKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODEKICAgIC8vIGFzc2VydCghdGhpcy52ZXJzaW9ucyh0YWcpLmV4aXN0cywgInZlcnNpb24gdGFnIGFscmVhZHkgZXhpc3RzIik7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIGJ1cnkgMQogICAgIQogICAgYXNzZXJ0IC8vIHZlcnNpb24gdGFnIGFscmVhZHkgZXhpc3RzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODIKICAgIC8vIHRoaXMudmVyc2lvbnModGFnKS52YWx1ZSA9IGhhc2g7CiAgICBkdXAKICAgIGJveF9kZWwKICAgIHBvcAogICAgc3dhcAogICAgYm94X3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTc1CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF92ZXJzaW9uIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRWZXJzaW9uW3JvdXRpbmddKCkgLT4gdm9pZDoKZ2V0VmVyc2lvbjoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE4NgogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJnZXRfdmVyc2lvbiIsIHJlYWRvbmx5OiB0cnVlIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6OTIKICAgIC8vIHZlcnNpb25zID0gQm94TWFwPHN0cmluZywgYnl0ZXM+KHsga2V5UHJlZml4OiAidl8iIH0pOwogICAgYnl0ZWMgMTEgLy8gInZfIgogICAgc3dhcAogICAgY29uY2F0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODgKICAgIC8vIGFzc2VydCh0aGlzLnZlcnNpb25zKHRhZykuZXhpc3RzLCAidmVyc2lvbiB0YWcgZG9lcyBub3QgZXhpc3QiKTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICBhc3NlcnQgLy8gdmVyc2lvbiB0YWcgZG9lcyBub3QgZXhpc3QKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE4OQogICAgLy8gcmV0dXJuIHRoaXMudmVyc2lvbnModGFnKS52YWx1ZTsKICAgIGJveF9nZXQKICAgIHBvcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTg2CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImdldF92ZXJzaW9uIiwgcmVhZG9ubHk6IHRydWUgfSkKICAgIGR1cAogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgc3dhcAogICAgY29uY2F0CiAgICBieXRlY18yIC8vIDB4MTUxZjdjNzUKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLnJlbW92ZVZlcnNpb25bcm91dGluZ10oKSAtPiB2b2lkOgpyZW1vdmVWZXJzaW9uOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTkzCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInJlbW92ZV92ZXJzaW9uIiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE5NQogICAgLy8gdGhpcy5vbmx5TmFtZWRDcmVhdG9yKCk7CiAgICBjYWxsc3ViIG9ubHlOYW1lZENyZWF0b3IKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjkyCiAgICAvLyB2ZXJzaW9ucyA9IEJveE1hcDxzdHJpbmcsIGJ5dGVzPih7IGtleVByZWZpeDogInZfIiB9KTsKICAgIGJ5dGVjIDExIC8vICJ2XyIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgZHVwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxOTYKICAgIC8vIGlmICh0aGlzLnZlcnNpb25zKHRhZykuZXhpc3RzKSB0aGlzLnZlcnNpb25zKHRhZykuZGVsZXRlKCk7CiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIGJ6IHJlbW92ZVZlcnNpb25fYWZ0ZXJfaWZfZWxzZUAzCiAgICBkdXAKICAgIGJveF9kZWwKICAgIHBvcAoKcmVtb3ZlVmVyc2lvbl9hZnRlcl9pZl9lbHNlQDM6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxOTMKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAicmVtb3ZlX3ZlcnNpb24iIH0pCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmdldENvbnRyYWN0TmFtZVtyb3V0aW5nXSgpIC0+IHZvaWQ6CmdldENvbnRyYWN0TmFtZToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIwMgogICAgLy8gcmV0dXJuIHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIwMgogICAgLy8gcmV0dXJuIHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZTsKICAgIGFwcF9nbG9iYWxfZ2V0X2V4CiAgICBhc3NlcnQgLy8gY2hlY2sgR2xvYmFsU3RhdGUgZXhpc3RzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMDAKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAiZ2V0X2NvbnRyYWN0X25hbWUiLCByZWFkb25seTogdHJ1ZSB9KQogICAgZHVwCiAgICBsZW4KICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjXzIgLy8gMHgxNTFmN2M3NQogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuZ2V0Q29udHJhY3RUeXBlW3JvdXRpbmddKCkgLT4gdm9pZDoKZ2V0Q29udHJhY3RUeXBlOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjA4CiAgICAvLyByZXR1cm4gdGhpcy5jb250cmFjdF90eXBlLnZhbHVlOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjcwLTczCiAgICAvLyBjb250cmFjdF90eXBlID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfdHlwZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIm9iamVjdCIpLAogICAgLy8gfSk7CiAgICBieXRlYyA2IC8vICJjb250cmFjdF90eXBlIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjA4CiAgICAvLyByZXR1cm4gdGhpcy5jb250cmFjdF90eXBlLnZhbHVlOwogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIwNgogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJnZXRfY29udHJhY3RfdHlwZSIsIHJlYWRvbmx5OiB0cnVlIH0pCiAgICBkdXAKICAgIGxlbgogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgYnl0ZWNfMiAvLyAweDE1MWY3Yzc1CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRTY2hlbWFBcHBJZFtyb3V0aW5nXSgpIC0+IHZvaWQ6CmdldFNjaGVtYUFwcElkOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjE0CiAgICAvLyByZXR1cm4gdGhpcy5zY2hlbWFfYXBwX2lkLnZhbHVlOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjgwLTgzCiAgICAvLyBzY2hlbWFfYXBwX2lkID0gR2xvYmFsU3RhdGU8dWludDY0Pih7CiAgICAvLyAgIGtleTogInNjaGVtYV9hcHBfaWQiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IDAsCiAgICAvLyB9KTsKICAgIGJ5dGVjIDcgLy8gInNjaGVtYV9hcHBfaWQiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMTQKICAgIC8vIHJldHVybiB0aGlzLnNjaGVtYV9hcHBfaWQudmFsdWU7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjEyCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImdldF9zY2hlbWFfYXBwX2lkIiwgcmVhZG9ubHk6IHRydWUgfSkKICAgIGl0b2IKICAgIGJ5dGVjXzIgLy8gMHgxNTFmN2M3NQogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc2V0W3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjUxCiAgICAvLyBAYWJpbWV0aG9kKCkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjU0CiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNTMtMjU2CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjU3CiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBpbnRjXzAgLy8gMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NjEtNjQKICAgIC8vIGNvbnRyYWN0X25hbWUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF9uYW1lIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygiIiksCiAgICAvLyB9KTsKICAgIGJ5dGVjXzEgLy8gImNvbnRyYWN0X25hbWUiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNTcKICAgIC8vIGFzc2VydCh0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgIT09IEJ5dGVzKCIiKSwgImNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQiKTsKICAgIGFwcF9nbG9iYWxfZ2V0X2V4CiAgICBhc3NlcnQgLy8gY2hlY2sgR2xvYmFsU3RhdGUgZXhpc3RzCiAgICBieXRlY18wIC8vICIiCiAgICAhPQogICAgYXNzZXJ0IC8vIGNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUxCiAgICAvLyBwdWJsaWMgPSBCb3hNYXA8c3RyaW5nLCBzdHJpbmc+KHsga2V5UHJlZml4OiAib18iIH0pOwogICAgYnl0ZWMgNCAvLyAib18iCiAgICBkaWcgMgogICAgY29uY2F0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNTgKICAgIC8vIHRoaXMucHVibGljKHBhdGgpLnZhbHVlID0gdmFsdWU7CiAgICBkdXAKICAgIGJveF9kZWwKICAgIHBvcAogICAgZGlnIDEKICAgIGJveF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI2MgogICAgLy8gbGVuZ3RoOiB3cml0dGVuLmxlbmd0aCwKICAgIGR1cAogICAgbGVuCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNjMKICAgIC8vIGRpZ2VzdDogb3Auc2hhMjU2KHdyaXR0ZW4pLAogICAgc3dhcAogICAgc2hhMjU2CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNjAtMjY0CiAgICAvLyBlbWl0PFdyaXR0ZW4+KHsKICAgIC8vICAgcGF0aCwKICAgIC8vICAgbGVuZ3RoOiB3cml0dGVuLmxlbmd0aCwKICAgIC8vICAgZGlnZXN0OiBvcC5zaGEyNTYod3JpdHRlbiksCiAgICAvLyB9KTsKICAgIGRpZyAyCiAgICBsZW4KICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICB1bmNvdmVyIDMKICAgIGNvbmNhdAogICAgdW5jb3ZlciAyCiAgICBpdG9iCiAgICBieXRlYyAxMiAvLyAweDAwMmEKICAgIHN3YXAKICAgIGNvbmNhdAogICAgdW5jb3ZlciAyCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNvbmNhdAogICAgYnl0ZWMgMTMgLy8gbWV0aG9kICJXcml0dGVuKHN0cmluZyx1aW50NjQsYnl0ZVszMl0pIgogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI1MQogICAgLy8gQGFiaW1ldGhvZCgpCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmdldFtyb3V0aW5nXSgpIC0+IHZvaWQ6CmdldDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI2OAogICAgLy8gQGFiaW1ldGhvZCh7IHJlYWRvbmx5OiB0cnVlIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTEKICAgIC8vIHB1YmxpYyA9IEJveE1hcDxzdHJpbmcsIHN0cmluZz4oeyBrZXlQcmVmaXg6ICJvXyIgfSk7CiAgICBieXRlYyA0IC8vICJvXyIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjcwCiAgICAvLyBhc3NlcnQodGhpcy5wdWJsaWMocGF0aCkuZXhpc3RzLCAidGhlIGJveCBkb2VzIG5vdCBleGlzdCIpOwogICAgZHVwCiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIGFzc2VydCAvLyB0aGUgYm94IGRvZXMgbm90IGV4aXN0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNzEKICAgIC8vIHJldHVybiB0aGlzLnB1YmxpYyhwYXRoKS52YWx1ZTsKICAgIGJveF9nZXQKICAgIHBvcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjY4CiAgICAvLyBAYWJpbWV0aG9kKHsgcmVhZG9ubHk6IHRydWUgfSkKICAgIGR1cAogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgc3dhcAogICAgY29uY2F0CiAgICBieXRlY18yIC8vIDB4MTUxZjdjNzUKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLnJlbW92ZVtyb3V0aW5nXSgpIC0+IHZvaWQ6CnJlbW92ZToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI3NQogICAgLy8gQGFiaW1ldGhvZCgpCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgZHVwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNzgKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI3Ny0yODAKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyODEKICAgIC8vIGFzc2VydCh0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgIT09IEJ5dGVzKCIiKSwgImNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQiKTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI4MQogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIGJ5dGVjXzAgLy8gIiIKICAgICE9CiAgICBhc3NlcnQgLy8gY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTEKICAgIC8vIHB1YmxpYyA9IEJveE1hcDxzdHJpbmcsIHN0cmluZz4oeyBrZXlQcmVmaXg6ICJvXyIgfSk7CiAgICBieXRlYyA0IC8vICJvXyIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgZHVwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyODIKICAgIC8vIGlmICh0aGlzLnB1YmxpYyhwYXRoKS5leGlzdHMpIHsKICAgIGJveF9sZW4KICAgIGJ1cnkgMQogICAgYnogcmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjgzCiAgICAvLyB0aGlzLnB1YmxpYyhwYXRoKS5kZWxldGUoKTsKICAgIGR1cAogICAgYm94X2RlbAogICAgcG9wCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyODQKICAgIC8vIGVtaXQ8UmVtb3ZlZD4oeyBwYXRoIH0pOwogICAgZGlnIDEKICAgIGR1cAogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgc3dhcAogICAgY29uY2F0CiAgICBwdXNoYnl0ZXMgMHg0Y2M4NTg5NjAwMDIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCgpyZW1vdmVfYWZ0ZXJfaWZfZWxzZUAzOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjc1CiAgICAvLyBAYWJpbWV0aG9kKCkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc2V0Qnl0ZXNbcm91dGluZ10oKSAtPiB2b2lkOgpzZXRCeXRlczoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI5MgogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfYnl0ZXMiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI5NQogICAgLy8gVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjk0LTI5NwogICAgLy8gYXNzZXJ0KAogICAgLy8gICBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICJvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI5OAogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlY18xIC8vICJjb250cmFjdF9uYW1lIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjk4CiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgYnl0ZWNfMCAvLyAiIgogICAgIT0KICAgIGFzc2VydCAvLyBjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo1OAogICAgLy8gYmluID0gQm94TWFwPHN0cmluZywgYnl0ZXM+KHsga2V5UHJlZml4OiAib18iIH0pOwogICAgYnl0ZWMgNCAvLyAib18iCiAgICBkaWcgMgogICAgY29uY2F0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyOTkKICAgIC8vIHRoaXMuYmluKHBhdGgpLnZhbHVlID0gdmFsdWU7CiAgICBkdXAKICAgIGJveF9kZWwKICAgIHBvcAogICAgZGlnIDEKICAgIGJveF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMwMAogICAgLy8gZW1pdDxXcml0dGVuPih7IHBhdGgsIGxlbmd0aDogdmFsdWUubGVuZ3RoLCBkaWdlc3Q6IG9wLnNoYTI1Nih2YWx1ZSkgfSk7CiAgICBkdXAKICAgIGxlbgogICAgc3dhcAogICAgc2hhMjU2CiAgICBkaWcgMgogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgdW5jb3ZlciAzCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgaXRvYgogICAgYnl0ZWMgMTIgLy8gMHgwMDJhCiAgICBzd2FwCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjIDEzIC8vIG1ldGhvZCAiV3JpdHRlbihzdHJpbmcsdWludDY0LGJ5dGVbMzJdKSIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyOTIKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X2J5dGVzIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRCeXRlc1tyb3V0aW5nXSgpIC0+IHZvaWQ6CmdldEJ5dGVzOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzA0CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImdldF9ieXRlcyIsIHJlYWRvbmx5OiB0cnVlIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTgKICAgIC8vIGJpbiA9IEJveE1hcDxzdHJpbmcsIGJ5dGVzPih7IGtleVByZWZpeDogIm9fIiB9KTsKICAgIGJ5dGVjIDQgLy8gIm9fIgogICAgc3dhcAogICAgY29uY2F0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMDYKICAgIC8vIGFzc2VydCh0aGlzLmJpbihwYXRoKS5leGlzdHMsICJ0aGUgYm94IGRvZXMgbm90IGV4aXN0Iik7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIGJ1cnkgMQogICAgYXNzZXJ0IC8vIHRoZSBib3ggZG9lcyBub3QgZXhpc3QKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMwNwogICAgLy8gcmV0dXJuIHRoaXMuYmluKHBhdGgpLnZhbHVlOwogICAgYm94X2dldAogICAgcG9wCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMDQKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAiZ2V0X2J5dGVzIiwgcmVhZG9ubHk6IHRydWUgfSkKICAgIGR1cAogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgc3dhcAogICAgY29uY2F0CiAgICBieXRlY18yIC8vIDB4MTUxZjdjNzUKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmNvbmNhdFtyb3V0aW5nXSgpIC0+IHZvaWQ6CmNvbmNhdDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMxMQogICAgLy8gQGFiaW1ldGhvZCgpCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMxNAogICAgLy8gVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzEzLTMxNgogICAgLy8gYXNzZXJ0KAogICAgLy8gICBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICJvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMxNwogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlY18xIC8vICJjb250cmFjdF9uYW1lIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzE3CiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgYnl0ZWNfMCAvLyAiIgogICAgIT0KICAgIGFzc2VydCAvLyBjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo1MQogICAgLy8gcHVibGljID0gQm94TWFwPHN0cmluZywgc3RyaW5nPih7IGtleVByZWZpeDogIm9fIiB9KTsKICAgIGJ5dGVjIDQgLy8gIm9fIgogICAgZGlnIDIKICAgIGNvbmNhdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzE4CiAgICAvLyBhc3NlcnQodGhpcy5wdWJsaWMocGF0aCkuZXhpc3RzLCAidGhlIGJveCBkb2VzIG5vdCBleGlzdCIpOwogICAgZHVwCiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIGFzc2VydCAvLyB0aGUgYm94IGRvZXMgbm90IGV4aXN0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMTkKICAgIC8vIHRoaXMucHVibGljKHBhdGgpLnZhbHVlID0gdGhpcy5wdWJsaWMocGF0aCkudmFsdWUgKyB2YWx1ZTsKICAgIGR1cAogICAgYm94X2dldAogICAgcG9wCiAgICBkaWcgMgogICAgY29uY2F0CiAgICBkaWcgMQogICAgYm94X2RlbAogICAgcG9wCiAgICBkaWcgMQogICAgc3dhcAogICAgYm94X3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzIyCiAgICAvLyBsZW5ndGg6IHRoaXMuYmluKHBhdGgpLmxlbmd0aCwKICAgIGJveF9sZW4KICAgIHBvcAogICAgc3dhcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzIzCiAgICAvLyBkaWdlc3Q6IG9wLnNoYTI1NihCeXRlcyh2YWx1ZSkpLAogICAgc2hhMjU2CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMjAtMzI0CiAgICAvLyBlbWl0PFdyaXR0ZW4+KHsKICAgIC8vICAgcGF0aCwKICAgIC8vICAgbGVuZ3RoOiB0aGlzLmJpbihwYXRoKS5sZW5ndGgsCiAgICAvLyAgIGRpZ2VzdDogb3Auc2hhMjU2KEJ5dGVzKHZhbHVlKSksCiAgICAvLyB9KTsKICAgIGRpZyAyCiAgICBsZW4KICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICB1bmNvdmVyIDMKICAgIGNvbmNhdAogICAgdW5jb3ZlciAyCiAgICBpdG9iCiAgICBieXRlYyAxMiAvLyAweDAwMmEKICAgIHN3YXAKICAgIGNvbmNhdAogICAgdW5jb3ZlciAyCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNvbmNhdAogICAgYnl0ZWMgMTMgLy8gbWV0aG9kICJXcml0dGVuKHN0cmluZyx1aW50NjQsYnl0ZVszMl0pIgogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMxMQogICAgLy8gQGFiaW1ldGhvZCgpCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmxpc3RDcmVhdGVbcm91dGluZ10oKSAtPiB2b2lkOgpsaXN0Q3JlYXRlOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mzc0CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfY3JlYXRlIiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDIKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzMgLy8gOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIGR1cAogICAgY292ZXIgMgogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMwogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgY292ZXIgMgogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNAogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM4MQogICAgLy8gZW5naW5lLmNyZWF0ZSh0aGlzLnN0ZW0obmFtZSksIGl0ZW1fc2l6ZSwgcmVjb3JkX3NpemUsIEJ5dGVzKHJlY29yZF90eXBlKSk7CiAgICBzd2FwCiAgICBjYWxsc3ViIHN0ZW0KICAgIHN3YXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE0NAogICAgLy8gYXNzZXJ0KHcgPD0gQk9YICYmIHIgPCBCT1ggJiYgdyArIHIgPiAwLCAiRVJSOlNJWkUiKTsKICAgIGludGMgNCAvLyAyMDQ4CiAgICA8PQogICAgYnogbGlzdENyZWF0ZV9ib29sX2ZhbHNlQDUKICAgIGRpZyAyCiAgICBpbnRjIDQgLy8gMjA0OAogICAgPAogICAgYnogbGlzdENyZWF0ZV9ib29sX2ZhbHNlQDUKICAgIGRpZyAzCiAgICBkaWcgMwogICAgKwogICAgYnogbGlzdENyZWF0ZV9ib29sX2ZhbHNlQDUKICAgIGludGNfMSAvLyAxCgpsaXN0Q3JlYXRlX2Jvb2xfbWVyZ2VANjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE0NAogICAgLy8gYXNzZXJ0KHcgPD0gQk9YICYmIHIgPCBCT1ggJiYgdyArIHIgPiAwLCAiRVJSOlNJWkUiKTsKICAgIGFzc2VydCAvLyBFUlI6U0laRQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTQ1CiAgICAvLyBhc3NlcnQociA9PT0gMCB8fCB3IDw9IDQsICJFUlI6U0laRSIpOwogICAgZGlnIDIKICAgIGJ6IGxpc3RDcmVhdGVfYm9vbF90cnVlQDgKICAgIGRpZyAzCiAgICBwdXNoaW50IDQKICAgIDw9CiAgICBieiBsaXN0Q3JlYXRlX2Jvb2xfZmFsc2VAOQoKbGlzdENyZWF0ZV9ib29sX3RydWVAODoKICAgIGludGNfMSAvLyAxCgpsaXN0Q3JlYXRlX2Jvb2xfbWVyZ2VAMTA6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDUKICAgIC8vIGFzc2VydChyID09PSAwIHx8IHcgPD0gNCwgIkVSUjpTSVpFIik7CiAgICBhc3NlcnQgLy8gRVJSOlNJWkUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE0NgogICAgLy8gY29uc3QgcGVyQm94OiB1aW50NjQgPSByID09PSAwID8gMCA6IDE2Mzg0IC8gKDggKiByICsgMSk7CiAgICBkaWcgMgogICAgYm56IGxpc3RDcmVhdGVfdGVybmFyeV9mYWxzZUAxMgogICAgaW50Y18wIC8vIDAKCmxpc3RDcmVhdGVfdGVybmFyeV9tZXJnZUAxMzoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE0NwogICAgLy8gY29uc3QgbWV0YSA9IHN0ZW0uY29uY2F0KEJ5dGVzKCIubWV0YSIpKTsKICAgIHN3YXAKICAgIGJ5dGVjIDkgLy8gIi5tZXRhIgogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDkKICAgIC8vIGNvbnN0IFssIGZvdW5kXSA9IG9wLkJveC5sZW5ndGgobWV0YSk7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIGJ1cnkgMQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTUwCiAgICAvLyBhc3NlcnQoIWZvdW5kLCAiRVJSOkVYSVNUUyIpOwogICAgIQogICAgYXNzZXJ0IC8vIEVSUjpFWElTVFMKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1MQogICAgLy8gb3AuQm94LmNyZWF0ZShtZXRhLCBIRUFERVIgKyByZWNvcmRUeXBlLmxlbmd0aCk7CiAgICB1bmNvdmVyIDIKICAgIGR1cAogICAgY292ZXIgMgogICAgbGVuCiAgICBwdXNoaW50IDIxCiAgICArCiAgICBkdXAyCiAgICBib3hfY3JlYXRlCiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjk1CiAgICAvLyByZXR1cm4gb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNiwgMik7CiAgICB1bmNvdmVyIDUKICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTUKICAgIC8vIEJ5dGVzLmZyb21IZXgoIjAxIikKICAgIHB1c2hieXRlcyAweDAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTUtMTU2CiAgICAvLyBCeXRlcy5mcm9tSGV4KCIwMSIpCiAgICAvLyAgIC5jb25jYXQodTE2KHcpKQogICAgc3dhcAogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgdW5jb3ZlciA1CiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1LTE1NwogICAgLy8gQnl0ZXMuZnJvbUhleCgiMDEiKQogICAgLy8gICAuY29uY2F0KHUxNih3KSkKICAgIC8vICAgLmNvbmNhdCh1MTYocikpCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjk1CiAgICAvLyByZXR1cm4gb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNiwgMik7CiAgICB1bmNvdmVyIDQKICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTUtMTU4CiAgICAvLyBCeXRlcy5mcm9tSGV4KCIwMSIpCiAgICAvLyAgIC5jb25jYXQodTE2KHcpKQogICAgLy8gICAuY29uY2F0KHUxNihyKSkKICAgIC8vICAgLmNvbmNhdCh1MTYocGVyQm94KSkKICAgIGNvbmNhdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU5CiAgICAvLyAuY29uY2F0KG9wLmJ6ZXJvKDEyKSkKICAgIHB1c2hpbnQgMTIKICAgIGJ6ZXJvCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTUtMTU5CiAgICAvLyBCeXRlcy5mcm9tSGV4KCIwMSIpCiAgICAvLyAgIC5jb25jYXQodTE2KHcpKQogICAgLy8gICAuY29uY2F0KHUxNihyKSkKICAgIC8vICAgLmNvbmNhdCh1MTYocGVyQm94KSkKICAgIC8vICAgLmNvbmNhdChvcC5iemVybygxMikpCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjk1CiAgICAvLyByZXR1cm4gb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNiwgMik7CiAgICBzd2FwCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1LTE2MAogICAgLy8gQnl0ZXMuZnJvbUhleCgiMDEiKQogICAgLy8gICAuY29uY2F0KHUxNih3KSkKICAgIC8vICAgLmNvbmNhdCh1MTYocikpCiAgICAvLyAgIC5jb25jYXQodTE2KHBlckJveCkpCiAgICAvLyAgIC5jb25jYXQob3AuYnplcm8oMTIpKQogICAgLy8gICAuY29uY2F0KHUxNihIRUFERVIgKyByZWNvcmRUeXBlLmxlbmd0aCkpCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1NS0xNjEKICAgIC8vIEJ5dGVzLmZyb21IZXgoIjAxIikKICAgIC8vICAgLmNvbmNhdCh1MTYodykpCiAgICAvLyAgIC5jb25jYXQodTE2KHIpKQogICAgLy8gICAuY29uY2F0KHUxNihwZXJCb3gpKQogICAgLy8gICAuY29uY2F0KG9wLmJ6ZXJvKDEyKSkKICAgIC8vICAgLmNvbmNhdCh1MTYoSEVBREVSICsgcmVjb3JkVHlwZS5sZW5ndGgpKQogICAgLy8gICAuY29uY2F0KHJlY29yZFR5cGUpLAogICAgdW5jb3ZlciAyCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1NAogICAgLy8gMCwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTItMTYyCiAgICAvLyBvcC5Cb3gucmVwbGFjZSgKICAgIC8vICAgbWV0YSwKICAgIC8vICAgMCwKICAgIC8vICAgQnl0ZXMuZnJvbUhleCgiMDEiKQogICAgLy8gICAgIC5jb25jYXQodTE2KHcpKQogICAgLy8gICAgIC5jb25jYXQodTE2KHIpKQogICAgLy8gICAgIC5jb25jYXQodTE2KHBlckJveCkpCiAgICAvLyAgICAgLmNvbmNhdChvcC5iemVybygxMikpCiAgICAvLyAgICAgLmNvbmNhdCh1MTYoSEVBREVSICsgcmVjb3JkVHlwZS5sZW5ndGgpKQogICAgLy8gICAgIC5jb25jYXQocmVjb3JkVHlwZSksCiAgICAvLyApOwogICAgc3dhcAogICAgYm94X3JlcGxhY2UKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM4MgogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mzc0CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfY3JlYXRlIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKbGlzdENyZWF0ZV90ZXJuYXJ5X2ZhbHNlQDEyOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTQ2CiAgICAvLyBjb25zdCBwZXJCb3g6IHVpbnQ2NCA9IHIgPT09IDAgPyAwIDogMTYzODQgLyAoOCAqIHIgKyAxKTsKICAgIGludGNfMyAvLyA4CiAgICBkaWcgMwogICAgKgogICAgaW50Y18xIC8vIDEKICAgICsKICAgIHB1c2hpbnQgMTYzODQKICAgIHN3YXAKICAgIC8KICAgIGIgbGlzdENyZWF0ZV90ZXJuYXJ5X21lcmdlQDEzCgpsaXN0Q3JlYXRlX2Jvb2xfZmFsc2VAOToKICAgIGludGNfMCAvLyAwCiAgICBiIGxpc3RDcmVhdGVfYm9vbF9tZXJnZUAxMAoKbGlzdENyZWF0ZV9ib29sX2ZhbHNlQDU6CiAgICBpbnRjXzAgLy8gMAogICAgYiBsaXN0Q3JlYXRlX2Jvb2xfbWVyZ2VANgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5saXN0SW5zZXJ0W3JvdXRpbmddKCkgLT4gdm9pZDoKbGlzdEluc2VydDoKICAgIGJ5dGVjXzAgLy8gIiIKICAgIGR1cG4gNAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzkxCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfaW5zZXJ0IiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDIKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzMgLy8gOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIHN3YXAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDMKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzEgLy8gMQogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5ib29sCiAgICBpbnRjXzAgLy8gMAogICAgZ2V0Yml0CiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyA0CiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyA1CiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgc3dhcAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNgogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQwMAogICAgLy8gZW5naW5lLmluc2VydCh0aGlzLnN0ZW0obmFtZSksIHBhZ2UsIGZyZXNoLCBvZmZzZXQsIGl0ZW1zLCByZWNvcmRzKTsKICAgIGNhbGxzdWIgc3RlbQogICAgZHVwCiAgICBjb3ZlciAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNTMKICAgIC8vIGNvbnN0IG1ldGEgPSBvcGVuKHN0ZW0pOwogICAgY2FsbHN1YiBvcGVuCiAgICBkdXBuIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMzNgogICAgLy8gY29uc3QgdzogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfVywgMik7CiAgICBpbnRjXzEgLy8gMQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzM3CiAgICAvLyByZXR1cm4gdyA9PT0gMCA/IDQgOiB3OwogICAgZHVwCiAgICAhCiAgICBwdXNoaW50IDQKICAgIHN3YXAKICAgIHNlbGVjdAogICAgY292ZXIgMwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzU1CiAgICAvLyBpZiAocmVhZChtZXRhLCBPRkZfUiwgMikgPiAwKSBwdXQoc3RlbSwgbWV0YSwgaXRlbXMsIHdpZHRoLCByZWNvcmRzKTsKICAgIHB1c2hpbnQgMwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzU1CiAgICAvLyBpZiAocmVhZChtZXRhLCBPRkZfUiwgMikgPiAwKSBwdXQoc3RlbSwgbWV0YSwgaXRlbXMsIHdpZHRoLCByZWNvcmRzKTsKICAgIGJ6IGxpc3RJbnNlcnRfZWxzZV9ib2R5QDI0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZHVwbiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMzgKICAgIC8vIGNvbnN0IHI6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1IsIDIpOwogICAgcHVzaGludCAzCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBjb3ZlciAzCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMzkKICAgIC8vIGNvbnN0IHBlckJveDogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfUEVSX0JPWCwgMik7CiAgICBwdXNoaW50IDUKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIGR1cAogICAgY292ZXIgNwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQwCiAgICAvLyBjb25zdCBiaXRtYXA6IHVpbnQ2NCA9IChwZXJCb3ggKyA3KSAvIDg7CiAgICBwdXNoaW50IDcKICAgICsKICAgIGludGNfMyAvLyA4CiAgICAvCiAgICBzd2FwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDIKICAgIC8vIGlkcy5sZW5ndGggJSB3aWR0aCA9PT0gMCAmJiBpZHMubGVuZ3RoICogciA9PT0gcmVjb3Jkcy5sZW5ndGggKiB3aWR0aCwKICAgIGRpZyAyCiAgICBsZW4KICAgIGR1cAogICAgY292ZXIgMwogICAgZGlnIDYKICAgICUKICAgIGJueiBsaXN0SW5zZXJ0X2Jvb2xfZmFsc2VANQogICAgZGlnIDIKICAgIGRpZyA1CiAgICAqCiAgICBkaWcgOAogICAgbGVuCiAgICBkaWcgNwogICAgKgogICAgPT0KICAgIGJ6IGxpc3RJbnNlcnRfYm9vbF9mYWxzZUA1CiAgICBpbnRjXzEgLy8gMQoKbGlzdEluc2VydF9ib29sX21lcmdlQDY6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDEtMjQ0CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIGlkcy5sZW5ndGggJSB3aWR0aCA9PT0gMCAmJiBpZHMubGVuZ3RoICogciA9PT0gcmVjb3Jkcy5sZW5ndGggKiB3aWR0aCwKICAgIC8vICAgIkVSUjpEQVRBTEVOIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gRVJSOkRBVEFMRU4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBkdXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI0NQogICAgLy8gbGV0IGhpZ2g6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX0hJR0gsIDQpOwogICAgcHVzaGludHMgMTEgNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBidXJ5IDE2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDYKICAgIC8vIGxldCBhdDogdWludDY0ID0gMDsKICAgIGludGNfMCAvLyAwCiAgICBzd2FwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDcKICAgIC8vIGxldCBkYXRhQXQ6IHVpbnQ2NCA9IDA7CiAgICBpbnRjXzAgLy8gMAogICAgY292ZXIgNQoKbGlzdEluc2VydF93aGlsZV90b3BANzoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI0OAogICAgLy8gd2hpbGUgKGF0IDwgaWRzLmxlbmd0aCkgewogICAgZGlnIDEKICAgIGRpZyA0CiAgICA8CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDgtMjc5CiAgICAvLyB3aGlsZSAoYXQgPCBpZHMubGVuZ3RoKSB7CiAgICAvLyAgIGVuc3VyZUJ1ZGdldChCVURHRVRfSEVBRCwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICAvLyAgIGNvbnN0IGlkOiB1aW50NjQgPSBvcC5idG9pKG9wLmV4dHJhY3QoaWRzLCBhdCwgd2lkdGgpKTsKICAgIC8vICAgYXNzZXJ0KGlkIDw9IGhpZ2gsICJFUlI6U0tJUCIpOwogICAgLy8gICBjb25zdCBpbmRleDogdWludDY0ID0gaWQgJSBwZXJCb3g7CiAgICAvLyAgIGNvbnN0IGJveCA9IHNsb3RzTmFtZShzdGVtLCBpZCAvIHBlckJveCk7CiAgICAvLyAgIGNvbnN0IFtzaXplLCBmb3VuZF0gPSBvcC5Cb3gubGVuZ3RoKGJveCk7CiAgICAvLyAgIGVuc3VyZUJ1ZGdldCgKICAgIC8vICAgICBCVURHRVRfUlVOICsKICAgIC8vICAgICAgIEJVREdFVF9QVVQgKiBsb25nZXN0KHBlckJveCAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgIC8vICAgICBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0LAogICAgLy8gICApOwogICAgLy8gICBsZXQgZmxhZ3MgPSBmb3VuZCA/IG9wLkJveC5leHRyYWN0KGJveCwgMCwgYml0bWFwKSA6IG9wLmJ6ZXJvKGJpdG1hcCk7CiAgICAvLyAgIGxldCBuOiB1aW50NjQgPSAwOwogICAgLy8gICB3aGlsZSAoCiAgICAvLyAgICAgaW5kZXggKyBuIDwgcGVyQm94ICYmCiAgICAvLyAgICAgYXQgPCBpZHMubGVuZ3RoICYmCiAgICAvLyAgICAgb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSkgPT09IGlkICsgbgogICAgLy8gICApIHsKICAgIC8vICAgICBhc3NlcnQoIW9wLmdldEJpdChmbGFncywgaW5kZXggKyBuKSwgIkVSUjpJTlVTRSIpOwogICAgLy8gICAgIGZsYWdzID0gb3Auc2V0Qml0KGZsYWdzLCBpbmRleCArIG4sIDEpOwogICAgLy8gICAgIG4gKz0gMTsKICAgIC8vICAgICBhdCArPSB3aWR0aDsKICAgIC8vICAgfQogICAgLy8gICBpZiAoaWQgKyBuID4gaGlnaCkgaGlnaCA9IGlkICsgbjsKICAgIC8vICAgY29uc3QgZW5kOiB1aW50NjQgPSBiaXRtYXAgKyAoaW5kZXggKyBuKSAqIHI7CiAgICAvLyAgIGlmICghZm91bmQpIG9wLkJveC5jcmVhdGUoYm94LCBlbmQpOwogICAgLy8gICBlbHNlIGlmIChzaXplIDwgZW5kKSBvcC5Cb3gucmVzaXplKGJveCwgZW5kKTsKICAgIC8vICAgb3AuQm94LnJlcGxhY2UoYm94LCAwLCBmbGFncyk7CiAgICAvLyAgIG9wLkJveC5yZXBsYWNlKGJveCwgZW5kIC0gbiAqIHIsIG9wLmV4dHJhY3QocmVjb3JkcywgZGF0YUF0LCBuICogcikpOwogICAgLy8gICBkYXRhQXQgKz0gbiAqIHI7CiAgICAvLyB9CiAgICBieiBsaXN0SW5zZXJ0X2FmdGVyX3doaWxlQDIzCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDkKICAgIC8vIGVuc3VyZUJ1ZGdldChCVURHRVRfSEVBRCwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICBwdXNoaW50IDMyMAogICAgaW50Y18wIC8vIDAKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjUwCiAgICAvLyBjb25zdCBpZDogdWludDY0ID0gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSk7CiAgICBkaWcgNAogICAgZGlnIDIKICAgIGR1cAogICAgY292ZXIgMgogICAgZGlnIDEwCiAgICBkdXAKICAgIGNvdmVyIDQKICAgIGV4dHJhY3QzCiAgICBidG9pCiAgICBkdXAKICAgIGNvdmVyIDExCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNTEKICAgIC8vIGFzc2VydChpZCA8PSBoaWdoLCAiRVJSOlNLSVAiKTsKICAgIGR1cAogICAgZGlnIDIyCiAgICA8PQogICAgYXNzZXJ0IC8vIEVSUjpTS0lQCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNTIKICAgIC8vIGNvbnN0IGluZGV4OiB1aW50NjQgPSBpZCAlIHBlckJveDsKICAgIGR1cAogICAgZGlnIDE1CiAgICBkdXAKICAgIGNvdmVyIDMKICAgICUKICAgIGR1cAogICAgY292ZXIgMwogICAgYnVyeSAyMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjUzCiAgICAvLyBjb25zdCBib3ggPSBzbG90c05hbWUoc3RlbSwgaWQgLyBwZXJCb3gpOwogICAgZGlnIDEKICAgIC8KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEwOAogICAgLy8gcmV0dXJuIHN0ZW0uY29uY2F0KEJ5dGVzKCIuc2xvdHNbIikpLmNvbmNhdChkZWNpbWFsKG4pKS5jb25jYXQoQnl0ZXMoIl0iKSk7CiAgICBkaWcgMTQKICAgIGJ5dGVjIDUgLy8gIi5zbG90c1siCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18zIC8vICJdIgogICAgY29uY2F0CiAgICBkdXAKICAgIGNvdmVyIDUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1NAogICAgLy8gY29uc3QgW3NpemUsIGZvdW5kXSA9IG9wLkJveC5sZW5ndGgoYm94KTsKICAgIGJveF9sZW4KICAgIGR1cAogICAgY292ZXIgNAogICAgYnVyeSAyNwogICAgYnVyeSAyMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjU3CiAgICAvLyBCVURHRVRfUFVUICogbG9uZ2VzdChwZXJCb3ggLSBpbmRleCwgKGlkcy5sZW5ndGggLSBhdCkgLyB3aWR0aCksCiAgICBzd2FwCiAgICAtCiAgICBkaWcgOAogICAgdW5jb3ZlciAzCiAgICAtCiAgICB1bmNvdmVyIDMKICAgIC8KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIyMwogICAgLy8gcmV0dXJuIGluQm94IDwgaW5DYWxsID8gaW5Cb3ggOiBpbkNhbGw7CiAgICBkdXAyCiAgICA8CiAgICBzd2FwCiAgICBjb3ZlciAyCiAgICBzZWxlY3QKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1NwogICAgLy8gQlVER0VUX1BVVCAqIGxvbmdlc3QocGVyQm94IC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgcHVzaGludCA0NQogICAgKgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjU2CiAgICAvLyBCVURHRVRfUlVOICsKICAgIHB1c2hpbnQgMjYwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNTYtMjU3CiAgICAvLyBCVURHRVRfUlVOICsKICAgIC8vICAgQlVER0VUX1BVVCAqIGxvbmdlc3QocGVyQm94IC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgKwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjU4CiAgICAvLyBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0LAogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1NS0yNTkKICAgIC8vIGVuc3VyZUJ1ZGdldCgKICAgIC8vICAgQlVER0VUX1JVTiArCiAgICAvLyAgICAgQlVER0VUX1BVVCAqIGxvbmdlc3QocGVyQm94IC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgLy8gICBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0LAogICAgLy8gKTsKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjYwCiAgICAvLyBsZXQgZmxhZ3MgPSBmb3VuZCA/IG9wLkJveC5leHRyYWN0KGJveCwgMCwgYml0bWFwKSA6IG9wLmJ6ZXJvKGJpdG1hcCk7CiAgICBieiBsaXN0SW5zZXJ0X3Rlcm5hcnlfZmFsc2VAMTAKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGRpZyA1CiAgICBib3hfZXh0cmFjdAogICAgY292ZXIgMgoKbGlzdEluc2VydF90ZXJuYXJ5X21lcmdlQDExOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjYxCiAgICAvLyBsZXQgbjogdWludDY0ID0gMDsKICAgIGludGNfMCAvLyAwCiAgICBjb3ZlciA1CgpsaXN0SW5zZXJ0X3doaWxlX3RvcEAxMjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2MwogICAgLy8gaW5kZXggKyBuIDwgcGVyQm94ICYmCiAgICBkaWcgMTkKICAgIGRpZyA2CiAgICArCiAgICBkdXAKICAgIGRpZyAxNgogICAgPAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjYzLTI2NAogICAgLy8gaW5kZXggKyBuIDwgcGVyQm94ICYmCiAgICAvLyBhdCA8IGlkcy5sZW5ndGggJiYKICAgIGJ6IGxpc3RJbnNlcnRfYWZ0ZXJfd2hpbGVAMTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2NAogICAgLy8gYXQgPCBpZHMubGVuZ3RoICYmCiAgICBkaWcgNAogICAgZGlnIDgKICAgIDwKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2My0yNjQKICAgIC8vIGluZGV4ICsgbiA8IHBlckJveCAmJgogICAgLy8gYXQgPCBpZHMubGVuZ3RoICYmCiAgICBieiBsaXN0SW5zZXJ0X2FmdGVyX3doaWxlQDE2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjUKICAgIC8vIG9wLmJ0b2kob3AuZXh0cmFjdChpZHMsIGF0LCB3aWR0aCkpID09PSBpZCArIG4KICAgIGRpZyA4CiAgICBkaWcgNQogICAgZGlnIDEzCiAgICBleHRyYWN0MwogICAgYnRvaQogICAgZGlnIDEzCiAgICBkaWcgOAogICAgKwogICAgPT0KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2My0yNjUKICAgIC8vIGluZGV4ICsgbiA8IHBlckJveCAmJgogICAgLy8gYXQgPCBpZHMubGVuZ3RoICYmCiAgICAvLyBvcC5idG9pKG9wLmV4dHJhY3QoaWRzLCBhdCwgd2lkdGgpKSA9PT0gaWQgKyBuCiAgICBieiBsaXN0SW5zZXJ0X2FmdGVyX3doaWxlQDE2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjcKICAgIC8vIGFzc2VydCghb3AuZ2V0Qml0KGZsYWdzLCBpbmRleCArIG4pLCAiRVJSOklOVVNFIik7CiAgICB1bmNvdmVyIDMKICAgIGR1cAogICAgZGlnIDIKICAgIGdldGJpdAogICAgIQogICAgYXNzZXJ0IC8vIEVSUjpJTlVTRQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjY4CiAgICAvLyBmbGFncyA9IG9wLnNldEJpdChmbGFncywgaW5kZXggKyBuLCAxKTsKICAgIHN3YXAKICAgIGludGNfMSAvLyAxCiAgICBzZXRiaXQKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2OQogICAgLy8gbiArPSAxOwogICAgdW5jb3ZlciA1CiAgICBpbnRjXzEgLy8gMQogICAgKwogICAgY292ZXIgNQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjcwCiAgICAvLyBhdCArPSB3aWR0aDsKICAgIHVuY292ZXIgMwogICAgZGlnIDEwCiAgICArCiAgICBjb3ZlciAzCiAgICBiIGxpc3RJbnNlcnRfd2hpbGVfdG9wQDEyCgpsaXN0SW5zZXJ0X2FmdGVyX3doaWxlQDE2OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjcyCiAgICAvLyBpZiAoaWQgKyBuID4gaGlnaCkgaGlnaCA9IGlkICsgbjsKICAgIHVuY292ZXIgMTIKICAgIGRpZyA3CiAgICArCiAgICBkdXAKICAgIGJ1cnkgMjIKICAgIGRpZyAyMgogICAgPgogICAgYnogbGlzdEluc2VydF9hZnRlcl9pZl9lbHNlQDE4CiAgICBkaWcgMjAKICAgIGJ1cnkgMjIKCmxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAxODoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3MwogICAgLy8gY29uc3QgZW5kOiB1aW50NjQgPSBiaXRtYXAgKyAoaW5kZXggKyBuKSAqIHI7CiAgICBkaWcgMTAKICAgICoKICAgIGRpZyA1CiAgICArCiAgICBjb3ZlciA1CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNzQKICAgIC8vIGlmICghZm91bmQpIG9wLkJveC5jcmVhdGUoYm94LCBlbmQpOwogICAgZGlnIDIyCiAgICBibnogbGlzdEluc2VydF9lbHNlX2JvZHlAMjAKICAgIGR1cAogICAgZGlnIDYKICAgIGJveF9jcmVhdGUKICAgIHBvcAoKbGlzdEluc2VydF9hZnRlcl9pZl9lbHNlQDIyOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjc2CiAgICAvLyBvcC5Cb3gucmVwbGFjZShib3gsIDAsIGZsYWdzKTsKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIHVuY292ZXIgNAogICAgYm94X3JlcGxhY2UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3NwogICAgLy8gb3AuQm94LnJlcGxhY2UoYm94LCBlbmQgLSBuICogciwgb3AuZXh0cmFjdChyZWNvcmRzLCBkYXRhQXQsIG4gKiByKSk7CiAgICB1bmNvdmVyIDUKICAgIGRpZyA5CiAgICAqCiAgICB1bmNvdmVyIDUKICAgIGRpZyAxCiAgICAtCiAgICBkaWcgMTIKICAgIHVuY292ZXIgOQogICAgZHVwCiAgICBjb3ZlciA0CiAgICBkaWcgMwogICAgZXh0cmFjdDMKICAgIHVuY292ZXIgNAogICAgY292ZXIgMgogICAgYm94X3JlcGxhY2UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3OAogICAgLy8gZGF0YUF0ICs9IG4gKiByOwogICAgKwogICAgY292ZXIgNQogICAgYiBsaXN0SW5zZXJ0X3doaWxlX3RvcEA3CgpsaXN0SW5zZXJ0X2Vsc2VfYm9keUAyMDoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3NQogICAgLy8gZWxzZSBpZiAoc2l6ZSA8IGVuZCkgb3AuQm94LnJlc2l6ZShib3gsIGVuZCk7CiAgICBkaWcgMTgKICAgIGRpZyA2CiAgICA8CiAgICBieiBsaXN0SW5zZXJ0X2FmdGVyX2lmX2Vsc2VAMjIKICAgIGR1cAogICAgZGlnIDYKICAgIGJveF9yZXNpemUKICAgIGIgbGlzdEluc2VydF9hZnRlcl9pZl9lbHNlQDIyCgpsaXN0SW5zZXJ0X3Rlcm5hcnlfZmFsc2VAMTA6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjAKICAgIC8vIGxldCBmbGFncyA9IGZvdW5kID8gb3AuQm94LmV4dHJhY3QoYm94LCAwLCBiaXRtYXApIDogb3AuYnplcm8oYml0bWFwKTsKICAgIGRpZyAzCiAgICBiemVybwogICAgY292ZXIgMgogICAgYiBsaXN0SW5zZXJ0X3Rlcm5hcnlfbWVyZ2VAMTEKCmxpc3RJbnNlcnRfYWZ0ZXJfd2hpbGVAMjM6CiAgICBidXJ5IDEKICAgIGJ1cnkgMQogICAgYnVyeSAxCiAgICB1bmNvdmVyIDIKICAgIHBvcAogICAgdW5jb3ZlciAyCiAgICBwb3AKICAgIHVuY292ZXIgNAogICAgcG9wCiAgICB1bmNvdmVyIDQKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjgwCiAgICAvLyB3cml0ZTMyKG1ldGEsIE9GRl9ISUdILCBoaWdoKTsKICAgIGR1cAogICAgcHVzaGludCAxMQogICAgZGlnIDEyCiAgICBjYWxsc3ViIHdyaXRlMzIKCmxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAyNToKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBkdXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM1NwogICAgLy8gaWYgKHJlYWQobWV0YSwgT0ZGX1csIDIpID4gMCkKICAgIGludGNfMSAvLyAxCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNTcKICAgIC8vIGlmIChyZWFkKG1ldGEsIE9GRl9XLCAyKSA+IDApCiAgICBieiBsaXN0SW5zZXJ0X2Vsc2VfYm9keUAyNwogICAgdW5jb3ZlciAyCiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM1OAogICAgLy8gc3BsaWNlKHN0ZW0sIG1ldGEsIHBhZ2UsIGZyZXNoLCBvZmZzZXQsIDAsIGl0ZW1zKTsKICAgIHVuY292ZXIgMgogICAgc3dhcAogICAgZGlnIDUKICAgIGRpZyA1CiAgICBkaWcgNQogICAgaW50Y18wIC8vIDAKICAgIHVuY292ZXIgNgogICAgY2FsbHN1YiBzcGxpY2UKICAgIHBvcAoKbGlzdEluc2VydF9hZnRlcl9pZl9lbHNlQDI4OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDAxCiAgICAvLyB0aGlzLmxlYXZlQnVkZ2V0KCk7CiAgICBjYWxsc3ViIGxlYXZlQnVkZ2V0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozOTEKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAibGlzdF9pbnNlcnQiIH0pCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgpsaXN0SW5zZXJ0X2Vsc2VfYm9keUAyNzoKICAgIHVuY292ZXIgMwogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNjAKICAgIC8vIHdyaXRlMzIobWV0YSwgT0ZGX0NPVU5ULCByZWFkKG1ldGEsIE9GRl9DT1VOVCwgNCkgKyBpdGVtcy5sZW5ndGggLyB3aWR0aCk7CiAgICBwdXNoaW50cyA3IDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzYwCiAgICAvLyB3cml0ZTMyKG1ldGEsIE9GRl9DT1VOVCwgcmVhZChtZXRhLCBPRkZfQ09VTlQsIDQpICsgaXRlbXMubGVuZ3RoIC8gd2lkdGgpOwogICAgdW5jb3ZlciAyCiAgICBsZW4KICAgIHVuY292ZXIgMwogICAgLwogICAgKwogICAgcHVzaGludCA3CiAgICBzd2FwCiAgICBjYWxsc3ViIHdyaXRlMzIKICAgIGIgbGlzdEluc2VydF9hZnRlcl9pZl9lbHNlQDI4CgpsaXN0SW5zZXJ0X2Jvb2xfZmFsc2VANToKICAgIGludGNfMCAvLyAwCiAgICBiIGxpc3RJbnNlcnRfYm9vbF9tZXJnZUA2CgpsaXN0SW5zZXJ0X2Vsc2VfYm9keUAyNDoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM1NgogICAgLy8gZWxzZSBhc3NlcnQocmVjb3Jkcy5sZW5ndGggPT09IDAsICJFUlI6REFUQUxFTiIpOwogICAgdW5jb3ZlciA0CiAgICBsZW4KICAgICEKICAgIGFzc2VydCAvLyBFUlI6REFUQUxFTgogICAgYiBsaXN0SW5zZXJ0X2FmdGVyX2lmX2Vsc2VAMjUKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUubGlzdFJlbW92ZVtyb3V0aW5nXSgpIC0+IHZvaWQ6Cmxpc3RSZW1vdmU6CiAgICBieXRlY18wIC8vICIiCiAgICBkdXBuIDkKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQwOQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X3JlbW92ZSIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAzCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyA0CiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBjb3ZlciAzCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyA1CiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgY292ZXIgMwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDE3CiAgICAvLyBlbmdpbmUucmVtb3ZlKHRoaXMuc3RlbShuYW1lKSwgcGFnZSwgb2Zmc2V0LCBuLCBpZHMpOwogICAgY2FsbHN1YiBzdGVtCiAgICBkdXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM3NAogICAgLy8gY29uc3QgbWV0YSA9IG9wZW4oc3RlbSk7CiAgICBjYWxsc3ViIG9wZW4KICAgIGR1cAogICAgY292ZXIgNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzM2CiAgICAvLyBjb25zdCB3OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9XLCAyKTsKICAgIGludGNfMSAvLyAxCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBkdXAKICAgIGNvdmVyIDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMzNwogICAgLy8gcmV0dXJuIHcgPT09IDAgPyA0IDogdzsKICAgIGR1cAogICAgIQogICAgZGlnIDEKICAgIHB1c2hpbnQgNAogICAgdW5jb3ZlciAyCiAgICBzZWxlY3QKICAgIGNvdmVyIDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM3OAogICAgLy8gaWYgKHNlcXVlbmNlKSB7CiAgICBibnogbGlzdFJlbW92ZV9pZl9ib2R5QDIKICAgIGJ1cnkgMQogICAgYnVyeSAxCiAgICBkaWcgNAoKbGlzdFJlbW92ZV9hZnRlcl9pZl9lbHNlQDM6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZGlnIDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM4MgogICAgLy8gaWYgKHJlYWQobWV0YSwgT0ZGX1IsIDIpID4gMCkgZnJlZShzdGVtLCBtZXRhLCBnb25lLCB3aWR0aCk7CiAgICBwdXNoaW50IDMKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM4MgogICAgLy8gaWYgKHJlYWQobWV0YSwgT0ZGX1IsIDIpID4gMCkgZnJlZShzdGVtLCBtZXRhLCBnb25lLCB3aWR0aCk7CiAgICBieiBsaXN0UmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMTkKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBkaWcgNAogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyODkKICAgIC8vIGNvbnN0IHI6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1IsIDIpOwogICAgcHVzaGludCAzCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBidXJ5IDEzCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTAKICAgIC8vIGNvbnN0IHBlckJveDogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfUEVSX0JPWCwgMik7CiAgICBwdXNoaW50IDUKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIGR1cAogICAgYnVyeSAxNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjkxCiAgICAvLyBjb25zdCBiaXRtYXA6IHVpbnQ2NCA9IChwZXJCb3ggKyA3KSAvIDg7CiAgICBwdXNoaW50IDcKICAgICsKICAgIGludGNfMyAvLyA4CiAgICAvCiAgICBidXJ5IDE2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTIKICAgIC8vIGFzc2VydChpZHMubGVuZ3RoICUgd2lkdGggPT09IDAsICJFUlI6REFUQUxFTiIpOwogICAgZHVwCiAgICBsZW4KICAgIGR1cAogICAgYnVyeSA5CiAgICBkaWcgMwogICAgJQogICAgIQogICAgYXNzZXJ0IC8vIEVSUjpEQVRBTEVOCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTMKICAgIC8vIGxldCBhdDogdWludDY0ID0gMDsKICAgIGludGNfMCAvLyAwCiAgICBidXJ5IDE3CgpsaXN0UmVtb3ZlX3doaWxlX3RvcEA1OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjk0CiAgICAvLyB3aGlsZSAoYXQgPCBpZHMubGVuZ3RoKSB7CiAgICBkaWcgMTYKICAgIGRpZyA4CiAgICA8CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTQtMzMxCiAgICAvLyB3aGlsZSAoYXQgPCBpZHMubGVuZ3RoKSB7CiAgICAvLyAgIGVuc3VyZUJ1ZGdldChCVURHRVRfSEVBRCwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICAvLyAgIGNvbnN0IGlkOiB1aW50NjQgPSBvcC5idG9pKG9wLmV4dHJhY3QoaWRzLCBhdCwgd2lkdGgpKTsKICAgIC8vICAgY29uc3QgaW5kZXg6IHVpbnQ2NCA9IGlkICUgcGVyQm94OwogICAgLy8gICBjb25zdCBib3ggPSBzbG90c05hbWUoc3RlbSwgaWQgLyBwZXJCb3gpOwogICAgLy8gICBjb25zdCBbc2l6ZSwgZm91bmRdID0gb3AuQm94Lmxlbmd0aChib3gpOwogICAgLy8gICBhc3NlcnQoZm91bmQsICJFUlI6REVBRCIpOwogICAgLy8gICBsZXQgc2xvdHM6IHVpbnQ2NCA9IChzaXplIC0gYml0bWFwKSAvIHI7CiAgICAvLyAgIGFzc2VydChpbmRleCA8IHNsb3RzLCAiRVJSOkRFQUQiKTsKICAgIC8vICAgLy8gVGhlIGZyZWUgc2xvdHMgYXQgdGhlIGVuZCBvZiB0aGUgYm94IGFyZSBwYWlkIGZvciBvbmUgYnkgb25lIGJlbG93LgogICAgLy8gICBlbnN1cmVCdWRnZXQoCiAgICAvLyAgICAgQlVER0VUX1JVTiArCiAgICAvLyAgICAgICBCVURHRVRfRlJFRSAqIGxvbmdlc3Qoc2xvdHMgLSBpbmRleCwgKGlkcy5sZW5ndGggLSBhdCkgLyB3aWR0aCksCiAgICAvLyAgICAgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIC8vICAgKTsKICAgIC8vICAgbGV0IGZsYWdzID0gb3AuQm94LmV4dHJhY3QoYm94LCAwLCBiaXRtYXApOwogICAgLy8gICBsZXQgbjogdWludDY0ID0gMDsKICAgIC8vICAgd2hpbGUgKAogICAgLy8gICAgIGluZGV4ICsgbiA8IHNsb3RzICYmCiAgICAvLyAgICAgYXQgPCBpZHMubGVuZ3RoICYmCiAgICAvLyAgICAgb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSkgPT09IGlkICsgbgogICAgLy8gICApIHsKICAgIC8vICAgICBhc3NlcnQob3AuZ2V0Qml0KGZsYWdzLCBpbmRleCArIG4pLCAiRVJSOkRFQUQiKTsKICAgIC8vICAgICBmbGFncyA9IG9wLnNldEJpdChmbGFncywgaW5kZXggKyBuLCAwKTsKICAgIC8vICAgICBuICs9IDE7CiAgICAvLyAgICAgYXQgKz0gd2lkdGg7CiAgICAvLyAgIH0KICAgIC8vICAgd2hpbGUgKHNsb3RzID4gMCAmJiAhb3AuZ2V0Qml0KGZsYWdzLCBzbG90cyAtIDEpKSB7CiAgICAvLyAgICAgZW5zdXJlQnVkZ2V0KEJVREdFVF9DVVQsIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQpOwogICAgLy8gICAgIHNsb3RzIC09IDE7CiAgICAvLyAgIH0KICAgIC8vICAgaWYgKHNsb3RzID09PSAwKSB7CiAgICAvLyAgICAgb3AuQm94LmRlbGV0ZShib3gpOwogICAgLy8gICB9IGVsc2UgewogICAgLy8gICAgIG9wLkJveC5yZXBsYWNlKGJveCwgMCwgZmxhZ3MpOwogICAgLy8gICAgIG9wLkJveC5yZXNpemUoYm94LCBiaXRtYXAgKyBzbG90cyAqIHIpOwogICAgLy8gICB9CiAgICAvLyB9CiAgICBieiBsaXN0UmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMTkKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI5NQogICAgLy8gZW5zdXJlQnVkZ2V0KEJVREdFVF9IRUFELCBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0KTsKICAgIHB1c2hpbnQgMzIwCiAgICBpbnRjXzAgLy8gMAogICAgY2FsbHN1YiBlbnN1cmVfYnVkZ2V0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTYKICAgIC8vIGNvbnN0IGlkOiB1aW50NjQgPSBvcC5idG9pKG9wLmV4dHJhY3QoaWRzLCBhdCwgd2lkdGgpKTsKICAgIGR1cAogICAgZGlnIDE3CiAgICBkdXAKICAgIGNvdmVyIDIKICAgIGRpZyA1CiAgICBkdXAKICAgIGNvdmVyIDQKICAgIGV4dHJhY3QzCiAgICBidG9pCiAgICBkdXAKICAgIGJ1cnkgMTgKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI5NwogICAgLy8gY29uc3QgaW5kZXg6IHVpbnQ2NCA9IGlkICUgcGVyQm94OwogICAgZHVwCiAgICBkaWcgMTYKICAgIGR1cAogICAgY292ZXIgMwogICAgJQogICAgZHVwCiAgICBjb3ZlciAzCiAgICBidXJ5IDE5CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTgKICAgIC8vIGNvbnN0IGJveCA9IHNsb3RzTmFtZShzdGVtLCBpZCAvIHBlckJveCk7CiAgICBzd2FwCiAgICAvCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMDgKICAgIC8vIHJldHVybiBzdGVtLmNvbmNhdChCeXRlcygiLnNsb3RzWyIpKS5jb25jYXQoZGVjaW1hbChuKSkuY29uY2F0KEJ5dGVzKCJdIikpOwogICAgZGlnIDUKICAgIGJ5dGVjIDUgLy8gIi5zbG90c1siCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18zIC8vICJdIgogICAgY29uY2F0CiAgICBkdXAKICAgIGNvdmVyIDUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI5OQogICAgLy8gY29uc3QgW3NpemUsIGZvdW5kXSA9IG9wLkJveC5sZW5ndGgoYm94KTsKICAgIGR1cAogICAgYm94X2xlbgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzAwCiAgICAvLyBhc3NlcnQoZm91bmQsICJFUlI6REVBRCIpOwogICAgYXNzZXJ0IC8vIEVSUjpERUFECiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMDEKICAgIC8vIGxldCBzbG90czogdWludDY0ID0gKHNpemUgLSBiaXRtYXApIC8gcjsKICAgIGRpZyAyMQogICAgZHVwCiAgICBjb3ZlciAzCiAgICAtCiAgICBkaWcgMTgKICAgIC8KICAgIGR1cAogICAgYnVyeSAxOAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzAyCiAgICAvLyBhc3NlcnQoaW5kZXggPCBzbG90cywgIkVSUjpERUFEIik7CiAgICBkaWcgMwogICAgZGlnIDEKICAgIDwKICAgIGFzc2VydCAvLyBFUlI6REVBRAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzA2CiAgICAvLyBCVURHRVRfRlJFRSAqIGxvbmdlc3Qoc2xvdHMgLSBpbmRleCwgKGlkcy5sZW5ndGggLSBhdCkgLyB3aWR0aCksCiAgICB1bmNvdmVyIDMKICAgIC0KICAgIGRpZyAxMwogICAgdW5jb3ZlciA0CiAgICAtCiAgICB1bmNvdmVyIDQKICAgIC8KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIyMwogICAgLy8gcmV0dXJuIGluQm94IDwgaW5DYWxsID8gaW5Cb3ggOiBpbkNhbGw7CiAgICBkdXAyCiAgICA8CiAgICBzd2FwCiAgICBjb3ZlciAyCiAgICBzZWxlY3QKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwNgogICAgLy8gQlVER0VUX0ZSRUUgKiBsb25nZXN0KHNsb3RzIC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgcHVzaGludCA1MAogICAgKgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzA1CiAgICAvLyBCVURHRVRfUlVOICsKICAgIHB1c2hpbnQgMjYwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMDUtMzA2CiAgICAvLyBCVURHRVRfUlVOICsKICAgIC8vICAgQlVER0VUX0ZSRUUgKiBsb25nZXN0KHNsb3RzIC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgKwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzA3CiAgICAvLyBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0LAogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwNC0zMDgKICAgIC8vIGVuc3VyZUJ1ZGdldCgKICAgIC8vICAgQlVER0VUX1JVTiArCiAgICAvLyAgICAgQlVER0VUX0ZSRUUgKiBsb25nZXN0KHNsb3RzIC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgLy8gICBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0LAogICAgLy8gKTsKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzA5CiAgICAvLyBsZXQgZmxhZ3MgPSBvcC5Cb3guZXh0cmFjdChib3gsIDAsIGJpdG1hcCk7CiAgICBpbnRjXzAgLy8gMAogICAgdW5jb3ZlciAyCiAgICBib3hfZXh0cmFjdAogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzEwCiAgICAvLyBsZXQgbjogdWludDY0ID0gMDsKICAgIGludGNfMCAvLyAwCiAgICBidXJ5IDkKCmxpc3RSZW1vdmVfd2hpbGVfdG9wQDc6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMTIKICAgIC8vIGluZGV4ICsgbiA8IHNsb3RzICYmCiAgICBkaWcgMTUKICAgIGRpZyA5CiAgICArCiAgICBkdXAKICAgIGJ1cnkgMTIKICAgIGRpZyAxMwogICAgPAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzEyLTMxMwogICAgLy8gaW5kZXggKyBuIDwgc2xvdHMgJiYKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgYnogbGlzdFJlbW92ZV93aGlsZV90b3BAMTIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxMwogICAgLy8gYXQgPCBpZHMubGVuZ3RoICYmCiAgICBkaWcgMTgKICAgIGRpZyAxMAogICAgPAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzEyLTMxMwogICAgLy8gaW5kZXggKyBuIDwgc2xvdHMgJiYKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgYnogbGlzdFJlbW92ZV93aGlsZV90b3BAMTIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxNAogICAgLy8gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSkgPT09IGlkICsgbgogICAgZHVwCiAgICBkaWcgMTkKICAgIGRpZyA2CiAgICBleHRyYWN0MwogICAgYnRvaQogICAgZGlnIDE3CiAgICBkaWcgMTAKICAgICsKICAgID09CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMTItMzE0CiAgICAvLyBpbmRleCArIG4gPCBzbG90cyAmJgogICAgLy8gYXQgPCBpZHMubGVuZ3RoICYmCiAgICAvLyBvcC5idG9pKG9wLmV4dHJhY3QoaWRzLCBhdCwgd2lkdGgpKSA9PT0gaWQgKyBuCiAgICBieiBsaXN0UmVtb3ZlX3doaWxlX3RvcEAxMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzE2CiAgICAvLyBhc3NlcnQob3AuZ2V0Qml0KGZsYWdzLCBpbmRleCArIG4pLCAiRVJSOkRFQUQiKTsKICAgIHN3YXAKICAgIGR1cAogICAgZGlnIDExCiAgICBkdXAKICAgIGNvdmVyIDMKICAgIGdldGJpdAogICAgYXNzZXJ0IC8vIEVSUjpERUFECiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMTcKICAgIC8vIGZsYWdzID0gb3Auc2V0Qml0KGZsYWdzLCBpbmRleCArIG4sIDApOwogICAgc3dhcAogICAgaW50Y18wIC8vIDAKICAgIHNldGJpdAogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzE4CiAgICAvLyBuICs9IDE7CiAgICBkaWcgOAogICAgaW50Y18xIC8vIDEKICAgICsKICAgIGJ1cnkgOQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzE5CiAgICAvLyBhdCArPSB3aWR0aDsKICAgIGRpZyAxOAogICAgZGlnIDUKICAgICsKICAgIGJ1cnkgMTkKICAgIGIgbGlzdFJlbW92ZV93aGlsZV90b3BANwoKbGlzdFJlbW92ZV93aGlsZV90b3BAMTI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMjEKICAgIC8vIHdoaWxlIChzbG90cyA+IDAgJiYgIW9wLmdldEJpdChmbGFncywgc2xvdHMgLSAxKSkgewogICAgZGlnIDEyCiAgICBieiBsaXN0UmVtb3ZlX2FmdGVyX3doaWxlQDE1CiAgICBkaWcgMTIKICAgIGludGNfMSAvLyAxCiAgICAtCiAgICBkdXAKICAgIGJ1cnkgMTMKICAgIGRpZyAyCiAgICBzd2FwCiAgICBnZXRiaXQKICAgIGJueiBsaXN0UmVtb3ZlX2FmdGVyX3doaWxlQDE1CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMjIKICAgIC8vIGVuc3VyZUJ1ZGdldChCVURHRVRfQ1VULCBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0KTsKICAgIHB1c2hpbnQgMTQwCiAgICBpbnRjXzAgLy8gMAogICAgY2FsbHN1YiBlbnN1cmVfYnVkZ2V0CiAgICBkaWcgMTEKICAgIGJ1cnkgMTMKICAgIGIgbGlzdFJlbW92ZV93aGlsZV90b3BAMTIKCmxpc3RSZW1vdmVfYWZ0ZXJfd2hpbGVAMTU6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMjUKICAgIC8vIGlmIChzbG90cyA9PT0gMCkgewogICAgZGlnIDEyCiAgICBibnogbGlzdFJlbW92ZV9lbHNlX2JvZHlAMTcKICAgIGJ1cnkgMQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzI2CiAgICAvLyBvcC5Cb3guZGVsZXRlKGJveCk7CiAgICBzd2FwCiAgICBib3hfZGVsCiAgICBwb3AKICAgIGIgbGlzdFJlbW92ZV93aGlsZV90b3BANQoKbGlzdFJlbW92ZV9lbHNlX2JvZHlAMTc6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMjgKICAgIC8vIG9wLkJveC5yZXBsYWNlKGJveCwgMCwgZmxhZ3MpOwogICAgdW5jb3ZlciAyCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDQKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMjkKICAgIC8vIG9wLkJveC5yZXNpemUoYm94LCBiaXRtYXAgKyBzbG90cyAqIHIpOwogICAgZGlnIDExCiAgICBkaWcgMTMKICAgICoKICAgIGRpZyAxNwogICAgKwogICAgYm94X3Jlc2l6ZQogICAgYiBsaXN0UmVtb3ZlX3doaWxlX3RvcEA1CgpsaXN0UmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMTk6CiAgICBwb3BuIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM4NAogICAgLy8gaWYgKCFzZXF1ZW5jZSkgewogICAgZGlnIDEKICAgIGJueiBsaXN0UmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMjEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBkaWcgMgogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozODUKICAgIC8vIHdyaXRlMzIobWV0YSwgT0ZGX0NPVU5ULCByZWFkKG1ldGEsIE9GRl9DT1VOVCwgNCkgLSBpZHMubGVuZ3RoIC8gd2lkdGgpOwogICAgcHVzaGludHMgNyA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM4NQogICAgLy8gd3JpdGUzMihtZXRhLCBPRkZfQ09VTlQsIHJlYWQobWV0YSwgT0ZGX0NPVU5ULCA0KSAtIGlkcy5sZW5ndGggLyB3aWR0aCk7CiAgICBkaWcgNQogICAgbGVuCiAgICBkaWcgMwogICAgLwogICAgLQogICAgcHVzaGludCA3CiAgICBzd2FwCiAgICBjYWxsc3ViIHdyaXRlMzIKCmxpc3RSZW1vdmVfYWZ0ZXJfaWZfZWxzZUAyMToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQxOAogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDA5CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfcmVtb3ZlIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKbGlzdFJlbW92ZV9pZl9ib2R5QDI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNzkKICAgIC8vIGFzc2VydChpZHMubGVuZ3RoID09PSAwLCAiRVJSOkRBVEFMRU4iKTsKICAgIGRpZyA2CiAgICBsZW4KICAgICEKICAgIGFzc2VydCAvLyBFUlI6REFUQUxFTgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzgwCiAgICAvLyBnb25lID0gc3BsaWNlKHN0ZW0sIG1ldGEsIHBhZ2UsIGZhbHNlLCBvZmZzZXQsIG4sIEJ5dGVzKCkpOwogICAgZHVwCiAgICBkaWcgNgogICAgdW5jb3ZlciA0CiAgICBpbnRjXzAgLy8gMAogICAgdW5jb3ZlciA1CiAgICBkaWcgMTAKICAgIGJ5dGVjXzAgLy8gMHgKICAgIGNhbGxzdWIgc3BsaWNlCiAgICBiIGxpc3RSZW1vdmVfYWZ0ZXJfaWZfZWxzZUAzCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmxpc3RTZXRbcm91dGluZ10oKSAtPiB2b2lkOgpsaXN0U2V0OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDI2CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3Rfc2V0IiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDIKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzMgLy8gOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIHN3YXAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDMKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzMgLy8gOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIHN3YXAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDQKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICBzd2FwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MjgKICAgIC8vIGVuZ2luZS5zZXQodGhpcy5zdGVtKG5hbWUpLCBwYWdlLCBhdCwgZGF0YSk7CiAgICBjYWxsc3ViIHN0ZW0KICAgIGR1cAogICAgY292ZXIgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mzk0CiAgICAvLyBjb25zdCBtZXRhID0gb3BlbihzdGVtKTsKICAgIGNhbGxzdWIgb3BlbgogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozOTUKICAgIC8vIGNvbnN0IHI6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1IsIDIpOwogICAgcHVzaGludCAzCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBkdXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM5NgogICAgLy8gaWYgKHIgPT09IDApIHsKICAgIGJueiBsaXN0U2V0X2FmdGVyX2lmX2Vsc2VAMwogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozOTcKICAgIC8vIGNvbnN0IHc6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1csIDIpOwogICAgaW50Y18xIC8vIDEKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM5OAogICAgLy8gc3BsaWNlKHN0ZW0sIG1ldGEsIHBhZ2UsIGZhbHNlLCBhdCwgZGF0YS5sZW5ndGggLyB3LCBkYXRhKTsKICAgIHVuY292ZXIgMgogICAgZHVwCiAgICBjb3ZlciAyCiAgICBsZW4KICAgIHN3YXAKICAgIC8KICAgIHVuY292ZXIgMwogICAgdW5jb3ZlciAzCiAgICB1bmNvdmVyIDUKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDYKICAgIHVuY292ZXIgNQogICAgdW5jb3ZlciA2CiAgICBjYWxsc3ViIHNwbGljZQogICAgcG9wCgpsaXN0U2V0X2FmdGVyX2lubGluZWRfc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OnNldEA0OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDI5CiAgICAvLyB0aGlzLmxlYXZlQnVkZ2V0KCk7CiAgICBjYWxsc3ViIGxlYXZlQnVkZ2V0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MjYKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAibGlzdF9zZXQiIH0pCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgpsaXN0U2V0X2FmdGVyX2lmX2Vsc2VAMzoKICAgIHVuY292ZXIgNQogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0MDEKICAgIC8vIGFzc2VydChkYXRhLmxlbmd0aCA9PT0gciwgIkVSUjpEQVRBTEVOIik7CiAgICB1bmNvdmVyIDIKICAgIGR1cAogICAgbGVuCiAgICB1bmNvdmVyIDIKICAgIGR1cAogICAgY292ZXIgMgogICAgPT0KICAgIGFzc2VydCAvLyBFUlI6REFUQUxFTgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIHVuY292ZXIgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDAyCiAgICAvLyBjb25zdCBwZXJCb3g6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1BFUl9CT1gsIDIpOwogICAgcHVzaGludCA1CiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0MDMKICAgIC8vIGNvbnN0IGluZGV4OiB1aW50NjQgPSBhdCAlIHBlckJveDsKICAgIHVuY292ZXIgNAogICAgZHVwCiAgICBjb3ZlciAyCiAgICBkaWcgMQogICAgJQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDA0CiAgICAvLyBjb25zdCBib3ggPSBzbG90c05hbWUoc3RlbSwgYXQgLyBwZXJCb3gpOwogICAgdW5jb3ZlciAyCiAgICBkaWcgMgogICAgLwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTA4CiAgICAvLyByZXR1cm4gc3RlbS5jb25jYXQoQnl0ZXMoIi5zbG90c1siKSkuY29uY2F0KGRlY2ltYWwobikpLmNvbmNhdChCeXRlcygiXSIpKTsKICAgIHVuY292ZXIgNQogICAgYnl0ZWMgNSAvLyAiLnNsb3RzWyIKICAgIGNvbmNhdAogICAgc3dhcAogICAgY2FsbHN1YiBkZWNpbWFsCiAgICBjb25jYXQKICAgIGJ5dGVjXzMgLy8gIl0iCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQwNQogICAgLy8gY29uc3QgWywgZm91bmRdID0gb3AuQm94Lmxlbmd0aChib3gpOwogICAgZHVwCiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQwNgogICAgLy8gYXNzZXJ0KGZvdW5kLCAiRVJSOkRFQUQiKTsKICAgIGFzc2VydCAvLyBFUlI6REVBRAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDA3CiAgICAvLyBhc3NlcnQob3AuZ2V0Qml0KG9wLkJveC5leHRyYWN0KGJveCwgaW5kZXggLyA4LCAxKSwgaW5kZXggJSA4KSwgIkVSUjpERUFEIik7CiAgICBkaWcgMQogICAgaW50Y18zIC8vIDgKICAgIC8KICAgIGRpZyAxCiAgICBzd2FwCiAgICBpbnRjXzEgLy8gMQogICAgYm94X2V4dHJhY3QKICAgIGRpZyAyCiAgICBpbnRjXzMgLy8gOAogICAgJQogICAgZ2V0Yml0CiAgICBhc3NlcnQgLy8gRVJSOkRFQUQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQwOAogICAgLy8gb3AuQm94LnJlcGxhY2UoYm94LCAocGVyQm94ICsgNykgLyA4ICsgaW5kZXggKiByLCBkYXRhKTsKICAgIHVuY292ZXIgMgogICAgcHVzaGludCA3CiAgICArCiAgICBpbnRjXzMgLy8gOAogICAgLwogICAgdW5jb3ZlciAyCiAgICB1bmNvdmVyIDMKICAgICoKICAgICsKICAgIHVuY292ZXIgMgogICAgYm94X3JlcGxhY2UKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQyOAogICAgLy8gZW5naW5lLnNldCh0aGlzLnN0ZW0obmFtZSksIHBhZ2UsIGF0LCBkYXRhKTsKICAgIGIgbGlzdFNldF9hZnRlcl9pbmxpbmVkX3NyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjpzZXRANAoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5saXN0TW92ZVtyb3V0aW5nXSgpIC0+IHZvaWQ6Cmxpc3RNb3ZlOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDM2CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfbW92ZSIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAzCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyA0CiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyA1CiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyA2CiAgICBkdXAKICAgIGxlbgogICAgaW50Y18xIC8vIDEKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuYm9vbAogICAgaW50Y18wIC8vIDAKICAgIGdldGJpdAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNwogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDQ3CiAgICAvLyB0aGlzLnN0ZW0obmFtZSksCiAgICB1bmNvdmVyIDYKICAgIGNhbGxzdWIgc3RlbQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDI1CiAgICAvLyBjb25zdCBtZXRhID0gb3BlbihzdGVtKTsKICAgIGR1cAogICAgY2FsbHN1YiBvcGVuCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0MjYKICAgIC8vIGNvbnN0IGl0ZW1zID0gc3BsaWNlKHN0ZW0sIG1ldGEsIGZyb21QYWdlLCBmYWxzZSwgZnJvbU9mZnNldCwgbiwgQnl0ZXMoKSk7CiAgICBkdXAyCiAgICB1bmNvdmVyIDkKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDEwCiAgICB1bmNvdmVyIDEwCiAgICBieXRlY18wIC8vIDB4CiAgICBjYWxsc3ViIHNwbGljZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDI3CiAgICAvLyBzcGxpY2Uoc3RlbSwgbWV0YSwgdG9QYWdlLCB0b0ZyZXNoLCB0b09mZnNldCwgMCwgaXRlbXMpOwogICAgY292ZXIgMgogICAgdW5jb3ZlciA1CiAgICB1bmNvdmVyIDUKICAgIHVuY292ZXIgNQogICAgaW50Y18wIC8vIDAKICAgIHVuY292ZXIgNgogICAgY2FsbHN1YiBzcGxpY2UKICAgIHBvcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDU1CiAgICAvLyB0aGlzLmxlYXZlQnVkZ2V0KCk7CiAgICBjYWxsc3ViIGxlYXZlQnVkZ2V0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MzYKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAibGlzdF9tb3ZlIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5saXN0RHJvcFtyb3V0aW5nXSgpIC0+IHZvaWQ6Cmxpc3REcm9wOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDYzCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfZHJvcCIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NjUKICAgIC8vIGNvbnN0IGxlZnQgPSBlbmdpbmUuZHJvcCh0aGlzLnN0ZW0obmFtZSksIG1heF9ib3hlcyk7CiAgICBzd2FwCiAgICBjYWxsc3ViIHN0ZW0KICAgIGR1cAogICAgY292ZXIgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDM4CiAgICAvLyBjb25zdCBtZXRhID0gc3RlbS5jb25jYXQoQnl0ZXMoIi5tZXRhIikpOwogICAgYnl0ZWMgOSAvLyAiLm1ldGEiCiAgICBjb25jYXQKICAgIGR1cAogICAgY292ZXIgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDM5CiAgICAvLyBjb25zdCBbbWV0YUxlbmd0aCwgZm91bmRdID0gb3AuQm94Lmxlbmd0aChtZXRhKTsKICAgIGR1cAogICAgYm94X2xlbgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDQwCiAgICAvLyBhc3NlcnQoZm91bmQsICJFUlI6TkVYSVNUIik7CiAgICBhc3NlcnQgLy8gRVJSOk5FWElTVAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDQxCiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCAwLCBCeXRlcy5mcm9tSGV4KCI4MSIpKTsKICAgIGRpZyAxCiAgICBpbnRjXzAgLy8gMAogICAgcHVzaGJ5dGVzIDB4ODEKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZGlnIDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ0MgogICAgLy8gY29uc3QgcGVyQm94OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9QRVJfQk9YLCAyKTsKICAgIHB1c2hpbnQgNQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgY292ZXIgNAogICAgZGlnIDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ0MwogICAgLy8gbGV0IHBhZ2VzOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9QQUdFUywgMik7CiAgICBwdXNoaW50IDE3CiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBjb3ZlciAzCiAgICBzd2FwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NDQKICAgIC8vIGxldCBoaWdoOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9ISUdILCA0KTsKICAgIHB1c2hpbnRzIDExIDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgdW5jb3ZlciAyCiAgICBjb3ZlciA2CgpsaXN0RHJvcF93aGlsZV90b3BAMjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ0NwogICAgLy8gd2hpbGUgKHBhZ2VzID4gMCAmJiBsZWZ0ID4gMCkgewogICAgZGlnIDIKICAgIGJ6IGxpc3REcm9wX2FmdGVyX3doaWxlQDUKICAgIGRpZyA2CiAgICBieiBsaXN0RHJvcF9hZnRlcl93aGlsZUA1CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NDgKICAgIC8vIGVuc3VyZUJ1ZGdldChCVURHRVRfRFJPUF9QQUdFLCBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0KTsKICAgIHB1c2hpbnQgMjQwCiAgICBpbnRjXzAgLy8gMAogICAgY2FsbHN1YiBlbnN1cmVfYnVkZ2V0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NDkKICAgIC8vIGxlbmd0aCAtPSA0OwogICAgc3dhcAogICAgcHVzaGludCA0CiAgICAtCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBkaWcgNAogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDUwCiAgICAvLyBvcC5Cb3guZGVsZXRlKHBhZ2VOYW1lKHN0ZW0sIHJlYWQobWV0YSwgbGVuZ3RoLCAyKSkpOwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTA0CiAgICAvLyByZXR1cm4gc3RlbS5jb25jYXQoQnl0ZXMoIlsiKSkuY29uY2F0KGRlY2ltYWwoaWQpKS5jb25jYXQoQnl0ZXMoIl0iKSk7CiAgICBkaWcgNgogICAgYnl0ZWMgMTAgLy8gIlsiCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18zIC8vICJdIgogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTAKICAgIC8vIG9wLkJveC5kZWxldGUocGFnZU5hbWUoc3RlbSwgcmVhZChtZXRhLCBsZW5ndGgsIDIpKSk7CiAgICBib3hfZGVsCiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1MQogICAgLy8gcGFnZXMgLT0gMTsKICAgIHVuY292ZXIgMgogICAgaW50Y18xIC8vIDEKICAgIC0KICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1MgogICAgLy8gbGVmdCAtPSAxOwogICAgZGlnIDYKICAgIGludGNfMSAvLyAxCiAgICAtCiAgICBidXJ5IDcKICAgIGIgbGlzdERyb3Bfd2hpbGVfdG9wQDIKCmxpc3REcm9wX2FmdGVyX3doaWxlQDU6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTQKICAgIC8vIG9wLkJveC5yZXNpemUobWV0YSwgbGVuZ3RoKTsKICAgIGRpZyAzCiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXNpemUKCmxpc3REcm9wX3doaWxlX3RvcEA2OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDU1CiAgICAvLyB3aGlsZSAoaGlnaCA+IDAgJiYgbGVmdCA+IDApIHsKICAgIGR1cAogICAgYnogbGlzdERyb3BfYWZ0ZXJfd2hpbGVAOQogICAgZGlnIDUKICAgIGJ6IGxpc3REcm9wX2FmdGVyX3doaWxlQDkKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1NgogICAgLy8gZW5zdXJlQnVkZ2V0KEJVREdFVF9EUk9QX1NMT1RTLCBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0KTsKICAgIHB1c2hpbnQgMzQwCiAgICBpbnRjXzAgLy8gMAogICAgY2FsbHN1YiBlbnN1cmVfYnVkZ2V0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTcKICAgIC8vIGNvbnN0IG46IHVpbnQ2NCA9IChoaWdoIC0gMSkgLyBwZXJCb3g7CiAgICBpbnRjXzEgLy8gMQogICAgLQogICAgZGlnIDMKICAgIGR1cAogICAgY292ZXIgMgogICAgLwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTA4CiAgICAvLyByZXR1cm4gc3RlbS5jb25jYXQoQnl0ZXMoIi5zbG90c1siKSkuY29uY2F0KGRlY2ltYWwobikpLmNvbmNhdChCeXRlcygiXSIpKTsKICAgIGRpZyA1CiAgICBieXRlYyA1IC8vICIuc2xvdHNbIgogICAgY29uY2F0CiAgICBkaWcgMQogICAgY2FsbHN1YiBkZWNpbWFsCiAgICBjb25jYXQKICAgIGJ5dGVjXzMgLy8gIl0iCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1OAogICAgLy8gb3AuQm94LmRlbGV0ZShzbG90c05hbWUoc3RlbSwgbikpOwogICAgYm94X2RlbAogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTkKICAgIC8vIGhpZ2ggPSBuICogcGVyQm94OwogICAgKgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDYwCiAgICAvLyBsZWZ0IC09IDE7CiAgICBkaWcgNQogICAgaW50Y18xIC8vIDEKICAgIC0KICAgIGJ1cnkgNgogICAgYiBsaXN0RHJvcF93aGlsZV90b3BANgoKbGlzdERyb3BfYWZ0ZXJfd2hpbGVAOToKICAgIHVuY292ZXIgMwogICAgcG9wCiAgICB1bmNvdmVyIDMKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDYyCiAgICAvLyBpZiAocGFnZXMgKyBoaWdoID09PSAwICYmIGxlZnQgPiAwKSB7CiAgICBkdXAyCiAgICArCiAgICBibnogbGlzdERyb3BfYWZ0ZXJfaWZfZWxzZUAxMgogICAgZGlnIDMKICAgIGJ6IGxpc3REcm9wX2FmdGVyX2lmX2Vsc2VAMTIKICAgIHBvcG4gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDYzCiAgICAvLyBvcC5Cb3guZGVsZXRlKG1ldGEpOwogICAgYm94X2RlbAogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NjQKICAgIC8vIHJldHVybiAwOwogICAgaW50Y18wIC8vIDAKICAgIGJ1cnkgMQoKbGlzdERyb3BfYWZ0ZXJfaW5saW5lZF9zcmMvbGlzdC9lbmdpbmUuYWxnby50czo6ZHJvcEAxMzoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ2NgogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDYzCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfZHJvcCIgfSkKICAgIGR1cAogICAgaXRvYgogICAgYnl0ZWNfMiAvLyAweDE1MWY3Yzc1CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKbGlzdERyb3BfYWZ0ZXJfaWZfZWxzZUAxMjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjk1CiAgICAvLyByZXR1cm4gb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNiwgMik7CiAgICBzd2FwCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTE2CiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCBhdCwgdTE2KHZhbHVlKSk7CiAgICB1bmNvdmVyIDIKICAgIGR1cAogICAgY292ZXIgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDY2CiAgICAvLyB3cml0ZTE2KG1ldGEsIE9GRl9QQUdFUywgcGFnZXMpOwogICAgcHVzaGludCAxNwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTE2CiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCBhdCwgdTE2KHZhbHVlKSk7CiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NjcKICAgIC8vIHdyaXRlMzIobWV0YSwgT0ZGX0hJR0gsIGhpZ2gpOwogICAgcHVzaGludCAxMQogICAgdW5jb3ZlciAyCiAgICBjYWxsc3ViIHdyaXRlMzIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ2OAogICAgLy8gcmV0dXJuIDE7CiAgICBpbnRjXzEgLy8gMQogICAgYnVyeSAxCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NjUKICAgIC8vIGNvbnN0IGxlZnQgPSBlbmdpbmUuZHJvcCh0aGlzLnN0ZW0obmFtZSksIG1heF9ib3hlcyk7CiAgICBiIGxpc3REcm9wX2FmdGVyX2lubGluZWRfc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OmRyb3BAMTMKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUucmVjbGFpbVtyb3V0aW5nXSgpIC0+IHZvaWQ6CnJlY2xhaW06CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NzEKICAgIC8vIEBhYmltZXRob2QoKQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDc0CiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NzMtNDc2CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDc3LTQ4NAogICAgLy8gaXR4bgogICAgLy8gICAucGF5bWVudCh7CiAgICAvLyAgICAgc2VuZGVyOiBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIC8vICAgICByZWNlaXZlcjogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGFtb3VudCwKICAgIC8vICAgICBmZWU6IDAsCiAgICAvLyAgIH0pCiAgICAvLyAgIC5zdWJtaXQoKTsKICAgIGl0eG5fYmVnaW4KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ3OQogICAgLy8gc2VuZGVyOiBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIGdsb2JhbCBDdXJyZW50QXBwbGljYXRpb25BZGRyZXNzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0ODAKICAgIC8vIHJlY2VpdmVyOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgIHVuY292ZXIgMgogICAgaXR4bl9maWVsZCBBbW91bnQKICAgIGl0eG5fZmllbGQgUmVjZWl2ZXIKICAgIGl0eG5fZmllbGQgU2VuZGVyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NzctNDgzCiAgICAvLyBpdHhuCiAgICAvLyAgIC5wYXltZW50KHsKICAgIC8vICAgICBzZW5kZXI6IEdsb2JhbC5jdXJyZW50QXBwbGljYXRpb25BZGRyZXNzLAogICAgLy8gICAgIHJlY2VpdmVyOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICAgYW1vdW50LAogICAgLy8gICAgIGZlZTogMCwKICAgIC8vICAgfSkKICAgIGludGNfMSAvLyAxCiAgICBpdHhuX2ZpZWxkIFR5cGVFbnVtCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0ODIKICAgIC8vIGZlZTogMCwKICAgIGludGNfMCAvLyAwCiAgICBpdHhuX2ZpZWxkIEZlZQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDc3LTQ4NAogICAgLy8gaXR4bgogICAgLy8gICAucGF5bWVudCh7CiAgICAvLyAgICAgc2VuZGVyOiBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIC8vICAgICByZWNlaXZlcjogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGFtb3VudCwKICAgIC8vICAgICBmZWU6IDAsCiAgICAvLyAgIH0pCiAgICAvLyAgIC5zdWJtaXQoKTsKICAgIGl0eG5fc3VibWl0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NzEKICAgIC8vIEBhYmltZXRob2QoKQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5vbmx5TmFtZWRDcmVhdG9yKCkgLT4gdm9pZDoKb25seU5hbWVkQ3JlYXRvcjoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMzMAogICAgLy8gVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzI5LTMzMgogICAgLy8gYXNzZXJ0KAogICAgLy8gICBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICJvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMzMwogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlY18xIC8vICJjb250cmFjdF9uYW1lIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzMzCiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgYnl0ZWNfMCAvLyAiIgogICAgIT0KICAgIGFzc2VydCAvLyBjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkCiAgICByZXRzdWIKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc3RlbShuYW1lOiBieXRlcykgLT4gYnl0ZXM6CnN0ZW06CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNDAKICAgIC8vIHByaXZhdGUgc3RlbShuYW1lOiBzdHJpbmcpOiBieXRlcyB7CiAgICBwcm90byAxIDEKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM0MQogICAgLy8gdGhpcy5vbmx5TmFtZWRDcmVhdG9yKCk7CiAgICBjYWxsc3ViIG9ubHlOYW1lZENyZWF0b3IKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM0NAogICAgLy8gb3AuZXh0cmFjdChzdGVtLCAwLCAyKSAhPT0gQnl0ZXMoIm9fIiksCiAgICBmcmFtZV9kaWcgLTEKICAgIGV4dHJhY3QgMCAyCiAgICBieXRlYyA0IC8vICJvXyIKICAgICE9CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNDMtMzQ2CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIG9wLmV4dHJhY3Qoc3RlbSwgMCwgMikgIT09IEJ5dGVzKCJvXyIpLAogICAgLy8gICAib18gYm94ZXMgYXJlIHdyaXR0ZW4gd2l0aCBzZXQiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvXyBib3hlcyBhcmUgd3JpdHRlbiB3aXRoIHNldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzQ3CiAgICAvLyByZXR1cm4gc3RlbTsKICAgIGZyYW1lX2RpZyAtMQogICAgcmV0c3ViCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmxlYXZlQnVkZ2V0KCkgLT4gdm9pZDoKbGVhdmVCdWRnZXQ6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNjMKICAgIC8vIDcwMCAqIChHbG9iYWwuZ3JvdXBTaXplIC0gVHhuLmdyb3VwSW5kZXggLSAxKSArIDIwLAogICAgZ2xvYmFsIEdyb3VwU2l6ZQogICAgdHhuIEdyb3VwSW5kZXgKICAgIC0KICAgIGludGNfMSAvLyAxCiAgICAtCiAgICBwdXNoaW50IDcwMAogICAgKgogICAgcHVzaGludCAyMAogICAgKwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzY0CiAgICAvLyBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0LAogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM2Mi0zNjUKICAgIC8vIGVuc3VyZUJ1ZGdldCgKICAgIC8vICAgNzAwICogKEdsb2JhbC5ncm91cFNpemUgLSBUeG4uZ3JvdXBJbmRleCAtIDEpICsgMjAsCiAgICAvLyAgIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQsCiAgICAvLyApOwogICAgY2FsbHN1YiBlbnN1cmVfYnVkZ2V0CiAgICByZXRzdWIK","clear":"I3ByYWdtYSB2ZXJzaW9uIDEzCiNwcmFnbWEgdHlwZXRyYWNrIGZhbHNlCiNwcmFnbWEgYXV0b3NhbHQgZmFsc2UKCi8vIEBhbGdvcmFuZGZvdW5kYXRpb24vYWxnb3JhbmQtdHlwZXNjcmlwdC9iYXNlLWNvbnRyYWN0LmQudHM6OkJhc2VDb250cmFjdC5jbGVhclN0YXRlUHJvZ3JhbSgpIC0+IHVpbnQ2NDoKbWFpbjoKICAgIHB1c2hpbnQgMQogICAgcmV0dXJuCg=="},"byteCode":{"approval":"DSAGAAECCIAQACYQAA1jb250cmFjdF9uYW1lBBUffHUBXQJvXwcuc2xvdHNbDWNvbnRyYWN0X3R5cGUNc2NoZW1hX2FwcF9pZAtzY2hlbWFfaGFzaAUubWV0YQFbAnZfAgAqBBkWa5MGb2JqZWN0AwaBATEYQE4pKGcnBicOZycHImcnCChnggIIcHJvdG9jb2wKc3RvcmVraXQvMWcxG0H8AjEZFEQxGESCGQQE1WoaBPLMxvIEDwZW6gQlP7ILBG3aoDME/f2E5AQkGOqmBKvlwyEEcvogWwTSpiKaBFpHzVMEXPk9nwSoYXzNBMCFCu4EjokAuQRue3i6BFOGyScEUwE72wR3DwNDBPxBMr0Ev5knCASM+os4BPNARboEGJz91ARO/1FtNhoAjhkCSgJpApwCsQLgAvMDBwNLA3QDlgOoA7sDxwQgBEkEiwTkBQ0FcwY4CFgKGQrZC0kMPAAigQUxGY4CACwAAQAxGEQxADIJEkQhBUQyCnMKSBREsTIKMglJsgkisgiyB7IAI7IQIrIBsyNDMRgUQ4oCAIv+gQoISTIMDUFOsYEGshCBBbIZJw+yHicPsh+L/40CAAkAA7NCPzIAsgFCDSKyAUIXiYoBAYv/gQoYgAowMTIzNDU2Nzg5TCNYi/+BCgxBAomL/4EKCohHTFCJigMAi/+BgICAgBAMRIv/FlcEBIv9i/5PAruJigEBi/8nCVBJvUUBREkiI7qAAQESRImKBwEiKIH0AyKIswKL+iMkuhdJQcYFi/8VSwEYQLQFI0SL+oERJLoXTIv6vUiL+oETJLoXgQSL+wsITgOL/EDAA04Di/tLAgxEi/pLA4EEukkiWYv5JwpQTIjnAlArUElOAowAJFlJTgaL/Yv+CEsBDkSL/gmL/xVPA0lOAwoISU4GSUsCC0mMASEEDkSL/UsCC0lOAk4Hi/5PAwtJTgdPA08DTwK6TgRAggFPBEhPBEiLALxIi/pPAoEEKNJMgQQJi/pM0yMJFlcGAov6gRFPAruL+oMCBwS6F08CCE8CCYv6gQdPAoivBIwAiU8CSEsFSwcNQQqLAIsB04sATwVPBYv/0ksDSwUMQQqLAIsB00wkCEsDFlcGAov6TgK7Qq0Bi/tPA0lOAg5Ei/qBDyS6F0mB//8DDERPAoEECElOBYv6TNNJFlcGAoACAABQi/pLBSJPA9JJIwgWVwYCi/qBD08Cu4v5JwpQTIiJB1ArUCK5RCMITELlBCJCswU2GgFJIlkkCEsBFRJEVwIAMQAyCRJESSgTRClMZyNDNhoBSSJZJAhLARUSRFcCAEkxADIJEkQnDhJAGEmABnNjaGVtYRJBECNEJwZMZyNDIkIPNhoBSRUlEkQXMQAyCRJEJwdMZyNDNhoBSSJZJAhLARUSRFcCAEkxADIJEkQVSU4CQQ5LAYEgEkEQI0QnCExnI0MiQg8iJwhlREkVFlcGAkxQKkxQsCNDNhoBSRUjEkQiUzEAMgkSRHYLI0M2GgFJIlkkCEsBFRJEVwIANhoCSSJZJAhLARUSRFcCAIjuJEsBFUlEgT4OREkVgSASRCcLTwJQSb1FARRESbxITL8jQzYaAUkiWSQISwEVEkRXAgAnC0xQSb1FAUS+SEkVFlcGAkxQKkxQsCNDNhoBSSJZJAhLARUSRFcCAIi0IycLTFBJvUUBQQZJvEgjQyIpZURJFRZXBgJMUCpMULAjQyInBmVESRUWVwYCTFAqTFCwI0MiJwdlRBYqTFCwI0M2GgFJIlkkCEsBFRJEVwIANhoCSSJZJAhLARUSRFcCADEAMgkSRCIpZUQoE0QnBEsCUEm8SEsBv0kVTAFLAhUWVwYCTwNQTwIWJwxMUE8CUExQJw1MULAjQzYaAUkiWSQISwEVEkRXAgAnBExQSb1FAUS+SEkVFlcGAkxQKkxQsCNDNhoBSSJZJAhLARUSRFcCAEkxADIJEkQiKWVEKBNEJwRMUEm9RQFBMEm8SEsBSRUWVwYCTFCABkzIWJYAAkxQsCNDNhoBSSJZJAhLARUSRFcCADYaAkkiWSQISwEVEkRXAgAxADIJEkQiKWVEKBNEJwRLAlBJvEhLAb9JFUwBSwIVFlcGAk8DUE8CFicMTFBPAlBMUCcNTFCwI0M2GgFJIlkkCEsBFRJEVwIAJwRMUEm9RQFEvkhJFRZXBgJMUCpMULAjQzYaAUkiWSQISwEVEkRXAgA2GgJJIlkkCEsBFRJEVwIAMQAyCRJEIillRCgTRCcESwJQSb1FAURJvkhLAlBLAbxISwFMv71ITAFLAhUWVwYCTwNQTwIWJwxMUE8CUExQJw1MULAjQzYaAUkiWSQISwEVEkRXAgA2GgJJFSUSRBdJTgI2GgNJFSUSRBdOAjYaBEkiWSQISwEVEkRXAgBOAkyI/hpMIQQOQfoBSwIhBAxB6gFLA0sDCEHaASNESwJBEEsDgQQOQbYBI0RLAkCKASJMJwlQSb1FARRETwJJTgIVgRUISrlITwUWVwYCgAEBTFBPBRZXBgJQTwQWVwYCUIEMr1BMFlcGAlBPAlAiTLuIwhkjQyVLAwsjCIGAgAFMCkKfASJCtQEiQtkBKEcENhoBSSJZJAhLARUSRFcCADYaAkkVJRJEF0w2GgNJFSMSRCJTTDYaBEkVJRJEF0w2GgVJIlkkCEsBFRJEVwIATDYaBkkiWSQISwEVEkRXAgBOAoi+F0lOAoi5F0cCIyS6F0kUgQRMTU4DgQMkuhdByAZHAoEDJLoXTgOBBSS6F0lOB4EHCCUKTEsCFUlOA0sGGED6BUsCSwULSwgVSwcLEkHcBSNESYMCCwS6F0UQIkwiTgVLAUsEDEGIBIHAAiKI+xpLBEsCSU4CSwpJTgRYF0lOC0lLFg5ESUsPSU4DGElOA0UWSwEKSw4nBVBMiOsaUCtQSU4FvUlOBEUbRRZMCUsITwMJTwMKSgxMTgJNgS0LgYQCCCKIqRxBtgJJIksFuk4CIk4FSxNLBghJSxAMQWZLBEsIDEFYSwhLBUsNWBdLDUsICBJBOE8DSUsCUxRETCNUTgJPBSMITgVPA0sKCE4DQndPDEsHCElFFksWDUEISxRFFksKC0sFCE4FSxZAUklLBrlISSJPBLtPBUsJC08FSwEJSwxPCUlOBEsDWE8ETgK7CE4FQucDSxJLBgxBUUlLBtNCXUsDr04CQrECRQFFAUUBTwJITwJITwRITwRISYELSwyI6x1JIyS6F0EwTwJITwJMSwVLBUsFIk8GiLkdSIieESNDTwNISYMCBwS6F08CFU8DCgiBB0yI1x5CNyJC2wVPBBUUREKBAShHCTYaAUkiWSQISwEVEkRXAgA2GgJJFSUSRBdMNhoDSRUlEkQXTDYaBEkVJRJEF04DNhoFSSJZJAhLARUSRFcCAE4DiKAPSYjTH0lOBCMkuhdJTgRJFEsBgQRPAk1OBECQBUUBRQFLBEsEgQMkuhdBrgRLBEmBAyS6F0UNgQUkuhdJRQ6BBwglCkUQSRVJRQlLAxgURCJFEUsQSwgMQdIDgcACIoiBI0lLEUlOAksFSU4EWBdJRRJJSxBJTgMYSU4DRRNMCksFJwVQTIjjIlArUElOBUm9REsVSU4DCUsSCklFEksDSwEMRE8DCUsNTwQJTwQKSgxMTgJNgTILgYQCCCKIvSQiTwK6TCJFCUsPSwkISUUMSw0MQWRLEksKDEFWSUsTSwZYF0sRSwoIEkE4TElLC0lOA1NETCJUTEsIIwhFCUsSSwUIRRNCeUsMQTRLDCMJSUUNSwJMU0AagYwBIoj7JUsLRQ1CN0sMQBBFAUy8SEK1A08CSSJPBLtLC0sNC0sRCNNC2wNGAksBQCxLAkmDAgcEuhdLBRVLAwoJgQdMiL8liP4JI0NLBhUURElLBk8EIk8FSwooiIslQqkFNhoBSSJZJAhLARUSRFcCADYaAkkVJRJEF0w2GgNJFSUSRBdMNhoESSJZJAhLARUSRFcCAEyIvAhJTgKIuyZJgQMkuhdJQEhISSMkuhdPAklOAhVMCk8DTwNPBSJPBk8FTwaI2yZIiPwHI0NPBUhPAkkVTwJJTgISRE8CgQUkuhdPBElOAksBGE8CSwIKTwUnBVBMiPMoUCtQSb1FAURLASUKSwFMI7pLAiUYU0RPAoEHCCUKTwJPAwsITwK7Qq0BNhoBSSJZJAhLARUSRFcCADYaAkkVJRJEFzYaA0kVJRJEFzYaBEkVJRJEFzYaBUkVJRJEFzYaBkkVIxJEIlM2GgdJFSUSRBdPBoiUBUmI3ylKTwkiTwpPCiiIySlOAk8FTwVPBSJPBojlKUiI8gQjQzYaAUkiWSQISwEVEkRXAgA2GgJJFSUSRBdMiJIESU4CJwlQSU4CSb1ESwEigAGBu0sBgQUkuhdOBEsBgREkuhdOA0yDAgsEuhdPAk4GSwJBaEsGQWCB8AEiiMstTIEECUlOAksETCS6F0sGJwpQTIiLLVArULxITwIjCU4CSwYjCUUHQmtLA08C00lBVksFQU6B1AIiiMMuIwlLA0lOAgpLBScFUEsBiPstUCtQvEgLSwUjCUUGQldPA0hPA0hKCEAsSwNBJEYCvEgiRQGIzgFJFipMULAjQ0wWVwYCTwJJTgKBEU8Cu4ELTwKIsS4jRQFCRzYaAUkVJRJEFzEAMgkSRLEyCjIJTwKyCLIHsgAjshAisgGzI0MxADIJEkQiKWVEKBNEiYoBAYghi/9XAAInBBNEi/+JMgQxFgkjCYG8BQuBFAgiiKUxiQ==","clear":"DYEBQw=="},"compilerInfo":{"compiler":"puya","compilerVersion":{"major":5,"minor":10,"patch":1}},"events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]},{"name":"Removed","args":[{"type":"string","name":"path"}]}],"templateVariables":{"DELETABLE":{"type":"AVMUint64"}}}';

/** The ARC56 contract this client was generated from */
export const APP_SPEC = JSON.parse(ARC56_JSON) as ARC56Contract;

// Aliases for non-encoded ABI values
type AVMUint64 = bigint;
type uint64 = bigint;
type bool = boolean;
type AVMString = string;
type AVMBytes = Uint8Array | string;

export type CrateReturnTypes = {
  set_contract_name: void;
  set_contract_type: void;
  set_schema_app_id: void;
  set_schema_hash: void;
  get_schema_hash: Uint8Array;
  set_foreign_reads: void;
  set_version: void;
  get_version: Uint8Array;
  remove_version: void;
  get_contract_name: Uint8Array;
  get_contract_type: Uint8Array;
  get_schema_app_id: uint64;
  set: void;
  get: string;
  remove: void;
  set_bytes: void;
  get_bytes: Uint8Array;
  concat: void;
  list_create: void;
  list_insert: void;
  list_remove: void;
  list_set: void;
  list_move: void;
  list_drop: uint64;
  reclaim: void;
};

/** Compile-time variables */
export type TemplateVariables = {
  DELETABLE: AVMUint64;
};

/** All the decoded global state. Keys that are not set are omitted. */
export type CrateGlobalState = {
  keys: {
    contract_name?: AVMBytes;
    contract_type?: AVMBytes;
    schema_app_id?: AVMUint64;
    schema_hash?: AVMBytes;
    protocol?: AVMBytes;
  };
  maps: {};
};

/** All the decoded box state. Keys that are not set are omitted. */
export type CrateBoxState = {
  keys: {};
  maps: {
    public: Array<{ key: AVMString; value: AVMString }>;
    bin: Array<{ key: AVMString; value: AVMBytes }>;
    versions: Array<{ key: AVMString; value: AVMBytes }>;
  };
};

export class CrateClient extends ARC56AppClient {
  constructor(p: {
    appId: bigint | number;
    algod: algosdk.Algodv2;
    getSuggestedParams?: () => Promise<algosdk.SuggestedParams>;
    arc56?: ARC56Contract;
  }) {
    super({ arc56: APP_SPEC, ...p });
  }

  params = {
    set_contract_name: (
      methodParams: TypedMethodParams<{ name: Uint8Array }>,
    ): MethodParams<CrateReturnTypes["set_contract_name"]> => {
      return this.getParams<CrateReturnTypes["set_contract_name"]>({
        method: "set_contract_name",
        ...methodParams,
        methodArgs: [methodParams.args.name],
      });
    },
    set_contract_type: (
      methodParams: TypedMethodParams<{ contract_type: Uint8Array }>,
    ): MethodParams<CrateReturnTypes["set_contract_type"]> => {
      return this.getParams<CrateReturnTypes["set_contract_type"]>({
        method: "set_contract_type",
        ...methodParams,
        methodArgs: [methodParams.args.contract_type],
      });
    },
    set_schema_app_id: (
      methodParams: TypedMethodParams<{ app_id: uint64 }>,
    ): MethodParams<CrateReturnTypes["set_schema_app_id"]> => {
      return this.getParams<CrateReturnTypes["set_schema_app_id"]>({
        method: "set_schema_app_id",
        ...methodParams,
        methodArgs: [methodParams.args.app_id],
      });
    },
    set_schema_hash: (
      methodParams: TypedMethodParams<{ hash: Uint8Array }>,
    ): MethodParams<CrateReturnTypes["set_schema_hash"]> => {
      return this.getParams<CrateReturnTypes["set_schema_hash"]>({
        method: "set_schema_hash",
        ...methodParams,
        methodArgs: [methodParams.args.hash],
      });
    },
    get_schema_hash: (
      methodParams: TypedMethodParams = {},
    ): MethodParams<CrateReturnTypes["get_schema_hash"]> => {
      return this.getParams<CrateReturnTypes["get_schema_hash"]>({
        method: "get_schema_hash",
        ...methodParams,
        methodArgs: [],
      });
    },
    set_foreign_reads: (
      methodParams: TypedMethodParams<{ enabled: bool }>,
    ): MethodParams<CrateReturnTypes["set_foreign_reads"]> => {
      return this.getParams<CrateReturnTypes["set_foreign_reads"]>({
        method: "set_foreign_reads",
        ...methodParams,
        methodArgs: [methodParams.args.enabled],
      });
    },
    set_version: (
      methodParams: TypedMethodParams<{ tag: string; hash: Uint8Array }>,
    ): MethodParams<CrateReturnTypes["set_version"]> => {
      return this.getParams<CrateReturnTypes["set_version"]>({
        method: "set_version",
        ...methodParams,
        methodArgs: [methodParams.args.tag, methodParams.args.hash],
      });
    },
    get_version: (
      methodParams: TypedMethodParams<{ tag: string }>,
    ): MethodParams<CrateReturnTypes["get_version"]> => {
      return this.getParams<CrateReturnTypes["get_version"]>({
        method: "get_version",
        ...methodParams,
        methodArgs: [methodParams.args.tag],
      });
    },
    remove_version: (
      methodParams: TypedMethodParams<{ tag: string }>,
    ): MethodParams<CrateReturnTypes["remove_version"]> => {
      return this.getParams<CrateReturnTypes["remove_version"]>({
        method: "remove_version",
        ...methodParams,
        methodArgs: [methodParams.args.tag],
      });
    },
    get_contract_name: (
      methodParams: TypedMethodParams = {},
    ): MethodParams<CrateReturnTypes["get_contract_name"]> => {
      return this.getParams<CrateReturnTypes["get_contract_name"]>({
        method: "get_contract_name",
        ...methodParams,
        methodArgs: [],
      });
    },
    get_contract_type: (
      methodParams: TypedMethodParams = {},
    ): MethodParams<CrateReturnTypes["get_contract_type"]> => {
      return this.getParams<CrateReturnTypes["get_contract_type"]>({
        method: "get_contract_type",
        ...methodParams,
        methodArgs: [],
      });
    },
    get_schema_app_id: (
      methodParams: TypedMethodParams = {},
    ): MethodParams<CrateReturnTypes["get_schema_app_id"]> => {
      return this.getParams<CrateReturnTypes["get_schema_app_id"]>({
        method: "get_schema_app_id",
        ...methodParams,
        methodArgs: [],
      });
    },
    set: (
      methodParams: TypedMethodParams<{ path: string; value: string }>,
    ): MethodParams<CrateReturnTypes["set"]> => {
      return this.getParams<CrateReturnTypes["set"]>({
        method: "set",
        ...methodParams,
        methodArgs: [methodParams.args.path, methodParams.args.value],
      });
    },
    get: (
      methodParams: TypedMethodParams<{ path: string }>,
    ): MethodParams<CrateReturnTypes["get"]> => {
      return this.getParams<CrateReturnTypes["get"]>({
        method: "get",
        ...methodParams,
        methodArgs: [methodParams.args.path],
      });
    },
    remove: (
      methodParams: TypedMethodParams<{ path: string }>,
    ): MethodParams<CrateReturnTypes["remove"]> => {
      return this.getParams<CrateReturnTypes["remove"]>({
        method: "remove",
        ...methodParams,
        methodArgs: [methodParams.args.path],
      });
    },
    set_bytes: (
      methodParams: TypedMethodParams<{ path: string; value: Uint8Array }>,
    ): MethodParams<CrateReturnTypes["set_bytes"]> => {
      return this.getParams<CrateReturnTypes["set_bytes"]>({
        method: "set_bytes",
        ...methodParams,
        methodArgs: [methodParams.args.path, methodParams.args.value],
      });
    },
    get_bytes: (
      methodParams: TypedMethodParams<{ path: string }>,
    ): MethodParams<CrateReturnTypes["get_bytes"]> => {
      return this.getParams<CrateReturnTypes["get_bytes"]>({
        method: "get_bytes",
        ...methodParams,
        methodArgs: [methodParams.args.path],
      });
    },
    concat: (
      methodParams: TypedMethodParams<{ path: string; value: string }>,
    ): MethodParams<CrateReturnTypes["concat"]> => {
      return this.getParams<CrateReturnTypes["concat"]>({
        method: "concat",
        ...methodParams,
        methodArgs: [methodParams.args.path, methodParams.args.value],
      });
    },
    list_create: (
      methodParams: TypedMethodParams<{
        name: string;
        item_size: uint64;
        record_size: uint64;
        record_type: string;
      }>,
    ): MethodParams<CrateReturnTypes["list_create"]> => {
      return this.getParams<CrateReturnTypes["list_create"]>({
        method: "list_create",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.item_size,
          methodParams.args.record_size,
          methodParams.args.record_type,
        ],
      });
    },
    list_insert: (
      methodParams: TypedMethodParams<{
        name: string;
        page: uint64;
        fresh: bool;
        offset: uint64;
        items: Uint8Array;
        records: Uint8Array;
      }>,
    ): MethodParams<CrateReturnTypes["list_insert"]> => {
      return this.getParams<CrateReturnTypes["list_insert"]>({
        method: "list_insert",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.page,
          methodParams.args.fresh,
          methodParams.args.offset,
          methodParams.args.items,
          methodParams.args.records,
        ],
      });
    },
    list_remove: (
      methodParams: TypedMethodParams<{
        name: string;
        page: uint64;
        offset: uint64;
        n: uint64;
        ids: Uint8Array;
      }>,
    ): MethodParams<CrateReturnTypes["list_remove"]> => {
      return this.getParams<CrateReturnTypes["list_remove"]>({
        method: "list_remove",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.page,
          methodParams.args.offset,
          methodParams.args.n,
          methodParams.args.ids,
        ],
      });
    },
    list_set: (
      methodParams: TypedMethodParams<{
        name: string;
        page: uint64;
        at: uint64;
        data: Uint8Array;
      }>,
    ): MethodParams<CrateReturnTypes["list_set"]> => {
      return this.getParams<CrateReturnTypes["list_set"]>({
        method: "list_set",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.page,
          methodParams.args.at,
          methodParams.args.data,
        ],
      });
    },
    list_move: (
      methodParams: TypedMethodParams<{
        name: string;
        from_page: uint64;
        from_offset: uint64;
        n: uint64;
        to_page: uint64;
        to_fresh: bool;
        to_offset: uint64;
      }>,
    ): MethodParams<CrateReturnTypes["list_move"]> => {
      return this.getParams<CrateReturnTypes["list_move"]>({
        method: "list_move",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.from_page,
          methodParams.args.from_offset,
          methodParams.args.n,
          methodParams.args.to_page,
          methodParams.args.to_fresh,
          methodParams.args.to_offset,
        ],
      });
    },
    list_drop: (
      methodParams: TypedMethodParams<{ name: string; max_boxes: uint64 }>,
    ): MethodParams<CrateReturnTypes["list_drop"]> => {
      return this.getParams<CrateReturnTypes["list_drop"]>({
        method: "list_drop",
        ...methodParams,
        methodArgs: [methodParams.args.name, methodParams.args.max_boxes],
      });
    },
    reclaim: (
      methodParams: TypedMethodParams<{ amount: uint64 }>,
    ): MethodParams<CrateReturnTypes["reclaim"]> => {
      return this.getParams<CrateReturnTypes["reclaim"]>({
        method: "reclaim",
        ...methodParams,
        methodArgs: [methodParams.args.amount],
      });
    },
  };

  call = {
    set_contract_name: async (
      methodParams: TypedMethodParams<{ name: Uint8Array }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["set_contract_name"];
    }> => {
      return this.methodCall({
        method: "set_contract_name",
        ...methodParams,
        methodArgs: [methodParams.args.name],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    set_contract_type: async (
      methodParams: TypedMethodParams<{ contract_type: Uint8Array }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["set_contract_type"];
    }> => {
      return this.methodCall({
        method: "set_contract_type",
        ...methodParams,
        methodArgs: [methodParams.args.contract_type],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    set_schema_app_id: async (
      methodParams: TypedMethodParams<{ app_id: uint64 }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["set_schema_app_id"];
    }> => {
      return this.methodCall({
        method: "set_schema_app_id",
        ...methodParams,
        methodArgs: [methodParams.args.app_id],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    set_schema_hash: async (
      methodParams: TypedMethodParams<{ hash: Uint8Array }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["set_schema_hash"];
    }> => {
      return this.methodCall({
        method: "set_schema_hash",
        ...methodParams,
        methodArgs: [methodParams.args.hash],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    get_schema_hash: async (
      methodParams: TypedSimulateMethodParams,
    ): Promise<{
      result: MethodSimulationResult;
      returnValue: CrateReturnTypes["get_schema_hash"];
    }> => {
      return this.simulateMethodCall({
        method: "get_schema_hash",
        ...methodParams,
        methodArgs: [],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    set_foreign_reads: async (
      methodParams: TypedMethodParams<{ enabled: bool }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["set_foreign_reads"];
    }> => {
      return this.methodCall({
        method: "set_foreign_reads",
        ...methodParams,
        methodArgs: [methodParams.args.enabled],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    set_version: async (
      methodParams: TypedMethodParams<{ tag: string; hash: Uint8Array }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["set_version"];
    }> => {
      return this.methodCall({
        method: "set_version",
        ...methodParams,
        methodArgs: [methodParams.args.tag, methodParams.args.hash],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    get_version: async (
      methodParams: TypedSimulateMethodParams<{ tag: string }>,
    ): Promise<{
      result: MethodSimulationResult;
      returnValue: CrateReturnTypes["get_version"];
    }> => {
      return this.simulateMethodCall({
        method: "get_version",
        ...methodParams,
        methodArgs: [methodParams.args.tag],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    remove_version: async (
      methodParams: TypedMethodParams<{ tag: string }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["remove_version"];
    }> => {
      return this.methodCall({
        method: "remove_version",
        ...methodParams,
        methodArgs: [methodParams.args.tag],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    get_contract_name: async (
      methodParams: TypedSimulateMethodParams,
    ): Promise<{
      result: MethodSimulationResult;
      returnValue: CrateReturnTypes["get_contract_name"];
    }> => {
      return this.simulateMethodCall({
        method: "get_contract_name",
        ...methodParams,
        methodArgs: [],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    get_contract_type: async (
      methodParams: TypedSimulateMethodParams,
    ): Promise<{
      result: MethodSimulationResult;
      returnValue: CrateReturnTypes["get_contract_type"];
    }> => {
      return this.simulateMethodCall({
        method: "get_contract_type",
        ...methodParams,
        methodArgs: [],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    get_schema_app_id: async (
      methodParams: TypedSimulateMethodParams,
    ): Promise<{
      result: MethodSimulationResult;
      returnValue: CrateReturnTypes["get_schema_app_id"];
    }> => {
      return this.simulateMethodCall({
        method: "get_schema_app_id",
        ...methodParams,
        methodArgs: [],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    set: async (
      methodParams: TypedMethodParams<{ path: string; value: string }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["set"];
    }> => {
      return this.methodCall({
        method: "set",
        ...methodParams,
        methodArgs: [methodParams.args.path, methodParams.args.value],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    get: async (
      methodParams: TypedSimulateMethodParams<{ path: string }>,
    ): Promise<{
      result: MethodSimulationResult;
      returnValue: CrateReturnTypes["get"];
    }> => {
      return this.simulateMethodCall({
        method: "get",
        ...methodParams,
        methodArgs: [methodParams.args.path],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    remove: async (
      methodParams: TypedMethodParams<{ path: string }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["remove"];
    }> => {
      return this.methodCall({
        method: "remove",
        ...methodParams,
        methodArgs: [methodParams.args.path],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    set_bytes: async (
      methodParams: TypedMethodParams<{ path: string; value: Uint8Array }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["set_bytes"];
    }> => {
      return this.methodCall({
        method: "set_bytes",
        ...methodParams,
        methodArgs: [methodParams.args.path, methodParams.args.value],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    get_bytes: async (
      methodParams: TypedSimulateMethodParams<{ path: string }>,
    ): Promise<{
      result: MethodSimulationResult;
      returnValue: CrateReturnTypes["get_bytes"];
    }> => {
      return this.simulateMethodCall({
        method: "get_bytes",
        ...methodParams,
        methodArgs: [methodParams.args.path],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    concat: async (
      methodParams: TypedMethodParams<{ path: string; value: string }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["concat"];
    }> => {
      return this.methodCall({
        method: "concat",
        ...methodParams,
        methodArgs: [methodParams.args.path, methodParams.args.value],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    list_create: async (
      methodParams: TypedMethodParams<{
        name: string;
        item_size: uint64;
        record_size: uint64;
        record_type: string;
      }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["list_create"];
    }> => {
      return this.methodCall({
        method: "list_create",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.item_size,
          methodParams.args.record_size,
          methodParams.args.record_type,
        ],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    list_insert: async (
      methodParams: TypedMethodParams<{
        name: string;
        page: uint64;
        fresh: bool;
        offset: uint64;
        items: Uint8Array;
        records: Uint8Array;
      }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["list_insert"];
    }> => {
      return this.methodCall({
        method: "list_insert",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.page,
          methodParams.args.fresh,
          methodParams.args.offset,
          methodParams.args.items,
          methodParams.args.records,
        ],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    list_remove: async (
      methodParams: TypedMethodParams<{
        name: string;
        page: uint64;
        offset: uint64;
        n: uint64;
        ids: Uint8Array;
      }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["list_remove"];
    }> => {
      return this.methodCall({
        method: "list_remove",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.page,
          methodParams.args.offset,
          methodParams.args.n,
          methodParams.args.ids,
        ],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    list_set: async (
      methodParams: TypedMethodParams<{
        name: string;
        page: uint64;
        at: uint64;
        data: Uint8Array;
      }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["list_set"];
    }> => {
      return this.methodCall({
        method: "list_set",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.page,
          methodParams.args.at,
          methodParams.args.data,
        ],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    list_move: async (
      methodParams: TypedMethodParams<{
        name: string;
        from_page: uint64;
        from_offset: uint64;
        n: uint64;
        to_page: uint64;
        to_fresh: bool;
        to_offset: uint64;
      }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["list_move"];
    }> => {
      return this.methodCall({
        method: "list_move",
        ...methodParams,
        methodArgs: [
          methodParams.args.name,
          methodParams.args.from_page,
          methodParams.args.from_offset,
          methodParams.args.n,
          methodParams.args.to_page,
          methodParams.args.to_fresh,
          methodParams.args.to_offset,
        ],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    list_drop: async (
      methodParams: TypedMethodParams<{ name: string; max_boxes: uint64 }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["list_drop"];
    }> => {
      return this.methodCall({
        method: "list_drop",
        ...methodParams,
        methodArgs: [methodParams.args.name, methodParams.args.max_boxes],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    reclaim: async (
      methodParams: TypedMethodParams<{ amount: uint64 }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["reclaim"];
    }> => {
      return this.methodCall({
        method: "reclaim",
        ...methodParams,
        methodArgs: [methodParams.args.amount],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
  };

  static create = {
    bare: async (
      params: {
        algod: algosdk.Algodv2;
        getSuggestedParams?: () => Promise<algosdk.SuggestedParams>;
      } & TypedBareCreateParams & { templateVariables: TemplateVariables },
    ): Promise<{
      appClient: CrateClient;
      result: BareExecutionResult;
      appId: bigint;
      appAddress: algosdk.Address;
    }> => {
      const { appId, appAddress, result } = await ARC56AppClient.bareCreate({
        arc56: APP_SPEC,
        ...params,
      });
      return {
        appClient: new CrateClient({
          appId,
          algod: params.algod,
          getSuggestedParams: params.getSuggestedParams,
        }),
        appId,
        appAddress,
        result,
      };
    },
  };

  state = {
    /** Get all the global state */
    global: async (): Promise<CrateGlobalState> => {
      return (await this.getState.global()) as CrateGlobalState;
    },
    /** Get all the box state */
    box: async (): Promise<CrateBoxState> => {
      return (await this.getState.box()) as CrateBoxState;
    },
    keys: {
      contract_name: async (): Promise<AVMBytes> => {
        return this.getState.key("contract_name");
      },
      contract_type: async (): Promise<AVMBytes> => {
        return this.getState.key("contract_type");
      },
      schema_app_id: async (): Promise<AVMUint64> => {
        return this.getState.key("schema_app_id");
      },
      schema_hash: async (): Promise<AVMBytes> => {
        return this.getState.key("schema_hash");
      },
      protocol: async (): Promise<AVMBytes> => {
        return this.getState.key("protocol");
      },
    },
    maps: {
      public: {
        value: async (key: AVMString): Promise<AVMString> => {
          return this.getState.map.value("public", key);
        },
      },
      bin: {
        value: async (key: AVMString): Promise<AVMBytes> => {
          return this.getState.map.value("bin", key);
        },
      },
      versions: {
        value: async (key: AVMString): Promise<AVMBytes> => {
          return this.getState.map.value("versions", key);
        },
      },
    },
  };

  decodeReturnValue = {
    get_schema_hash: (
      rawValue: Uint8Array,
    ): CrateReturnTypes["get_schema_hash"] => {
      return this.decodeMethodReturnValue("get_schema_hash", rawValue);
    },
    get_version: (rawValue: Uint8Array): CrateReturnTypes["get_version"] => {
      return this.decodeMethodReturnValue("get_version", rawValue);
    },
    get_contract_name: (
      rawValue: Uint8Array,
    ): CrateReturnTypes["get_contract_name"] => {
      return this.decodeMethodReturnValue("get_contract_name", rawValue);
    },
    get_contract_type: (
      rawValue: Uint8Array,
    ): CrateReturnTypes["get_contract_type"] => {
      return this.decodeMethodReturnValue("get_contract_type", rawValue);
    },
    get_schema_app_id: (
      rawValue: Uint8Array,
    ): CrateReturnTypes["get_schema_app_id"] => {
      return this.decodeMethodReturnValue("get_schema_app_id", rawValue);
    },
    get: (rawValue: Uint8Array): CrateReturnTypes["get"] => {
      return this.decodeMethodReturnValue("get", rawValue);
    },
    get_bytes: (rawValue: Uint8Array): CrateReturnTypes["get_bytes"] => {
      return this.decodeMethodReturnValue("get_bytes", rawValue);
    },
    list_drop: (rawValue: Uint8Array): CrateReturnTypes["list_drop"] => {
      return this.decodeMethodReturnValue("list_drop", rawValue);
    },
  };
}

export default CrateClient;
