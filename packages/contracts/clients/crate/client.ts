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
  '{"name":"Crate","structs":{},"methods":[{"name":"set_contract_name","args":[{"type":"byte[]","name":"name"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Set the required human-readable contract name. Creator only.","events":[],"recommendations":{}},{"name":"set_contract_type","args":[{"type":"byte[]","name":"contract_type"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Set the contract type. Creator only.","events":[],"recommendations":{}},{"name":"set_schema_app_id","args":[{"type":"uint64","name":"app_id"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Bind the schema app, or clear the binding with 0. Creator only. The app\\nis expected to be a Crate instance of type `schema`.","events":[],"recommendations":{}},{"name":"set_schema_hash","args":[{"type":"byte[]","name":"hash"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Keep the ARC4 layout hash consumers must compare before decoding.","events":[],"recommendations":{}},{"name":"get_schema_hash","args":[],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the ARC4 layout hash, or empty bytes when no schema is bound.","events":[],"recommendations":{}},{"name":"set_schema","args":[{"type":"byte[32]","name":"hash"},{"type":"byte[]","name":"document"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Store the first chunk of a canonical schema document in `d_<hash>`.","events":[],"recommendations":{}},{"name":"append_schema","args":[{"type":"byte[32]","name":"hash"},{"type":"byte[]","name":"chunk"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Append a further chunk to a schema document already stored in `d_`.","events":[],"recommendations":{}},{"name":"remove_schema","args":[{"type":"byte[32]","name":"hash"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Remove a schema document in `d_`. Creator only.","events":[],"recommendations":{}},{"name":"set_foreign_reads","args":[{"type":"bool","name":"enabled"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Enable or disable read-only access to this app\'s boxes from other apps.","events":[],"recommendations":{}},{"name":"set_version","args":[{"type":"string","name":"tag"},{"type":"byte[]","name":"hash"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Publish a write-once version tag in the reserved `v_` box namespace.","events":[],"recommendations":{}},{"name":"get_version","args":[{"type":"string","name":"tag"}],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Read the hash pinned to a version tag.","events":[],"recommendations":{}},{"name":"remove_version","args":[{"type":"string","name":"tag"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Remove a version tag so the crate can be deleted. Creator only.","events":[],"recommendations":{}},{"name":"get_contract_name","args":[],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the human-readable contract name, or empty bytes if unset.","events":[],"recommendations":{}},{"name":"get_contract_type","args":[],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the contract type, `object` or `schema`.","events":[],"recommendations":{}},{"name":"get_schema_app_id","args":[],"returns":{"type":"uint64"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the bound schema app id, or 0 if unbound.","events":[],"recommendations":{}},{"name":"set","args":[{"type":"string","name":"path"},{"type":"string","name":"value"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Write a JSON-envelope value to `path`. Creator only.","events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]}],"recommendations":{}},{"name":"get","args":[{"type":"string","name":"path"}],"returns":{"type":"string"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Read a field via Algod off chain or as a fallback for older Crates.","events":[],"recommendations":{}},{"name":"remove","args":[{"type":"string","name":"path"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Delete the box at `path`, if there is one. Creator only.","events":[{"name":"Removed","args":[{"type":"string","name":"path"}]}],"recommendations":{}},{"name":"set_bytes","args":[{"type":"string","name":"path"},{"type":"byte[]","name":"value"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Write raw ARC-4 bytes to `path`, for a path that the schema covers. The\\nboxes are the ones that `set` writes; only the type of the value differs.","events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]}],"recommendations":{}},{"name":"get_bytes","args":[{"type":"string","name":"path"}],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Read raw field bytes via Algod off chain or for older Crates.","events":[],"recommendations":{}},{"name":"concat","args":[{"type":"string","name":"path"},{"type":"string","name":"value"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Append `value` to the box at `path`, which must exist. Creator only.","events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]}],"recommendations":{}},{"name":"list_create","args":[{"type":"string","name":"name"},{"type":"uint64","name":"item_size"},{"type":"uint64","name":"record_size"},{"type":"string","name":"record_type"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Create the empty list `name`. `item_size` is the width of an item of\\nits sequence and `record_size` the size of a record of its slot store;\\none of the two may be 0. `record_type` is the ARC-4 type of a record,\\nkept for readers. Creator only.","events":[],"recommendations":{}},{"name":"list_insert","args":[{"type":"string","name":"name"},{"type":"uint64","name":"page"},{"type":"bool","name":"fresh"},{"type":"uint64","name":"offset"},{"type":"byte[]","name":"items"},{"type":"byte[]","name":"records"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Add to the list `name`. With a sequence, `items` go to `offset` of\\npage `page` of the directory; with `fresh`, a new page is first put\\nat that place. With a slot store, `items` are slot ids and `records`\\nthe records that they get. Creator only.","events":[],"recommendations":{}},{"name":"list_remove","args":[{"type":"string","name":"name"},{"type":"uint64","name":"page"},{"type":"uint64","name":"offset"},{"type":"uint64","name":"n"},{"type":"byte[]","name":"ids"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Remove from the list `name`. With a sequence: `n` items at `offset`\\nof page `page`, and the slots that they name. Without one: the slots\\nnamed by `ids`. Creator only.","events":[],"recommendations":{}},{"name":"list_set","args":[{"type":"string","name":"name"},{"type":"uint64","name":"page"},{"type":"uint64","name":"at"},{"type":"byte[]","name":"data"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Overwrite in the list `name`. With a slot store: the record of the\\nlive slot `at`. Without one: the items at `at` of page `page`.\\nCreator only.","events":[],"recommendations":{}},{"name":"list_move","args":[{"type":"string","name":"name"},{"type":"uint64","name":"from_page"},{"type":"uint64","name":"from_offset"},{"type":"uint64","name":"n"},{"type":"uint64","name":"to_page"},{"type":"bool","name":"to_fresh"},{"type":"uint64","name":"to_offset"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Move `n` items of the sequence of the list `name`. The target is\\nnamed as the directory is once the items are taken out. Creator only.","events":[],"recommendations":{}},{"name":"list_drop","args":[{"type":"string","name":"name"},{"type":"uint64","name":"max_boxes"}],"returns":{"type":"uint64"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Delete up to `max_boxes` boxes of the list `name`, the meta box last.\\nReturns 1 while boxes are left; call again until it returns 0. Creator\\nonly.","events":[],"recommendations":{}},{"name":"reclaim","args":[{"type":"uint64","name":"amount"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Send `amount` microAlgo from the app account to the creator. Creator only.","events":[],"recommendations":{}}],"arcs":[22,28],"desc":"Object Storage on Algorand\\n\\nA StoreKit crate that only its creator can write. Each box is one path of\\nthe stored document: the box name is `o_<path>`.\\n\\nEvery write leaves an ARC-28 event. `Written(string,uint64,byte[32])`\\ncarries the path, the length of the box after the call and the SHA-256 of\\nthe bytes that the call wrote; `Removed(string)` carries the path of a box\\nthat the call deleted. The values themselves are in the call arguments.\\n\\nA crate also holds lists: sequences of fixed-size records and byte\\nstrings larger than a box. Every list layout is the one engine of\\n`list/engine.algo.ts` behind the `list_*` calls, and its boxes are named\\n`<prefix><path>.meta`, `<prefix><path>[n]` and `<prefix><path>.slots[n]`\\nwith a prefix other than `o_`. A list is read from its boxes; the list\\ncalls leave no event.","networks":{},"state":{"schema":{"global":{"ints":1,"bytes":4},"local":{"ints":0,"bytes":0}},"keys":{"global":{"contract_name":{"keyType":"AVMString","valueType":"AVMBytes","key":"Y29udHJhY3RfbmFtZQ==","desc":"Human-readable name of this instance, for example `bear-store`. Empty when unset."},"contract_type":{"keyType":"AVMString","valueType":"AVMBytes","key":"Y29udHJhY3RfdHlwZQ==","desc":"`object` holds data, `schema-object` holds data and a local `d_`\\ndocument, and `schema` holds only a schema document."},"schema_app_id":{"keyType":"AVMString","valueType":"AVMUint64","key":"c2NoZW1hX2FwcF9pZA==","desc":"The Crate app of type `schema` whose boxes hold the JSON Schema of this\\nstore; 0 when the store has no schema. Clients watch this value and the\\nboxes of the schema app; `schema_hash` holds the ARC4 layout hash."},"schema_hash":{"keyType":"AVMString","valueType":"AVMBytes","key":"c2NoZW1hX2hhc2g=","desc":"ARC4 layout hash bound to this crate; empty when no schema is configured."},"protocol":{"keyType":"AVMString","valueType":"AVMBytes","key":"cHJvdG9jb2w=","desc":"Protocol declaration, `storekit/1`: tells explorers and indexers that\\nthis app is a StoreKit store whose boxes are `o_<path>` and whose\\nmutations are the `set`, `set_bytes`, `remove` and `concat` calls, so\\nits state at any round can be rebuilt by replaying them. Written on\\ncreate, never changed."}},"local":{},"box":{}},"maps":{"global":{},"local":{},"box":{"public":{"keyType":"AVMString","valueType":"AVMString","desc":"Boxes that hold a JSON-envelope value as UTF-8 text. Paths that the\\ncaller\'s JSON Schema does not cover are written with `set` and read with\\n`get`.","prefix":"b18="},"bin":{"keyType":"AVMString","valueType":"AVMBytes","desc":"The same boxes as `public`, read and written as raw bytes. Paths that the\\ncaller\'s JSON Schema covers hold ARC-4 bytes, written with `set_bytes`, so\\nthat another contract can decode the box without a JSON envelope.","prefix":"b18="},"versions":{"keyType":"AVMString","valueType":"AVMBytes","desc":"Immutable version-tag to layout-hash mapping, separate from `o_` paths.","prefix":"dl8="},"definitions":{"keyType":"AVMBytes","valueType":"AVMBytes","desc":"Content-addressed schema documents, keyed by their 32-byte layout hash.","prefix":"ZF8="}}}},"bareActions":{"create":["NoOp"],"call":["DeleteApplication"]},"sourceInfo":{"approval":{"sourceInfo":[{"pc":[495,2188,2561,2714,2996,3134],"errorMessage":"ERR:DATALEN"},{"pc":[2780,2798,2878,3171,3186],"errorMessage":"ERR:DEAD"},{"pc":[833,1939],"errorMessage":"ERR:EXISTS"},{"pc":[425,603],"errorMessage":"ERR:FULL"},{"pc":[2359],"errorMessage":"ERR:INUSE"},{"pc":[452,461,3358],"errorMessage":"ERR:NEXIST"},{"pc":[535,576,760],"errorMessage":"ERR:OOB"},{"pc":[774],"errorMessage":"ERR:PAGEID"},{"pc":[1909,1923],"errorMessage":"ERR:SIZE"},{"pc":[2239],"errorMessage":"ERR:SKIP"},{"pc":[998,1338,1357,1376,1428,1546,1630,1763,3607,3616,3626,3636],"errorMessage":"check GlobalState exists"},{"pc":[1431,1549,1633,1766,3610],"errorMessage":"contract_name is required"},{"pc":[869],"errorMessage":"contract_name must not be empty"},{"pc":[916],"errorMessage":"contract_type must be \'object\', \'schema-object\' or \'schema\'"},{"pc":[849,880,952,1027,1085,1197,1213,1265,1306,1389,1405,1481,1522,1591,1607,1683,1724,1740,1829,1868,2029,2076,2093,2573,2620,3019,3055,3211,3323],"errorMessage":"invalid array length header"},{"pc":[1179,2057,3265],"errorMessage":"invalid number of bytes for arc4.bool"},{"pc":[856,887,959,1034,1092,1204,1220,1272,1313,1396,1412,1488,1529,1598,1614,1690,1731,1747,1836,1875,2036,2083,2100,2580,2627,3026,3062,3218,3330],"errorMessage":"invalid number of bytes for arc4.dynamic_array<arc4.uint8>"},{"pc":[1021,1079,1153],"errorMessage":"invalid number of bytes for arc4.static_array<arc4.uint8, 32>"},{"pc":[933,1847,1859,2047,2068,2591,2601,2611,3037,3047,3229,3238,3247,3256,3275,3341,3568],"errorMessage":"invalid number of bytes for arc4.uint64"},{"pc":[3663],"errorMessage":"o_ boxes are written with set"},{"pc":[279,865,897,940,969,1187,1421,1539,1623,1756,3575,3603],"errorMessage":"only the creator can call this"},{"pc":[289],"errorMessage":"remove every box before deleting"},{"pc":[1052,1120],"errorMessage":"schema chunk is too large"},{"pc":[1114],"errorMessage":"schema chunk must not be empty"},{"pc":[3620],"errorMessage":"schema crates cannot store object data"},{"pc":[1063],"errorMessage":"schema document already exists"},{"pc":[1109],"errorMessage":"schema document does not exist"},{"pc":[1134],"errorMessage":"schema document is too large"},{"pc":[1047],"errorMessage":"schema document must not be empty"},{"pc":[3643],"errorMessage":"schema documents require contract_type \'schema\' or \'schema-object\'"},{"pc":[984],"errorMessage":"schema_hash must be 32 bytes"},{"pc":[1500,1702,1776],"errorMessage":"the box does not exist"},{"pc":[1241],"errorMessage":"version hash must be 32 bytes"},{"pc":[1252],"errorMessage":"version tag already exists"},{"pc":[1284],"errorMessage":"version tag does not exist"},{"pc":[1235],"errorMessage":"version tag is too long"},{"pc":[1231],"errorMessage":"version tag must not be empty"}],"pcOffsetMethod":"cblocks"},"clear":{"sourceInfo":[],"pcOffsetMethod":"none"}},"source":{"approval":"I3ByYWdtYSB2ZXJzaW9uIDEzCiNwcmFnbWEgdHlwZXRyYWNrIGZhbHNlCiNwcmFnbWEgYXV0b3NhbHQgZmFsc2UKCi8vIEBhbGdvcmFuZGZvdW5kYXRpb24vYWxnb3JhbmQtdHlwZXNjcmlwdC9hcmM0L2luZGV4LmQudHM6OkNvbnRyYWN0LmFwcHJvdmFsUHJvZ3JhbSgpIC0+IHVpbnQ2NDoKbWFpbjoKICAgIGludGNibG9jayAwIDEgMiA4IDIwNDggVE1QTF9ERUxFVEFCTEUKICAgIGJ5dGVjYmxvY2sgMHggImNvbnRyYWN0X25hbWUiIDB4MTUxZjdjNzUgIl0iICJvXyIgImNvbnRyYWN0X3R5cGUiICIuc2xvdHNbIiAic2NoZW1hX2FwcF9pZCIgInNjaGVtYV9oYXNoIiAiLm1ldGEiICJbIiAic2NoZW1hIiAiZF8iICJ2XyIgMHgwMDJhIDB4MTkxNjZiOTMgIm9iamVjdCIgMHgwNjgxMDEgInNjaGVtYS1vYmplY3QiCiAgICB0eG4gQXBwbGljYXRpb25JRAogICAgYm56IG1haW5fYWZ0ZXJfaWZfZWxzZUAyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYzCiAgICAvLyBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIGJ5dGVjXzAgLy8gIiIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NzAtNzMKICAgIC8vIGNvbnRyYWN0X3R5cGUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF90eXBlIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICAvLyB9KTsKICAgIGJ5dGVjIDUgLy8gImNvbnRyYWN0X3R5cGUiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo3MgogICAgLy8gaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICBieXRlYyAxNiAvLyAib2JqZWN0IgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NzAtNzMKICAgIC8vIGNvbnRyYWN0X3R5cGUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF90eXBlIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICAvLyB9KTsKICAgIGFwcF9nbG9iYWxfcHV0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4MC04MwogICAgLy8gc2NoZW1hX2FwcF9pZCA9IEdsb2JhbFN0YXRlPHVpbnQ2ND4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfYXBwX2lkIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiAwLAogICAgLy8gfSk7CiAgICBieXRlYyA3IC8vICJzY2hlbWFfYXBwX2lkIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6ODIKICAgIC8vIGluaXRpYWxWYWx1ZTogMCwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4MC04MwogICAgLy8gc2NoZW1hX2FwcF9pZCA9IEdsb2JhbFN0YXRlPHVpbnQ2ND4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfYXBwX2lkIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiAwLAogICAgLy8gfSk7CiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6ODYtODkKICAgIC8vIHNjaGVtYV9oYXNoID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAic2NoZW1hX2hhc2giLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWMgOCAvLyAic2NoZW1hX2hhc2giCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4OAogICAgLy8gaW5pdGlhbFZhbHVlOiBCeXRlcygiIiksCiAgICBieXRlY18wIC8vICIiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4Ni04OQogICAgLy8gc2NoZW1hX2hhc2ggPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfaGFzaCIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTA0LTEwNwogICAgLy8gcHJvdG9jb2wgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJwcm90b2NvbCIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoInN0b3Jla2l0LzEiKSwKICAgIC8vIH0pOwogICAgcHVzaGJ5dGVzcyAicHJvdG9jb2wiICJzdG9yZWtpdC8xIgogICAgYXBwX2dsb2JhbF9wdXQKCm1haW5fYWZ0ZXJfaWZfZWxzZUAyOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDUKICAgIC8vIGV4cG9ydCBjbGFzcyBDcmF0ZSBleHRlbmRzIENvbnRyYWN0IHsKICAgIHR4biBOdW1BcHBBcmdzCiAgICBieiBtYWluX2JhcmVfcm91dGluZ0AzNwogICAgdHhuIE9uQ29tcGxldGlvbgogICAgIQogICAgYXNzZXJ0CiAgICB0eG4gQXBwbGljYXRpb25JRAogICAgYXNzZXJ0CiAgICBwdXNoYnl0ZXNzIDB4MDRkNTZhMWEgMHhmMmNjYzZmMiAweDBmMDY1NmVhIDB4MjUzZmIyMGIgMHg2ZGRhYTAzMyAweDA4NTRhYjI1IDB4NWY3ZWI5YmMgMHhmNGFhOWE1OCAweGZkZmQ4NGU0IDB4MjQxOGVhYTYgMHhhYmU1YzMyMSAweDcyZmEyMDViIDB4ZDJhNjIyOWEgMHg1YTQ3Y2Q1MyAweDVjZjkzZDlmIDB4YTg2MTdjY2QgMHhjMDg1MGFlZSAweDhlODkwMGI5IDB4NmU3Yjc4YmEgMHg1Mzg2YzkyNyAweDUzMDEzYmRiIDB4NzcwZjAzNDMgMHhmYzQxMzJiZCAweGJmOTkyNzA4IDB4OGNmYThiMzggMHhmMzQwNDViYSAweDE4OWNmZGQ0IDB4NGVmZjUxNmQgLy8gbWV0aG9kICJzZXRfY29udHJhY3RfbmFtZShieXRlW10pdm9pZCIsIG1ldGhvZCAic2V0X2NvbnRyYWN0X3R5cGUoYnl0ZVtdKXZvaWQiLCBtZXRob2QgInNldF9zY2hlbWFfYXBwX2lkKHVpbnQ2NCl2b2lkIiwgbWV0aG9kICJzZXRfc2NoZW1hX2hhc2goYnl0ZVtdKXZvaWQiLCBtZXRob2QgImdldF9zY2hlbWFfaGFzaCgpYnl0ZVtdIiwgbWV0aG9kICJzZXRfc2NoZW1hKGJ5dGVbMzJdLGJ5dGVbXSl2b2lkIiwgbWV0aG9kICJhcHBlbmRfc2NoZW1hKGJ5dGVbMzJdLGJ5dGVbXSl2b2lkIiwgbWV0aG9kICJyZW1vdmVfc2NoZW1hKGJ5dGVbMzJdKXZvaWQiLCBtZXRob2QgInNldF9mb3JlaWduX3JlYWRzKGJvb2wpdm9pZCIsIG1ldGhvZCAic2V0X3ZlcnNpb24oc3RyaW5nLGJ5dGVbXSl2b2lkIiwgbWV0aG9kICJnZXRfdmVyc2lvbihzdHJpbmcpYnl0ZVtdIiwgbWV0aG9kICJyZW1vdmVfdmVyc2lvbihzdHJpbmcpdm9pZCIsIG1ldGhvZCAiZ2V0X2NvbnRyYWN0X25hbWUoKWJ5dGVbXSIsIG1ldGhvZCAiZ2V0X2NvbnRyYWN0X3R5cGUoKWJ5dGVbXSIsIG1ldGhvZCAiZ2V0X3NjaGVtYV9hcHBfaWQoKXVpbnQ2NCIsIG1ldGhvZCAic2V0KHN0cmluZyxzdHJpbmcpdm9pZCIsIG1ldGhvZCAiZ2V0KHN0cmluZylzdHJpbmciLCBtZXRob2QgInJlbW92ZShzdHJpbmcpdm9pZCIsIG1ldGhvZCAic2V0X2J5dGVzKHN0cmluZyxieXRlW10pdm9pZCIsIG1ldGhvZCAiZ2V0X2J5dGVzKHN0cmluZylieXRlW10iLCBtZXRob2QgImNvbmNhdChzdHJpbmcsc3RyaW5nKXZvaWQiLCBtZXRob2QgImxpc3RfY3JlYXRlKHN0cmluZyx1aW50NjQsdWludDY0LHN0cmluZyl2b2lkIiwgbWV0aG9kICJsaXN0X2luc2VydChzdHJpbmcsdWludDY0LGJvb2wsdWludDY0LGJ5dGVbXSxieXRlW10pdm9pZCIsIG1ldGhvZCAibGlzdF9yZW1vdmUoc3RyaW5nLHVpbnQ2NCx1aW50NjQsdWludDY0LGJ5dGVbXSl2b2lkIiwgbWV0aG9kICJsaXN0X3NldChzdHJpbmcsdWludDY0LHVpbnQ2NCxieXRlW10pdm9pZCIsIG1ldGhvZCAibGlzdF9tb3ZlKHN0cmluZyx1aW50NjQsdWludDY0LHVpbnQ2NCx1aW50NjQsYm9vbCx1aW50NjQpdm9pZCIsIG1ldGhvZCAibGlzdF9kcm9wKHN0cmluZyx1aW50NjQpdWludDY0IiwgbWV0aG9kICJyZWNsYWltKHVpbnQ2NCl2b2lkIgogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMAogICAgbWF0Y2ggc2V0Q29udHJhY3ROYW1lIHNldENvbnRyYWN0VHlwZSBzZXRTY2hlbWFBcHBJZCBzZXRTY2hlbWFIYXNoIGdldFNjaGVtYUhhc2ggc2V0U2NoZW1hIGFwcGVuZFNjaGVtYSByZW1vdmVTY2hlbWEgc2V0Rm9yZWlnblJlYWRzIHNldFZlcnNpb24gZ2V0VmVyc2lvbiByZW1vdmVWZXJzaW9uIGdldENvbnRyYWN0TmFtZSBnZXRDb250cmFjdFR5cGUgZ2V0U2NoZW1hQXBwSWQgc2V0IGdldCByZW1vdmUgc2V0Qnl0ZXMgZ2V0Qnl0ZXMgY29uY2F0IGxpc3RDcmVhdGUgbGlzdEluc2VydCBsaXN0UmVtb3ZlIGxpc3RTZXQgbGlzdE1vdmUgbGlzdERyb3AgcmVjbGFpbQogICAgZXJyCgptYWluX2JhcmVfcm91dGluZ0AzNzoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ1CiAgICAvLyBleHBvcnQgY2xhc3MgQ3JhdGUgZXh0ZW5kcyBDb250cmFjdCB7CiAgICBpbnRjXzAgLy8gTm9PcAogICAgcHVzaGludCA1IC8vIERlbGV0ZUFwcGxpY2F0aW9uCiAgICB0eG4gT25Db21wbGV0aW9uCiAgICBtYXRjaCBtYWluX19fYWxnb3RzX18uZGVmYXVsdENyZWF0ZUAzOCBtYWluX29uRGVsZXRlQDM5CiAgICBlcnIKCm1haW5fb25EZWxldGVAMzk6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNjYKICAgIC8vIEBiYXJlbWV0aG9kKHsgYWxsb3dBY3Rpb25zOiAiRGVsZXRlQXBwbGljYXRpb24iIH0pCiAgICB0eG4gQXBwbGljYXRpb25JRAogICAgYXNzZXJ0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNjkKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI2OC0yNzEKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNzIKICAgIC8vIGFzc2VydChUZW1wbGF0ZVZhcjx1aW50NjQ+KCJERUxFVEFCTEUiKSk7CiAgICBpbnRjIDUgLy8gVE1QTF9ERUxFVEFCTEUKICAgIGFzc2VydAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjc1CiAgICAvLyBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIGdsb2JhbCBDdXJyZW50QXBwbGljYXRpb25BZGRyZXNzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNzQtMjc2CiAgICAvLyBjb25zdCBbYm94ZXNdID0gb3AuQWNjdFBhcmFtcy5hY2N0VG90YWxCb3hlcygKICAgIC8vICAgR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICAvLyApOwogICAgYWNjdF9wYXJhbXNfZ2V0IEFjY3RUb3RhbEJveGVzCiAgICBwb3AKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI3NwogICAgLy8gYXNzZXJ0KGJveGVzID09PSAwLCAicmVtb3ZlIGV2ZXJ5IGJveCBiZWZvcmUgZGVsZXRpbmciKTsKICAgICEKICAgIGFzc2VydCAvLyByZW1vdmUgZXZlcnkgYm94IGJlZm9yZSBkZWxldGluZwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjc4LTI4NgogICAgLy8gaXR4bgogICAgLy8gICAucGF5bWVudCh7CiAgICAvLyAgICAgc2VuZGVyOiBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIC8vICAgICByZWNlaXZlcjogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGFtb3VudDogMCwKICAgIC8vICAgICBjbG9zZVJlbWFpbmRlclRvOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICAgZmVlOiAwLAogICAgLy8gICB9KQogICAgLy8gICAuc3VibWl0KCk7CiAgICBpdHhuX2JlZ2luCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyODAKICAgIC8vIHNlbmRlcjogR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICBnbG9iYWwgQ3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjgxCiAgICAvLyByZWNlaXZlcjogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyODMKICAgIC8vIGNsb3NlUmVtYWluZGVyVG86IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIGR1cAogICAgaXR4bl9maWVsZCBDbG9zZVJlbWFpbmRlclRvCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyODIKICAgIC8vIGFtb3VudDogMCwKICAgIGludGNfMCAvLyAwCiAgICBpdHhuX2ZpZWxkIEFtb3VudAogICAgaXR4bl9maWVsZCBSZWNlaXZlcgogICAgaXR4bl9maWVsZCBTZW5kZXIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI3OC0yODUKICAgIC8vIGl0eG4KICAgIC8vICAgLnBheW1lbnQoewogICAgLy8gICAgIHNlbmRlcjogR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICAvLyAgICAgcmVjZWl2ZXI6IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgICBhbW91bnQ6IDAsCiAgICAvLyAgICAgY2xvc2VSZW1haW5kZXJUbzogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGZlZTogMCwKICAgIC8vICAgfSkKICAgIGludGNfMSAvLyAxCiAgICBpdHhuX2ZpZWxkIFR5cGVFbnVtCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyODQKICAgIC8vIGZlZTogMCwKICAgIGludGNfMCAvLyAwCiAgICBpdHhuX2ZpZWxkIEZlZQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjc4LTI4NgogICAgLy8gaXR4bgogICAgLy8gICAucGF5bWVudCh7CiAgICAvLyAgICAgc2VuZGVyOiBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIC8vICAgICByZWNlaXZlcjogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGFtb3VudDogMCwKICAgIC8vICAgICBjbG9zZVJlbWFpbmRlclRvOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICAgZmVlOiAwLAogICAgLy8gICB9KQogICAgLy8gICAuc3VibWl0KCk7CiAgICBpdHhuX3N1Ym1pdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjY2CiAgICAvLyBAYmFyZW1ldGhvZCh7IGFsbG93QWN0aW9uczogIkRlbGV0ZUFwcGxpY2F0aW9uIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKbWFpbl9fX2FsZ290c19fLmRlZmF1bHRDcmVhdGVAMzg6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NQogICAgLy8gZXhwb3J0IGNsYXNzIENyYXRlIGV4dGVuZHMgQ29udHJhY3QgewogICAgdHhuIEFwcGxpY2F0aW9uSUQKICAgICEKICAgIHJldHVybgoKCi8vIF9wdXlhX2xpYi51dGlsLmVuc3VyZV9idWRnZXQocmVxdWlyZWRfYnVkZ2V0OiB1aW50NjQsIGZlZV9zb3VyY2U6IHVpbnQ2NCkgLT4gdm9pZDoKZW5zdXJlX2J1ZGdldDoKICAgIHByb3RvIDIgMAogICAgZnJhbWVfZGlnIC0yCiAgICBwdXNoaW50IDEwCiAgICArCgplbnN1cmVfYnVkZ2V0X3doaWxlX3RvcEAxOgogICAgZHVwCiAgICBnbG9iYWwgT3Bjb2RlQnVkZ2V0CiAgICA+CiAgICBieiBlbnN1cmVfYnVkZ2V0X2FmdGVyX3doaWxlQDYKICAgIGl0eG5fYmVnaW4KICAgIHB1c2hpbnQgNiAvLyBhcHBsCiAgICBpdHhuX2ZpZWxkIFR5cGVFbnVtCiAgICBwdXNoaW50IDUgLy8gRGVsZXRlQXBwbGljYXRpb24KICAgIGl0eG5fZmllbGQgT25Db21wbGV0aW9uCiAgICBieXRlYyAxNyAvLyAweDA2ODEwMQogICAgaXR4bl9maWVsZCBBcHByb3ZhbFByb2dyYW0KICAgIGJ5dGVjIDE3IC8vIDB4MDY4MTAxCiAgICBpdHhuX2ZpZWxkIENsZWFyU3RhdGVQcm9ncmFtCiAgICBmcmFtZV9kaWcgLTEKICAgIHN3aXRjaCBlbnN1cmVfYnVkZ2V0X3N3aXRjaF9jYXNlXzBAMyBlbnN1cmVfYnVkZ2V0X3N3aXRjaF9jYXNlXzFANAoKZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV9uZXh0QDU6CiAgICBpdHhuX3N1Ym1pdAogICAgYiBlbnN1cmVfYnVkZ2V0X3doaWxlX3RvcEAxCgplbnN1cmVfYnVkZ2V0X3N3aXRjaF9jYXNlXzFANDoKICAgIGdsb2JhbCBNaW5UeG5GZWUKICAgIGl0eG5fZmllbGQgRmVlCiAgICBiIGVuc3VyZV9idWRnZXRfc3dpdGNoX2Nhc2VfbmV4dEA1CgplbnN1cmVfYnVkZ2V0X3N3aXRjaF9jYXNlXzBAMzoKICAgIGludGNfMCAvLyAwCiAgICBpdHhuX2ZpZWxkIEZlZQogICAgYiBlbnN1cmVfYnVkZ2V0X3N3aXRjaF9jYXNlX25leHRANQoKZW5zdXJlX2J1ZGdldF9hZnRlcl93aGlsZUA2OgogICAgcmV0c3ViCgoKLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OmRlY2ltYWwodmFsdWU6IHVpbnQ2NCkgLT4gYnl0ZXM6CmRlY2ltYWw6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5OAogICAgLy8gZnVuY3Rpb24gZGVjaW1hbCh2YWx1ZTogdWludDY0KTogYnl0ZXMgewogICAgcHJvdG8gMSAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5OQogICAgLy8gY29uc3QgZGlnaXQgPSBvcC5leHRyYWN0KEJ5dGVzKCIwMTIzNDU2Nzg5IiksIHZhbHVlICUgMTAsIDEpOwogICAgZnJhbWVfZGlnIC0xCiAgICBwdXNoaW50IDEwCiAgICAlCiAgICBwdXNoYnl0ZXMgIjAxMjM0NTY3ODkiCiAgICBzd2FwCiAgICBpbnRjXzEgLy8gMQogICAgZXh0cmFjdDMKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEwMAogICAgLy8gcmV0dXJuIHZhbHVlIDwgMTAgPyBkaWdpdCA6IGRlY2ltYWwodmFsdWUgLyAxMCkuY29uY2F0KGRpZ2l0KTsKICAgIGZyYW1lX2RpZyAtMQogICAgcHVzaGludCAxMAogICAgPAogICAgYnogZGVjaW1hbF90ZXJuYXJ5X2ZhbHNlQDIKICAgIHJldHN1YgoKZGVjaW1hbF90ZXJuYXJ5X2ZhbHNlQDI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMDAKICAgIC8vIHJldHVybiB2YWx1ZSA8IDEwID8gZGlnaXQgOiBkZWNpbWFsKHZhbHVlIC8gMTApLmNvbmNhdChkaWdpdCk7CiAgICBmcmFtZV9kaWcgLTEKICAgIHB1c2hpbnQgMTAKICAgIC8KICAgIGNhbGxzdWIgZGVjaW1hbAogICAgc3dhcAogICAgY29uY2F0CiAgICByZXRzdWIKCgovLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo6d3JpdGUzMihtZXRhOiBieXRlcywgYXQ6IHVpbnQ2NCwgdmFsdWU6IHVpbnQ2NCkgLT4gdm9pZDoKd3JpdGUzMjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExOQogICAgLy8gZnVuY3Rpb24gd3JpdGUzMihtZXRhOiBieXRlcywgYXQ6IHVpbnQ2NCwgdmFsdWU6IHVpbnQ2NCk6IHZvaWQgewogICAgcHJvdG8gMyAwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMjAKICAgIC8vIGFzc2VydCh2YWx1ZSA8IDQyOTQ5NjcyOTYsICJFUlI6RlVMTCIpOwogICAgZnJhbWVfZGlnIC0xCiAgICBwdXNoaW50IDQyOTQ5NjcyOTYKICAgIDwKICAgIGFzc2VydCAvLyBFUlI6RlVMTAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTIxCiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCBhdCwgb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNCwgNCkpOwogICAgZnJhbWVfZGlnIC0xCiAgICBpdG9iCiAgICBleHRyYWN0IDQgNAogICAgZnJhbWVfZGlnIC0zCiAgICBmcmFtZV9kaWcgLTIKICAgIHVuY292ZXIgMgogICAgYm94X3JlcGxhY2UKICAgIHJldHN1YgoKCi8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjpvcGVuKHN0ZW06IGJ5dGVzKSAtPiBieXRlczoKb3BlbjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEyNQogICAgLy8gZnVuY3Rpb24gb3BlbihzdGVtOiBieXRlcyk6IGJ5dGVzIHsKICAgIHByb3RvIDEgMQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTI2CiAgICAvLyBjb25zdCBtZXRhID0gc3RlbS5jb25jYXQoQnl0ZXMoIi5tZXRhIikpOwogICAgZnJhbWVfZGlnIC0xCiAgICBieXRlYyA5IC8vICIubWV0YSIKICAgIGNvbmNhdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTI3CiAgICAvLyBjb25zdCBbLCBmb3VuZF0gPSBvcC5Cb3gubGVuZ3RoKG1ldGEpOwogICAgZHVwCiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEyOAogICAgLy8gYXNzZXJ0KGZvdW5kLCAiRVJSOk5FWElTVCIpOwogICAgYXNzZXJ0IC8vIEVSUjpORVhJU1QKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEyOQogICAgLy8gYXNzZXJ0KG9wLkJveC5leHRyYWN0KG1ldGEsIDAsIDEpID09PSBCeXRlcy5mcm9tSGV4KCIwMSIpLCAiRVJSOk5FWElTVCIpOwogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgaW50Y18xIC8vIDEKICAgIGJveF9leHRyYWN0CiAgICBwdXNoYnl0ZXMgMHgwMQogICAgPT0KICAgIGFzc2VydCAvLyBFUlI6TkVYSVNUCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMzAKICAgIC8vIHJldHVybiBtZXRhOwogICAgcmV0c3ViCgoKLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OnNwbGljZShzdGVtOiBieXRlcywgbWV0YTogYnl0ZXMsIHBhZ2U6IHVpbnQ2NCwgZnJlc2g6IHVpbnQ2NCwgb2Zmc2V0OiB1aW50NjQsIGN1dDogdWludDY0LCBkYXRhOiBieXRlcykgLT4gYnl0ZXM6CnNwbGljZToKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE3MC0xNzgKICAgIC8vIGZ1bmN0aW9uIHNwbGljZSgKICAgIC8vICAgc3RlbTogYnl0ZXMsCiAgICAvLyAgIG1ldGE6IGJ5dGVzLAogICAgLy8gICBwYWdlOiB1aW50NjQsCiAgICAvLyAgIGZyZXNoOiBib29sZWFuLAogICAgLy8gICBvZmZzZXQ6IHVpbnQ2NCwKICAgIC8vICAgY3V0OiB1aW50NjQsCiAgICAvLyAgIGRhdGE6IGJ5dGVzLAogICAgLy8gKTogYnl0ZXMgewogICAgcHJvdG8gNyAxCiAgICBpbnRjXzAgLy8gMAogICAgYnl0ZWNfMCAvLyAiIgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTc5CiAgICAvLyBlbnN1cmVCdWRnZXQoQlVER0VUX1NQTElDRSwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICBwdXNoaW50IDUwMAogICAgaW50Y18wIC8vIDAKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGZyYW1lX2RpZyAtNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTgwCiAgICAvLyBjb25zdCB3OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9XLCAyKTsKICAgIGludGNfMSAvLyAxCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBkdXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4MQogICAgLy8gYXNzZXJ0KHcgPiAwICYmIGRhdGEubGVuZ3RoICUgdyA9PT0gMCwgIkVSUjpEQVRBTEVOIik7CiAgICBieiBzcGxpY2VfYm9vbF9mYWxzZUAzCiAgICBmcmFtZV9kaWcgLTEKICAgIGxlbgogICAgZGlnIDEKICAgICUKICAgIGJueiBzcGxpY2VfYm9vbF9mYWxzZUAzCiAgICBpbnRjXzEgLy8gMQoKc3BsaWNlX2Jvb2xfbWVyZ2VANDoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4MQogICAgLy8gYXNzZXJ0KHcgPiAwICYmIGRhdGEubGVuZ3RoICUgdyA9PT0gMCwgIkVSUjpEQVRBTEVOIik7CiAgICBhc3NlcnQgLy8gRVJSOkRBVEFMRU4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4MgogICAgLy8gbGV0IHBhZ2VzOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9QQUdFUywgMik7CiAgICBwdXNoaW50IDE3CiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBzd2FwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODMKICAgIC8vIGNvbnN0IFttZXRhTGVuZ3RoXSA9IG9wLkJveC5sZW5ndGgobWV0YSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIGJveF9sZW4KICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGZyYW1lX2RpZyAtNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTg0CiAgICAvLyBjb25zdCBlbnRyeUF0OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9ESVIsIDIpICsgNCAqIHBhZ2U7CiAgICBwdXNoaW50IDE5CiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODQKICAgIC8vIGNvbnN0IGVudHJ5QXQ6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX0RJUiwgMikgKyA0ICogcGFnZTsKICAgIHB1c2hpbnQgNAogICAgZnJhbWVfZGlnIC01CiAgICAqCiAgICArCiAgICBjb3ZlciAzCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODYKICAgIC8vIGlmIChmcmVzaCkgewogICAgZnJhbWVfZGlnIC00CiAgICBibnogc3BsaWNlX2lmX2JvZHlANQogICAgY292ZXIgMwoKc3BsaWNlX2FmdGVyX2lmX2Vsc2VANjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE5NwogICAgLy8gYXNzZXJ0KHBhZ2UgPCBwYWdlcywgIkVSUjpPT0IiKTsKICAgIGZyYW1lX2RpZyAtNQogICAgZGlnIDIKICAgIDwKICAgIGFzc2VydCAvLyBFUlI6T09CCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTgKICAgIC8vIGNvbnN0IGVudHJ5ID0gb3AuQm94LmV4dHJhY3QobWV0YSwgZW50cnlBdCwgNCk7CiAgICBmcmFtZV9kaWcgLTYKICAgIGRpZyAzCiAgICBwdXNoaW50IDQKICAgIGJveF9leHRyYWN0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTkKICAgIC8vIGNvbnN0IGJveCA9IHBhZ2VOYW1lKHN0ZW0sIG9wLmV4dHJhY3RVaW50MTYoZW50cnksIDApKTsKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMDQKICAgIC8vIHJldHVybiBzdGVtLmNvbmNhdChCeXRlcygiWyIpKS5jb25jYXQoZGVjaW1hbChpZCkpLmNvbmNhdChCeXRlcygiXSIpKTsKICAgIGZyYW1lX2RpZyAtNwogICAgYnl0ZWMgMTAgLy8gIlsiCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18zIC8vICJdIgogICAgY29uY2F0CiAgICBkdXAKICAgIGNvdmVyIDIKICAgIGZyYW1lX2J1cnkgMAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjAwCiAgICAvLyBjb25zdCBjOiB1aW50NjQgPSBvcC5leHRyYWN0VWludDE2KGVudHJ5LCAyKTsKICAgIGludGNfMiAvLyAyCiAgICBleHRyYWN0X3VpbnQxNgogICAgZHVwCiAgICBjb3ZlciA2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDEKICAgIC8vIGFzc2VydChvZmZzZXQgKyBjdXQgPD0gYywgIkVSUjpPT0IiKTsKICAgIGZyYW1lX2RpZyAtMwogICAgZnJhbWVfZGlnIC0yCiAgICArCiAgICBkaWcgMQogICAgPD0KICAgIGFzc2VydCAvLyBFUlI6T09CCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDIKICAgIC8vIGNvbnN0IG5leHQ6IHVpbnQ2NCA9IGMgLSBjdXQgKyBkYXRhLmxlbmd0aCAvIHc7CiAgICBmcmFtZV9kaWcgLTIKICAgIC0KICAgIGZyYW1lX2RpZyAtMQogICAgbGVuCiAgICB1bmNvdmVyIDMKICAgIGR1cAogICAgY292ZXIgMwogICAgLwogICAgKwogICAgZHVwCiAgICBjb3ZlciA2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDMKICAgIC8vIGFzc2VydChuZXh0ICogdyA8PSBCT1gsICJFUlI6RlVMTCIpOwogICAgZHVwCiAgICBkaWcgMgogICAgKgogICAgZHVwCiAgICBmcmFtZV9idXJ5IDEKICAgIGludGMgNCAvLyAyMDQ4CiAgICA8PQogICAgYXNzZXJ0IC8vIEVSUjpGVUxMCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDQKICAgIC8vIGNvbnN0IHJlbW92ZWQgPSBvcC5Cb3guZXh0cmFjdChib3gsIG9mZnNldCAqIHcsIGN1dCAqIHcpOwogICAgZnJhbWVfZGlnIC0zCiAgICBkaWcgMgogICAgKgogICAgZHVwCiAgICBjb3ZlciAyCiAgICBjb3ZlciA3CiAgICBmcmFtZV9kaWcgLTIKICAgIHVuY292ZXIgMwogICAgKgogICAgZHVwCiAgICBjb3ZlciA3CiAgICB1bmNvdmVyIDMKICAgIHVuY292ZXIgMwogICAgdW5jb3ZlciAyCiAgICBib3hfZXh0cmFjdAogICAgY292ZXIgNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjA1CiAgICAvLyBpZiAobmV4dCA9PT0gMCkgewogICAgYm56IHNwbGljZV9lbHNlX2JvZHlAOAogICAgdW5jb3ZlciA0CiAgICBwb3AKICAgIHVuY292ZXIgNAogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDYKICAgIC8vIG9wLkJveC5kZWxldGUoYm94KTsKICAgIGZyYW1lX2RpZyAwCiAgICBib3hfZGVsCiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIwNwogICAgLy8gb3AuQm94LnNwbGljZShtZXRhLCBlbnRyeUF0LCA0LCBCeXRlcygpKTsKICAgIGZyYW1lX2RpZyAtNgogICAgdW5jb3ZlciAyCiAgICBwdXNoaW50IDQKICAgIGJ5dGVjXzAgLy8gMHgKICAgIGJveF9zcGxpY2UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIwOAogICAgLy8gb3AuQm94LnJlc2l6ZShtZXRhLCBsZW5ndGggLSA0KTsKICAgIHN3YXAKICAgIHB1c2hpbnQgNAogICAgLQogICAgZnJhbWVfZGlnIC02CiAgICBzd2FwCiAgICBib3hfcmVzaXplCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDkKICAgIC8vIHBhZ2VzIC09IDE7CiAgICBpbnRjXzEgLy8gMQogICAgLQoKc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTM6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExNgogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgYXQsIHUxNih2YWx1ZSkpOwogICAgZnJhbWVfZGlnIC02CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTYKICAgIC8vIHdyaXRlMTYobWV0YSwgT0ZGX1BBR0VTLCBwYWdlcyk7CiAgICBwdXNoaW50IDE3CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTYKICAgIC8vIG9wLkJveC5yZXBsYWNlKG1ldGEsIGF0LCB1MTYodmFsdWUpKTsKICAgIHVuY292ZXIgMgogICAgYm94X3JlcGxhY2UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIxNwogICAgLy8gd3JpdGUzMihtZXRhLCBPRkZfQ09VTlQsIHJlYWQobWV0YSwgT0ZGX0NPVU5ULCA0KSArIG5leHQgLSBjKTsKICAgIHB1c2hpbnRzIDcgNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTcKICAgIC8vIHdyaXRlMzIobWV0YSwgT0ZGX0NPVU5ULCByZWFkKG1ldGEsIE9GRl9DT1VOVCwgNCkgKyBuZXh0IC0gYyk7CiAgICB1bmNvdmVyIDIKICAgICsKICAgIHVuY292ZXIgMgogICAgLQogICAgZnJhbWVfZGlnIC02CiAgICBwdXNoaW50IDcKICAgIHVuY292ZXIgMgogICAgY2FsbHN1YiB3cml0ZTMyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTgKICAgIC8vIHJldHVybiByZW1vdmVkOwogICAgZnJhbWVfYnVyeSAwCiAgICByZXRzdWIKCnNwbGljZV9lbHNlX2JvZHlAODoKICAgIHVuY292ZXIgMgogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTEKICAgIC8vIGlmIChuZXh0ID4gYykgb3AuQm94LnJlc2l6ZShib3gsIG5leHQgKiB3KTsKICAgIGRpZyA1CiAgICBkaWcgNwogICAgPgogICAgYnogc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTAKICAgIGZyYW1lX2RpZyAwCiAgICBmcmFtZV9kaWcgMQogICAgYm94X3Jlc2l6ZQoKc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTA6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTIKICAgIC8vIG9wLkJveC5zcGxpY2UoYm94LCBvZmZzZXQgKiB3LCBjdXQgKiB3LCBkYXRhKTsKICAgIGZyYW1lX2RpZyAwCiAgICB1bmNvdmVyIDUKICAgIHVuY292ZXIgNQogICAgZnJhbWVfZGlnIC0xCiAgICBib3hfc3BsaWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTMKICAgIC8vIGlmIChuZXh0IDwgYykgb3AuQm94LnJlc2l6ZShib3gsIG5leHQgKiB3KTsKICAgIGRpZyAzCiAgICBkaWcgNQogICAgPAogICAgYnogc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTIKICAgIGZyYW1lX2RpZyAwCiAgICBmcmFtZV9kaWcgMQogICAgYm94X3Jlc2l6ZQoKc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTQKICAgIC8vIHdyaXRlMTYobWV0YSwgZW50cnlBdCArIDIsIG5leHQpOwogICAgc3dhcAogICAgaW50Y18yIC8vIDIKICAgICsKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjk1CiAgICAvLyByZXR1cm4gb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNiwgMik7CiAgICBkaWcgMwogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExNgogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgYXQsIHUxNih2YWx1ZSkpOwogICAgZnJhbWVfZGlnIC02CiAgICBjb3ZlciAyCiAgICBib3hfcmVwbGFjZQogICAgYiBzcGxpY2VfYWZ0ZXJfaWZfZWxzZUAxMwoKc3BsaWNlX2lmX2JvZHlANToKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4NwogICAgLy8gYXNzZXJ0KHBhZ2UgPD0gcGFnZXMsICJFUlI6T09CIik7CiAgICBmcmFtZV9kaWcgLTUKICAgIHVuY292ZXIgMwogICAgZHVwCiAgICBjb3ZlciAyCiAgICA8PQogICAgYXNzZXJ0IC8vIEVSUjpPT0IKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4OAogICAgLy8gY29uc3QgaWQ6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX05FWFQsIDIpOwogICAgcHVzaGludCAxNQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTg5CiAgICAvLyBhc3NlcnQoaWQgPCA2NTUzNSwgIkVSUjpQQUdFSUQiKTsKICAgIGR1cAogICAgcHVzaGludCA2NTUzNQogICAgPAogICAgYXNzZXJ0IC8vIEVSUjpQQUdFSUQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE5MAogICAgLy8gbGVuZ3RoICs9IDQ7CiAgICB1bmNvdmVyIDIKICAgIHB1c2hpbnQgNAogICAgKwogICAgZHVwCiAgICBjb3ZlciA1CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTEKICAgIC8vIG9wLkJveC5yZXNpemUobWV0YSwgbGVuZ3RoKTsKICAgIGZyYW1lX2RpZyAtNgogICAgc3dhcAogICAgYm94X3Jlc2l6ZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTUKICAgIC8vIHJldHVybiBvcC5leHRyYWN0KG9wLml0b2IodmFsdWUpLCA2LCAyKTsKICAgIGR1cAogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE5MgogICAgLy8gb3AuQm94LnNwbGljZShtZXRhLCBlbnRyeUF0LCAwLCB1MTYoaWQpLmNvbmNhdChCeXRlcy5mcm9tSGV4KCIwMDAwIikpKTsKICAgIHB1c2hieXRlcyAweDAwMDAKICAgIGNvbmNhdAogICAgZnJhbWVfZGlnIC02CiAgICBkaWcgNQogICAgaW50Y18wIC8vIDAKICAgIHVuY292ZXIgMwogICAgYm94X3NwbGljZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTkzCiAgICAvLyB3cml0ZTE2KG1ldGEsIE9GRl9ORVhULCBpZCArIDEpOwogICAgZHVwCiAgICBpbnRjXzEgLy8gMQogICAgKwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTUKICAgIC8vIHJldHVybiBvcC5leHRyYWN0KG9wLml0b2IodmFsdWUpLCA2LCAyKTsKICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTYKICAgIC8vIG9wLkJveC5yZXBsYWNlKG1ldGEsIGF0LCB1MTYodmFsdWUpKTsKICAgIGZyYW1lX2RpZyAtNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTkzCiAgICAvLyB3cml0ZTE2KG1ldGEsIE9GRl9ORVhULCBpZCArIDEpOwogICAgcHVzaGludCAxNQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTE2CiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCBhdCwgdTE2KHZhbHVlKSk7CiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMDQKICAgIC8vIHJldHVybiBzdGVtLmNvbmNhdChCeXRlcygiWyIpKS5jb25jYXQoZGVjaW1hbChpZCkpLmNvbmNhdChCeXRlcygiXSIpKTsKICAgIGZyYW1lX2RpZyAtNwogICAgYnl0ZWMgMTAgLy8gIlsiCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18zIC8vICJdIgogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTQKICAgIC8vIGFzc2VydChvcC5Cb3guY3JlYXRlKHBhZ2VOYW1lKHN0ZW0sIGlkKSwgMCksICJFUlI6RVhJU1RTIik7CiAgICBpbnRjXzAgLy8gMAogICAgYm94X2NyZWF0ZQogICAgYXNzZXJ0IC8vIEVSUjpFWElTVFMKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE5NQogICAgLy8gcGFnZXMgKz0gMTsKICAgIGludGNfMSAvLyAxCiAgICArCiAgICBzd2FwCiAgICBiIHNwbGljZV9hZnRlcl9pZl9lbHNlQDYKCnNwbGljZV9ib29sX2ZhbHNlQDM6CiAgICBpbnRjXzAgLy8gMAogICAgYiBzcGxpY2VfYm9vbF9tZXJnZUA0CgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLnNldENvbnRyYWN0TmFtZVtyb3V0aW5nXSgpIC0+IHZvaWQ6CnNldENvbnRyYWN0TmFtZToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjExMAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfY29udHJhY3RfbmFtZSIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMTMKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjExMi0xMTUKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMTYKICAgIC8vIGFzc2VydChuYW1lICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIG11c3Qgbm90IGJlIGVtcHR5Iik7CiAgICBkdXAKICAgIGJ5dGVjXzAgLy8gIiIKICAgICE9CiAgICBhc3NlcnQgLy8gY29udHJhY3RfbmFtZSBtdXN0IG5vdCBiZSBlbXB0eQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NjEtNjQKICAgIC8vIGNvbnRyYWN0X25hbWUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF9uYW1lIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygiIiksCiAgICAvLyB9KTsKICAgIGJ5dGVjXzEgLy8gImNvbnRyYWN0X25hbWUiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMTcKICAgIC8vIHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSA9IG5hbWU7CiAgICBzd2FwCiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTEwCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9jb250cmFjdF9uYW1lIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zZXRDb250cmFjdFR5cGVbcm91dGluZ10oKSAtPiB2b2lkOgpzZXRDb250cmFjdFR5cGU6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMjEKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X2NvbnRyYWN0X3R5cGUiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgZHVwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMjQKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjEyMy0xMjYKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMjgKICAgIC8vIGNvbnRyYWN0X3R5cGUgPT09IEJ5dGVzKCJvYmplY3QiKSB8fAogICAgYnl0ZWMgMTYgLy8gIm9iamVjdCIKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMjgtMTI5CiAgICAvLyBjb250cmFjdF90eXBlID09PSBCeXRlcygib2JqZWN0IikgfHwKICAgIC8vICAgY29udHJhY3RfdHlwZSA9PT0gQnl0ZXMoInNjaGVtYS1vYmplY3QiKSB8fAogICAgYm56IHNldENvbnRyYWN0VHlwZV9ib29sX3RydWVANAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTI5CiAgICAvLyBjb250cmFjdF90eXBlID09PSBCeXRlcygic2NoZW1hLW9iamVjdCIpIHx8CiAgICBkdXAKICAgIGJ5dGVjIDE4IC8vICJzY2hlbWEtb2JqZWN0IgogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjEyOC0xMjkKICAgIC8vIGNvbnRyYWN0X3R5cGUgPT09IEJ5dGVzKCJvYmplY3QiKSB8fAogICAgLy8gICBjb250cmFjdF90eXBlID09PSBCeXRlcygic2NoZW1hLW9iamVjdCIpIHx8CiAgICBibnogc2V0Q29udHJhY3RUeXBlX2Jvb2xfdHJ1ZUA0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMzAKICAgIC8vIGNvbnRyYWN0X3R5cGUgPT09IEJ5dGVzKCJzY2hlbWEiKSwKICAgIGR1cAogICAgYnl0ZWMgMTEgLy8gInNjaGVtYSIKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMjgtMTMwCiAgICAvLyBjb250cmFjdF90eXBlID09PSBCeXRlcygib2JqZWN0IikgfHwKICAgIC8vICAgY29udHJhY3RfdHlwZSA9PT0gQnl0ZXMoInNjaGVtYS1vYmplY3QiKSB8fAogICAgLy8gICBjb250cmFjdF90eXBlID09PSBCeXRlcygic2NoZW1hIiksCiAgICBieiBzZXRDb250cmFjdFR5cGVfYm9vbF9mYWxzZUA1CgpzZXRDb250cmFjdFR5cGVfYm9vbF90cnVlQDQ6CiAgICBpbnRjXzEgLy8gMQoKc2V0Q29udHJhY3RUeXBlX2Jvb2xfbWVyZ2VANjoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjEyNy0xMzIKICAgIC8vIGFzc2VydCgKICAgIC8vICAgY29udHJhY3RfdHlwZSA9PT0gQnl0ZXMoIm9iamVjdCIpIHx8CiAgICAvLyAgICAgY29udHJhY3RfdHlwZSA9PT0gQnl0ZXMoInNjaGVtYS1vYmplY3QiKSB8fAogICAgLy8gICAgIGNvbnRyYWN0X3R5cGUgPT09IEJ5dGVzKCJzY2hlbWEiKSwKICAgIC8vICAgImNvbnRyYWN0X3R5cGUgbXVzdCBiZSAnb2JqZWN0JywgJ3NjaGVtYS1vYmplY3QnIG9yICdzY2hlbWEnIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gY29udHJhY3RfdHlwZSBtdXN0IGJlICdvYmplY3QnLCAnc2NoZW1hLW9iamVjdCcgb3IgJ3NjaGVtYScKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjcwLTczCiAgICAvLyBjb250cmFjdF90eXBlID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfdHlwZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIm9iamVjdCIpLAogICAgLy8gfSk7CiAgICBieXRlYyA1IC8vICJjb250cmFjdF90eXBlIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTMzCiAgICAvLyB0aGlzLmNvbnRyYWN0X3R5cGUudmFsdWUgPSBjb250cmFjdF90eXBlOwogICAgc3dhcAogICAgYXBwX2dsb2JhbF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjEyMQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfY29udHJhY3RfdHlwZSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCnNldENvbnRyYWN0VHlwZV9ib29sX2ZhbHNlQDU6CiAgICBpbnRjXzAgLy8gMAogICAgYiBzZXRDb250cmFjdFR5cGVfYm9vbF9tZXJnZUA2CgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLnNldFNjaGVtYUFwcElkW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0U2NoZW1hQXBwSWQ6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNDAKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X3NjaGVtYV9hcHBfaWQiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNDMKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE0Mi0xNDUKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4MC04MwogICAgLy8gc2NoZW1hX2FwcF9pZCA9IEdsb2JhbFN0YXRlPHVpbnQ2ND4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfYXBwX2lkIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiAwLAogICAgLy8gfSk7CiAgICBieXRlYyA3IC8vICJzY2hlbWFfYXBwX2lkIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTQ2CiAgICAvLyB0aGlzLnNjaGVtYV9hcHBfaWQudmFsdWUgPSBhcHBfaWQ7CiAgICBzd2FwCiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTQwCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9zY2hlbWFfYXBwX2lkIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zZXRTY2hlbWFIYXNoW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0U2NoZW1hSGFzaDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE1MAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfc2NoZW1hX2hhc2giIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgZHVwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNTMKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE1Mi0xNTUKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNTcKICAgIC8vIGhhc2gubGVuZ3RoID09PSAwIHx8IGhhc2gubGVuZ3RoID09PSAzMiwKICAgIGxlbgogICAgZHVwCiAgICBjb3ZlciAyCiAgICBieiBzZXRTY2hlbWFIYXNoX2Jvb2xfdHJ1ZUAzCiAgICBkaWcgMQogICAgcHVzaGludCAzMgogICAgPT0KICAgIGJ6IHNldFNjaGVtYUhhc2hfYm9vbF9mYWxzZUA0CgpzZXRTY2hlbWFIYXNoX2Jvb2xfdHJ1ZUAzOgogICAgaW50Y18xIC8vIDEKCnNldFNjaGVtYUhhc2hfYm9vbF9tZXJnZUA1OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTU2LTE1OQogICAgLy8gYXNzZXJ0KAogICAgLy8gICBoYXNoLmxlbmd0aCA9PT0gMCB8fCBoYXNoLmxlbmd0aCA9PT0gMzIsCiAgICAvLyAgICJzY2hlbWFfaGFzaCBtdXN0IGJlIDMyIGJ5dGVzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gc2NoZW1hX2hhc2ggbXVzdCBiZSAzMiBieXRlcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6ODYtODkKICAgIC8vIHNjaGVtYV9oYXNoID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAic2NoZW1hX2hhc2giLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWMgOCAvLyAic2NoZW1hX2hhc2giCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNjAKICAgIC8vIHRoaXMuc2NoZW1hX2hhc2gudmFsdWUgPSBoYXNoOwogICAgc3dhcAogICAgYXBwX2dsb2JhbF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE1MAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfc2NoZW1hX2hhc2giIH0pCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgpzZXRTY2hlbWFIYXNoX2Jvb2xfZmFsc2VANDoKICAgIGludGNfMCAvLyAwCiAgICBiIHNldFNjaGVtYUhhc2hfYm9vbF9tZXJnZUA1CgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmdldFNjaGVtYUhhc2hbcm91dGluZ10oKSAtPiB2b2lkOgpnZXRTY2hlbWFIYXNoOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTY2CiAgICAvLyByZXR1cm4gdGhpcy5zY2hlbWFfaGFzaC52YWx1ZTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4Ni04OQogICAgLy8gc2NoZW1hX2hhc2ggPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfaGFzaCIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlYyA4IC8vICJzY2hlbWFfaGFzaCIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE2NgogICAgLy8gcmV0dXJuIHRoaXMuc2NoZW1hX2hhc2gudmFsdWU7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTY0CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImdldF9zY2hlbWFfaGFzaCIsIHJlYWRvbmx5OiB0cnVlIH0pCiAgICBkdXAKICAgIGxlbgogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgYnl0ZWNfMiAvLyAweDE1MWY3Yzc1CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zZXRTY2hlbWFbcm91dGluZ10oKSAtPiB2b2lkOgpzZXRTY2hlbWE6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNzAKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X3NjaGVtYSIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgbGVuCiAgICBwdXNoaW50IDMyCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnN0YXRpY19hcnJheTxhcmM0LnVpbnQ4LCAzMj4KICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDIKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNzIKICAgIC8vIHRoaXMub25seU5hbWVkQ3JlYXRvcigpOwogICAgY2FsbHN1YiBvbmx5TmFtZWRDcmVhdG9yCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNzMKICAgIC8vIHRoaXMuYXNzZXJ0Q2FuU3RvcmVTY2hlbWEoKTsKICAgIGNhbGxzdWIgYXNzZXJ0Q2FuU3RvcmVTY2hlbWEKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3NAogICAgLy8gYXNzZXJ0KGRvY3VtZW50Lmxlbmd0aCA+IDAsICJzY2hlbWEgZG9jdW1lbnQgbXVzdCBub3QgYmUgZW1wdHkiKTsKICAgIGR1cAogICAgbGVuCiAgICBkdXAKICAgIGFzc2VydCAvLyBzY2hlbWEgZG9jdW1lbnQgbXVzdCBub3QgYmUgZW1wdHkKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3NQogICAgLy8gYXNzZXJ0KGRvY3VtZW50Lmxlbmd0aCA8PSAxODAwLCAic2NoZW1hIGNodW5rIGlzIHRvbyBsYXJnZSIpOwogICAgcHVzaGludCAxODAwCiAgICA8PQogICAgYXNzZXJ0IC8vIHNjaGVtYSBjaHVuayBpcyB0b28gbGFyZ2UKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjk1CiAgICAvLyBkZWZpbml0aW9ucyA9IEJveE1hcDxieXRlcywgYnl0ZXM+KHsga2V5UHJlZml4OiAiZF8iIH0pOwogICAgYnl0ZWMgMTIgLy8gImRfIgogICAgdW5jb3ZlciAyCiAgICBjb25jYXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3NgogICAgLy8gYXNzZXJ0KCF0aGlzLmRlZmluaXRpb25zKGhhc2gpLmV4aXN0cywgInNjaGVtYSBkb2N1bWVudCBhbHJlYWR5IGV4aXN0cyIpOwogICAgZHVwCiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgICEKICAgIGFzc2VydCAvLyBzY2hlbWEgZG9jdW1lbnQgYWxyZWFkeSBleGlzdHMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3NwogICAgLy8gdGhpcy5kZWZpbml0aW9ucyhoYXNoKS52YWx1ZSA9IGRvY3VtZW50OwogICAgZHVwCiAgICBib3hfZGVsCiAgICBwb3AKICAgIHN3YXAKICAgIGJveF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3MAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfc2NoZW1hIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5hcHBlbmRTY2hlbWFbcm91dGluZ10oKSAtPiB2b2lkOgphcHBlbmRTY2hlbWE6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODEKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAiYXBwZW5kX3NjaGVtYSIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgbGVuCiAgICBwdXNoaW50IDMyCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnN0YXRpY19hcnJheTxhcmM0LnVpbnQ4LCAzMj4KICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDIKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODMKICAgIC8vIHRoaXMub25seU5hbWVkQ3JlYXRvcigpOwogICAgY2FsbHN1YiBvbmx5TmFtZWRDcmVhdG9yCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODQKICAgIC8vIHRoaXMuYXNzZXJ0Q2FuU3RvcmVTY2hlbWEoKTsKICAgIGNhbGxzdWIgYXNzZXJ0Q2FuU3RvcmVTY2hlbWEKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjk1CiAgICAvLyBkZWZpbml0aW9ucyA9IEJveE1hcDxieXRlcywgYnl0ZXM+KHsga2V5UHJlZml4OiAiZF8iIH0pOwogICAgYnl0ZWMgMTIgLy8gImRfIgogICAgdW5jb3ZlciAyCiAgICBjb25jYXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE4NQogICAgLy8gYXNzZXJ0KHRoaXMuZGVmaW5pdGlvbnMoaGFzaCkuZXhpc3RzLCAic2NoZW1hIGRvY3VtZW50IGRvZXMgbm90IGV4aXN0Iik7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIGFzc2VydCAvLyBzY2hlbWEgZG9jdW1lbnQgZG9lcyBub3QgZXhpc3QKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE4NgogICAgLy8gYXNzZXJ0KGNodW5rLmxlbmd0aCA+IDAsICJzY2hlbWEgY2h1bmsgbXVzdCBub3QgYmUgZW1wdHkiKTsKICAgIGRpZyAyCiAgICBsZW4KICAgIGR1cAogICAgYXNzZXJ0IC8vIHNjaGVtYSBjaHVuayBtdXN0IG5vdCBiZSBlbXB0eQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTg3CiAgICAvLyBhc3NlcnQoY2h1bmsubGVuZ3RoIDw9IDE4MDAsICJzY2hlbWEgY2h1bmsgaXMgdG9vIGxhcmdlIik7CiAgICBkdXAKICAgIHB1c2hpbnQgMTgwMAogICAgPD0KICAgIGFzc2VydCAvLyBzY2hlbWEgY2h1bmsgaXMgdG9vIGxhcmdlCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODgKICAgIC8vIGNvbnN0IGN1cnJlbnQgPSB0aGlzLmRlZmluaXRpb25zKGhhc2gpLnZhbHVlOwogICAgZGlnIDIKICAgIGJveF9nZXQKICAgIHBvcAogICAgc3dhcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTkwCiAgICAvLyBjdXJyZW50Lmxlbmd0aCArIGNodW5rLmxlbmd0aCA8PSAzMjc2OCwKICAgIHVuY292ZXIgMgogICAgKwogICAgcHVzaGludCAzMjc2OAogICAgPD0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE4OS0xOTIKICAgIC8vIGFzc2VydCgKICAgIC8vICAgY3VycmVudC5sZW5ndGggKyBjaHVuay5sZW5ndGggPD0gMzI3NjgsCiAgICAvLyAgICJzY2hlbWEgZG9jdW1lbnQgaXMgdG9vIGxhcmdlIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gc2NoZW1hIGRvY3VtZW50IGlzIHRvbyBsYXJnZQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTkzCiAgICAvLyB0aGlzLmRlZmluaXRpb25zKGhhc2gpLnZhbHVlID0gb3AuY29uY2F0KGN1cnJlbnQsIGNodW5rKTsKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICBkaWcgMQogICAgYm94X2RlbAogICAgcG9wCiAgICBib3hfcHV0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODEKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAiYXBwZW5kX3NjaGVtYSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUucmVtb3ZlU2NoZW1hW3JvdXRpbmddKCkgLT4gdm9pZDoKcmVtb3ZlU2NoZW1hOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTk3CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInJlbW92ZV9zY2hlbWEiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGxlbgogICAgcHVzaGludCAzMgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5zdGF0aWNfYXJyYXk8YXJjNC51aW50OCwgMzI+CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxOTkKICAgIC8vIHRoaXMub25seU5hbWVkQ3JlYXRvcigpOwogICAgY2FsbHN1YiBvbmx5TmFtZWRDcmVhdG9yCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo5NQogICAgLy8gZGVmaW5pdGlvbnMgPSBCb3hNYXA8Ynl0ZXMsIGJ5dGVzPih7IGtleVByZWZpeDogImRfIiB9KTsKICAgIGJ5dGVjIDEyIC8vICJkXyIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgZHVwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMDAKICAgIC8vIGlmICh0aGlzLmRlZmluaXRpb25zKGhhc2gpLmV4aXN0cykgdGhpcy5kZWZpbml0aW9ucyhoYXNoKS5kZWxldGUoKTsKICAgIGJveF9sZW4KICAgIGJ1cnkgMQogICAgYnogcmVtb3ZlU2NoZW1hX2FmdGVyX2lmX2Vsc2VAMwogICAgZHVwCiAgICBib3hfZGVsCiAgICBwb3AKCnJlbW92ZVNjaGVtYV9hZnRlcl9pZl9lbHNlQDM6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxOTcKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAicmVtb3ZlX3NjaGVtYSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc2V0Rm9yZWlnblJlYWRzW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0Rm9yZWlnblJlYWRzOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjA0CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9mb3JlaWduX3JlYWRzIiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBsZW4KICAgIGludGNfMSAvLyAxCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmJvb2wKICAgIGludGNfMCAvLyAwCiAgICBnZXRiaXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIwNwogICAgLy8gVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjA2LTIwOQogICAgLy8gYXNzZXJ0KAogICAgLy8gICBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICJvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIxMAogICAgLy8gb3AuQXBwUGFyYW1zU2V0LmFwcEZvcmVpZ25Cb3hSZWFkcyhlbmFibGVkKTsKICAgIGFwcF9wYXJhbXNfc2V0IEFwcEZvcmVpZ25Cb3hSZWFkcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjA0CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9mb3JlaWduX3JlYWRzIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zZXRWZXJzaW9uW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0VmVyc2lvbjoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIxNAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfdmVyc2lvbiIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjE2CiAgICAvLyB0aGlzLm9ubHlOYW1lZENyZWF0b3IoKTsKICAgIGNhbGxzdWIgb25seU5hbWVkQ3JlYXRvcgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjE3CiAgICAvLyBhc3NlcnQoQnl0ZXModGFnKS5sZW5ndGggPiAwLCAidmVyc2lvbiB0YWcgbXVzdCBub3QgYmUgZW1wdHkiKTsKICAgIGRpZyAxCiAgICBsZW4KICAgIGR1cAogICAgYXNzZXJ0IC8vIHZlcnNpb24gdGFnIG11c3Qgbm90IGJlIGVtcHR5CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMTgKICAgIC8vIGFzc2VydChCeXRlcyh0YWcpLmxlbmd0aCA8PSA2MiwgInZlcnNpb24gdGFnIGlzIHRvbyBsb25nIik7CiAgICBwdXNoaW50IDYyCiAgICA8PQogICAgYXNzZXJ0IC8vIHZlcnNpb24gdGFnIGlzIHRvbyBsb25nCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMTkKICAgIC8vIGFzc2VydChoYXNoLmxlbmd0aCA9PT0gMzIsICJ2ZXJzaW9uIGhhc2ggbXVzdCBiZSAzMiBieXRlcyIpOwogICAgZHVwCiAgICBsZW4KICAgIHB1c2hpbnQgMzIKICAgID09CiAgICBhc3NlcnQgLy8gdmVyc2lvbiBoYXNoIG11c3QgYmUgMzIgYnl0ZXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjkyCiAgICAvLyB2ZXJzaW9ucyA9IEJveE1hcDxzdHJpbmcsIGJ5dGVzPih7IGtleVByZWZpeDogInZfIiB9KTsKICAgIGJ5dGVjIDEzIC8vICJ2XyIKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMjAKICAgIC8vIGFzc2VydCghdGhpcy52ZXJzaW9ucyh0YWcpLmV4aXN0cywgInZlcnNpb24gdGFnIGFscmVhZHkgZXhpc3RzIik7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIGJ1cnkgMQogICAgIQogICAgYXNzZXJ0IC8vIHZlcnNpb24gdGFnIGFscmVhZHkgZXhpc3RzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMjEKICAgIC8vIHRoaXMudmVyc2lvbnModGFnKS52YWx1ZSA9IGhhc2g7CiAgICBkdXAKICAgIGJveF9kZWwKICAgIHBvcAogICAgc3dhcAogICAgYm94X3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjE0CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF92ZXJzaW9uIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRWZXJzaW9uW3JvdXRpbmddKCkgLT4gdm9pZDoKZ2V0VmVyc2lvbjoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIyNQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJnZXRfdmVyc2lvbiIsIHJlYWRvbmx5OiB0cnVlIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6OTIKICAgIC8vIHZlcnNpb25zID0gQm94TWFwPHN0cmluZywgYnl0ZXM+KHsga2V5UHJlZml4OiAidl8iIH0pOwogICAgYnl0ZWMgMTMgLy8gInZfIgogICAgc3dhcAogICAgY29uY2F0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMjcKICAgIC8vIGFzc2VydCh0aGlzLnZlcnNpb25zKHRhZykuZXhpc3RzLCAidmVyc2lvbiB0YWcgZG9lcyBub3QgZXhpc3QiKTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICBhc3NlcnQgLy8gdmVyc2lvbiB0YWcgZG9lcyBub3QgZXhpc3QKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIyOAogICAgLy8gcmV0dXJuIHRoaXMudmVyc2lvbnModGFnKS52YWx1ZTsKICAgIGJveF9nZXQKICAgIHBvcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjI1CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImdldF92ZXJzaW9uIiwgcmVhZG9ubHk6IHRydWUgfSkKICAgIGR1cAogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgc3dhcAogICAgY29uY2F0CiAgICBieXRlY18yIC8vIDB4MTUxZjdjNzUKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLnJlbW92ZVZlcnNpb25bcm91dGluZ10oKSAtPiB2b2lkOgpyZW1vdmVWZXJzaW9uOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjMyCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInJlbW92ZV92ZXJzaW9uIiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIzNAogICAgLy8gdGhpcy5vbmx5TmFtZWRDcmVhdG9yKCk7CiAgICBjYWxsc3ViIG9ubHlOYW1lZENyZWF0b3IKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjkyCiAgICAvLyB2ZXJzaW9ucyA9IEJveE1hcDxzdHJpbmcsIGJ5dGVzPih7IGtleVByZWZpeDogInZfIiB9KTsKICAgIGJ5dGVjIDEzIC8vICJ2XyIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgZHVwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMzUKICAgIC8vIGlmICh0aGlzLnZlcnNpb25zKHRhZykuZXhpc3RzKSB0aGlzLnZlcnNpb25zKHRhZykuZGVsZXRlKCk7CiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIGJ6IHJlbW92ZVZlcnNpb25fYWZ0ZXJfaWZfZWxzZUAzCiAgICBkdXAKICAgIGJveF9kZWwKICAgIHBvcAoKcmVtb3ZlVmVyc2lvbl9hZnRlcl9pZl9lbHNlQDM6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMzIKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAicmVtb3ZlX3ZlcnNpb24iIH0pCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmdldENvbnRyYWN0TmFtZVtyb3V0aW5nXSgpIC0+IHZvaWQ6CmdldENvbnRyYWN0TmFtZToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI0MQogICAgLy8gcmV0dXJuIHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI0MQogICAgLy8gcmV0dXJuIHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZTsKICAgIGFwcF9nbG9iYWxfZ2V0X2V4CiAgICBhc3NlcnQgLy8gY2hlY2sgR2xvYmFsU3RhdGUgZXhpc3RzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMzkKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAiZ2V0X2NvbnRyYWN0X25hbWUiLCByZWFkb25seTogdHJ1ZSB9KQogICAgZHVwCiAgICBsZW4KICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjXzIgLy8gMHgxNTFmN2M3NQogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuZ2V0Q29udHJhY3RUeXBlW3JvdXRpbmddKCkgLT4gdm9pZDoKZ2V0Q29udHJhY3RUeXBlOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjQ3CiAgICAvLyByZXR1cm4gdGhpcy5jb250cmFjdF90eXBlLnZhbHVlOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjcwLTczCiAgICAvLyBjb250cmFjdF90eXBlID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfdHlwZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIm9iamVjdCIpLAogICAgLy8gfSk7CiAgICBieXRlYyA1IC8vICJjb250cmFjdF90eXBlIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjQ3CiAgICAvLyByZXR1cm4gdGhpcy5jb250cmFjdF90eXBlLnZhbHVlOwogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI0NQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJnZXRfY29udHJhY3RfdHlwZSIsIHJlYWRvbmx5OiB0cnVlIH0pCiAgICBkdXAKICAgIGxlbgogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgYnl0ZWNfMiAvLyAweDE1MWY3Yzc1CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRTY2hlbWFBcHBJZFtyb3V0aW5nXSgpIC0+IHZvaWQ6CmdldFNjaGVtYUFwcElkOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjUzCiAgICAvLyByZXR1cm4gdGhpcy5zY2hlbWFfYXBwX2lkLnZhbHVlOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjgwLTgzCiAgICAvLyBzY2hlbWFfYXBwX2lkID0gR2xvYmFsU3RhdGU8dWludDY0Pih7CiAgICAvLyAgIGtleTogInNjaGVtYV9hcHBfaWQiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IDAsCiAgICAvLyB9KTsKICAgIGJ5dGVjIDcgLy8gInNjaGVtYV9hcHBfaWQiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNTMKICAgIC8vIHJldHVybiB0aGlzLnNjaGVtYV9hcHBfaWQudmFsdWU7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjUxCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImdldF9zY2hlbWFfYXBwX2lkIiwgcmVhZG9ubHk6IHRydWUgfSkKICAgIGl0b2IKICAgIGJ5dGVjXzIgLy8gMHgxNTFmN2M3NQogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc2V0W3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjkwCiAgICAvLyBAYWJpbWV0aG9kKCkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjkzCiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyOTItMjk1CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjk2CiAgICAvLyB0aGlzLmFzc2VydENhblN0b3JlRGF0YSgpOwogICAgY2FsbHN1YiBhc3NlcnRDYW5TdG9yZURhdGEKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI5NwogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlY18xIC8vICJjb250cmFjdF9uYW1lIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjk3CiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgYnl0ZWNfMCAvLyAiIgogICAgIT0KICAgIGFzc2VydCAvLyBjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo1MQogICAgLy8gcHVibGljID0gQm94TWFwPHN0cmluZywgc3RyaW5nPih7IGtleVByZWZpeDogIm9fIiB9KTsKICAgIGJ5dGVjIDQgLy8gIm9fIgogICAgZGlnIDIKICAgIGNvbmNhdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjk4CiAgICAvLyB0aGlzLnB1YmxpYyhwYXRoKS52YWx1ZSA9IHZhbHVlOwogICAgZHVwCiAgICBib3hfZGVsCiAgICBwb3AKICAgIGRpZyAxCiAgICBib3hfcHV0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMDIKICAgIC8vIGxlbmd0aDogd3JpdHRlbi5sZW5ndGgsCiAgICBkdXAKICAgIGxlbgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzAzCiAgICAvLyBkaWdlc3Q6IG9wLnNoYTI1Nih3cml0dGVuKSwKICAgIHN3YXAKICAgIHNoYTI1NgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzAwLTMwNAogICAgLy8gZW1pdDxXcml0dGVuPih7CiAgICAvLyAgIHBhdGgsCiAgICAvLyAgIGxlbmd0aDogd3JpdHRlbi5sZW5ndGgsCiAgICAvLyAgIGRpZ2VzdDogb3Auc2hhMjU2KHdyaXR0ZW4pLAogICAgLy8gfSk7CiAgICBkaWcgMgogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgdW5jb3ZlciAzCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgaXRvYgogICAgYnl0ZWMgMTQgLy8gMHgwMDJhCiAgICBzd2FwCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjIDE1IC8vIG1ldGhvZCAiV3JpdHRlbihzdHJpbmcsdWludDY0LGJ5dGVbMzJdKSIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyOTAKICAgIC8vIEBhYmltZXRob2QoKQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRbcm91dGluZ10oKSAtPiB2b2lkOgpnZXQ6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMDgKICAgIC8vIEBhYmltZXRob2QoeyByZWFkb25seTogdHJ1ZSB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUxCiAgICAvLyBwdWJsaWMgPSBCb3hNYXA8c3RyaW5nLCBzdHJpbmc+KHsga2V5UHJlZml4OiAib18iIH0pOwogICAgYnl0ZWMgNCAvLyAib18iCiAgICBzd2FwCiAgICBjb25jYXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMxMAogICAgLy8gYXNzZXJ0KHRoaXMucHVibGljKHBhdGgpLmV4aXN0cywgInRoZSBib3ggZG9lcyBub3QgZXhpc3QiKTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICBhc3NlcnQgLy8gdGhlIGJveCBkb2VzIG5vdCBleGlzdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzExCiAgICAvLyByZXR1cm4gdGhpcy5wdWJsaWMocGF0aCkudmFsdWU7CiAgICBib3hfZ2V0CiAgICBwb3AKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMwOAogICAgLy8gQGFiaW1ldGhvZCh7IHJlYWRvbmx5OiB0cnVlIH0pCiAgICBkdXAKICAgIGxlbgogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgYnl0ZWNfMiAvLyAweDE1MWY3Yzc1CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5yZW1vdmVbcm91dGluZ10oKSAtPiB2b2lkOgpyZW1vdmU6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMTUKICAgIC8vIEBhYmltZXRob2QoKQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIGR1cAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzE4CiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMTctMzIwCiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzIxCiAgICAvLyB0aGlzLmFzc2VydENhblN0b3JlRGF0YSgpOwogICAgY2FsbHN1YiBhc3NlcnRDYW5TdG9yZURhdGEKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMyMgogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlY18xIC8vICJjb250cmFjdF9uYW1lIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzIyCiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgYnl0ZWNfMCAvLyAiIgogICAgIT0KICAgIGFzc2VydCAvLyBjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo1MQogICAgLy8gcHVibGljID0gQm94TWFwPHN0cmluZywgc3RyaW5nPih7IGtleVByZWZpeDogIm9fIiB9KTsKICAgIGJ5dGVjIDQgLy8gIm9fIgogICAgc3dhcAogICAgY29uY2F0CiAgICBkdXAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMyMwogICAgLy8gaWYgKHRoaXMucHVibGljKHBhdGgpLmV4aXN0cykgewogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICBieiByZW1vdmVfYWZ0ZXJfaWZfZWxzZUAzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMjQKICAgIC8vIHRoaXMucHVibGljKHBhdGgpLmRlbGV0ZSgpOwogICAgZHVwCiAgICBib3hfZGVsCiAgICBwb3AKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMyNQogICAgLy8gZW1pdDxSZW1vdmVkPih7IHBhdGggfSk7CiAgICBkaWcgMQogICAgZHVwCiAgICBsZW4KICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICBzd2FwCiAgICBjb25jYXQKICAgIHB1c2hieXRlcyAweDRjYzg1ODk2MDAwMgogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKCnJlbW92ZV9hZnRlcl9pZl9lbHNlQDM6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMTUKICAgIC8vIEBhYmltZXRob2QoKQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zZXRCeXRlc1tyb3V0aW5nXSgpIC0+IHZvaWQ6CnNldEJ5dGVzOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzMzCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9ieXRlcyIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzM2CiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMzUtMzM4CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzM5CiAgICAvLyB0aGlzLmFzc2VydENhblN0b3JlRGF0YSgpOwogICAgY2FsbHN1YiBhc3NlcnRDYW5TdG9yZURhdGEKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM0MAogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlY18xIC8vICJjb250cmFjdF9uYW1lIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzQwCiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgYnl0ZWNfMCAvLyAiIgogICAgIT0KICAgIGFzc2VydCAvLyBjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo1OAogICAgLy8gYmluID0gQm94TWFwPHN0cmluZywgYnl0ZXM+KHsga2V5UHJlZml4OiAib18iIH0pOwogICAgYnl0ZWMgNCAvLyAib18iCiAgICBkaWcgMgogICAgY29uY2F0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNDEKICAgIC8vIHRoaXMuYmluKHBhdGgpLnZhbHVlID0gdmFsdWU7CiAgICBkdXAKICAgIGJveF9kZWwKICAgIHBvcAogICAgZGlnIDEKICAgIGJveF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM0MgogICAgLy8gZW1pdDxXcml0dGVuPih7IHBhdGgsIGxlbmd0aDogdmFsdWUubGVuZ3RoLCBkaWdlc3Q6IG9wLnNoYTI1Nih2YWx1ZSkgfSk7CiAgICBkdXAKICAgIGxlbgogICAgc3dhcAogICAgc2hhMjU2CiAgICBkaWcgMgogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgdW5jb3ZlciAzCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgaXRvYgogICAgYnl0ZWMgMTQgLy8gMHgwMDJhCiAgICBzd2FwCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjIDE1IC8vIG1ldGhvZCAiV3JpdHRlbihzdHJpbmcsdWludDY0LGJ5dGVbMzJdKSIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMzMKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X2J5dGVzIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRCeXRlc1tyb3V0aW5nXSgpIC0+IHZvaWQ6CmdldEJ5dGVzOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzQ2CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImdldF9ieXRlcyIsIHJlYWRvbmx5OiB0cnVlIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTgKICAgIC8vIGJpbiA9IEJveE1hcDxzdHJpbmcsIGJ5dGVzPih7IGtleVByZWZpeDogIm9fIiB9KTsKICAgIGJ5dGVjIDQgLy8gIm9fIgogICAgc3dhcAogICAgY29uY2F0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNDgKICAgIC8vIGFzc2VydCh0aGlzLmJpbihwYXRoKS5leGlzdHMsICJ0aGUgYm94IGRvZXMgbm90IGV4aXN0Iik7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIGJ1cnkgMQogICAgYXNzZXJ0IC8vIHRoZSBib3ggZG9lcyBub3QgZXhpc3QKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM0OQogICAgLy8gcmV0dXJuIHRoaXMuYmluKHBhdGgpLnZhbHVlOwogICAgYm94X2dldAogICAgcG9wCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNDYKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAiZ2V0X2J5dGVzIiwgcmVhZG9ubHk6IHRydWUgfSkKICAgIGR1cAogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgc3dhcAogICAgY29uY2F0CiAgICBieXRlY18yIC8vIDB4MTUxZjdjNzUKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmNvbmNhdFtyb3V0aW5nXSgpIC0+IHZvaWQ6CmNvbmNhdDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM1MwogICAgLy8gQGFiaW1ldGhvZCgpCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM1NgogICAgLy8gVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzU1LTM1OAogICAgLy8gYXNzZXJ0KAogICAgLy8gICBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICJvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM1OQogICAgLy8gdGhpcy5hc3NlcnRDYW5TdG9yZURhdGEoKTsKICAgIGNhbGxzdWIgYXNzZXJ0Q2FuU3RvcmVEYXRhCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNjAKICAgIC8vIGFzc2VydCh0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgIT09IEJ5dGVzKCIiKSwgImNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQiKTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM2MAogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIGJ5dGVjXzAgLy8gIiIKICAgICE9CiAgICBhc3NlcnQgLy8gY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTEKICAgIC8vIHB1YmxpYyA9IEJveE1hcDxzdHJpbmcsIHN0cmluZz4oeyBrZXlQcmVmaXg6ICJvXyIgfSk7CiAgICBieXRlYyA0IC8vICJvXyIKICAgIGRpZyAyCiAgICBjb25jYXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM2MQogICAgLy8gYXNzZXJ0KHRoaXMucHVibGljKHBhdGgpLmV4aXN0cywgInRoZSBib3ggZG9lcyBub3QgZXhpc3QiKTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICBhc3NlcnQgLy8gdGhlIGJveCBkb2VzIG5vdCBleGlzdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzYyCiAgICAvLyB0aGlzLnB1YmxpYyhwYXRoKS52YWx1ZSA9IHRoaXMucHVibGljKHBhdGgpLnZhbHVlICsgdmFsdWU7CiAgICBkdXAKICAgIGJveF9nZXQKICAgIHBvcAogICAgZGlnIDIKICAgIGNvbmNhdAogICAgZGlnIDEKICAgIGJveF9kZWwKICAgIHBvcAogICAgZGlnIDEKICAgIHN3YXAKICAgIGJveF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM2NQogICAgLy8gbGVuZ3RoOiB0aGlzLmJpbihwYXRoKS5sZW5ndGgsCiAgICBib3hfbGVuCiAgICBwb3AKICAgIHN3YXAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM2NgogICAgLy8gZGlnZXN0OiBvcC5zaGEyNTYoQnl0ZXModmFsdWUpKSwKICAgIHNoYTI1NgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzYzLTM2NwogICAgLy8gZW1pdDxXcml0dGVuPih7CiAgICAvLyAgIHBhdGgsCiAgICAvLyAgIGxlbmd0aDogdGhpcy5iaW4ocGF0aCkubGVuZ3RoLAogICAgLy8gICBkaWdlc3Q6IG9wLnNoYTI1NihCeXRlcyh2YWx1ZSkpLAogICAgLy8gfSk7CiAgICBkaWcgMgogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgdW5jb3ZlciAzCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgaXRvYgogICAgYnl0ZWMgMTQgLy8gMHgwMDJhCiAgICBzd2FwCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjIDE1IC8vIG1ldGhvZCAiV3JpdHRlbihzdHJpbmcsdWludDY0LGJ5dGVbMzJdKSIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNTMKICAgIC8vIEBhYmltZXRob2QoKQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5saXN0Q3JlYXRlW3JvdXRpbmddKCkgLT4gdm9pZDoKbGlzdENyZWF0ZToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQzMwogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X2NyZWF0ZSIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDMKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzMgLy8gOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIGNvdmVyIDIKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDQKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICBjb3ZlciAyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NDAKICAgIC8vIGVuZ2luZS5jcmVhdGUodGhpcy5zdGVtKG5hbWUpLCBpdGVtX3NpemUsIHJlY29yZF9zaXplLCBCeXRlcyhyZWNvcmRfdHlwZSkpOwogICAgc3dhcAogICAgY2FsbHN1YiBzdGVtCiAgICBzd2FwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDQKICAgIC8vIGFzc2VydCh3IDw9IEJPWCAmJiByIDwgQk9YICYmIHcgKyByID4gMCwgIkVSUjpTSVpFIik7CiAgICBpbnRjIDQgLy8gMjA0OAogICAgPD0KICAgIGJ6IGxpc3RDcmVhdGVfYm9vbF9mYWxzZUA1CiAgICBkaWcgMgogICAgaW50YyA0IC8vIDIwNDgKICAgIDwKICAgIGJ6IGxpc3RDcmVhdGVfYm9vbF9mYWxzZUA1CiAgICBkaWcgMwogICAgZGlnIDMKICAgICsKICAgIGJ6IGxpc3RDcmVhdGVfYm9vbF9mYWxzZUA1CiAgICBpbnRjXzEgLy8gMQoKbGlzdENyZWF0ZV9ib29sX21lcmdlQDY6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDQKICAgIC8vIGFzc2VydCh3IDw9IEJPWCAmJiByIDwgQk9YICYmIHcgKyByID4gMCwgIkVSUjpTSVpFIik7CiAgICBhc3NlcnQgLy8gRVJSOlNJWkUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE0NQogICAgLy8gYXNzZXJ0KHIgPT09IDAgfHwgdyA8PSA0LCAiRVJSOlNJWkUiKTsKICAgIGRpZyAyCiAgICBieiBsaXN0Q3JlYXRlX2Jvb2xfdHJ1ZUA4CiAgICBkaWcgMwogICAgcHVzaGludCA0CiAgICA8PQogICAgYnogbGlzdENyZWF0ZV9ib29sX2ZhbHNlQDkKCmxpc3RDcmVhdGVfYm9vbF90cnVlQDg6CiAgICBpbnRjXzEgLy8gMQoKbGlzdENyZWF0ZV9ib29sX21lcmdlQDEwOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTQ1CiAgICAvLyBhc3NlcnQociA9PT0gMCB8fCB3IDw9IDQsICJFUlI6U0laRSIpOwogICAgYXNzZXJ0IC8vIEVSUjpTSVpFCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDYKICAgIC8vIGNvbnN0IHBlckJveDogdWludDY0ID0gciA9PT0gMCA/IDAgOiAxNjM4NCAvICg4ICogciArIDEpOwogICAgZGlnIDIKICAgIGJueiBsaXN0Q3JlYXRlX3Rlcm5hcnlfZmFsc2VAMTIKICAgIGludGNfMCAvLyAwCgpsaXN0Q3JlYXRlX3Rlcm5hcnlfbWVyZ2VAMTM6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDcKICAgIC8vIGNvbnN0IG1ldGEgPSBzdGVtLmNvbmNhdChCeXRlcygiLm1ldGEiKSk7CiAgICBzd2FwCiAgICBieXRlYyA5IC8vICIubWV0YSIKICAgIGNvbmNhdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTQ5CiAgICAvLyBjb25zdCBbLCBmb3VuZF0gPSBvcC5Cb3gubGVuZ3RoKG1ldGEpOwogICAgZHVwCiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1MAogICAgLy8gYXNzZXJ0KCFmb3VuZCwgIkVSUjpFWElTVFMiKTsKICAgICEKICAgIGFzc2VydCAvLyBFUlI6RVhJU1RTCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTEKICAgIC8vIG9wLkJveC5jcmVhdGUobWV0YSwgSEVBREVSICsgcmVjb3JkVHlwZS5sZW5ndGgpOwogICAgdW5jb3ZlciAyCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIGxlbgogICAgcHVzaGludCAyMQogICAgKwogICAgZHVwMgogICAgYm94X2NyZWF0ZQogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgdW5jb3ZlciA1CiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1CiAgICAvLyBCeXRlcy5mcm9tSGV4KCIwMSIpCiAgICBwdXNoYnl0ZXMgMHgwMQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1LTE1NgogICAgLy8gQnl0ZXMuZnJvbUhleCgiMDEiKQogICAgLy8gICAuY29uY2F0KHUxNih3KSkKICAgIHN3YXAKICAgIGNvbmNhdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTUKICAgIC8vIHJldHVybiBvcC5leHRyYWN0KG9wLml0b2IodmFsdWUpLCA2LCAyKTsKICAgIHVuY292ZXIgNQogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1NS0xNTcKICAgIC8vIEJ5dGVzLmZyb21IZXgoIjAxIikKICAgIC8vICAgLmNvbmNhdCh1MTYodykpCiAgICAvLyAgIC5jb25jYXQodTE2KHIpKQogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgdW5jb3ZlciA0CiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1LTE1OAogICAgLy8gQnl0ZXMuZnJvbUhleCgiMDEiKQogICAgLy8gICAuY29uY2F0KHUxNih3KSkKICAgIC8vICAgLmNvbmNhdCh1MTYocikpCiAgICAvLyAgIC5jb25jYXQodTE2KHBlckJveCkpCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1OQogICAgLy8gLmNvbmNhdChvcC5iemVybygxMikpCiAgICBwdXNoaW50IDEyCiAgICBiemVybwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1LTE1OQogICAgLy8gQnl0ZXMuZnJvbUhleCgiMDEiKQogICAgLy8gICAuY29uY2F0KHUxNih3KSkKICAgIC8vICAgLmNvbmNhdCh1MTYocikpCiAgICAvLyAgIC5jb25jYXQodTE2KHBlckJveCkpCiAgICAvLyAgIC5jb25jYXQob3AuYnplcm8oMTIpKQogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgc3dhcAogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1NS0xNjAKICAgIC8vIEJ5dGVzLmZyb21IZXgoIjAxIikKICAgIC8vICAgLmNvbmNhdCh1MTYodykpCiAgICAvLyAgIC5jb25jYXQodTE2KHIpKQogICAgLy8gICAuY29uY2F0KHUxNihwZXJCb3gpKQogICAgLy8gICAuY29uY2F0KG9wLmJ6ZXJvKDEyKSkKICAgIC8vICAgLmNvbmNhdCh1MTYoSEVBREVSICsgcmVjb3JkVHlwZS5sZW5ndGgpKQogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTUtMTYxCiAgICAvLyBCeXRlcy5mcm9tSGV4KCIwMSIpCiAgICAvLyAgIC5jb25jYXQodTE2KHcpKQogICAgLy8gICAuY29uY2F0KHUxNihyKSkKICAgIC8vICAgLmNvbmNhdCh1MTYocGVyQm94KSkKICAgIC8vICAgLmNvbmNhdChvcC5iemVybygxMikpCiAgICAvLyAgIC5jb25jYXQodTE2KEhFQURFUiArIHJlY29yZFR5cGUubGVuZ3RoKSkKICAgIC8vICAgLmNvbmNhdChyZWNvcmRUeXBlKSwKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTQKICAgIC8vIDAsCiAgICBpbnRjXzAgLy8gMAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTUyLTE2MgogICAgLy8gb3AuQm94LnJlcGxhY2UoCiAgICAvLyAgIG1ldGEsCiAgICAvLyAgIDAsCiAgICAvLyAgIEJ5dGVzLmZyb21IZXgoIjAxIikKICAgIC8vICAgICAuY29uY2F0KHUxNih3KSkKICAgIC8vICAgICAuY29uY2F0KHUxNihyKSkKICAgIC8vICAgICAuY29uY2F0KHUxNihwZXJCb3gpKQogICAgLy8gICAgIC5jb25jYXQob3AuYnplcm8oMTIpKQogICAgLy8gICAgIC5jb25jYXQodTE2KEhFQURFUiArIHJlY29yZFR5cGUubGVuZ3RoKSkKICAgIC8vICAgICAuY29uY2F0KHJlY29yZFR5cGUpLAogICAgLy8gKTsKICAgIHN3YXAKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NDEKICAgIC8vIHRoaXMubGVhdmVCdWRnZXQoKTsKICAgIGNhbGxzdWIgbGVhdmVCdWRnZXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQzMwogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X2NyZWF0ZSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCmxpc3RDcmVhdGVfdGVybmFyeV9mYWxzZUAxMjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE0NgogICAgLy8gY29uc3QgcGVyQm94OiB1aW50NjQgPSByID09PSAwID8gMCA6IDE2Mzg0IC8gKDggKiByICsgMSk7CiAgICBpbnRjXzMgLy8gOAogICAgZGlnIDMKICAgICoKICAgIGludGNfMSAvLyAxCiAgICArCiAgICBwdXNoaW50IDE2Mzg0CiAgICBzd2FwCiAgICAvCiAgICBiIGxpc3RDcmVhdGVfdGVybmFyeV9tZXJnZUAxMwoKbGlzdENyZWF0ZV9ib29sX2ZhbHNlQDk6CiAgICBpbnRjXzAgLy8gMAogICAgYiBsaXN0Q3JlYXRlX2Jvb2xfbWVyZ2VAMTAKCmxpc3RDcmVhdGVfYm9vbF9mYWxzZUA1OgogICAgaW50Y18wIC8vIDAKICAgIGIgbGlzdENyZWF0ZV9ib29sX21lcmdlQDYKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUubGlzdEluc2VydFtyb3V0aW5nXSgpIC0+IHZvaWQ6Cmxpc3RJbnNlcnQ6CiAgICBieXRlY18wIC8vICIiCiAgICBkdXBuIDQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ1MAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X2luc2VydCIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAzCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18xIC8vIDEKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuYm9vbAogICAgaW50Y18wIC8vIDAKICAgIGdldGJpdAogICAgc3dhcAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNAogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgc3dhcAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIHN3YXAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDYKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICBjb3ZlciAyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NTkKICAgIC8vIGVuZ2luZS5pbnNlcnQodGhpcy5zdGVtKG5hbWUpLCBwYWdlLCBmcmVzaCwgb2Zmc2V0LCBpdGVtcywgcmVjb3Jkcyk7CiAgICBjYWxsc3ViIHN0ZW0KICAgIGR1cAogICAgY292ZXIgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzUzCiAgICAvLyBjb25zdCBtZXRhID0gb3BlbihzdGVtKTsKICAgIGNhbGxzdWIgb3BlbgogICAgZHVwbiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMzYKICAgIC8vIGNvbnN0IHc6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1csIDIpOwogICAgaW50Y18xIC8vIDEKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMzNwogICAgLy8gcmV0dXJuIHcgPT09IDAgPyA0IDogdzsKICAgIGR1cAogICAgIQogICAgcHVzaGludCA0CiAgICBzd2FwCiAgICBzZWxlY3QKICAgIGNvdmVyIDMKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM1NQogICAgLy8gaWYgKHJlYWQobWV0YSwgT0ZGX1IsIDIpID4gMCkgcHV0KHN0ZW0sIG1ldGEsIGl0ZW1zLCB3aWR0aCwgcmVjb3Jkcyk7CiAgICBwdXNoaW50IDMKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM1NQogICAgLy8gaWYgKHJlYWQobWV0YSwgT0ZGX1IsIDIpID4gMCkgcHV0KHN0ZW0sIG1ldGEsIGl0ZW1zLCB3aWR0aCwgcmVjb3Jkcyk7CiAgICBieiBsaXN0SW5zZXJ0X2Vsc2VfYm9keUAyNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGR1cG4gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjM4CiAgICAvLyBjb25zdCByOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9SLCAyKTsKICAgIHB1c2hpbnQgMwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgY292ZXIgMwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjM5CiAgICAvLyBjb25zdCBwZXJCb3g6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1BFUl9CT1gsIDIpOwogICAgcHVzaGludCA1CiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBkdXAKICAgIGNvdmVyIDcKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI0MAogICAgLy8gY29uc3QgYml0bWFwOiB1aW50NjQgPSAocGVyQm94ICsgNykgLyA4OwogICAgcHVzaGludCA3CiAgICArCiAgICBpbnRjXzMgLy8gOAogICAgLwogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQyCiAgICAvLyBpZHMubGVuZ3RoICUgd2lkdGggPT09IDAgJiYgaWRzLmxlbmd0aCAqIHIgPT09IHJlY29yZHMubGVuZ3RoICogd2lkdGgsCiAgICBkaWcgMgogICAgbGVuCiAgICBkdXAKICAgIGNvdmVyIDMKICAgIGRpZyA2CiAgICAlCiAgICBibnogbGlzdEluc2VydF9ib29sX2ZhbHNlQDUKICAgIGRpZyAyCiAgICBkaWcgNQogICAgKgogICAgZGlnIDgKICAgIGxlbgogICAgZGlnIDcKICAgICoKICAgID09CiAgICBieiBsaXN0SW5zZXJ0X2Jvb2xfZmFsc2VANQogICAgaW50Y18xIC8vIDEKCmxpc3RJbnNlcnRfYm9vbF9tZXJnZUA2OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQxLTI0NAogICAgLy8gYXNzZXJ0KAogICAgLy8gICBpZHMubGVuZ3RoICUgd2lkdGggPT09IDAgJiYgaWRzLmxlbmd0aCAqIHIgPT09IHJlY29yZHMubGVuZ3RoICogd2lkdGgsCiAgICAvLyAgICJFUlI6REFUQUxFTiIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIEVSUjpEQVRBTEVOCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDUKICAgIC8vIGxldCBoaWdoOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9ISUdILCA0KTsKICAgIHB1c2hpbnRzIDExIDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgYnVyeSAxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQ2CiAgICAvLyBsZXQgYXQ6IHVpbnQ2NCA9IDA7CiAgICBpbnRjXzAgLy8gMAogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQ3CiAgICAvLyBsZXQgZGF0YUF0OiB1aW50NjQgPSAwOwogICAgaW50Y18wIC8vIDAKICAgIGNvdmVyIDUKCmxpc3RJbnNlcnRfd2hpbGVfdG9wQDc6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDgKICAgIC8vIHdoaWxlIChhdCA8IGlkcy5sZW5ndGgpIHsKICAgIGRpZyAxCiAgICBkaWcgNAogICAgPAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQ4LTI3OQogICAgLy8gd2hpbGUgKGF0IDwgaWRzLmxlbmd0aCkgewogICAgLy8gICBlbnN1cmVCdWRnZXQoQlVER0VUX0hFQUQsIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQpOwogICAgLy8gICBjb25zdCBpZDogdWludDY0ID0gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSk7CiAgICAvLyAgIGFzc2VydChpZCA8PSBoaWdoLCAiRVJSOlNLSVAiKTsKICAgIC8vICAgY29uc3QgaW5kZXg6IHVpbnQ2NCA9IGlkICUgcGVyQm94OwogICAgLy8gICBjb25zdCBib3ggPSBzbG90c05hbWUoc3RlbSwgaWQgLyBwZXJCb3gpOwogICAgLy8gICBjb25zdCBbc2l6ZSwgZm91bmRdID0gb3AuQm94Lmxlbmd0aChib3gpOwogICAgLy8gICBlbnN1cmVCdWRnZXQoCiAgICAvLyAgICAgQlVER0VUX1JVTiArCiAgICAvLyAgICAgICBCVURHRVRfUFVUICogbG9uZ2VzdChwZXJCb3ggLSBpbmRleCwgKGlkcy5sZW5ndGggLSBhdCkgLyB3aWR0aCksCiAgICAvLyAgICAgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIC8vICAgKTsKICAgIC8vICAgbGV0IGZsYWdzID0gZm91bmQgPyBvcC5Cb3guZXh0cmFjdChib3gsIDAsIGJpdG1hcCkgOiBvcC5iemVybyhiaXRtYXApOwogICAgLy8gICBsZXQgbjogdWludDY0ID0gMDsKICAgIC8vICAgd2hpbGUgKAogICAgLy8gICAgIGluZGV4ICsgbiA8IHBlckJveCAmJgogICAgLy8gICAgIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgLy8gICAgIG9wLmJ0b2kob3AuZXh0cmFjdChpZHMsIGF0LCB3aWR0aCkpID09PSBpZCArIG4KICAgIC8vICAgKSB7CiAgICAvLyAgICAgYXNzZXJ0KCFvcC5nZXRCaXQoZmxhZ3MsIGluZGV4ICsgbiksICJFUlI6SU5VU0UiKTsKICAgIC8vICAgICBmbGFncyA9IG9wLnNldEJpdChmbGFncywgaW5kZXggKyBuLCAxKTsKICAgIC8vICAgICBuICs9IDE7CiAgICAvLyAgICAgYXQgKz0gd2lkdGg7CiAgICAvLyAgIH0KICAgIC8vICAgaWYgKGlkICsgbiA+IGhpZ2gpIGhpZ2ggPSBpZCArIG47CiAgICAvLyAgIGNvbnN0IGVuZDogdWludDY0ID0gYml0bWFwICsgKGluZGV4ICsgbikgKiByOwogICAgLy8gICBpZiAoIWZvdW5kKSBvcC5Cb3guY3JlYXRlKGJveCwgZW5kKTsKICAgIC8vICAgZWxzZSBpZiAoc2l6ZSA8IGVuZCkgb3AuQm94LnJlc2l6ZShib3gsIGVuZCk7CiAgICAvLyAgIG9wLkJveC5yZXBsYWNlKGJveCwgMCwgZmxhZ3MpOwogICAgLy8gICBvcC5Cb3gucmVwbGFjZShib3gsIGVuZCAtIG4gKiByLCBvcC5leHRyYWN0KHJlY29yZHMsIGRhdGFBdCwgbiAqIHIpKTsKICAgIC8vICAgZGF0YUF0ICs9IG4gKiByOwogICAgLy8gfQogICAgYnogbGlzdEluc2VydF9hZnRlcl93aGlsZUAyMwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQ5CiAgICAvLyBlbnN1cmVCdWRnZXQoQlVER0VUX0hFQUQsIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQpOwogICAgcHVzaGludCAzMjAKICAgIGludGNfMCAvLyAwCiAgICBjYWxsc3ViIGVuc3VyZV9idWRnZXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1MAogICAgLy8gY29uc3QgaWQ6IHVpbnQ2NCA9IG9wLmJ0b2kob3AuZXh0cmFjdChpZHMsIGF0LCB3aWR0aCkpOwogICAgZGlnIDQKICAgIGRpZyAyCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIGRpZyAxMAogICAgZHVwCiAgICBjb3ZlciA0CiAgICBleHRyYWN0MwogICAgYnRvaQogICAgZHVwCiAgICBjb3ZlciAxMQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjUxCiAgICAvLyBhc3NlcnQoaWQgPD0gaGlnaCwgIkVSUjpTS0lQIik7CiAgICBkdXAKICAgIGRpZyAyMgogICAgPD0KICAgIGFzc2VydCAvLyBFUlI6U0tJUAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjUyCiAgICAvLyBjb25zdCBpbmRleDogdWludDY0ID0gaWQgJSBwZXJCb3g7CiAgICBkdXAKICAgIGRpZyAxNQogICAgZHVwCiAgICBjb3ZlciAzCiAgICAlCiAgICBkdXAKICAgIGNvdmVyIDMKICAgIGJ1cnkgMjIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1MwogICAgLy8gY29uc3QgYm94ID0gc2xvdHNOYW1lKHN0ZW0sIGlkIC8gcGVyQm94KTsKICAgIGRpZyAxCiAgICAvCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMDgKICAgIC8vIHJldHVybiBzdGVtLmNvbmNhdChCeXRlcygiLnNsb3RzWyIpKS5jb25jYXQoZGVjaW1hbChuKSkuY29uY2F0KEJ5dGVzKCJdIikpOwogICAgZGlnIDE0CiAgICBieXRlYyA2IC8vICIuc2xvdHNbIgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjYWxsc3ViIGRlY2ltYWwKICAgIGNvbmNhdAogICAgYnl0ZWNfMyAvLyAiXSIKICAgIGNvbmNhdAogICAgZHVwCiAgICBjb3ZlciA1CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNTQKICAgIC8vIGNvbnN0IFtzaXplLCBmb3VuZF0gPSBvcC5Cb3gubGVuZ3RoKGJveCk7CiAgICBib3hfbGVuCiAgICBkdXAKICAgIGNvdmVyIDQKICAgIGJ1cnkgMjcKICAgIGJ1cnkgMjIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1NwogICAgLy8gQlVER0VUX1BVVCAqIGxvbmdlc3QocGVyQm94IC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgc3dhcAogICAgLQogICAgZGlnIDgKICAgIHVuY292ZXIgMwogICAgLQogICAgdW5jb3ZlciAzCiAgICAvCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMjMKICAgIC8vIHJldHVybiBpbkJveCA8IGluQ2FsbCA/IGluQm94IDogaW5DYWxsOwogICAgZHVwMgogICAgPAogICAgc3dhcAogICAgY292ZXIgMgogICAgc2VsZWN0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNTcKICAgIC8vIEJVREdFVF9QVVQgKiBsb25nZXN0KHBlckJveCAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgIHB1c2hpbnQgNDUKICAgICoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1NgogICAgLy8gQlVER0VUX1JVTiArCiAgICBwdXNoaW50IDI2MAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjU2LTI1NwogICAgLy8gQlVER0VUX1JVTiArCiAgICAvLyAgIEJVREdFVF9QVVQgKiBsb25nZXN0KHBlckJveCAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgICsKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1OAogICAgLy8gT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNTUtMjU5CiAgICAvLyBlbnN1cmVCdWRnZXQoCiAgICAvLyAgIEJVREdFVF9SVU4gKwogICAgLy8gICAgIEJVREdFVF9QVVQgKiBsb25nZXN0KHBlckJveCAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgIC8vICAgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIC8vICk7CiAgICBjYWxsc3ViIGVuc3VyZV9idWRnZXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2MAogICAgLy8gbGV0IGZsYWdzID0gZm91bmQgPyBvcC5Cb3guZXh0cmFjdChib3gsIDAsIGJpdG1hcCkgOiBvcC5iemVybyhiaXRtYXApOwogICAgYnogbGlzdEluc2VydF90ZXJuYXJ5X2ZhbHNlQDEwCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBkaWcgNQogICAgYm94X2V4dHJhY3QKICAgIGNvdmVyIDIKCmxpc3RJbnNlcnRfdGVybmFyeV9tZXJnZUAxMToKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2MQogICAgLy8gbGV0IG46IHVpbnQ2NCA9IDA7CiAgICBpbnRjXzAgLy8gMAogICAgY292ZXIgNQoKbGlzdEluc2VydF93aGlsZV90b3BAMTI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjMKICAgIC8vIGluZGV4ICsgbiA8IHBlckJveCAmJgogICAgZGlnIDE5CiAgICBkaWcgNgogICAgKwogICAgZHVwCiAgICBkaWcgMTYKICAgIDwKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2My0yNjQKICAgIC8vIGluZGV4ICsgbiA8IHBlckJveCAmJgogICAgLy8gYXQgPCBpZHMubGVuZ3RoICYmCiAgICBieiBsaXN0SW5zZXJ0X2FmdGVyX3doaWxlQDE2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjQKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgZGlnIDQKICAgIGRpZyA4CiAgICA8CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjMtMjY0CiAgICAvLyBpbmRleCArIG4gPCBwZXJCb3ggJiYKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgYnogbGlzdEluc2VydF9hZnRlcl93aGlsZUAxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjY1CiAgICAvLyBvcC5idG9pKG9wLmV4dHJhY3QoaWRzLCBhdCwgd2lkdGgpKSA9PT0gaWQgKyBuCiAgICBkaWcgOAogICAgZGlnIDUKICAgIGRpZyAxMwogICAgZXh0cmFjdDMKICAgIGJ0b2kKICAgIGRpZyAxMwogICAgZGlnIDgKICAgICsKICAgID09CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjMtMjY1CiAgICAvLyBpbmRleCArIG4gPCBwZXJCb3ggJiYKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgLy8gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSkgPT09IGlkICsgbgogICAgYnogbGlzdEluc2VydF9hZnRlcl93aGlsZUAxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjY3CiAgICAvLyBhc3NlcnQoIW9wLmdldEJpdChmbGFncywgaW5kZXggKyBuKSwgIkVSUjpJTlVTRSIpOwogICAgdW5jb3ZlciAzCiAgICBkdXAKICAgIGRpZyAyCiAgICBnZXRiaXQKICAgICEKICAgIGFzc2VydCAvLyBFUlI6SU5VU0UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2OAogICAgLy8gZmxhZ3MgPSBvcC5zZXRCaXQoZmxhZ3MsIGluZGV4ICsgbiwgMSk7CiAgICBzd2FwCiAgICBpbnRjXzEgLy8gMQogICAgc2V0Yml0CiAgICBjb3ZlciAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjkKICAgIC8vIG4gKz0gMTsKICAgIHVuY292ZXIgNQogICAgaW50Y18xIC8vIDEKICAgICsKICAgIGNvdmVyIDUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3MAogICAgLy8gYXQgKz0gd2lkdGg7CiAgICB1bmNvdmVyIDMKICAgIGRpZyAxMAogICAgKwogICAgY292ZXIgMwogICAgYiBsaXN0SW5zZXJ0X3doaWxlX3RvcEAxMgoKbGlzdEluc2VydF9hZnRlcl93aGlsZUAxNjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3MgogICAgLy8gaWYgKGlkICsgbiA+IGhpZ2gpIGhpZ2ggPSBpZCArIG47CiAgICB1bmNvdmVyIDEyCiAgICBkaWcgNwogICAgKwogICAgZHVwCiAgICBidXJ5IDIyCiAgICBkaWcgMjIKICAgID4KICAgIGJ6IGxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAxOAogICAgZGlnIDIwCiAgICBidXJ5IDIyCgpsaXN0SW5zZXJ0X2FmdGVyX2lmX2Vsc2VAMTg6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNzMKICAgIC8vIGNvbnN0IGVuZDogdWludDY0ID0gYml0bWFwICsgKGluZGV4ICsgbikgKiByOwogICAgZGlnIDEwCiAgICAqCiAgICBkaWcgNQogICAgKwogICAgY292ZXIgNQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjc0CiAgICAvLyBpZiAoIWZvdW5kKSBvcC5Cb3guY3JlYXRlKGJveCwgZW5kKTsKICAgIGRpZyAyMgogICAgYm56IGxpc3RJbnNlcnRfZWxzZV9ib2R5QDIwCiAgICBkdXAKICAgIGRpZyA2CiAgICBib3hfY3JlYXRlCiAgICBwb3AKCmxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAyMjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3NgogICAgLy8gb3AuQm94LnJlcGxhY2UoYm94LCAwLCBmbGFncyk7CiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDQKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNzcKICAgIC8vIG9wLkJveC5yZXBsYWNlKGJveCwgZW5kIC0gbiAqIHIsIG9wLmV4dHJhY3QocmVjb3JkcywgZGF0YUF0LCBuICogcikpOwogICAgdW5jb3ZlciA1CiAgICBkaWcgOQogICAgKgogICAgdW5jb3ZlciA1CiAgICBkaWcgMQogICAgLQogICAgZGlnIDEyCiAgICB1bmNvdmVyIDkKICAgIGR1cAogICAgY292ZXIgNAogICAgZGlnIDMKICAgIGV4dHJhY3QzCiAgICB1bmNvdmVyIDQKICAgIGNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNzgKICAgIC8vIGRhdGFBdCArPSBuICogcjsKICAgICsKICAgIGNvdmVyIDUKICAgIGIgbGlzdEluc2VydF93aGlsZV90b3BANwoKbGlzdEluc2VydF9lbHNlX2JvZHlAMjA6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNzUKICAgIC8vIGVsc2UgaWYgKHNpemUgPCBlbmQpIG9wLkJveC5yZXNpemUoYm94LCBlbmQpOwogICAgZGlnIDE4CiAgICBkaWcgNgogICAgPAogICAgYnogbGlzdEluc2VydF9hZnRlcl9pZl9lbHNlQDIyCiAgICBkdXAKICAgIGRpZyA2CiAgICBib3hfcmVzaXplCiAgICBiIGxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAyMgoKbGlzdEluc2VydF90ZXJuYXJ5X2ZhbHNlQDEwOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjYwCiAgICAvLyBsZXQgZmxhZ3MgPSBmb3VuZCA/IG9wLkJveC5leHRyYWN0KGJveCwgMCwgYml0bWFwKSA6IG9wLmJ6ZXJvKGJpdG1hcCk7CiAgICBkaWcgMwogICAgYnplcm8KICAgIGNvdmVyIDIKICAgIGIgbGlzdEluc2VydF90ZXJuYXJ5X21lcmdlQDExCgpsaXN0SW5zZXJ0X2FmdGVyX3doaWxlQDIzOgogICAgYnVyeSAxCiAgICBidXJ5IDEKICAgIGJ1cnkgMQogICAgdW5jb3ZlciAyCiAgICBwb3AKICAgIHVuY292ZXIgMgogICAgcG9wCiAgICB1bmNvdmVyIDQKICAgIHBvcAogICAgdW5jb3ZlciA0CiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI4MAogICAgLy8gd3JpdGUzMihtZXRhLCBPRkZfSElHSCwgaGlnaCk7CiAgICBkdXAKICAgIHB1c2hpbnQgMTEKICAgIGRpZyAxMgogICAgY2FsbHN1YiB3cml0ZTMyCgpsaXN0SW5zZXJ0X2FmdGVyX2lmX2Vsc2VAMjU6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNTcKICAgIC8vIGlmIChyZWFkKG1ldGEsIE9GRl9XLCAyKSA+IDApCiAgICBpbnRjXzEgLy8gMQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzU3CiAgICAvLyBpZiAocmVhZChtZXRhLCBPRkZfVywgMikgPiAwKQogICAgYnogbGlzdEluc2VydF9lbHNlX2JvZHlAMjcKICAgIHVuY292ZXIgMgogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNTgKICAgIC8vIHNwbGljZShzdGVtLCBtZXRhLCBwYWdlLCBmcmVzaCwgb2Zmc2V0LCAwLCBpdGVtcyk7CiAgICB1bmNvdmVyIDIKICAgIHN3YXAKICAgIGRpZyA1CiAgICBkaWcgNQogICAgZGlnIDUKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDYKICAgIGNhbGxzdWIgc3BsaWNlCiAgICBwb3AKCmxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAyODoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ2MAogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDUwCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfaW5zZXJ0IiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKbGlzdEluc2VydF9lbHNlX2JvZHlAMjc6CiAgICB1bmNvdmVyIDMKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzYwCiAgICAvLyB3cml0ZTMyKG1ldGEsIE9GRl9DT1VOVCwgcmVhZChtZXRhLCBPRkZfQ09VTlQsIDQpICsgaXRlbXMubGVuZ3RoIC8gd2lkdGgpOwogICAgcHVzaGludHMgNyA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM2MAogICAgLy8gd3JpdGUzMihtZXRhLCBPRkZfQ09VTlQsIHJlYWQobWV0YSwgT0ZGX0NPVU5ULCA0KSArIGl0ZW1zLmxlbmd0aCAvIHdpZHRoKTsKICAgIHVuY292ZXIgMgogICAgbGVuCiAgICB1bmNvdmVyIDMKICAgIC8KICAgICsKICAgIHB1c2hpbnQgNwogICAgc3dhcAogICAgY2FsbHN1YiB3cml0ZTMyCiAgICBiIGxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAyOAoKbGlzdEluc2VydF9ib29sX2ZhbHNlQDU6CiAgICBpbnRjXzAgLy8gMAogICAgYiBsaXN0SW5zZXJ0X2Jvb2xfbWVyZ2VANgoKbGlzdEluc2VydF9lbHNlX2JvZHlAMjQ6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNTYKICAgIC8vIGVsc2UgYXNzZXJ0KHJlY29yZHMubGVuZ3RoID09PSAwLCAiRVJSOkRBVEFMRU4iKTsKICAgIHVuY292ZXIgNAogICAgbGVuCiAgICAhCiAgICBhc3NlcnQgLy8gRVJSOkRBVEFMRU4KICAgIGIgbGlzdEluc2VydF9hZnRlcl9pZl9lbHNlQDI1CgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmxpc3RSZW1vdmVbcm91dGluZ10oKSAtPiB2b2lkOgpsaXN0UmVtb3ZlOgogICAgYnl0ZWNfMCAvLyAiIgogICAgZHVwbiA5CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NjgKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAibGlzdF9yZW1vdmUiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgc3dhcAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMwogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgc3dhcAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNAogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgY292ZXIgMwogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIGNvdmVyIDMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ3NgogICAgLy8gZW5naW5lLnJlbW92ZSh0aGlzLnN0ZW0obmFtZSksIHBhZ2UsIG9mZnNldCwgbiwgaWRzKTsKICAgIGNhbGxzdWIgc3RlbQogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNzQKICAgIC8vIGNvbnN0IG1ldGEgPSBvcGVuKHN0ZW0pOwogICAgY2FsbHN1YiBvcGVuCiAgICBkdXAKICAgIGNvdmVyIDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMzNgogICAgLy8gY29uc3QgdzogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfVywgMik7CiAgICBpbnRjXzEgLy8gMQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgZHVwCiAgICBjb3ZlciA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMzcKICAgIC8vIHJldHVybiB3ID09PSAwID8gNCA6IHc7CiAgICBkdXAKICAgICEKICAgIGRpZyAxCiAgICBwdXNoaW50IDQKICAgIHVuY292ZXIgMgogICAgc2VsZWN0CiAgICBjb3ZlciA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNzgKICAgIC8vIGlmIChzZXF1ZW5jZSkgewogICAgYm56IGxpc3RSZW1vdmVfaWZfYm9keUAyCiAgICBidXJ5IDEKICAgIGJ1cnkgMQogICAgZGlnIDQKCmxpc3RSZW1vdmVfYWZ0ZXJfaWZfZWxzZUAzOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGRpZyA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozODIKICAgIC8vIGlmIChyZWFkKG1ldGEsIE9GRl9SLCAyKSA+IDApIGZyZWUoc3RlbSwgbWV0YSwgZ29uZSwgd2lkdGgpOwogICAgcHVzaGludCAzCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozODIKICAgIC8vIGlmIChyZWFkKG1ldGEsIE9GRl9SLCAyKSA+IDApIGZyZWUoc3RlbSwgbWV0YSwgZ29uZSwgd2lkdGgpOwogICAgYnogbGlzdFJlbW92ZV9hZnRlcl9pZl9lbHNlQDE5CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZGlnIDQKICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjg5CiAgICAvLyBjb25zdCByOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9SLCAyKTsKICAgIHB1c2hpbnQgMwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgYnVyeSAxMwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjkwCiAgICAvLyBjb25zdCBwZXJCb3g6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1BFUl9CT1gsIDIpOwogICAgcHVzaGludCA1CiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBkdXAKICAgIGJ1cnkgMTQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI5MQogICAgLy8gY29uc3QgYml0bWFwOiB1aW50NjQgPSAocGVyQm94ICsgNykgLyA4OwogICAgcHVzaGludCA3CiAgICArCiAgICBpbnRjXzMgLy8gOAogICAgLwogICAgYnVyeSAxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjkyCiAgICAvLyBhc3NlcnQoaWRzLmxlbmd0aCAlIHdpZHRoID09PSAwLCAiRVJSOkRBVEFMRU4iKTsKICAgIGR1cAogICAgbGVuCiAgICBkdXAKICAgIGJ1cnkgOQogICAgZGlnIDMKICAgICUKICAgICEKICAgIGFzc2VydCAvLyBFUlI6REFUQUxFTgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjkzCiAgICAvLyBsZXQgYXQ6IHVpbnQ2NCA9IDA7CiAgICBpbnRjXzAgLy8gMAogICAgYnVyeSAxNwoKbGlzdFJlbW92ZV93aGlsZV90b3BANToKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI5NAogICAgLy8gd2hpbGUgKGF0IDwgaWRzLmxlbmd0aCkgewogICAgZGlnIDE2CiAgICBkaWcgOAogICAgPAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjk0LTMzMQogICAgLy8gd2hpbGUgKGF0IDwgaWRzLmxlbmd0aCkgewogICAgLy8gICBlbnN1cmVCdWRnZXQoQlVER0VUX0hFQUQsIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQpOwogICAgLy8gICBjb25zdCBpZDogdWludDY0ID0gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSk7CiAgICAvLyAgIGNvbnN0IGluZGV4OiB1aW50NjQgPSBpZCAlIHBlckJveDsKICAgIC8vICAgY29uc3QgYm94ID0gc2xvdHNOYW1lKHN0ZW0sIGlkIC8gcGVyQm94KTsKICAgIC8vICAgY29uc3QgW3NpemUsIGZvdW5kXSA9IG9wLkJveC5sZW5ndGgoYm94KTsKICAgIC8vICAgYXNzZXJ0KGZvdW5kLCAiRVJSOkRFQUQiKTsKICAgIC8vICAgbGV0IHNsb3RzOiB1aW50NjQgPSAoc2l6ZSAtIGJpdG1hcCkgLyByOwogICAgLy8gICBhc3NlcnQoaW5kZXggPCBzbG90cywgIkVSUjpERUFEIik7CiAgICAvLyAgIC8vIFRoZSBmcmVlIHNsb3RzIGF0IHRoZSBlbmQgb2YgdGhlIGJveCBhcmUgcGFpZCBmb3Igb25lIGJ5IG9uZSBiZWxvdy4KICAgIC8vICAgZW5zdXJlQnVkZ2V0KAogICAgLy8gICAgIEJVREdFVF9SVU4gKwogICAgLy8gICAgICAgQlVER0VUX0ZSRUUgKiBsb25nZXN0KHNsb3RzIC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgLy8gICAgIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQsCiAgICAvLyAgICk7CiAgICAvLyAgIGxldCBmbGFncyA9IG9wLkJveC5leHRyYWN0KGJveCwgMCwgYml0bWFwKTsKICAgIC8vICAgbGV0IG46IHVpbnQ2NCA9IDA7CiAgICAvLyAgIHdoaWxlICgKICAgIC8vICAgICBpbmRleCArIG4gPCBzbG90cyAmJgogICAgLy8gICAgIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgLy8gICAgIG9wLmJ0b2kob3AuZXh0cmFjdChpZHMsIGF0LCB3aWR0aCkpID09PSBpZCArIG4KICAgIC8vICAgKSB7CiAgICAvLyAgICAgYXNzZXJ0KG9wLmdldEJpdChmbGFncywgaW5kZXggKyBuKSwgIkVSUjpERUFEIik7CiAgICAvLyAgICAgZmxhZ3MgPSBvcC5zZXRCaXQoZmxhZ3MsIGluZGV4ICsgbiwgMCk7CiAgICAvLyAgICAgbiArPSAxOwogICAgLy8gICAgIGF0ICs9IHdpZHRoOwogICAgLy8gICB9CiAgICAvLyAgIHdoaWxlIChzbG90cyA+IDAgJiYgIW9wLmdldEJpdChmbGFncywgc2xvdHMgLSAxKSkgewogICAgLy8gICAgIGVuc3VyZUJ1ZGdldChCVURHRVRfQ1VULCBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0KTsKICAgIC8vICAgICBzbG90cyAtPSAxOwogICAgLy8gICB9CiAgICAvLyAgIGlmIChzbG90cyA9PT0gMCkgewogICAgLy8gICAgIG9wLkJveC5kZWxldGUoYm94KTsKICAgIC8vICAgfSBlbHNlIHsKICAgIC8vICAgICBvcC5Cb3gucmVwbGFjZShib3gsIDAsIGZsYWdzKTsKICAgIC8vICAgICBvcC5Cb3gucmVzaXplKGJveCwgYml0bWFwICsgc2xvdHMgKiByKTsKICAgIC8vICAgfQogICAgLy8gfQogICAgYnogbGlzdFJlbW92ZV9hZnRlcl9pZl9lbHNlQDE5CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTUKICAgIC8vIGVuc3VyZUJ1ZGdldChCVURHRVRfSEVBRCwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICBwdXNoaW50IDMyMAogICAgaW50Y18wIC8vIDAKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjk2CiAgICAvLyBjb25zdCBpZDogdWludDY0ID0gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSk7CiAgICBkdXAKICAgIGRpZyAxNwogICAgZHVwCiAgICBjb3ZlciAyCiAgICBkaWcgNQogICAgZHVwCiAgICBjb3ZlciA0CiAgICBleHRyYWN0MwogICAgYnRvaQogICAgZHVwCiAgICBidXJ5IDE4CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTcKICAgIC8vIGNvbnN0IGluZGV4OiB1aW50NjQgPSBpZCAlIHBlckJveDsKICAgIGR1cAogICAgZGlnIDE2CiAgICBkdXAKICAgIGNvdmVyIDMKICAgICUKICAgIGR1cAogICAgY292ZXIgMwogICAgYnVyeSAxOQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjk4CiAgICAvLyBjb25zdCBib3ggPSBzbG90c05hbWUoc3RlbSwgaWQgLyBwZXJCb3gpOwogICAgc3dhcAogICAgLwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTA4CiAgICAvLyByZXR1cm4gc3RlbS5jb25jYXQoQnl0ZXMoIi5zbG90c1siKSkuY29uY2F0KGRlY2ltYWwobikpLmNvbmNhdChCeXRlcygiXSIpKTsKICAgIGRpZyA1CiAgICBieXRlYyA2IC8vICIuc2xvdHNbIgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjYWxsc3ViIGRlY2ltYWwKICAgIGNvbmNhdAogICAgYnl0ZWNfMyAvLyAiXSIKICAgIGNvbmNhdAogICAgZHVwCiAgICBjb3ZlciA1CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTkKICAgIC8vIGNvbnN0IFtzaXplLCBmb3VuZF0gPSBvcC5Cb3gubGVuZ3RoKGJveCk7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwMAogICAgLy8gYXNzZXJ0KGZvdW5kLCAiRVJSOkRFQUQiKTsKICAgIGFzc2VydCAvLyBFUlI6REVBRAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzAxCiAgICAvLyBsZXQgc2xvdHM6IHVpbnQ2NCA9IChzaXplIC0gYml0bWFwKSAvIHI7CiAgICBkaWcgMjEKICAgIGR1cAogICAgY292ZXIgMwogICAgLQogICAgZGlnIDE4CiAgICAvCiAgICBkdXAKICAgIGJ1cnkgMTgKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwMgogICAgLy8gYXNzZXJ0KGluZGV4IDwgc2xvdHMsICJFUlI6REVBRCIpOwogICAgZGlnIDMKICAgIGRpZyAxCiAgICA8CiAgICBhc3NlcnQgLy8gRVJSOkRFQUQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwNgogICAgLy8gQlVER0VUX0ZSRUUgKiBsb25nZXN0KHNsb3RzIC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgdW5jb3ZlciAzCiAgICAtCiAgICBkaWcgMTMKICAgIHVuY292ZXIgNAogICAgLQogICAgdW5jb3ZlciA0CiAgICAvCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMjMKICAgIC8vIHJldHVybiBpbkJveCA8IGluQ2FsbCA/IGluQm94IDogaW5DYWxsOwogICAgZHVwMgogICAgPAogICAgc3dhcAogICAgY292ZXIgMgogICAgc2VsZWN0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMDYKICAgIC8vIEJVREdFVF9GUkVFICogbG9uZ2VzdChzbG90cyAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgIHB1c2hpbnQgNTAKICAgICoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwNQogICAgLy8gQlVER0VUX1JVTiArCiAgICBwdXNoaW50IDI2MAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzA1LTMwNgogICAgLy8gQlVER0VUX1JVTiArCiAgICAvLyAgIEJVREdFVF9GUkVFICogbG9uZ2VzdChzbG90cyAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgICsKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwNwogICAgLy8gT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMDQtMzA4CiAgICAvLyBlbnN1cmVCdWRnZXQoCiAgICAvLyAgIEJVREdFVF9SVU4gKwogICAgLy8gICAgIEJVREdFVF9GUkVFICogbG9uZ2VzdChzbG90cyAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgIC8vICAgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIC8vICk7CiAgICBjYWxsc3ViIGVuc3VyZV9idWRnZXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwOQogICAgLy8gbGV0IGZsYWdzID0gb3AuQm94LmV4dHJhY3QoYm94LCAwLCBiaXRtYXApOwogICAgaW50Y18wIC8vIDAKICAgIHVuY292ZXIgMgogICAgYm94X2V4dHJhY3QKICAgIHN3YXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxMAogICAgLy8gbGV0IG46IHVpbnQ2NCA9IDA7CiAgICBpbnRjXzAgLy8gMAogICAgYnVyeSA5CgpsaXN0UmVtb3ZlX3doaWxlX3RvcEA3OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzEyCiAgICAvLyBpbmRleCArIG4gPCBzbG90cyAmJgogICAgZGlnIDE1CiAgICBkaWcgOQogICAgKwogICAgZHVwCiAgICBidXJ5IDEyCiAgICBkaWcgMTMKICAgIDwKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxMi0zMTMKICAgIC8vIGluZGV4ICsgbiA8IHNsb3RzICYmCiAgICAvLyBhdCA8IGlkcy5sZW5ndGggJiYKICAgIGJ6IGxpc3RSZW1vdmVfd2hpbGVfdG9wQDEyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMTMKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgZGlnIDE4CiAgICBkaWcgMTAKICAgIDwKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxMi0zMTMKICAgIC8vIGluZGV4ICsgbiA8IHNsb3RzICYmCiAgICAvLyBhdCA8IGlkcy5sZW5ndGggJiYKICAgIGJ6IGxpc3RSZW1vdmVfd2hpbGVfdG9wQDEyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMTQKICAgIC8vIG9wLmJ0b2kob3AuZXh0cmFjdChpZHMsIGF0LCB3aWR0aCkpID09PSBpZCArIG4KICAgIGR1cAogICAgZGlnIDE5CiAgICBkaWcgNgogICAgZXh0cmFjdDMKICAgIGJ0b2kKICAgIGRpZyAxNwogICAgZGlnIDEwCiAgICArCiAgICA9PQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzEyLTMxNAogICAgLy8gaW5kZXggKyBuIDwgc2xvdHMgJiYKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgLy8gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSkgPT09IGlkICsgbgogICAgYnogbGlzdFJlbW92ZV93aGlsZV90b3BAMTIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxNgogICAgLy8gYXNzZXJ0KG9wLmdldEJpdChmbGFncywgaW5kZXggKyBuKSwgIkVSUjpERUFEIik7CiAgICBzd2FwCiAgICBkdXAKICAgIGRpZyAxMQogICAgZHVwCiAgICBjb3ZlciAzCiAgICBnZXRiaXQKICAgIGFzc2VydCAvLyBFUlI6REVBRAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzE3CiAgICAvLyBmbGFncyA9IG9wLnNldEJpdChmbGFncywgaW5kZXggKyBuLCAwKTsKICAgIHN3YXAKICAgIGludGNfMCAvLyAwCiAgICBzZXRiaXQKICAgIHN3YXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxOAogICAgLy8gbiArPSAxOwogICAgZGlnIDgKICAgIGludGNfMSAvLyAxCiAgICArCiAgICBidXJ5IDkKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxOQogICAgLy8gYXQgKz0gd2lkdGg7CiAgICBkaWcgMTgKICAgIGRpZyA1CiAgICArCiAgICBidXJ5IDE5CiAgICBiIGxpc3RSZW1vdmVfd2hpbGVfdG9wQDcKCmxpc3RSZW1vdmVfd2hpbGVfdG9wQDEyOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzIxCiAgICAvLyB3aGlsZSAoc2xvdHMgPiAwICYmICFvcC5nZXRCaXQoZmxhZ3MsIHNsb3RzIC0gMSkpIHsKICAgIGRpZyAxMgogICAgYnogbGlzdFJlbW92ZV9hZnRlcl93aGlsZUAxNQogICAgZGlnIDEyCiAgICBpbnRjXzEgLy8gMQogICAgLQogICAgZHVwCiAgICBidXJ5IDEzCiAgICBkaWcgMgogICAgc3dhcAogICAgZ2V0Yml0CiAgICBibnogbGlzdFJlbW92ZV9hZnRlcl93aGlsZUAxNQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzIyCiAgICAvLyBlbnN1cmVCdWRnZXQoQlVER0VUX0NVVCwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICBwdXNoaW50IDE0MAogICAgaW50Y18wIC8vIDAKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgZGlnIDExCiAgICBidXJ5IDEzCiAgICBiIGxpc3RSZW1vdmVfd2hpbGVfdG9wQDEyCgpsaXN0UmVtb3ZlX2FmdGVyX3doaWxlQDE1OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzI1CiAgICAvLyBpZiAoc2xvdHMgPT09IDApIHsKICAgIGRpZyAxMgogICAgYm56IGxpc3RSZW1vdmVfZWxzZV9ib2R5QDE3CiAgICBidXJ5IDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMyNgogICAgLy8gb3AuQm94LmRlbGV0ZShib3gpOwogICAgc3dhcAogICAgYm94X2RlbAogICAgcG9wCiAgICBiIGxpc3RSZW1vdmVfd2hpbGVfdG9wQDUKCmxpc3RSZW1vdmVfZWxzZV9ib2R5QDE3OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzI4CiAgICAvLyBvcC5Cb3gucmVwbGFjZShib3gsIDAsIGZsYWdzKTsKICAgIHVuY292ZXIgMgogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgdW5jb3ZlciA0CiAgICBib3hfcmVwbGFjZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzI5CiAgICAvLyBvcC5Cb3gucmVzaXplKGJveCwgYml0bWFwICsgc2xvdHMgKiByKTsKICAgIGRpZyAxMQogICAgZGlnIDEzCiAgICAqCiAgICBkaWcgMTcKICAgICsKICAgIGJveF9yZXNpemUKICAgIGIgbGlzdFJlbW92ZV93aGlsZV90b3BANQoKbGlzdFJlbW92ZV9hZnRlcl9pZl9lbHNlQDE5OgogICAgcG9wbiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozODQKICAgIC8vIGlmICghc2VxdWVuY2UpIHsKICAgIGRpZyAxCiAgICBibnogbGlzdFJlbW92ZV9hZnRlcl9pZl9lbHNlQDIxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZGlnIDIKICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mzg1CiAgICAvLyB3cml0ZTMyKG1ldGEsIE9GRl9DT1VOVCwgcmVhZChtZXRhLCBPRkZfQ09VTlQsIDQpIC0gaWRzLmxlbmd0aCAvIHdpZHRoKTsKICAgIHB1c2hpbnRzIDcgNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozODUKICAgIC8vIHdyaXRlMzIobWV0YSwgT0ZGX0NPVU5ULCByZWFkKG1ldGEsIE9GRl9DT1VOVCwgNCkgLSBpZHMubGVuZ3RoIC8gd2lkdGgpOwogICAgZGlnIDUKICAgIGxlbgogICAgZGlnIDMKICAgIC8KICAgIC0KICAgIHB1c2hpbnQgNwogICAgc3dhcAogICAgY2FsbHN1YiB3cml0ZTMyCgpsaXN0UmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMjE6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NzcKICAgIC8vIHRoaXMubGVhdmVCdWRnZXQoKTsKICAgIGNhbGxzdWIgbGVhdmVCdWRnZXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ2OAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X3JlbW92ZSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCmxpc3RSZW1vdmVfaWZfYm9keUAyOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mzc5CiAgICAvLyBhc3NlcnQoaWRzLmxlbmd0aCA9PT0gMCwgIkVSUjpEQVRBTEVOIik7CiAgICBkaWcgNgogICAgbGVuCiAgICAhCiAgICBhc3NlcnQgLy8gRVJSOkRBVEFMRU4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM4MAogICAgLy8gZ29uZSA9IHNwbGljZShzdGVtLCBtZXRhLCBwYWdlLCBmYWxzZSwgb2Zmc2V0LCBuLCBCeXRlcygpKTsKICAgIGR1cAogICAgZGlnIDYKICAgIHVuY292ZXIgNAogICAgaW50Y18wIC8vIDAKICAgIHVuY292ZXIgNQogICAgZGlnIDEwCiAgICBieXRlY18wIC8vIDB4CiAgICBjYWxsc3ViIHNwbGljZQogICAgYiBsaXN0UmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMwoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5saXN0U2V0W3JvdXRpbmddKCkgLT4gdm9pZDoKbGlzdFNldDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ4NQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X3NldCIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAzCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyA0CiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgc3dhcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDg3CiAgICAvLyBlbmdpbmUuc2V0KHRoaXMuc3RlbShuYW1lKSwgcGFnZSwgYXQsIGRhdGEpOwogICAgY2FsbHN1YiBzdGVtCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM5NAogICAgLy8gY29uc3QgbWV0YSA9IG9wZW4oc3RlbSk7CiAgICBjYWxsc3ViIG9wZW4KICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mzk1CiAgICAvLyBjb25zdCByOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9SLCAyKTsKICAgIHB1c2hpbnQgMwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozOTYKICAgIC8vIGlmIChyID09PSAwKSB7CiAgICBibnogbGlzdFNldF9hZnRlcl9pZl9lbHNlQDMKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mzk3CiAgICAvLyBjb25zdCB3OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9XLCAyKTsKICAgIGludGNfMSAvLyAxCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozOTgKICAgIC8vIHNwbGljZShzdGVtLCBtZXRhLCBwYWdlLCBmYWxzZSwgYXQsIGRhdGEubGVuZ3RoIC8gdywgZGF0YSk7CiAgICB1bmNvdmVyIDIKICAgIGR1cAogICAgY292ZXIgMgogICAgbGVuCiAgICBzd2FwCiAgICAvCiAgICB1bmNvdmVyIDMKICAgIHVuY292ZXIgMwogICAgdW5jb3ZlciA1CiAgICBpbnRjXzAgLy8gMAogICAgdW5jb3ZlciA2CiAgICB1bmNvdmVyIDUKICAgIHVuY292ZXIgNgogICAgY2FsbHN1YiBzcGxpY2UKICAgIHBvcAoKbGlzdFNldF9hZnRlcl9pbmxpbmVkX3NyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjpzZXRANDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ4OAogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDg1CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3Rfc2V0IiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKbGlzdFNldF9hZnRlcl9pZl9lbHNlQDM6CiAgICB1bmNvdmVyIDUKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDAxCiAgICAvLyBhc3NlcnQoZGF0YS5sZW5ndGggPT09IHIsICJFUlI6REFUQUxFTiIpOwogICAgdW5jb3ZlciAyCiAgICBkdXAKICAgIGxlbgogICAgdW5jb3ZlciAyCiAgICBkdXAKICAgIGNvdmVyIDIKICAgID09CiAgICBhc3NlcnQgLy8gRVJSOkRBVEFMRU4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICB1bmNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQwMgogICAgLy8gY29uc3QgcGVyQm94OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9QRVJfQk9YLCAyKTsKICAgIHB1c2hpbnQgNQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDAzCiAgICAvLyBjb25zdCBpbmRleDogdWludDY0ID0gYXQgJSBwZXJCb3g7CiAgICB1bmNvdmVyIDQKICAgIGR1cAogICAgY292ZXIgMgogICAgZGlnIDEKICAgICUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQwNAogICAgLy8gY29uc3QgYm94ID0gc2xvdHNOYW1lKHN0ZW0sIGF0IC8gcGVyQm94KTsKICAgIHVuY292ZXIgMgogICAgZGlnIDIKICAgIC8KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEwOAogICAgLy8gcmV0dXJuIHN0ZW0uY29uY2F0KEJ5dGVzKCIuc2xvdHNbIikpLmNvbmNhdChkZWNpbWFsKG4pKS5jb25jYXQoQnl0ZXMoIl0iKSk7CiAgICB1bmNvdmVyIDUKICAgIGJ5dGVjIDYgLy8gIi5zbG90c1siCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18zIC8vICJdIgogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0MDUKICAgIC8vIGNvbnN0IFssIGZvdW5kXSA9IG9wLkJveC5sZW5ndGgoYm94KTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0MDYKICAgIC8vIGFzc2VydChmb3VuZCwgIkVSUjpERUFEIik7CiAgICBhc3NlcnQgLy8gRVJSOkRFQUQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQwNwogICAgLy8gYXNzZXJ0KG9wLmdldEJpdChvcC5Cb3guZXh0cmFjdChib3gsIGluZGV4IC8gOCwgMSksIGluZGV4ICUgOCksICJFUlI6REVBRCIpOwogICAgZGlnIDEKICAgIGludGNfMyAvLyA4CiAgICAvCiAgICBkaWcgMQogICAgc3dhcAogICAgaW50Y18xIC8vIDEKICAgIGJveF9leHRyYWN0CiAgICBkaWcgMgogICAgaW50Y18zIC8vIDgKICAgICUKICAgIGdldGJpdAogICAgYXNzZXJ0IC8vIEVSUjpERUFECiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0MDgKICAgIC8vIG9wLkJveC5yZXBsYWNlKGJveCwgKHBlckJveCArIDcpIC8gOCArIGluZGV4ICogciwgZGF0YSk7CiAgICB1bmNvdmVyIDIKICAgIHB1c2hpbnQgNwogICAgKwogICAgaW50Y18zIC8vIDgKICAgIC8KICAgIHVuY292ZXIgMgogICAgdW5jb3ZlciAzCiAgICAqCiAgICArCiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0ODcKICAgIC8vIGVuZ2luZS5zZXQodGhpcy5zdGVtKG5hbWUpLCBwYWdlLCBhdCwgZGF0YSk7CiAgICBiIGxpc3RTZXRfYWZ0ZXJfaW5saW5lZF9zcmMvbGlzdC9lbmdpbmUuYWxnby50czo6c2V0QDQKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUubGlzdE1vdmVbcm91dGluZ10oKSAtPiB2b2lkOgpsaXN0TW92ZToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ5NQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X21vdmUiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMwogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNAogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNQogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNgogICAgZHVwCiAgICBsZW4KICAgIGludGNfMSAvLyAxCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmJvb2wKICAgIGludGNfMCAvLyAwCiAgICBnZXRiaXQKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDcKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzMgLy8gOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUwNgogICAgLy8gdGhpcy5zdGVtKG5hbWUpLAogICAgdW5jb3ZlciA2CiAgICBjYWxsc3ViIHN0ZW0KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQyNQogICAgLy8gY29uc3QgbWV0YSA9IG9wZW4oc3RlbSk7CiAgICBkdXAKICAgIGNhbGxzdWIgb3BlbgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDI2CiAgICAvLyBjb25zdCBpdGVtcyA9IHNwbGljZShzdGVtLCBtZXRhLCBmcm9tUGFnZSwgZmFsc2UsIGZyb21PZmZzZXQsIG4sIEJ5dGVzKCkpOwogICAgZHVwMgogICAgdW5jb3ZlciA5CiAgICBpbnRjXzAgLy8gMAogICAgdW5jb3ZlciAxMAogICAgdW5jb3ZlciAxMAogICAgYnl0ZWNfMCAvLyAweAogICAgY2FsbHN1YiBzcGxpY2UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQyNwogICAgLy8gc3BsaWNlKHN0ZW0sIG1ldGEsIHRvUGFnZSwgdG9GcmVzaCwgdG9PZmZzZXQsIDAsIGl0ZW1zKTsKICAgIGNvdmVyIDIKICAgIHVuY292ZXIgNQogICAgdW5jb3ZlciA1CiAgICB1bmNvdmVyIDUKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDYKICAgIGNhbGxzdWIgc3BsaWNlCiAgICBwb3AKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUxNAogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDk1CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfbW92ZSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUubGlzdERyb3Bbcm91dGluZ10oKSAtPiB2b2lkOgpsaXN0RHJvcDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUyMgogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X2Ryb3AiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTI0CiAgICAvLyBjb25zdCBsZWZ0ID0gZW5naW5lLmRyb3AodGhpcy5zdGVtKG5hbWUpLCBtYXhfYm94ZXMpOwogICAgc3dhcAogICAgY2FsbHN1YiBzdGVtCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQzOAogICAgLy8gY29uc3QgbWV0YSA9IHN0ZW0uY29uY2F0KEJ5dGVzKCIubWV0YSIpKTsKICAgIGJ5dGVjIDkgLy8gIi5tZXRhIgogICAgY29uY2F0CiAgICBkdXAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQzOQogICAgLy8gY29uc3QgW21ldGFMZW5ndGgsIGZvdW5kXSA9IG9wLkJveC5sZW5ndGgobWV0YSk7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ0MAogICAgLy8gYXNzZXJ0KGZvdW5kLCAiRVJSOk5FWElTVCIpOwogICAgYXNzZXJ0IC8vIEVSUjpORVhJU1QKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ0MQogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgMCwgQnl0ZXMuZnJvbUhleCgiODEiKSk7CiAgICBkaWcgMQogICAgaW50Y18wIC8vIDAKICAgIHB1c2hieXRlcyAweDgxCiAgICBib3hfcmVwbGFjZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGRpZyAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NDIKICAgIC8vIGNvbnN0IHBlckJveDogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfUEVSX0JPWCwgMik7CiAgICBwdXNoaW50IDUKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIGNvdmVyIDQKICAgIGRpZyAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NDMKICAgIC8vIGxldCBwYWdlczogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfUEFHRVMsIDIpOwogICAgcHVzaGludCAxNwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgY292ZXIgMwogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDQ0CiAgICAvLyBsZXQgaGlnaDogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfSElHSCwgNCk7CiAgICBwdXNoaW50cyAxMSA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIHVuY292ZXIgMgogICAgY292ZXIgNgoKbGlzdERyb3Bfd2hpbGVfdG9wQDI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NDcKICAgIC8vIHdoaWxlIChwYWdlcyA+IDAgJiYgbGVmdCA+IDApIHsKICAgIGRpZyAyCiAgICBieiBsaXN0RHJvcF9hZnRlcl93aGlsZUA1CiAgICBkaWcgNgogICAgYnogbGlzdERyb3BfYWZ0ZXJfd2hpbGVANQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDQ4CiAgICAvLyBlbnN1cmVCdWRnZXQoQlVER0VUX0RST1BfUEFHRSwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICBwdXNoaW50IDI0MAogICAgaW50Y18wIC8vIDAKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDQ5CiAgICAvLyBsZW5ndGggLT0gNDsKICAgIHN3YXAKICAgIHB1c2hpbnQgNAogICAgLQogICAgZHVwCiAgICBjb3ZlciAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZGlnIDQKICAgIHN3YXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1MAogICAgLy8gb3AuQm94LmRlbGV0ZShwYWdlTmFtZShzdGVtLCByZWFkKG1ldGEsIGxlbmd0aCwgMikpKTsKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEwNAogICAgLy8gcmV0dXJuIHN0ZW0uY29uY2F0KEJ5dGVzKCJbIikpLmNvbmNhdChkZWNpbWFsKGlkKSkuY29uY2F0KEJ5dGVzKCJdIikpOwogICAgZGlnIDYKICAgIGJ5dGVjIDEwIC8vICJbIgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjYWxsc3ViIGRlY2ltYWwKICAgIGNvbmNhdAogICAgYnl0ZWNfMyAvLyAiXSIKICAgIGNvbmNhdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDUwCiAgICAvLyBvcC5Cb3guZGVsZXRlKHBhZ2VOYW1lKHN0ZW0sIHJlYWQobWV0YSwgbGVuZ3RoLCAyKSkpOwogICAgYm94X2RlbAogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTEKICAgIC8vIHBhZ2VzIC09IDE7CiAgICB1bmNvdmVyIDIKICAgIGludGNfMSAvLyAxCiAgICAtCiAgICBjb3ZlciAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTIKICAgIC8vIGxlZnQgLT0gMTsKICAgIGRpZyA2CiAgICBpbnRjXzEgLy8gMQogICAgLQogICAgYnVyeSA3CiAgICBiIGxpc3REcm9wX3doaWxlX3RvcEAyCgpsaXN0RHJvcF9hZnRlcl93aGlsZUA1OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDU0CiAgICAvLyBvcC5Cb3gucmVzaXplKG1ldGEsIGxlbmd0aCk7CiAgICBkaWcgMwogICAgdW5jb3ZlciAyCiAgICBib3hfcmVzaXplCgpsaXN0RHJvcF93aGlsZV90b3BANjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1NQogICAgLy8gd2hpbGUgKGhpZ2ggPiAwICYmIGxlZnQgPiAwKSB7CiAgICBkdXAKICAgIGJ6IGxpc3REcm9wX2FmdGVyX3doaWxlQDkKICAgIGRpZyA1CiAgICBieiBsaXN0RHJvcF9hZnRlcl93aGlsZUA5CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTYKICAgIC8vIGVuc3VyZUJ1ZGdldChCVURHRVRfRFJPUF9TTE9UUywgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICBwdXNoaW50IDM0MAogICAgaW50Y18wIC8vIDAKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDU3CiAgICAvLyBjb25zdCBuOiB1aW50NjQgPSAoaGlnaCAtIDEpIC8gcGVyQm94OwogICAgaW50Y18xIC8vIDEKICAgIC0KICAgIGRpZyAzCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIC8KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEwOAogICAgLy8gcmV0dXJuIHN0ZW0uY29uY2F0KEJ5dGVzKCIuc2xvdHNbIikpLmNvbmNhdChkZWNpbWFsKG4pKS5jb25jYXQoQnl0ZXMoIl0iKSk7CiAgICBkaWcgNQogICAgYnl0ZWMgNiAvLyAiLnNsb3RzWyIKICAgIGNvbmNhdAogICAgZGlnIDEKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18zIC8vICJdIgogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTgKICAgIC8vIG9wLkJveC5kZWxldGUoc2xvdHNOYW1lKHN0ZW0sIG4pKTsKICAgIGJveF9kZWwKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDU5CiAgICAvLyBoaWdoID0gbiAqIHBlckJveDsKICAgICoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ2MAogICAgLy8gbGVmdCAtPSAxOwogICAgZGlnIDUKICAgIGludGNfMSAvLyAxCiAgICAtCiAgICBidXJ5IDYKICAgIGIgbGlzdERyb3Bfd2hpbGVfdG9wQDYKCmxpc3REcm9wX2FmdGVyX3doaWxlQDk6CiAgICB1bmNvdmVyIDMKICAgIHBvcAogICAgdW5jb3ZlciAzCiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ2MgogICAgLy8gaWYgKHBhZ2VzICsgaGlnaCA9PT0gMCAmJiBsZWZ0ID4gMCkgewogICAgZHVwMgogICAgKwogICAgYm56IGxpc3REcm9wX2FmdGVyX2lmX2Vsc2VAMTIKICAgIGRpZyAzCiAgICBieiBsaXN0RHJvcF9hZnRlcl9pZl9lbHNlQDEyCiAgICBwb3BuIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ2MwogICAgLy8gb3AuQm94LmRlbGV0ZShtZXRhKTsKICAgIGJveF9kZWwKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDY0CiAgICAvLyByZXR1cm4gMDsKICAgIGludGNfMCAvLyAwCiAgICBidXJ5IDEKCmxpc3REcm9wX2FmdGVyX2lubGluZWRfc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OmRyb3BAMTM6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo1MjUKICAgIC8vIHRoaXMubGVhdmVCdWRnZXQoKTsKICAgIGNhbGxzdWIgbGVhdmVCdWRnZXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUyMgogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X2Ryb3AiIH0pCiAgICBkdXAKICAgIGl0b2IKICAgIGJ5dGVjXzIgLy8gMHgxNTFmN2M3NQogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCmxpc3REcm9wX2FmdGVyX2lmX2Vsc2VAMTI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgc3dhcAogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExNgogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgYXQsIHUxNih2YWx1ZSkpOwogICAgdW5jb3ZlciAyCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ2NgogICAgLy8gd3JpdGUxNihtZXRhLCBPRkZfUEFHRVMsIHBhZ2VzKTsKICAgIHB1c2hpbnQgMTcKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExNgogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgYXQsIHUxNih2YWx1ZSkpOwogICAgdW5jb3ZlciAyCiAgICBib3hfcmVwbGFjZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDY3CiAgICAvLyB3cml0ZTMyKG1ldGEsIE9GRl9ISUdILCBoaWdoKTsKICAgIHB1c2hpbnQgMTEKICAgIHVuY292ZXIgMgogICAgY2FsbHN1YiB3cml0ZTMyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NjgKICAgIC8vIHJldHVybiAxOwogICAgaW50Y18xIC8vIDEKICAgIGJ1cnkgMQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTI0CiAgICAvLyBjb25zdCBsZWZ0ID0gZW5naW5lLmRyb3AodGhpcy5zdGVtKG5hbWUpLCBtYXhfYm94ZXMpOwogICAgYiBsaXN0RHJvcF9hZnRlcl9pbmxpbmVkX3NyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjpkcm9wQDEzCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLnJlY2xhaW1bcm91dGluZ10oKSAtPiB2b2lkOgpyZWNsYWltOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTMwCiAgICAvLyBAYWJpbWV0aG9kKCkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzMgLy8gOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUzMwogICAgLy8gVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTMyLTUzNQogICAgLy8gYXNzZXJ0KAogICAgLy8gICBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICJvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUzNi01NDMKICAgIC8vIGl0eG4KICAgIC8vICAgLnBheW1lbnQoewogICAgLy8gICAgIHNlbmRlcjogR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICAvLyAgICAgcmVjZWl2ZXI6IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgICBhbW91bnQsCiAgICAvLyAgICAgZmVlOiAwLAogICAgLy8gICB9KQogICAgLy8gICAuc3VibWl0KCk7CiAgICBpdHhuX2JlZ2luCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo1MzgKICAgIC8vIHNlbmRlcjogR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICBnbG9iYWwgQ3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTM5CiAgICAvLyByZWNlaXZlcjogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICB1bmNvdmVyIDIKICAgIGl0eG5fZmllbGQgQW1vdW50CiAgICBpdHhuX2ZpZWxkIFJlY2VpdmVyCiAgICBpdHhuX2ZpZWxkIFNlbmRlcgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTM2LTU0MgogICAgLy8gaXR4bgogICAgLy8gICAucGF5bWVudCh7CiAgICAvLyAgICAgc2VuZGVyOiBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIC8vICAgICByZWNlaXZlcjogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGFtb3VudCwKICAgIC8vICAgICBmZWU6IDAsCiAgICAvLyAgIH0pCiAgICBpbnRjXzEgLy8gMQogICAgaXR4bl9maWVsZCBUeXBlRW51bQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTQxCiAgICAvLyBmZWU6IDAsCiAgICBpbnRjXzAgLy8gMAogICAgaXR4bl9maWVsZCBGZWUKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUzNi01NDMKICAgIC8vIGl0eG4KICAgIC8vICAgLnBheW1lbnQoewogICAgLy8gICAgIHNlbmRlcjogR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICAvLyAgICAgcmVjZWl2ZXI6IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgICBhbW91bnQsCiAgICAvLyAgICAgZmVlOiAwLAogICAgLy8gICB9KQogICAgLy8gICAuc3VibWl0KCk7CiAgICBpdHhuX3N1Ym1pdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTMwCiAgICAvLyBAYWJpbWV0aG9kKCkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUub25seU5hbWVkQ3JlYXRvcigpIC0+IHZvaWQ6Cm9ubHlOYW1lZENyZWF0b3I6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNzMKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM3Mi0zNzUKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNzYKICAgIC8vIGFzc2VydCh0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgIT09IEJ5dGVzKCIiKSwgImNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQiKTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM3NgogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIGJ5dGVjXzAgLy8gIiIKICAgICE9CiAgICBhc3NlcnQgLy8gY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZAogICAgcmV0c3ViCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmFzc2VydENhblN0b3JlRGF0YSgpIC0+IHZvaWQ6CmFzc2VydENhblN0b3JlRGF0YToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM4MQogICAgLy8gdGhpcy5jb250cmFjdF90eXBlLnZhbHVlICE9PSBCeXRlcygic2NoZW1hIiksCiAgICBpbnRjXzAgLy8gMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NzAtNzMKICAgIC8vIGNvbnRyYWN0X3R5cGUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF90eXBlIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICAvLyB9KTsKICAgIGJ5dGVjIDUgLy8gImNvbnRyYWN0X3R5cGUiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozODEKICAgIC8vIHRoaXMuY29udHJhY3RfdHlwZS52YWx1ZSAhPT0gQnl0ZXMoInNjaGVtYSIpLAogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIGJ5dGVjIDExIC8vICJzY2hlbWEiCiAgICAhPQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzgwLTM4MwogICAgLy8gYXNzZXJ0KAogICAgLy8gICB0aGlzLmNvbnRyYWN0X3R5cGUudmFsdWUgIT09IEJ5dGVzKCJzY2hlbWEiKSwKICAgIC8vICAgInNjaGVtYSBjcmF0ZXMgY2Fubm90IHN0b3JlIG9iamVjdCBkYXRhIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gc2NoZW1hIGNyYXRlcyBjYW5ub3Qgc3RvcmUgb2JqZWN0IGRhdGEKICAgIHJldHN1YgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5hc3NlcnRDYW5TdG9yZVNjaGVtYSgpIC0+IHZvaWQ6CmFzc2VydENhblN0b3JlU2NoZW1hOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mzg4CiAgICAvLyB0aGlzLmNvbnRyYWN0X3R5cGUudmFsdWUgPT09IEJ5dGVzKCJzY2hlbWEiKSB8fAogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjcwLTczCiAgICAvLyBjb250cmFjdF90eXBlID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfdHlwZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIm9iamVjdCIpLAogICAgLy8gfSk7CiAgICBieXRlYyA1IC8vICJjb250cmFjdF90eXBlIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mzg4CiAgICAvLyB0aGlzLmNvbnRyYWN0X3R5cGUudmFsdWUgPT09IEJ5dGVzKCJzY2hlbWEiKSB8fAogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIGJ5dGVjIDExIC8vICJzY2hlbWEiCiAgICA9PQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mzg4LTM4OQogICAgLy8gdGhpcy5jb250cmFjdF90eXBlLnZhbHVlID09PSBCeXRlcygic2NoZW1hIikgfHwKICAgIC8vICAgdGhpcy5jb250cmFjdF90eXBlLnZhbHVlID09PSBCeXRlcygic2NoZW1hLW9iamVjdCIpLAogICAgYm56IGFzc2VydENhblN0b3JlU2NoZW1hX2Jvb2xfdHJ1ZUAyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozODkKICAgIC8vIHRoaXMuY29udHJhY3RfdHlwZS52YWx1ZSA9PT0gQnl0ZXMoInNjaGVtYS1vYmplY3QiKSwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo3MC03MwogICAgLy8gY29udHJhY3RfdHlwZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X3R5cGUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCJvYmplY3QiKSwKICAgIC8vIH0pOwogICAgYnl0ZWMgNSAvLyAiY29udHJhY3RfdHlwZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM4OQogICAgLy8gdGhpcy5jb250cmFjdF90eXBlLnZhbHVlID09PSBCeXRlcygic2NoZW1hLW9iamVjdCIpLAogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIGJ5dGVjIDE4IC8vICJzY2hlbWEtb2JqZWN0IgogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM4OC0zODkKICAgIC8vIHRoaXMuY29udHJhY3RfdHlwZS52YWx1ZSA9PT0gQnl0ZXMoInNjaGVtYSIpIHx8CiAgICAvLyAgIHRoaXMuY29udHJhY3RfdHlwZS52YWx1ZSA9PT0gQnl0ZXMoInNjaGVtYS1vYmplY3QiKSwKICAgIGJ6IGFzc2VydENhblN0b3JlU2NoZW1hX2Jvb2xfZmFsc2VAMwoKYXNzZXJ0Q2FuU3RvcmVTY2hlbWFfYm9vbF90cnVlQDI6CiAgICBpbnRjXzEgLy8gMQoKYXNzZXJ0Q2FuU3RvcmVTY2hlbWFfYm9vbF9tZXJnZUA0OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mzg3LTM5MQogICAgLy8gYXNzZXJ0KAogICAgLy8gICB0aGlzLmNvbnRyYWN0X3R5cGUudmFsdWUgPT09IEJ5dGVzKCJzY2hlbWEiKSB8fAogICAgLy8gICAgIHRoaXMuY29udHJhY3RfdHlwZS52YWx1ZSA9PT0gQnl0ZXMoInNjaGVtYS1vYmplY3QiKSwKICAgIC8vICAgInNjaGVtYSBkb2N1bWVudHMgcmVxdWlyZSBjb250cmFjdF90eXBlICdzY2hlbWEnIG9yICdzY2hlbWEtb2JqZWN0JyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIHNjaGVtYSBkb2N1bWVudHMgcmVxdWlyZSBjb250cmFjdF90eXBlICdzY2hlbWEnIG9yICdzY2hlbWEtb2JqZWN0JwogICAgcmV0c3ViCgphc3NlcnRDYW5TdG9yZVNjaGVtYV9ib29sX2ZhbHNlQDM6CiAgICBpbnRjXzAgLy8gMAogICAgYiBhc3NlcnRDYW5TdG9yZVNjaGVtYV9ib29sX21lcmdlQDQKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc3RlbShuYW1lOiBieXRlcykgLT4gYnl0ZXM6CnN0ZW06CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozOTgKICAgIC8vIHByaXZhdGUgc3RlbShuYW1lOiBzdHJpbmcpOiBieXRlcyB7CiAgICBwcm90byAxIDEKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM5OQogICAgLy8gdGhpcy5vbmx5TmFtZWRDcmVhdG9yKCk7CiAgICBjYWxsc3ViIG9ubHlOYW1lZENyZWF0b3IKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQwMAogICAgLy8gdGhpcy5hc3NlcnRDYW5TdG9yZURhdGEoKTsKICAgIGNhbGxzdWIgYXNzZXJ0Q2FuU3RvcmVEYXRhCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MDMKICAgIC8vIG9wLmV4dHJhY3Qoc3RlbSwgMCwgMikgIT09IEJ5dGVzKCJvXyIpLAogICAgZnJhbWVfZGlnIC0xCiAgICBleHRyYWN0IDAgMgogICAgYnl0ZWMgNCAvLyAib18iCiAgICAhPQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDAyLTQwNQogICAgLy8gYXNzZXJ0KAogICAgLy8gICBvcC5leHRyYWN0KHN0ZW0sIDAsIDIpICE9PSBCeXRlcygib18iKSwKICAgIC8vICAgIm9fIGJveGVzIGFyZSB3cml0dGVuIHdpdGggc2V0IiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb18gYm94ZXMgYXJlIHdyaXR0ZW4gd2l0aCBzZXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQwNgogICAgLy8gcmV0dXJuIHN0ZW07CiAgICBmcmFtZV9kaWcgLTEKICAgIHJldHN1YgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5sZWF2ZUJ1ZGdldCgpIC0+IHZvaWQ6CmxlYXZlQnVkZ2V0OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDIyCiAgICAvLyA3MDAgKiAoR2xvYmFsLmdyb3VwU2l6ZSAtIFR4bi5ncm91cEluZGV4IC0gMSkgKyAyMCwKICAgIGdsb2JhbCBHcm91cFNpemUKICAgIHR4biBHcm91cEluZGV4CiAgICAtCiAgICBpbnRjXzEgLy8gMQogICAgLQogICAgcHVzaGludCA3MDAKICAgICoKICAgIHB1c2hpbnQgMjAKICAgICsKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQyMwogICAgLy8gT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MjEtNDI0CiAgICAvLyBlbnN1cmVCdWRnZXQoCiAgICAvLyAgIDcwMCAqIChHbG9iYWwuZ3JvdXBTaXplIC0gVHhuLmdyb3VwSW5kZXggLSAxKSArIDIwLAogICAgLy8gICBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0LAogICAgLy8gKTsKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgcmV0c3ViCg==","clear":"I3ByYWdtYSB2ZXJzaW9uIDEzCiNwcmFnbWEgdHlwZXRyYWNrIGZhbHNlCiNwcmFnbWEgYXV0b3NhbHQgZmFsc2UKCi8vIEBhbGdvcmFuZGZvdW5kYXRpb24vYWxnb3JhbmQtdHlwZXNjcmlwdC9iYXNlLWNvbnRyYWN0LmQudHM6OkJhc2VDb250cmFjdC5jbGVhclN0YXRlUHJvZ3JhbSgpIC0+IHVpbnQ2NDoKbWFpbjoKICAgIHB1c2hpbnQgMQogICAgcmV0dXJuCg=="},"byteCode":{"approval":"DSAGAAECCIAQACYTAA1jb250cmFjdF9uYW1lBBUffHUBXQJvXw1jb250cmFjdF90eXBlBy5zbG90c1sNc2NoZW1hX2FwcF9pZAtzY2hlbWFfaGFzaAUubWV0YQFbBnNjaGVtYQJkXwJ2XwIAKgQZFmuTBm9iamVjdAMGgQENc2NoZW1hLW9iamVjdDEYQE4pKGcnBScQZycHImcnCChnggIIcHJvdG9jb2wKc3RvcmVraXQvMWcxG0GmAzEZFEQxGESCHAQE1WoaBPLMxvIEDwZW6gQlP7ILBG3aoDMECFSrJQRffrm8BPSqmlgE/f2E5AQkGOqmBKvlwyEEcvogWwTSpiKaBFpHzVMEXPk9nwSoYXzNBMCFCu4EjokAuQRue3i6BFOGyScEUwE72wR3DwNDBPxBMr0Ev5knCASM+os4BPNARboEGJz91ARO/1FtNhoAjhwCSgJpApwCsQLgAvMDLQN3A5IDpgPqBBMENQRHBFoEZgTCBOsFMAWMBbUGHgbjCQMKxAuEC/QM5wAigQUxGY4CACwAAQAxGEQxADIJEkQhBUQyCnMKSBREsTIKMglJsgkisgiyB7IAI7IQIrIBsyNDMRgUQ4oCAIv+gQoISTIMDUFOsYEGshCBBbIZJxGyHicRsh+L/40CAAkAA7NCPzIAsgFCDSKyAUIXiYoBAYv/gQoYgAowMTIzNDU2Nzg5TCNYi/+BCgxBAomL/4EKCohHTFCJigMAi/+BgICAgBAMRIv/FlcEBIv9i/5PAruJigEBi/8nCVBJvUUBREkiI7qAAQESRImKBwEiKIH0AyKIswKL+iMkuhdJQcYFi/8VSwEYQLQFI0SL+oERJLoXTIv6vUiL+oETJLoXgQSL+wsITgOL/EDAA04Di/tLAgxEi/pLA4EEukkiWYv5JwpQTIjnAlArUElOAowAJFlJTgaL/Yv+CEsBDkSL/gmL/xVPA0lOAwoISU4GSUsCC0mMASEEDkSL/UsCC0lOAk4Hi/5PAwtJTgdPA08DTwK6TgRAggFPBEhPBEiLALxIi/pPAoEEKNJMgQQJi/pM0yMJFlcGAov6gRFPAruL+oMCBwS6F08CCE8CCYv6gQdPAoivBIwAiU8CSEsFSwcNQQqLAIsB04sATwVPBYv/0ksDSwUMQQqLAIsB00wkCEsDFlcGAov6TgK7Qq0Bi/tPA0lOAg5Ei/qBDyS6F0mB//8DDERPAoEECElOBYv6TNNJFlcGAoACAABQi/pLBSJPA9JJIwgWVwYCi/qBD08Cu4v5JwpQTIiJB1ArUCK5RCMITELlBCJCswU2GgFJIlkkCEsBFRJEVwIAMQAyCRJESSgTRClMZyNDNhoBSSJZJAhLARUSRFcCAEkxADIJEkQnEBJAGEknEhJADEknCxJBECNEJwVMZyNDIkIPNhoBSRUlEkQXMQAyCRJEJwdMZyNDNhoBSSJZJAhLARUSRFcCAEkxADIJEkQVSU4CQQ5LAYEgEkEQI0QnCExnI0MiQg8iJwhlREkVFlcGAkxQKkxQsCNDNhoBSRWBIBJENhoCSSJZJAhLARUSRFcCAIj6J4ikKEkVSUSBiA4ORCcMTwJQSb1FARRESbxITL8jQzYaAUkVgSASRDYaAkkiWSQISwEVEkRXAgCIhieIsCcnDE8CUEm9REsCFUlESYGIDg5ESwK+SExPAgiBgIACDkRPAlBLAbxIvyNDNhoBSRWBIBJEiJImJwxMUEm9RQFBBkm8SCNDNhoBSRUjEkQiUzEAMgkSRHYLI0M2GgFJIlkkCEsBFRJEVwIANhoCSSJZJAhLARUSRFcCAIiGJUsBFUlEgT4OREkVgSASRCcNTwJQSb1FARRESbxITL8jQzYaAUkiWSQISwEVEkRXAgAnDUxQSb1FAUS+SEkVFlcGAkxQKkxQsCNDNhoBSSJZJAhLARUSRFcCAIjMIycNTFBJvUUBQQZJvEgjQyIpZURJFRZXBgJMUCpMULAjQyInBWVESRUWVwYCTFAqTFCwI0MiJwdlRBYqTFCwI0M2GgFJIlkkCEsBFRJEVwIANhoCSSJZJAhLARUSRFcCADEAMgkSRIiWIiIpZUQoE0QnBEsCUEm8SEsBv0kVTAFLAhUWVwYCTwNQTwIWJw5MUE8CUExQJw9MULAjQzYaAUkiWSQISwEVEkRXAgAnBExQSb1FAUS+SEkVFlcGAkxQKkxQsCNDNhoBSSJZJAhLARUSRFcCAEkxADIJEkSIqiAiKWVEKBNEJwRMUEm9RQFBMEm8SEsBSRUWVwYCTFCABkzIWJYAAkxQsCNDNhoBSSJZJAhLARUSRFcCADYaAkkiWSQISwEVEkRXAgAxADIJEkSIgh8iKWVEKBNEJwRLAlBJvEhLAb9JFUwBSwIVFlcGAk8DUE8CFicOTFBPAlBMUCcPTFCwI0M2GgFJIlkkCEsBFRJEVwIAJwRMUEm9RQFEvkhJFRZXBgJMUCpMULAjQzYaAUkiWSQISwEVEkRXAgA2GgJJIlkkCEsBFRJEVwIAMQAyCRJEiPgcIillRCgTRCcESwJQSb1FAURJvkhLAlBLAbxISwFMv71ITAFLAhUWVwYCTwNQTwIWJw5MUE8CUExQJw9MULAjQzYaAUkiWSQISwEVEkRXAgA2GgJJFSUSRBdJTgI2GgNJFSUSRBdOAjYaBEkiWSQISwEVEkRXAgBOAkyIxhtMIQQOQfoBSwIhBAxB6gFLA0sDCEHaASNESwJBEEsDgQQOQbYBI0RLAkCKASJMJwlQSb1FARRETwJJTgIVgRUISrlITwUWVwYCgAEBTFBPBRZXBgJQTwQWVwYCUIEMr1BMFlcGAlBPAlAiTLuIjhojQyVLAwsjCIGAgAFMCkKfASJCtQEiQtkBKEcENhoBSSJZJAhLARUSRFcCADYaAkkVJRJEF0w2GgNJFSMSRCJTTDYaBEkVJRJEF0w2GgVJIlkkCEsBFRJEVwIATDYaBkkiWSQISwEVEkRXAgBOAoiGGElOAoiPGkcCIyS6F0kUgQRMTU4DgQMkuhdByAZHAoEDJLoXTgOBBSS6F0lOB4EHCCUKTEsCFUlOA0sGGED6BUsCSwULSwgVSwcLEkHcBSNESYMCCwS6F0UQIkwiTgVLAUsEDEGIBIHAAiKI0R1LBEsCSU4CSwpJTgRYF0lOC0lLFg5ESUsPSU4DGElOA0UWSwEKSw4nBlBMiMEdUCtQSU4FvUlOBEUbRRZMCUsITwMJTwMKSgxMTgJNgS0LgYQCCCKI/x5BtgJJIksFuk4CIk4FSxNLBghJSxAMQWZLBEsIDEFYSwhLBUsNWBdLDUsICBJBOE8DSUsCUxRETCNUTgJPBSMITgVPA0sKCE4DQndPDEsHCElFFksWDUEISxRFFksKC0sFCE4FSxZAUklLBrlISSJPBLtPBUsJC08FSwEJSwxPCUlOBEsDWE8ETgK7CE4FQucDSxJLBgxBUUlLBtNCXUsDr04CQrECRQFFAUUBTwJITwJITwRITwRISYELSwyIwSBJIyS6F0EwTwJITwJMSwVLBUsFIk8GiI8gSIjqESNDTwNISYMCBwS6F08CFU8DCgiBB0yIrSFCNyJC2wVPBBUUREKBAShHCTYaAUkiWSQISwEVEkRXAgA2GgJJFSUSRBdMNhoDSRUlEkQXTDYaBEkVJRJEF04DNhoFSSJZJAhLARUSRFcCAE4DiOgPSYipIklOBCMkuhdJTgRJFEsBgQRPAk1OBECQBUUBRQFLBEsEgQMkuhdBrgRLBEmBAyS6F0UNgQUkuhdJRQ6BBwglCkUQSRVJRQlLAxgURCJFEUsQSwgMQdIDgcACIojXJUlLEUlOAksFSU4EWBdJRRJJSxBJTgMYSU4DRRNMCksFJwZQTIi5JVArUElOBUm9REsVSU4DCUsSCklFEksDSwEMRE8DCUsNTwQJTwQKSgxMTgJNgTILgYQCCCKIkyciTwK6TCJFCUsPSwkISUUMSw0MQWRLEksKDEFWSUsTSwZYF0sRSwoIEkE4TElLC0lOA1NETCJUTEsIIwhFCUsSSwUIRRNCeUsMQTRLDCMJSUUNSwJMU0AagYwBIojRKEsLRQ1CN0sMQBBFAUy8SEK1A08CSSJPBLtLC0sNC0sRCNNC2wNGAksBQCxLAkmDAgcEuhdLBRVLAwoJgQdMiJUoiMoKI0NLBhUURElLBk8EIk8FSwooiOEnQqkFNhoBSSJZJAhLARUSRFcCADYaAkkVJRJEF0w2GgNJFSUSRBdMNhoESSJZJAhLARUSRFcCAEyIhAlJTgKIkSlJgQMkuhdJQEhISSMkuhdPAklOAhVMCk8DTwNPBSJPBk8FTwaIsSlIiMgII0NPBUhPAkkVTwJJTgISRE8CgQUkuhdPBElOAksBGE8CSwIKTwUnBlBMiMkrUCtQSb1FAURLASUKSwFMI7pLAiUYU0RPAoEHCCUKTwJPAwsITwK7Qq0BNhoBSSJZJAhLARUSRFcCADYaAkkVJRJEFzYaA0kVJRJEFzYaBEkVJRJEFzYaBUkVJRJEFzYaBkkVIxJEIlM2GgdJFSUSRBdPBojcBUmItSxKTwkiTwpPCiiInyxOAk8FTwVPBSJPBoi7LEiIvgUjQzYaAUkiWSQISwEVEkRXAgA2GgJJFSUSRBdMiNoESU4CJwlQSU4CSb1ESwEigAGBu0sBgQUkuhdOBEsBgREkuhdOA0yDAgsEuhdPAk4GSwJBaEsGQWCB8AEiiKEwTIEECUlOAksETCS6F0sGJwpQTIjhL1ArULxITwIjCU4CSwYjCUUHQmtLA08C00lBVksFQU6B1AIiiJkxIwlLA0lOAgpLBScGUEsBiNEwUCtQvEgLSwUjCUUGQldPA0hPA0hKCEAsSwNBJEYCvEgiRQGImgJJFipMULAjQ0wWVwYCTwJJTgKBEU8Cu4ELTwKIhzEjRQFCRzYaAUkVJRJEFzEAMgkSRLEyCjIJTwKyCLIHsgAjshAisgGzI0MxADIJEkQiKWVEKBNEiSInBWVEJwsTRIkiJwVlRCcLEkAUIicFZUQnEhJBBiNEiSJCBYoBAYhpiFGL/1cAAicEE0SL/4kyBDEWCSMJgbwFC4EUCCKIxzSJ","clear":"DYEBQw=="},"compilerInfo":{"compiler":"puya","compilerVersion":{"major":5,"minor":10,"patch":1}},"events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]},{"name":"Removed","args":[{"type":"string","name":"path"}]}],"templateVariables":{"DELETABLE":{"type":"AVMUint64"}}}';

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
  set_schema: void;
  append_schema: void;
  remove_schema: void;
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
    definitions: Array<{ key: AVMBytes; value: AVMBytes }>;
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
    set_schema: (
      methodParams: TypedMethodParams<{
        hash: Uint8Array;
        document: Uint8Array;
      }>,
    ): MethodParams<CrateReturnTypes["set_schema"]> => {
      return this.getParams<CrateReturnTypes["set_schema"]>({
        method: "set_schema",
        ...methodParams,
        methodArgs: [methodParams.args.hash, methodParams.args.document],
      });
    },
    append_schema: (
      methodParams: TypedMethodParams<{ hash: Uint8Array; chunk: Uint8Array }>,
    ): MethodParams<CrateReturnTypes["append_schema"]> => {
      return this.getParams<CrateReturnTypes["append_schema"]>({
        method: "append_schema",
        ...methodParams,
        methodArgs: [methodParams.args.hash, methodParams.args.chunk],
      });
    },
    remove_schema: (
      methodParams: TypedMethodParams<{ hash: Uint8Array }>,
    ): MethodParams<CrateReturnTypes["remove_schema"]> => {
      return this.getParams<CrateReturnTypes["remove_schema"]>({
        method: "remove_schema",
        ...methodParams,
        methodArgs: [methodParams.args.hash],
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
    set_schema: async (
      methodParams: TypedMethodParams<{
        hash: Uint8Array;
        document: Uint8Array;
      }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["set_schema"];
    }> => {
      return this.methodCall({
        method: "set_schema",
        ...methodParams,
        methodArgs: [methodParams.args.hash, methodParams.args.document],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    append_schema: async (
      methodParams: TypedMethodParams<{ hash: Uint8Array; chunk: Uint8Array }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["append_schema"];
    }> => {
      return this.methodCall({
        method: "append_schema",
        ...methodParams,
        methodArgs: [methodParams.args.hash, methodParams.args.chunk],
        onComplete: algosdk.OnApplicationComplete.NoOpOC,
      });
    },
    remove_schema: async (
      methodParams: TypedMethodParams<{ hash: Uint8Array }>,
    ): Promise<{
      result: MethodExecutionResult;
      returnValue: CrateReturnTypes["remove_schema"];
    }> => {
      return this.methodCall({
        method: "remove_schema",
        ...methodParams,
        methodArgs: [methodParams.args.hash],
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
      definitions: {
        value: async (key: AVMBytes): Promise<AVMBytes> => {
          return this.getState.map.value("definitions", key);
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
