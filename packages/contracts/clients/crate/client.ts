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
  '{"name":"Crate","structs":{},"methods":[{"name":"set_contract_name","args":[{"type":"byte[]","name":"name"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Set the required human-readable contract name. Creator only.","events":[],"recommendations":{}},{"name":"set_contract_type","args":[{"type":"byte[]","name":"contract_type"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Set the contract type to `object` or `schema`. Creator only.","events":[],"recommendations":{}},{"name":"set_schema_app_id","args":[{"type":"uint64","name":"app_id"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Bind the schema app, or clear the binding with 0. Creator only. The app\\nis expected to be a Crate instance of type `schema`.","events":[],"recommendations":{}},{"name":"get_contract_name","args":[],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the human-readable contract name, or empty bytes if unset.","events":[],"recommendations":{}},{"name":"get_contract_type","args":[],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the contract type, `object` or `schema`.","events":[],"recommendations":{}},{"name":"get_schema_app_id","args":[],"returns":{"type":"uint64"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"desc":"Return the bound schema app id, or 0 if unbound.","events":[],"recommendations":{}},{"name":"set","args":[{"type":"string","name":"path"},{"type":"string","name":"value"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Write a JSON-envelope value to `path`. Creator only.","events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]}],"recommendations":{}},{"name":"get","args":[{"type":"string","name":"path"}],"returns":{"type":"string"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"events":[],"recommendations":{}},{"name":"remove","args":[{"type":"string","name":"path"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Delete the box at `path`, if there is one. Creator only.","events":[{"name":"Removed","args":[{"type":"string","name":"path"}]}],"recommendations":{}},{"name":"set_bytes","args":[{"type":"string","name":"path"},{"type":"byte[]","name":"value"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Write raw ARC-4 bytes to `path`, for a path that the schema covers. The\\nboxes are the ones that `set` writes; only the type of the value differs.","events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]}],"recommendations":{}},{"name":"get_bytes","args":[{"type":"string","name":"path"}],"returns":{"type":"byte[]"},"actions":{"create":[],"call":["NoOp"]},"readonly":true,"events":[],"recommendations":{}},{"name":"concat","args":[{"type":"string","name":"path"},{"type":"string","name":"value"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Append `value` to the box at `path`, which must exist. Creator only.","events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]}],"recommendations":{}},{"name":"list_create","args":[{"type":"string","name":"name"},{"type":"uint64","name":"item_size"},{"type":"uint64","name":"record_size"},{"type":"string","name":"record_type"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Create the empty list `name`. `item_size` is the width of an item of\\nits sequence and `record_size` the size of a record of its slot store;\\none of the two may be 0. `record_type` is the ARC-4 type of a record,\\nkept for readers. Creator only.","events":[],"recommendations":{}},{"name":"list_insert","args":[{"type":"string","name":"name"},{"type":"uint64","name":"page"},{"type":"bool","name":"fresh"},{"type":"uint64","name":"offset"},{"type":"byte[]","name":"items"},{"type":"byte[]","name":"records"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Add to the list `name`. With a sequence, `items` go to `offset` of\\npage `page` of the directory; with `fresh`, a new page is first put\\nat that place. With a slot store, `items` are slot ids and `records`\\nthe records that they get. Creator only.","events":[],"recommendations":{}},{"name":"list_remove","args":[{"type":"string","name":"name"},{"type":"uint64","name":"page"},{"type":"uint64","name":"offset"},{"type":"uint64","name":"n"},{"type":"byte[]","name":"ids"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Remove from the list `name`. With a sequence: `n` items at `offset`\\nof page `page`, and the slots that they name. Without one: the slots\\nnamed by `ids`. Creator only.","events":[],"recommendations":{}},{"name":"list_set","args":[{"type":"string","name":"name"},{"type":"uint64","name":"page"},{"type":"uint64","name":"at"},{"type":"byte[]","name":"data"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Overwrite in the list `name`. With a slot store: the record of the\\nlive slot `at`. Without one: the items at `at` of page `page`.\\nCreator only.","events":[],"recommendations":{}},{"name":"list_move","args":[{"type":"string","name":"name"},{"type":"uint64","name":"from_page"},{"type":"uint64","name":"from_offset"},{"type":"uint64","name":"n"},{"type":"uint64","name":"to_page"},{"type":"bool","name":"to_fresh"},{"type":"uint64","name":"to_offset"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Move `n` items of the sequence of the list `name`. The target is\\nnamed as the directory is once the items are taken out. Creator only.","events":[],"recommendations":{}},{"name":"list_drop","args":[{"type":"string","name":"name"},{"type":"uint64","name":"max_boxes"}],"returns":{"type":"uint64"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Delete up to `max_boxes` boxes of the list `name`, the meta box last.\\nReturns 1 while boxes are left; call again until it returns 0. Creator\\nonly.","events":[],"recommendations":{}},{"name":"reclaim","args":[{"type":"uint64","name":"amount"}],"returns":{"type":"void"},"actions":{"create":[],"call":["NoOp"]},"readonly":false,"desc":"Send `amount` microAlgo from the app account to the creator. Creator only.","events":[],"recommendations":{}}],"arcs":[22,28],"desc":"Object Storage on Algorand\\n\\nA StoreKit crate that only its creator can write. Each box is one path of\\nthe stored document: the box name is `o_<path>`.\\n\\nEvery write leaves an ARC-28 event. `Written(string,uint64,byte[32])`\\ncarries the path, the length of the box after the call and the SHA-256 of\\nthe bytes that the call wrote; `Removed(string)` carries the path of a box\\nthat the call deleted. The values themselves are in the call arguments.\\n\\nA crate also holds lists: sequences of fixed-size records and byte\\nstrings larger than a box. Every list layout is the one engine of\\n`list/engine.algo.ts` behind the `list_*` calls, and its boxes are named\\n`<prefix><path>.meta`, `<prefix><path>[n]` and `<prefix><path>.slots[n]`\\nwith a prefix other than `o_`. A list is read from its boxes; the list\\ncalls leave no event.","networks":{},"state":{"schema":{"global":{"ints":1,"bytes":3},"local":{"ints":0,"bytes":0}},"keys":{"global":{"contract_name":{"keyType":"AVMString","valueType":"AVMBytes","key":"Y29udHJhY3RfbmFtZQ==","desc":"Human-readable name of this instance, for example `bear-store`. Empty when unset."},"contract_type":{"keyType":"AVMString","valueType":"AVMBytes","key":"Y29udHJhY3RfdHlwZQ==","desc":"`object`: the boxes hold a document. `schema`: the boxes hold a JSON\\nSchema document that `object` stores point to with `schema_app_id`."},"schema_app_id":{"keyType":"AVMString","valueType":"AVMUint64","key":"c2NoZW1hX2FwcF9pZA==","desc":"The Crate app of type `schema` whose boxes hold the JSON Schema of this\\nstore; 0 when the store has no schema. Clients watch this value and the\\nboxes of the schema app; the contract keeps no hash."},"protocol":{"keyType":"AVMString","valueType":"AVMBytes","key":"cHJvdG9jb2w=","desc":"Protocol declaration, `storekit/1`: tells explorers and indexers that\\nthis app is a StoreKit store whose boxes are `o_<path>` and whose\\nmutations are the `set`, `set_bytes`, `remove` and `concat` calls, so\\nits state at any round can be rebuilt by replaying them. Written on\\ncreate, never changed."}},"local":{},"box":{}},"maps":{"global":{},"local":{},"box":{"public":{"keyType":"AVMString","valueType":"AVMString","desc":"Boxes that hold a JSON-envelope value as UTF-8 text. Paths that the\\ncaller\'s JSON Schema does not cover are written with `set` and read with\\n`get`.","prefix":"b18="},"bin":{"keyType":"AVMString","valueType":"AVMBytes","desc":"The same boxes as `public`, read and written as raw bytes. Paths that the\\ncaller\'s JSON Schema covers hold ARC-4 bytes, written with `set_bytes`, so\\nthat another contract can decode the box without a JSON envelope.","prefix":"b18="}}}},"bareActions":{"create":["NoOp"],"call":["DeleteApplication"]},"sourceInfo":{"approval":{"sourceInfo":[{"pc":[435,1734,2117,2270,2561,2700],"errorMessage":"ERR:DATALEN"},{"pc":[2336,2354,2437,2737,2752],"errorMessage":"ERR:DEAD"},{"pc":[775,1485],"errorMessage":"ERR:EXISTS"},{"pc":[365,543],"errorMessage":"ERR:FULL"},{"pc":[1908],"errorMessage":"ERR:INUSE"},{"pc":[392,401,2924],"errorMessage":"ERR:NEXIST"},{"pc":[475,516,702],"errorMessage":"ERR:OOB"},{"pc":[716],"errorMessage":"ERR:PAGEID"},{"pc":[1454,1469],"errorMessage":"ERR:SIZE"},{"pc":[1785],"errorMessage":"ERR:SKIP"},{"pc":[895,915,935,985,1099,1180,1309,3186],"errorMessage":"check GlobalState exists"},{"pc":[988,1102,1183,1312,3189],"errorMessage":"contract_name is required"},{"pc":[811],"errorMessage":"contract_name must not be empty"},{"pc":[860],"errorMessage":"contract_type must be \'object\' or \'schema\'"},{"pc":[791,822,949,965,1037,1078,1144,1160,1232,1273,1289,1374,1413,1575,1622,1639,2129,2176,2584,2620,2777,2889],"errorMessage":"invalid array length header"},{"pc":[1603,2831],"errorMessage":"invalid number of bytes for arc4.bool"},{"pc":[798,829,956,972,1044,1085,1151,1167,1239,1280,1296,1381,1420,1582,1629,1646,2136,2183,2591,2627,2784,2896],"errorMessage":"invalid number of bytes for arc4.dynamic_array<arc4.uint8>"},{"pc":[878,1392,1404,1593,1614,2147,2157,2167,2602,2612,2795,2804,2813,2822,2841,2907,3144],"errorMessage":"invalid number of bytes for arc4.uint64"},{"pc":[3197],"errorMessage":"o_ boxes are written with set"},{"pc":[213,807,839,885,981,1095,1176,1305,3151,3182],"errorMessage":"only the creator can call this"},{"pc":[223],"errorMessage":"remove every box before deleting"},{"pc":[1055,1250,1321],"errorMessage":"the box does not exist"}],"pcOffsetMethod":"cblocks"},"clear":{"sourceInfo":[],"pcOffsetMethod":"none"}},"source":{"approval":"I3ByYWdtYSB2ZXJzaW9uIDExCiNwcmFnbWEgdHlwZXRyYWNrIGZhbHNlCgovLyBAYWxnb3JhbmRmb3VuZGF0aW9uL2FsZ29yYW5kLXR5cGVzY3JpcHQvYXJjNC9pbmRleC5kLnRzOjpDb250cmFjdC5hcHByb3ZhbFByb2dyYW0oKSAtPiB1aW50NjQ6Cm1haW46CiAgICBpbnRjYmxvY2sgMCAxIDIgOCAyMDQ4IFRNUExfREVMRVRBQkxFCiAgICBieXRlY2Jsb2NrIDB4ICJjb250cmFjdF9uYW1lIiAiXSIgIm9fIiAweDE1MWY3Yzc1ICIuc2xvdHNbIiAiY29udHJhY3RfdHlwZSIgInNjaGVtYV9hcHBfaWQiICIubWV0YSIgIlsiIDB4MDAyYSAweDE5MTY2YjkzICJvYmplY3QiIDB4MDY4MTAxCiAgICB0eG4gQXBwbGljYXRpb25JRAogICAgYm56IG1haW5fYWZ0ZXJfaWZfZWxzZUAyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYzCiAgICAvLyBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIGJ5dGVjXzAgLy8gIiIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NzAtNzMKICAgIC8vIGNvbnRyYWN0X3R5cGUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF90eXBlIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICAvLyB9KTsKICAgIGJ5dGVjIDYgLy8gImNvbnRyYWN0X3R5cGUiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo3MgogICAgLy8gaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICBieXRlYyAxMiAvLyAib2JqZWN0IgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NzAtNzMKICAgIC8vIGNvbnRyYWN0X3R5cGUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF90eXBlIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygib2JqZWN0IiksCiAgICAvLyB9KTsKICAgIGFwcF9nbG9iYWxfcHV0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4MC04MwogICAgLy8gc2NoZW1hX2FwcF9pZCA9IEdsb2JhbFN0YXRlPHVpbnQ2ND4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfYXBwX2lkIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiAwLAogICAgLy8gfSk7CiAgICBieXRlYyA3IC8vICJzY2hlbWFfYXBwX2lkIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6ODIKICAgIC8vIGluaXRpYWxWYWx1ZTogMCwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4MC04MwogICAgLy8gc2NoZW1hX2FwcF9pZCA9IEdsb2JhbFN0YXRlPHVpbnQ2ND4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfYXBwX2lkIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiAwLAogICAgLy8gfSk7CiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6OTItOTUKICAgIC8vIHByb3RvY29sID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAicHJvdG9jb2wiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCJzdG9yZWtpdC8xIiksCiAgICAvLyB9KTsKICAgIHB1c2hieXRlc3MgInByb3RvY29sIiAic3RvcmVraXQvMSIKICAgIGFwcF9nbG9iYWxfcHV0CgptYWluX2FmdGVyX2lmX2Vsc2VAMjoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQ1CiAgICAvLyBleHBvcnQgY2xhc3MgQ3JhdGUgZXh0ZW5kcyBDb250cmFjdCB7CiAgICB0eG4gTnVtQXBwQXJncwogICAgYnogbWFpbl9iYXJlX3JvdXRpbmdAMjgKICAgIHR4biBPbkNvbXBsZXRpb24KICAgICEKICAgIGFzc2VydAogICAgdHhuIEFwcGxpY2F0aW9uSUQKICAgIGFzc2VydAogICAgcHVzaGJ5dGVzcyAweDA0ZDU2YTFhIDB4ZjJjY2M2ZjIgMHgwZjA2NTZlYSAweGQyYTYyMjlhIDB4NWE0N2NkNTMgMHg1Y2Y5M2Q5ZiAweGE4NjE3Y2NkIDB4YzA4NTBhZWUgMHg4ZTg5MDBiOSAweDZlN2I3OGJhIDB4NTM4NmM5MjcgMHg1MzAxM2JkYiAweDc3MGYwMzQzIDB4ZmM0MTMyYmQgMHhiZjk5MjcwOCAweDhjZmE4YjM4IDB4ZjM0MDQ1YmEgMHgxODljZmRkNCAweDRlZmY1MTZkIC8vIG1ldGhvZCAic2V0X2NvbnRyYWN0X25hbWUoYnl0ZVtdKXZvaWQiLCBtZXRob2QgInNldF9jb250cmFjdF90eXBlKGJ5dGVbXSl2b2lkIiwgbWV0aG9kICJzZXRfc2NoZW1hX2FwcF9pZCh1aW50NjQpdm9pZCIsIG1ldGhvZCAiZ2V0X2NvbnRyYWN0X25hbWUoKWJ5dGVbXSIsIG1ldGhvZCAiZ2V0X2NvbnRyYWN0X3R5cGUoKWJ5dGVbXSIsIG1ldGhvZCAiZ2V0X3NjaGVtYV9hcHBfaWQoKXVpbnQ2NCIsIG1ldGhvZCAic2V0KHN0cmluZyxzdHJpbmcpdm9pZCIsIG1ldGhvZCAiZ2V0KHN0cmluZylzdHJpbmciLCBtZXRob2QgInJlbW92ZShzdHJpbmcpdm9pZCIsIG1ldGhvZCAic2V0X2J5dGVzKHN0cmluZyxieXRlW10pdm9pZCIsIG1ldGhvZCAiZ2V0X2J5dGVzKHN0cmluZylieXRlW10iLCBtZXRob2QgImNvbmNhdChzdHJpbmcsc3RyaW5nKXZvaWQiLCBtZXRob2QgImxpc3RfY3JlYXRlKHN0cmluZyx1aW50NjQsdWludDY0LHN0cmluZyl2b2lkIiwgbWV0aG9kICJsaXN0X2luc2VydChzdHJpbmcsdWludDY0LGJvb2wsdWludDY0LGJ5dGVbXSxieXRlW10pdm9pZCIsIG1ldGhvZCAibGlzdF9yZW1vdmUoc3RyaW5nLHVpbnQ2NCx1aW50NjQsdWludDY0LGJ5dGVbXSl2b2lkIiwgbWV0aG9kICJsaXN0X3NldChzdHJpbmcsdWludDY0LHVpbnQ2NCxieXRlW10pdm9pZCIsIG1ldGhvZCAibGlzdF9tb3ZlKHN0cmluZyx1aW50NjQsdWludDY0LHVpbnQ2NCx1aW50NjQsYm9vbCx1aW50NjQpdm9pZCIsIG1ldGhvZCAibGlzdF9kcm9wKHN0cmluZyx1aW50NjQpdWludDY0IiwgbWV0aG9kICJyZWNsYWltKHVpbnQ2NCl2b2lkIgogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMAogICAgbWF0Y2ggc2V0Q29udHJhY3ROYW1lIHNldENvbnRyYWN0VHlwZSBzZXRTY2hlbWFBcHBJZCBnZXRDb250cmFjdE5hbWUgZ2V0Q29udHJhY3RUeXBlIGdldFNjaGVtYUFwcElkIHNldCBnZXQgcmVtb3ZlIHNldEJ5dGVzIGdldEJ5dGVzIGNvbmNhdCBsaXN0Q3JlYXRlIGxpc3RJbnNlcnQgbGlzdFJlbW92ZSBsaXN0U2V0IGxpc3RNb3ZlIGxpc3REcm9wIHJlY2xhaW0KICAgIGVycgoKbWFpbl9iYXJlX3JvdXRpbmdAMjg6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0NQogICAgLy8gZXhwb3J0IGNsYXNzIENyYXRlIGV4dGVuZHMgQ29udHJhY3QgewogICAgaW50Y18wIC8vIE5vT3AKICAgIHB1c2hpbnQgNSAvLyBEZWxldGVBcHBsaWNhdGlvbgogICAgdHhuIE9uQ29tcGxldGlvbgogICAgbWF0Y2ggbWFpbl9fX2FsZ290c19fLmRlZmF1bHRDcmVhdGVAMjkgbWFpbl9vbkRlbGV0ZUAzMAogICAgZXJyCgptYWluX29uRGVsZXRlQDMwOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTYzCiAgICAvLyBAYmFyZW1ldGhvZCh7IGFsbG93QWN0aW9uczogIkRlbGV0ZUFwcGxpY2F0aW9uIiB9KQogICAgdHhuIEFwcGxpY2F0aW9uSUQKICAgIGFzc2VydAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTY2CiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNjUtMTY4CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTY5CiAgICAvLyBhc3NlcnQoVGVtcGxhdGVWYXI8dWludDY0PigiREVMRVRBQkxFIikpOwogICAgaW50YyA1IC8vIFRNUExfREVMRVRBQkxFCiAgICBhc3NlcnQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3MgogICAgLy8gR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICBnbG9iYWwgQ3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTcxLTE3MwogICAgLy8gY29uc3QgW2JveGVzXSA9IG9wLkFjY3RQYXJhbXMuYWNjdFRvdGFsQm94ZXMoCiAgICAvLyAgIEdsb2JhbC5jdXJyZW50QXBwbGljYXRpb25BZGRyZXNzLAogICAgLy8gKTsKICAgIGFjY3RfcGFyYW1zX2dldCBBY2N0VG90YWxCb3hlcwogICAgcG9wCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNzQKICAgIC8vIGFzc2VydChib3hlcyA9PT0gMCwgInJlbW92ZSBldmVyeSBib3ggYmVmb3JlIGRlbGV0aW5nIik7CiAgICAhCiAgICBhc3NlcnQgLy8gcmVtb3ZlIGV2ZXJ5IGJveCBiZWZvcmUgZGVsZXRpbmcKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3NS0xODMKICAgIC8vIGl0eG4KICAgIC8vICAgLnBheW1lbnQoewogICAgLy8gICAgIHNlbmRlcjogR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICAvLyAgICAgcmVjZWl2ZXI6IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgICBhbW91bnQ6IDAsCiAgICAvLyAgICAgY2xvc2VSZW1haW5kZXJUbzogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGZlZTogMCwKICAgIC8vICAgfSkKICAgIC8vICAgLnN1Ym1pdCgpOwogICAgaXR4bl9iZWdpbgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTc3CiAgICAvLyBzZW5kZXI6IEdsb2JhbC5jdXJyZW50QXBwbGljYXRpb25BZGRyZXNzLAogICAgZ2xvYmFsIEN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3OAogICAgLy8gcmVjZWl2ZXI6IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTgwCiAgICAvLyBjbG9zZVJlbWFpbmRlclRvOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICBkdXAKICAgIGl0eG5fZmllbGQgQ2xvc2VSZW1haW5kZXJUbwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTc5CiAgICAvLyBhbW91bnQ6IDAsCiAgICBpbnRjXzAgLy8gMAogICAgaXR4bl9maWVsZCBBbW91bnQKICAgIGl0eG5fZmllbGQgUmVjZWl2ZXIKICAgIGl0eG5fZmllbGQgU2VuZGVyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNzUtMTgyCiAgICAvLyBpdHhuCiAgICAvLyAgIC5wYXltZW50KHsKICAgIC8vICAgICBzZW5kZXI6IEdsb2JhbC5jdXJyZW50QXBwbGljYXRpb25BZGRyZXNzLAogICAgLy8gICAgIHJlY2VpdmVyOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICAgYW1vdW50OiAwLAogICAgLy8gICAgIGNsb3NlUmVtYWluZGVyVG86IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgICBmZWU6IDAsCiAgICAvLyAgIH0pCiAgICBpbnRjXzEgLy8gMQogICAgaXR4bl9maWVsZCBUeXBlRW51bQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTgxCiAgICAvLyBmZWU6IDAsCiAgICBpbnRjXzAgLy8gMAogICAgaXR4bl9maWVsZCBGZWUKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE3NS0xODMKICAgIC8vIGl0eG4KICAgIC8vICAgLnBheW1lbnQoewogICAgLy8gICAgIHNlbmRlcjogR2xvYmFsLmN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MsCiAgICAvLyAgICAgcmVjZWl2ZXI6IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgICBhbW91bnQ6IDAsCiAgICAvLyAgICAgY2xvc2VSZW1haW5kZXJUbzogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGZlZTogMCwKICAgIC8vICAgfSkKICAgIC8vICAgLnN1Ym1pdCgpOwogICAgaXR4bl9zdWJtaXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE2MwogICAgLy8gQGJhcmVtZXRob2QoeyBhbGxvd0FjdGlvbnM6ICJEZWxldGVBcHBsaWNhdGlvbiIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCm1haW5fX19hbGdvdHNfXy5kZWZhdWx0Q3JlYXRlQDI5OgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDUKICAgIC8vIGV4cG9ydCBjbGFzcyBDcmF0ZSBleHRlbmRzIENvbnRyYWN0IHsKICAgIHR4biBBcHBsaWNhdGlvbklECiAgICAhCiAgICByZXR1cm4KCgovLyBfcHV5YV9saWIudXRpbC5lbnN1cmVfYnVkZ2V0KHJlcXVpcmVkX2J1ZGdldDogdWludDY0LCBmZWVfc291cmNlOiB1aW50NjQpIC0+IHZvaWQ6CmVuc3VyZV9idWRnZXQ6CiAgICBwcm90byAyIDAKICAgIGZyYW1lX2RpZyAtMgogICAgcHVzaGludCAxMAogICAgKwoKZW5zdXJlX2J1ZGdldF93aGlsZV90b3BAMToKICAgIGR1cAogICAgZ2xvYmFsIE9wY29kZUJ1ZGdldAogICAgPgogICAgYnogZW5zdXJlX2J1ZGdldF9hZnRlcl93aGlsZUA2CiAgICBpdHhuX2JlZ2luCiAgICBwdXNoaW50IDYgLy8gYXBwbAogICAgaXR4bl9maWVsZCBUeXBlRW51bQogICAgcHVzaGludCA1IC8vIERlbGV0ZUFwcGxpY2F0aW9uCiAgICBpdHhuX2ZpZWxkIE9uQ29tcGxldGlvbgogICAgYnl0ZWMgMTMgLy8gMHgwNjgxMDEKICAgIGl0eG5fZmllbGQgQXBwcm92YWxQcm9ncmFtCiAgICBieXRlYyAxMyAvLyAweDA2ODEwMQogICAgaXR4bl9maWVsZCBDbGVhclN0YXRlUHJvZ3JhbQogICAgZnJhbWVfZGlnIC0xCiAgICBzd2l0Y2ggZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV8wQDMgZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV8xQDQKCmVuc3VyZV9idWRnZXRfc3dpdGNoX2Nhc2VfbmV4dEA1OgogICAgaXR4bl9zdWJtaXQKICAgIGIgZW5zdXJlX2J1ZGdldF93aGlsZV90b3BAMQoKZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV8xQDQ6CiAgICBnbG9iYWwgTWluVHhuRmVlCiAgICBpdHhuX2ZpZWxkIEZlZQogICAgYiBlbnN1cmVfYnVkZ2V0X3N3aXRjaF9jYXNlX25leHRANQoKZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV8wQDM6CiAgICBpbnRjXzAgLy8gMAogICAgaXR4bl9maWVsZCBGZWUKICAgIGIgZW5zdXJlX2J1ZGdldF9zd2l0Y2hfY2FzZV9uZXh0QDUKCmVuc3VyZV9idWRnZXRfYWZ0ZXJfd2hpbGVANjoKICAgIHJldHN1YgoKCi8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjpkZWNpbWFsKHZhbHVlOiB1aW50NjQpIC0+IGJ5dGVzOgpkZWNpbWFsOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTgKICAgIC8vIGZ1bmN0aW9uIGRlY2ltYWwodmFsdWU6IHVpbnQ2NCk6IGJ5dGVzIHsKICAgIHByb3RvIDEgMQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTkKICAgIC8vIGNvbnN0IGRpZ2l0ID0gb3AuZXh0cmFjdChCeXRlcygiMDEyMzQ1Njc4OSIpLCB2YWx1ZSAlIDEwLCAxKTsKICAgIGZyYW1lX2RpZyAtMQogICAgcHVzaGludCAxMAogICAgJQogICAgcHVzaGJ5dGVzICIwMTIzNDU2Nzg5IgogICAgc3dhcAogICAgaW50Y18xIC8vIDEKICAgIGV4dHJhY3QzCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMDAKICAgIC8vIHJldHVybiB2YWx1ZSA8IDEwID8gZGlnaXQgOiBkZWNpbWFsKHZhbHVlIC8gMTApLmNvbmNhdChkaWdpdCk7CiAgICBmcmFtZV9kaWcgLTEKICAgIHB1c2hpbnQgMTAKICAgIDwKICAgIGJ6IGRlY2ltYWxfdGVybmFyeV9mYWxzZUAyCiAgICByZXRzdWIKCmRlY2ltYWxfdGVybmFyeV9mYWxzZUAyOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTAwCiAgICAvLyByZXR1cm4gdmFsdWUgPCAxMCA/IGRpZ2l0IDogZGVjaW1hbCh2YWx1ZSAvIDEwKS5jb25jYXQoZGlnaXQpOwogICAgZnJhbWVfZGlnIC0xCiAgICBwdXNoaW50IDEwCiAgICAvCiAgICBjYWxsc3ViIGRlY2ltYWwKICAgIHN3YXAKICAgIGNvbmNhdAogICAgcmV0c3ViCgoKLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OndyaXRlMzIobWV0YTogYnl0ZXMsIGF0OiB1aW50NjQsIHZhbHVlOiB1aW50NjQpIC0+IHZvaWQ6CndyaXRlMzI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTkKICAgIC8vIGZ1bmN0aW9uIHdyaXRlMzIobWV0YTogYnl0ZXMsIGF0OiB1aW50NjQsIHZhbHVlOiB1aW50NjQpOiB2b2lkIHsKICAgIHByb3RvIDMgMAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTIwCiAgICAvLyBhc3NlcnQodmFsdWUgPCA0Mjk0OTY3Mjk2LCAiRVJSOkZVTEwiKTsKICAgIGZyYW1lX2RpZyAtMQogICAgcHVzaGludCA0Mjk0OTY3Mjk2CiAgICA8CiAgICBhc3NlcnQgLy8gRVJSOkZVTEwKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEyMQogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgYXQsIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDQsIDQpKTsKICAgIGZyYW1lX2RpZyAtMQogICAgaXRvYgogICAgZXh0cmFjdCA0IDQKICAgIGZyYW1lX2RpZyAtMwogICAgZnJhbWVfZGlnIC0yCiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICByZXRzdWIKCgovLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo6b3BlbihzdGVtOiBieXRlcykgLT4gYnl0ZXM6Cm9wZW46CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMjUKICAgIC8vIGZ1bmN0aW9uIG9wZW4oc3RlbTogYnl0ZXMpOiBieXRlcyB7CiAgICBwcm90byAxIDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEyNgogICAgLy8gY29uc3QgbWV0YSA9IHN0ZW0uY29uY2F0KEJ5dGVzKCIubWV0YSIpKTsKICAgIGZyYW1lX2RpZyAtMQogICAgYnl0ZWMgOCAvLyAiLm1ldGEiCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEyNwogICAgLy8gY29uc3QgWywgZm91bmRdID0gb3AuQm94Lmxlbmd0aChtZXRhKTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMjgKICAgIC8vIGFzc2VydChmb3VuZCwgIkVSUjpORVhJU1QiKTsKICAgIGFzc2VydCAvLyBFUlI6TkVYSVNUCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMjkKICAgIC8vIGFzc2VydChvcC5Cb3guZXh0cmFjdChtZXRhLCAwLCAxKSA9PT0gQnl0ZXMuZnJvbUhleCgiMDEiKSwgIkVSUjpORVhJU1QiKTsKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGludGNfMSAvLyAxCiAgICBib3hfZXh0cmFjdAogICAgcHVzaGJ5dGVzIDB4MDEKICAgID09CiAgICBhc3NlcnQgLy8gRVJSOk5FWElTVAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTMwCiAgICAvLyByZXR1cm4gbWV0YTsKICAgIHJldHN1YgoKCi8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjpzcGxpY2Uoc3RlbTogYnl0ZXMsIG1ldGE6IGJ5dGVzLCBwYWdlOiB1aW50NjQsIGZyZXNoOiB1aW50NjQsIG9mZnNldDogdWludDY0LCBjdXQ6IHVpbnQ2NCwgZGF0YTogYnl0ZXMpIC0+IGJ5dGVzOgpzcGxpY2U6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNzAtMTc4CiAgICAvLyBmdW5jdGlvbiBzcGxpY2UoCiAgICAvLyAgIHN0ZW06IGJ5dGVzLAogICAgLy8gICBtZXRhOiBieXRlcywKICAgIC8vICAgcGFnZTogdWludDY0LAogICAgLy8gICBmcmVzaDogYm9vbGVhbiwKICAgIC8vICAgb2Zmc2V0OiB1aW50NjQsCiAgICAvLyAgIGN1dDogdWludDY0LAogICAgLy8gICBkYXRhOiBieXRlcywKICAgIC8vICk6IGJ5dGVzIHsKICAgIHByb3RvIDcgMQogICAgaW50Y18wIC8vIDAKICAgIGJ5dGVjXzAgLy8gIiIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE3OQogICAgLy8gZW5zdXJlQnVkZ2V0KEJVREdFVF9TUExJQ0UsIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQpOwogICAgcHVzaGludCA1MDAKICAgIGludGNfMCAvLyAwCiAgICBjYWxsc3ViIGVuc3VyZV9idWRnZXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4MAogICAgLy8gY29uc3QgdzogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfVywgMik7CiAgICBpbnRjXzEgLy8gMQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODEKICAgIC8vIGFzc2VydCh3ID4gMCAmJiBkYXRhLmxlbmd0aCAlIHcgPT09IDAsICJFUlI6REFUQUxFTiIpOwogICAgYnogc3BsaWNlX2Jvb2xfZmFsc2VAMwogICAgZnJhbWVfZGlnIC0xCiAgICBsZW4KICAgIGRpZyAxCiAgICAlCiAgICBibnogc3BsaWNlX2Jvb2xfZmFsc2VAMwogICAgaW50Y18xIC8vIDEKCnNwbGljZV9ib29sX21lcmdlQDQ6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODEKICAgIC8vIGFzc2VydCh3ID4gMCAmJiBkYXRhLmxlbmd0aCAlIHcgPT09IDAsICJFUlI6REFUQUxFTiIpOwogICAgYXNzZXJ0IC8vIEVSUjpEQVRBTEVOCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZnJhbWVfZGlnIC02CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxODIKICAgIC8vIGxldCBwYWdlczogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfUEFHRVMsIDIpOwogICAgcHVzaGludCAxNwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTgzCiAgICAvLyBjb25zdCBbbWV0YUxlbmd0aF0gPSBvcC5Cb3gubGVuZ3RoKG1ldGEpOwogICAgZnJhbWVfZGlnIC02CiAgICBib3hfbGVuCiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4NAogICAgLy8gY29uc3QgZW50cnlBdDogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfRElSLCAyKSArIDQgKiBwYWdlOwogICAgcHVzaGludCAxOQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTg0CiAgICAvLyBjb25zdCBlbnRyeUF0OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9ESVIsIDIpICsgNCAqIHBhZ2U7CiAgICBwdXNoaW50IDQKICAgIGZyYW1lX2RpZyAtNQogICAgKgogICAgKwogICAgY292ZXIgMwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTg2CiAgICAvLyBpZiAoZnJlc2gpIHsKICAgIGZyYW1lX2RpZyAtNAogICAgYm56IHNwbGljZV9pZl9ib2R5QDUKICAgIGNvdmVyIDMKCnNwbGljZV9hZnRlcl9pZl9lbHNlQDY6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTcKICAgIC8vIGFzc2VydChwYWdlIDwgcGFnZXMsICJFUlI6T09CIik7CiAgICBmcmFtZV9kaWcgLTUKICAgIGRpZyAyCiAgICA8CiAgICBhc3NlcnQgLy8gRVJSOk9PQgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTk4CiAgICAvLyBjb25zdCBlbnRyeSA9IG9wLkJveC5leHRyYWN0KG1ldGEsIGVudHJ5QXQsIDQpOwogICAgZnJhbWVfZGlnIC02CiAgICBkaWcgMwogICAgcHVzaGludCA0CiAgICBib3hfZXh0cmFjdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTk5CiAgICAvLyBjb25zdCBib3ggPSBwYWdlTmFtZShzdGVtLCBvcC5leHRyYWN0VWludDE2KGVudHJ5LCAwKSk7CiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTA0CiAgICAvLyByZXR1cm4gc3RlbS5jb25jYXQoQnl0ZXMoIlsiKSkuY29uY2F0KGRlY2ltYWwoaWQpKS5jb25jYXQoQnl0ZXMoIl0iKSk7CiAgICBmcmFtZV9kaWcgLTcKICAgIGJ5dGVjIDkgLy8gIlsiCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18yIC8vICJdIgogICAgY29uY2F0CiAgICBkdXAKICAgIGNvdmVyIDIKICAgIGZyYW1lX2J1cnkgMAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjAwCiAgICAvLyBjb25zdCBjOiB1aW50NjQgPSBvcC5leHRyYWN0VWludDE2KGVudHJ5LCAyKTsKICAgIGludGNfMiAvLyAyCiAgICBleHRyYWN0X3VpbnQxNgogICAgZHVwCiAgICBjb3ZlciA2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDEKICAgIC8vIGFzc2VydChvZmZzZXQgKyBjdXQgPD0gYywgIkVSUjpPT0IiKTsKICAgIGZyYW1lX2RpZyAtMwogICAgZnJhbWVfZGlnIC0yCiAgICArCiAgICBkaWcgMQogICAgPD0KICAgIGFzc2VydCAvLyBFUlI6T09CCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDIKICAgIC8vIGNvbnN0IG5leHQ6IHVpbnQ2NCA9IGMgLSBjdXQgKyBkYXRhLmxlbmd0aCAvIHc7CiAgICBmcmFtZV9kaWcgLTIKICAgIC0KICAgIGZyYW1lX2RpZyAtMQogICAgbGVuCiAgICB1bmNvdmVyIDMKICAgIGR1cAogICAgY292ZXIgMwogICAgLwogICAgKwogICAgZHVwCiAgICBjb3ZlciA2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDMKICAgIC8vIGFzc2VydChuZXh0ICogdyA8PSBCT1gsICJFUlI6RlVMTCIpOwogICAgZHVwCiAgICBkaWcgMgogICAgKgogICAgZHVwCiAgICBmcmFtZV9idXJ5IDEKICAgIGludGMgNCAvLyAyMDQ4CiAgICA8PQogICAgYXNzZXJ0IC8vIEVSUjpGVUxMCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDQKICAgIC8vIGNvbnN0IHJlbW92ZWQgPSBvcC5Cb3guZXh0cmFjdChib3gsIG9mZnNldCAqIHcsIGN1dCAqIHcpOwogICAgZnJhbWVfZGlnIC0zCiAgICBkaWcgMgogICAgKgogICAgZHVwCiAgICBjb3ZlciAyCiAgICBjb3ZlciA3CiAgICBmcmFtZV9kaWcgLTIKICAgIHVuY292ZXIgMwogICAgKgogICAgZHVwCiAgICBjb3ZlciA3CiAgICB1bmNvdmVyIDMKICAgIHVuY292ZXIgMwogICAgdW5jb3ZlciAyCiAgICBib3hfZXh0cmFjdAogICAgY292ZXIgNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjA1CiAgICAvLyBpZiAobmV4dCA9PT0gMCkgewogICAgYm56IHNwbGljZV9lbHNlX2JvZHlAOAogICAgdW5jb3ZlciA0CiAgICBwb3AKICAgIHVuY292ZXIgNAogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDYKICAgIC8vIG9wLkJveC5kZWxldGUoYm94KTsKICAgIGZyYW1lX2RpZyAwCiAgICBib3hfZGVsCiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIwNwogICAgLy8gb3AuQm94LnNwbGljZShtZXRhLCBlbnRyeUF0LCA0LCBCeXRlcygpKTsKICAgIGZyYW1lX2RpZyAtNgogICAgdW5jb3ZlciAyCiAgICBwdXNoaW50IDQKICAgIGJ5dGVjXzAgLy8gMHgKICAgIGJveF9zcGxpY2UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIwOAogICAgLy8gb3AuQm94LnJlc2l6ZShtZXRhLCBsZW5ndGggLSA0KTsKICAgIHN3YXAKICAgIHB1c2hpbnQgNAogICAgLQogICAgZnJhbWVfZGlnIC02CiAgICBzd2FwCiAgICBib3hfcmVzaXplCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMDkKICAgIC8vIHBhZ2VzIC09IDE7CiAgICBpbnRjXzEgLy8gMQogICAgLQoKc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTM6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExNgogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgYXQsIHUxNih2YWx1ZSkpOwogICAgZnJhbWVfZGlnIC02CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTYKICAgIC8vIHdyaXRlMTYobWV0YSwgT0ZGX1BBR0VTLCBwYWdlcyk7CiAgICBwdXNoaW50IDE3CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTYKICAgIC8vIG9wLkJveC5yZXBsYWNlKG1ldGEsIGF0LCB1MTYodmFsdWUpKTsKICAgIHVuY292ZXIgMgogICAgYm94X3JlcGxhY2UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjIxNwogICAgLy8gd3JpdGUzMihtZXRhLCBPRkZfQ09VTlQsIHJlYWQobWV0YSwgT0ZGX0NPVU5ULCA0KSArIG5leHQgLSBjKTsKICAgIHB1c2hpbnRzIDcgNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTcKICAgIC8vIHdyaXRlMzIobWV0YSwgT0ZGX0NPVU5ULCByZWFkKG1ldGEsIE9GRl9DT1VOVCwgNCkgKyBuZXh0IC0gYyk7CiAgICB1bmNvdmVyIDIKICAgICsKICAgIHVuY292ZXIgMgogICAgLQogICAgZnJhbWVfZGlnIC02CiAgICBwdXNoaW50IDcKICAgIHVuY292ZXIgMgogICAgY2FsbHN1YiB3cml0ZTMyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTgKICAgIC8vIHJldHVybiByZW1vdmVkOwogICAgZnJhbWVfYnVyeSAwCiAgICByZXRzdWIKCnNwbGljZV9lbHNlX2JvZHlAODoKICAgIHVuY292ZXIgMgogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTEKICAgIC8vIGlmIChuZXh0ID4gYykgb3AuQm94LnJlc2l6ZShib3gsIG5leHQgKiB3KTsKICAgIGRpZyA1CiAgICBkaWcgNwogICAgPgogICAgYnogc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTAKICAgIGZyYW1lX2RpZyAwCiAgICBmcmFtZV9kaWcgMQogICAgYm94X3Jlc2l6ZQoKc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTA6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTIKICAgIC8vIG9wLkJveC5zcGxpY2UoYm94LCBvZmZzZXQgKiB3LCBjdXQgKiB3LCBkYXRhKTsKICAgIGZyYW1lX2RpZyAwCiAgICB1bmNvdmVyIDUKICAgIHVuY292ZXIgNQogICAgZnJhbWVfZGlnIC0xCiAgICBib3hfc3BsaWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTMKICAgIC8vIGlmIChuZXh0IDwgYykgb3AuQm94LnJlc2l6ZShib3gsIG5leHQgKiB3KTsKICAgIGRpZyAzCiAgICBkaWcgNQogICAgPAogICAgYnogc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTIKICAgIGZyYW1lX2RpZyAwCiAgICBmcmFtZV9kaWcgMQogICAgYm94X3Jlc2l6ZQoKc3BsaWNlX2FmdGVyX2lmX2Vsc2VAMTI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMTQKICAgIC8vIHdyaXRlMTYobWV0YSwgZW50cnlBdCArIDIsIG5leHQpOwogICAgc3dhcAogICAgaW50Y18yIC8vIDIKICAgICsKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjk1CiAgICAvLyByZXR1cm4gb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNiwgMik7CiAgICBkaWcgMwogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExNgogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgYXQsIHUxNih2YWx1ZSkpOwogICAgZnJhbWVfZGlnIC02CiAgICBjb3ZlciAyCiAgICBib3hfcmVwbGFjZQogICAgYiBzcGxpY2VfYWZ0ZXJfaWZfZWxzZUAxMwoKc3BsaWNlX2lmX2JvZHlANToKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4NwogICAgLy8gYXNzZXJ0KHBhZ2UgPD0gcGFnZXMsICJFUlI6T09CIik7CiAgICBmcmFtZV9kaWcgLTUKICAgIHVuY292ZXIgMwogICAgZHVwCiAgICBjb3ZlciAyCiAgICA8PQogICAgYXNzZXJ0IC8vIEVSUjpPT0IKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBmcmFtZV9kaWcgLTYKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE4OAogICAgLy8gY29uc3QgaWQ6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX05FWFQsIDIpOwogICAgcHVzaGludCAxNQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTg5CiAgICAvLyBhc3NlcnQoaWQgPCA2NTUzNSwgIkVSUjpQQUdFSUQiKTsKICAgIGR1cAogICAgcHVzaGludCA2NTUzNQogICAgPAogICAgYXNzZXJ0IC8vIEVSUjpQQUdFSUQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE5MAogICAgLy8gbGVuZ3RoICs9IDQ7CiAgICB1bmNvdmVyIDIKICAgIHB1c2hpbnQgNAogICAgKwogICAgZHVwCiAgICBjb3ZlciA1CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxOTEKICAgIC8vIG9wLkJveC5yZXNpemUobWV0YSwgbGVuZ3RoKTsKICAgIGZyYW1lX2RpZyAtNgogICAgc3dhcAogICAgYm94X3Jlc2l6ZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTUKICAgIC8vIHJldHVybiBvcC5leHRyYWN0KG9wLml0b2IodmFsdWUpLCA2LCAyKTsKICAgIGR1cAogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE5MgogICAgLy8gb3AuQm94LnNwbGljZShtZXRhLCBlbnRyeUF0LCAwLCB1MTYoaWQpLmNvbmNhdChCeXRlcy5mcm9tSGV4KCIwMDAwIikpKTsKICAgIHB1c2hieXRlcyAweDAwMDAKICAgIGNvbmNhdAogICAgZnJhbWVfZGlnIC02CiAgICBkaWcgNQogICAgaW50Y18wIC8vIDAKICAgIHVuY292ZXIgMwogICAgYm94X3NwbGljZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTkzCiAgICAvLyB3cml0ZTE2KG1ldGEsIE9GRl9ORVhULCBpZCArIDEpOwogICAgZHVwCiAgICBpbnRjXzEgLy8gMQogICAgKwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTUKICAgIC8vIHJldHVybiBvcC5leHRyYWN0KG9wLml0b2IodmFsdWUpLCA2LCAyKTsKICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTYKICAgIC8vIG9wLkJveC5yZXBsYWNlKG1ldGEsIGF0LCB1MTYodmFsdWUpKTsKICAgIGZyYW1lX2RpZyAtNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTkzCiAgICAvLyB3cml0ZTE2KG1ldGEsIE9GRl9ORVhULCBpZCArIDEpOwogICAgcHVzaGludCAxNQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTE2CiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCBhdCwgdTE2KHZhbHVlKSk7CiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMDQKICAgIC8vIHJldHVybiBzdGVtLmNvbmNhdChCeXRlcygiWyIpKS5jb25jYXQoZGVjaW1hbChpZCkpLmNvbmNhdChCeXRlcygiXSIpKTsKICAgIGZyYW1lX2RpZyAtNwogICAgYnl0ZWMgOSAvLyAiWyIKICAgIGNvbmNhdAogICAgc3dhcAogICAgY2FsbHN1YiBkZWNpbWFsCiAgICBjb25jYXQKICAgIGJ5dGVjXzIgLy8gIl0iCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE5NAogICAgLy8gYXNzZXJ0KG9wLkJveC5jcmVhdGUocGFnZU5hbWUoc3RlbSwgaWQpLCAwKSwgIkVSUjpFWElTVFMiKTsKICAgIGludGNfMCAvLyAwCiAgICBib3hfY3JlYXRlCiAgICBhc3NlcnQgLy8gRVJSOkVYSVNUUwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTk1CiAgICAvLyBwYWdlcyArPSAxOwogICAgaW50Y18xIC8vIDEKICAgICsKICAgIHN3YXAKICAgIGIgc3BsaWNlX2FmdGVyX2lmX2Vsc2VANgoKc3BsaWNlX2Jvb2xfZmFsc2VAMzoKICAgIGludGNfMCAvLyAwCiAgICBiIHNwbGljZV9ib29sX21lcmdlQDQKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuc2V0Q29udHJhY3ROYW1lW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0Q29udHJhY3ROYW1lOgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6OTgKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X2NvbnRyYWN0X25hbWUiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTAxCiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMDAtMTAzCiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTA0CiAgICAvLyBhc3NlcnQobmFtZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBtdXN0IG5vdCBiZSBlbXB0eSIpOwogICAgZHVwCiAgICBieXRlY18wIC8vICIiCiAgICAhPQogICAgYXNzZXJ0IC8vIGNvbnRyYWN0X25hbWUgbXVzdCBub3QgYmUgZW1wdHkKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlY18xIC8vICJjb250cmFjdF9uYW1lIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTA1CiAgICAvLyB0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgPSBuYW1lOwogICAgc3dhcAogICAgYXBwX2dsb2JhbF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjk4CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9jb250cmFjdF9uYW1lIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zZXRDb250cmFjdFR5cGVbcm91dGluZ10oKSAtPiB2b2lkOgpzZXRDb250cmFjdFR5cGU6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMDkKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X2NvbnRyYWN0X3R5cGUiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgZHVwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMTIKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjExMS0xMTQKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMTYKICAgIC8vIGNvbnRyYWN0X3R5cGUgPT09IEJ5dGVzKCJvYmplY3QiKSB8fCBjb250cmFjdF90eXBlID09PSBCeXRlcygic2NoZW1hIiksCiAgICBieXRlYyAxMiAvLyAib2JqZWN0IgogICAgPT0KICAgIGJueiBzZXRDb250cmFjdFR5cGVfYm9vbF90cnVlQDMKICAgIGR1cAogICAgcHVzaGJ5dGVzICJzY2hlbWEiCiAgICA9PQogICAgYnogc2V0Q29udHJhY3RUeXBlX2Jvb2xfZmFsc2VANAoKc2V0Q29udHJhY3RUeXBlX2Jvb2xfdHJ1ZUAzOgogICAgaW50Y18xIC8vIDEKCnNldENvbnRyYWN0VHlwZV9ib29sX21lcmdlQDU6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMTUtMTE4CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIGNvbnRyYWN0X3R5cGUgPT09IEJ5dGVzKCJvYmplY3QiKSB8fCBjb250cmFjdF90eXBlID09PSBCeXRlcygic2NoZW1hIiksCiAgICAvLyAgICJjb250cmFjdF90eXBlIG11c3QgYmUgJ29iamVjdCcgb3IgJ3NjaGVtYSciLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBjb250cmFjdF90eXBlIG11c3QgYmUgJ29iamVjdCcgb3IgJ3NjaGVtYScKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjcwLTczCiAgICAvLyBjb250cmFjdF90eXBlID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfdHlwZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIm9iamVjdCIpLAogICAgLy8gfSk7CiAgICBieXRlYyA2IC8vICJjb250cmFjdF90eXBlIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTE5CiAgICAvLyB0aGlzLmNvbnRyYWN0X3R5cGUudmFsdWUgPSBjb250cmFjdF90eXBlOwogICAgc3dhcAogICAgYXBwX2dsb2JhbF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjEwOQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJzZXRfY29udHJhY3RfdHlwZSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCnNldENvbnRyYWN0VHlwZV9ib29sX2ZhbHNlQDQ6CiAgICBpbnRjXzAgLy8gMAogICAgYiBzZXRDb250cmFjdFR5cGVfYm9vbF9tZXJnZUA1CgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLnNldFNjaGVtYUFwcElkW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0U2NoZW1hQXBwSWQ6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMjYKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X3NjaGVtYV9hcHBfaWQiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMjkKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjEyOC0xMzEKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4MC04MwogICAgLy8gc2NoZW1hX2FwcF9pZCA9IEdsb2JhbFN0YXRlPHVpbnQ2ND4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfYXBwX2lkIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiAwLAogICAgLy8gfSk7CiAgICBieXRlYyA3IC8vICJzY2hlbWFfYXBwX2lkIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTMyCiAgICAvLyB0aGlzLnNjaGVtYV9hcHBfaWQudmFsdWUgPSBhcHBfaWQ7CiAgICBzd2FwCiAgICBhcHBfZ2xvYmFsX3B1dAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTI2CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9zY2hlbWFfYXBwX2lkIiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRDb250cmFjdE5hbWVbcm91dGluZ10oKSAtPiB2b2lkOgpnZXRDb250cmFjdE5hbWU6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMzgKICAgIC8vIHJldHVybiB0aGlzLmNvbnRyYWN0X25hbWUudmFsdWU7CiAgICBpbnRjXzAgLy8gMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NjEtNjQKICAgIC8vIGNvbnRyYWN0X25hbWUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF9uYW1lIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygiIiksCiAgICAvLyB9KTsKICAgIGJ5dGVjXzEgLy8gImNvbnRyYWN0X25hbWUiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxMzgKICAgIC8vIHJldHVybiB0aGlzLmNvbnRyYWN0X25hbWUudmFsdWU7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTM2CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImdldF9jb250cmFjdF9uYW1lIiwgcmVhZG9ubHk6IHRydWUgfSkKICAgIGR1cAogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgc3dhcAogICAgY29uY2F0CiAgICBieXRlYyA0IC8vIDB4MTUxZjdjNzUKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmdldENvbnRyYWN0VHlwZVtyb3V0aW5nXSgpIC0+IHZvaWQ6CmdldENvbnRyYWN0VHlwZToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE0NAogICAgLy8gcmV0dXJuIHRoaXMuY29udHJhY3RfdHlwZS52YWx1ZTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo3MC03MwogICAgLy8gY29udHJhY3RfdHlwZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X3R5cGUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCJvYmplY3QiKSwKICAgIC8vIH0pOwogICAgYnl0ZWMgNiAvLyAiY29udHJhY3RfdHlwZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE0NAogICAgLy8gcmV0dXJuIHRoaXMuY29udHJhY3RfdHlwZS52YWx1ZTsKICAgIGFwcF9nbG9iYWxfZ2V0X2V4CiAgICBhc3NlcnQgLy8gY2hlY2sgR2xvYmFsU3RhdGUgZXhpc3RzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxNDIKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAiZ2V0X2NvbnRyYWN0X3R5cGUiLCByZWFkb25seTogdHJ1ZSB9KQogICAgZHVwCiAgICBsZW4KICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjIDQgLy8gMHgxNTFmN2M3NQogICAgc3dhcAogICAgY29uY2F0CiAgICBsb2cKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuZ2V0U2NoZW1hQXBwSWRbcm91dGluZ10oKSAtPiB2b2lkOgpnZXRTY2hlbWFBcHBJZDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE1MAogICAgLy8gcmV0dXJuIHRoaXMuc2NoZW1hX2FwcF9pZC52YWx1ZTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo4MC04MwogICAgLy8gc2NoZW1hX2FwcF9pZCA9IEdsb2JhbFN0YXRlPHVpbnQ2ND4oewogICAgLy8gICBrZXk6ICJzY2hlbWFfYXBwX2lkIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiAwLAogICAgLy8gfSk7CiAgICBieXRlYyA3IC8vICJzY2hlbWFfYXBwX2lkIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTUwCiAgICAvLyByZXR1cm4gdGhpcy5zY2hlbWFfYXBwX2lkLnZhbHVlOwogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE0OAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJnZXRfc2NoZW1hX2FwcF9pZCIsIHJlYWRvbmx5OiB0cnVlIH0pCiAgICBpdG9iCiAgICBieXRlYyA0IC8vIDB4MTUxZjdjNzUKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLnNldFtyb3V0aW5nXSgpIC0+IHZvaWQ6CnNldDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE4NwogICAgLy8gQGFiaW1ldGhvZCgpCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE5MAogICAgLy8gVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTg5LTE5MgogICAgLy8gYXNzZXJ0KAogICAgLy8gICBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICJvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvbmx5IHRoZSBjcmVhdG9yIGNhbiBjYWxsIHRoaXMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjE5MwogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjYxLTY0CiAgICAvLyBjb250cmFjdF9uYW1lID0gR2xvYmFsU3RhdGU8Ynl0ZXM+KHsKICAgIC8vICAga2V5OiAiY29udHJhY3RfbmFtZSIsCiAgICAvLyAgIGluaXRpYWxWYWx1ZTogQnl0ZXMoIiIpLAogICAgLy8gfSk7CiAgICBieXRlY18xIC8vICJjb250cmFjdF9uYW1lIgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTkzCiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBhcHBfZ2xvYmFsX2dldF9leAogICAgYXNzZXJ0IC8vIGNoZWNrIEdsb2JhbFN0YXRlIGV4aXN0cwogICAgYnl0ZWNfMCAvLyAiIgogICAgIT0KICAgIGFzc2VydCAvLyBjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo1MQogICAgLy8gcHVibGljID0gQm94TWFwPHN0cmluZywgc3RyaW5nPih7IGtleVByZWZpeDogIm9fIiB9KTsKICAgIGJ5dGVjXzMgLy8gIm9fIgogICAgZGlnIDIKICAgIGNvbmNhdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTk0CiAgICAvLyB0aGlzLnB1YmxpYyhwYXRoKS52YWx1ZSA9IHZhbHVlOwogICAgZHVwCiAgICBib3hfZGVsCiAgICBwb3AKICAgIGRpZyAxCiAgICBib3hfcHV0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxOTgKICAgIC8vIGxlbmd0aDogd3JpdHRlbi5sZW5ndGgsCiAgICBkdXAKICAgIGxlbgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTk5CiAgICAvLyBkaWdlc3Q6IG9wLnNoYTI1Nih3cml0dGVuKSwKICAgIHN3YXAKICAgIHNoYTI1NgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MTk2LTIwMAogICAgLy8gZW1pdDxXcml0dGVuPih7CiAgICAvLyAgIHBhdGgsCiAgICAvLyAgIGxlbmd0aDogd3JpdHRlbi5sZW5ndGgsCiAgICAvLyAgIGRpZ2VzdDogb3Auc2hhMjU2KHdyaXR0ZW4pLAogICAgLy8gfSk7CiAgICBkaWcgMgogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgdW5jb3ZlciAzCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgaXRvYgogICAgYnl0ZWMgMTAgLy8gMHgwMDJhCiAgICBzd2FwCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjIDExIC8vIG1ldGhvZCAiV3JpdHRlbihzdHJpbmcsdWludDY0LGJ5dGVbMzJdKSIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoxODcKICAgIC8vIEBhYmltZXRob2QoKQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5nZXRbcm91dGluZ10oKSAtPiB2b2lkOgpnZXQ6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMDYKICAgIC8vIEBhYmltZXRob2QoeyByZWFkb25seTogdHJ1ZSB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUxCiAgICAvLyBwdWJsaWMgPSBCb3hNYXA8c3RyaW5nLCBzdHJpbmc+KHsga2V5UHJlZml4OiAib18iIH0pOwogICAgYnl0ZWNfMyAvLyAib18iCiAgICBzd2FwCiAgICBjb25jYXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIwOAogICAgLy8gYXNzZXJ0KHRoaXMucHVibGljKHBhdGgpLmV4aXN0cywgInRoZSBib3ggZG9lcyBub3QgZXhpc3QiKTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICBhc3NlcnQgLy8gdGhlIGJveCBkb2VzIG5vdCBleGlzdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjA5CiAgICAvLyByZXR1cm4gdGhpcy5wdWJsaWMocGF0aCkudmFsdWU7CiAgICBib3hfZ2V0CiAgICBwb3AKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIwNgogICAgLy8gQGFiaW1ldGhvZCh7IHJlYWRvbmx5OiB0cnVlIH0pCiAgICBkdXAKICAgIGxlbgogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgYnl0ZWMgNCAvLyAweDE1MWY3Yzc1CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5yZW1vdmVbcm91dGluZ10oKSAtPiB2b2lkOgpyZW1vdmU6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMTMKICAgIC8vIEBhYmltZXRob2QoKQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIGR1cAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjE2CiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMTUtMjE4CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjE5CiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBpbnRjXzAgLy8gMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NjEtNjQKICAgIC8vIGNvbnRyYWN0X25hbWUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF9uYW1lIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygiIiksCiAgICAvLyB9KTsKICAgIGJ5dGVjXzEgLy8gImNvbnRyYWN0X25hbWUiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMTkKICAgIC8vIGFzc2VydCh0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgIT09IEJ5dGVzKCIiKSwgImNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQiKTsKICAgIGFwcF9nbG9iYWxfZ2V0X2V4CiAgICBhc3NlcnQgLy8gY2hlY2sgR2xvYmFsU3RhdGUgZXhpc3RzCiAgICBieXRlY18wIC8vICIiCiAgICAhPQogICAgYXNzZXJ0IC8vIGNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjUxCiAgICAvLyBwdWJsaWMgPSBCb3hNYXA8c3RyaW5nLCBzdHJpbmc+KHsga2V5UHJlZml4OiAib18iIH0pOwogICAgYnl0ZWNfMyAvLyAib18iCiAgICBzd2FwCiAgICBjb25jYXQKICAgIGR1cAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjIwCiAgICAvLyBpZiAodGhpcy5wdWJsaWMocGF0aCkuZXhpc3RzKSB7CiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIGJ6IHJlbW92ZV9hZnRlcl9pZl9lbHNlQDMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIyMQogICAgLy8gdGhpcy5wdWJsaWMocGF0aCkuZGVsZXRlKCk7CiAgICBkdXAKICAgIGJveF9kZWwKICAgIHBvcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjIyCiAgICAvLyBlbWl0PFJlbW92ZWQ+KHsgcGF0aCB9KTsKICAgIGRpZyAxCiAgICBkdXAKICAgIGxlbgogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgcHVzaGJ5dGVzIDB4NGNjODU4OTYwMDAyCiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwoKcmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMzoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIxMwogICAgLy8gQGFiaW1ldGhvZCgpCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLnNldEJ5dGVzW3JvdXRpbmddKCkgLT4gdm9pZDoKc2V0Qnl0ZXM6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMzAKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAic2V0X2J5dGVzIiB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDIKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMzMKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIzMi0yMzUKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMzYKICAgIC8vIGFzc2VydCh0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgIT09IEJ5dGVzKCIiKSwgImNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQiKTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjIzNgogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIGJ5dGVjXzAgLy8gIiIKICAgICE9CiAgICBhc3NlcnQgLy8gY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTgKICAgIC8vIGJpbiA9IEJveE1hcDxzdHJpbmcsIGJ5dGVzPih7IGtleVByZWZpeDogIm9fIiB9KTsKICAgIGJ5dGVjXzMgLy8gIm9fIgogICAgZGlnIDIKICAgIGNvbmNhdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjM3CiAgICAvLyB0aGlzLmJpbihwYXRoKS52YWx1ZSA9IHZhbHVlOwogICAgZHVwCiAgICBib3hfZGVsCiAgICBwb3AKICAgIGRpZyAxCiAgICBib3hfcHV0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyMzgKICAgIC8vIGVtaXQ8V3JpdHRlbj4oeyBwYXRoLCBsZW5ndGg6IHZhbHVlLmxlbmd0aCwgZGlnZXN0OiBvcC5zaGEyNTYodmFsdWUpIH0pOwogICAgZHVwCiAgICBsZW4KICAgIHN3YXAKICAgIHNoYTI1NgogICAgZGlnIDIKICAgIGxlbgogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIHVuY292ZXIgMwogICAgY29uY2F0CiAgICB1bmNvdmVyIDIKICAgIGl0b2IKICAgIGJ5dGVjIDEwIC8vIDB4MDAyYQogICAgc3dhcAogICAgY29uY2F0CiAgICB1bmNvdmVyIDIKICAgIGNvbmNhdAogICAgc3dhcAogICAgY29uY2F0CiAgICBieXRlYyAxMSAvLyBtZXRob2QgIldyaXR0ZW4oc3RyaW5nLHVpbnQ2NCxieXRlWzMyXSkiCiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjMwCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogInNldF9ieXRlcyIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUuZ2V0Qnl0ZXNbcm91dGluZ10oKSAtPiB2b2lkOgpnZXRCeXRlczoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI0MgogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJnZXRfYnl0ZXMiLCByZWFkb25seTogdHJ1ZSB9KQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjU4CiAgICAvLyBiaW4gPSBCb3hNYXA8c3RyaW5nLCBieXRlcz4oeyBrZXlQcmVmaXg6ICJvXyIgfSk7CiAgICBieXRlY18zIC8vICJvXyIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjQ0CiAgICAvLyBhc3NlcnQodGhpcy5iaW4ocGF0aCkuZXhpc3RzLCAidGhlIGJveCBkb2VzIG5vdCBleGlzdCIpOwogICAgZHVwCiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIGFzc2VydCAvLyB0aGUgYm94IGRvZXMgbm90IGV4aXN0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNDUKICAgIC8vIHJldHVybiB0aGlzLmJpbihwYXRoKS52YWx1ZTsKICAgIGJveF9nZXQKICAgIHBvcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjQyCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImdldF9ieXRlcyIsIHJlYWRvbmx5OiB0cnVlIH0pCiAgICBkdXAKICAgIGxlbgogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgYnl0ZWMgNCAvLyAweDE1MWY3Yzc1CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5jb25jYXRbcm91dGluZ10oKSAtPiB2b2lkOgpjb25jYXQ6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNDkKICAgIC8vIEBhYmltZXRob2QoKQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDIKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNTIKICAgIC8vIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI1MS0yNTQKICAgIC8vIGFzc2VydCgKICAgIC8vICAgVHhuLnNlbmRlciA9PT0gR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAib25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzIiwKICAgIC8vICk7CiAgICBhc3NlcnQgLy8gb25seSB0aGUgY3JlYXRvciBjYW4gY2FsbCB0aGlzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNTUKICAgIC8vIGFzc2VydCh0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgIT09IEJ5dGVzKCIiKSwgImNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQiKTsKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo2MS02NAogICAgLy8gY29udHJhY3RfbmFtZSA9IEdsb2JhbFN0YXRlPGJ5dGVzPih7CiAgICAvLyAgIGtleTogImNvbnRyYWN0X25hbWUiLAogICAgLy8gICBpbml0aWFsVmFsdWU6IEJ5dGVzKCIiKSwKICAgIC8vIH0pOwogICAgYnl0ZWNfMSAvLyAiY29udHJhY3RfbmFtZSIKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI1NQogICAgLy8gYXNzZXJ0KHRoaXMuY29udHJhY3RfbmFtZS52YWx1ZSAhPT0gQnl0ZXMoIiIpLCAiY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZCIpOwogICAgYXBwX2dsb2JhbF9nZXRfZXgKICAgIGFzc2VydCAvLyBjaGVjayBHbG9iYWxTdGF0ZSBleGlzdHMKICAgIGJ5dGVjXzAgLy8gIiIKICAgICE9CiAgICBhc3NlcnQgLy8gY29udHJhY3RfbmFtZSBpcyByZXF1aXJlZAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NTEKICAgIC8vIHB1YmxpYyA9IEJveE1hcDxzdHJpbmcsIHN0cmluZz4oeyBrZXlQcmVmaXg6ICJvXyIgfSk7CiAgICBieXRlY18zIC8vICJvXyIKICAgIGRpZyAyCiAgICBjb25jYXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI1NgogICAgLy8gYXNzZXJ0KHRoaXMucHVibGljKHBhdGgpLmV4aXN0cywgInRoZSBib3ggZG9lcyBub3QgZXhpc3QiKTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICBhc3NlcnQgLy8gdGhlIGJveCBkb2VzIG5vdCBleGlzdAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjU3CiAgICAvLyB0aGlzLnB1YmxpYyhwYXRoKS52YWx1ZSA9IHRoaXMucHVibGljKHBhdGgpLnZhbHVlICsgdmFsdWU7CiAgICBkdXAKICAgIGJveF9nZXQKICAgIHBvcAogICAgZGlnIDIKICAgIGNvbmNhdAogICAgZGlnIDEKICAgIGJveF9kZWwKICAgIHBvcAogICAgZGlnIDEKICAgIHN3YXAKICAgIGJveF9wdXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI2MAogICAgLy8gbGVuZ3RoOiB0aGlzLmJpbihwYXRoKS5sZW5ndGgsCiAgICBib3hfbGVuCiAgICBwb3AKICAgIHN3YXAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI2MQogICAgLy8gZGlnZXN0OiBvcC5zaGEyNTYoQnl0ZXModmFsdWUpKSwKICAgIHNoYTI1NgogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjU4LTI2MgogICAgLy8gZW1pdDxXcml0dGVuPih7CiAgICAvLyAgIHBhdGgsCiAgICAvLyAgIGxlbmd0aDogdGhpcy5iaW4ocGF0aCkubGVuZ3RoLAogICAgLy8gICBkaWdlc3Q6IG9wLnNoYTI1NihCeXRlcyh2YWx1ZSkpLAogICAgLy8gfSk7CiAgICBkaWcgMgogICAgbGVuCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgdW5jb3ZlciAzCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgaXRvYgogICAgYnl0ZWMgMTAgLy8gMHgwMDJhCiAgICBzd2FwCiAgICBjb25jYXQKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGJ5dGVjIDExIC8vIG1ldGhvZCAiV3JpdHRlbihzdHJpbmcsdWludDY0LGJ5dGVbMzJdKSIKICAgIHN3YXAKICAgIGNvbmNhdAogICAgbG9nCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNDkKICAgIC8vIEBhYmltZXRob2QoKQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5saXN0Q3JlYXRlW3JvdXRpbmddKCkgLT4gdm9pZDoKbGlzdENyZWF0ZToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMxMgogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X2NyZWF0ZSIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDMKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzMgLy8gOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIGNvdmVyIDIKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDQKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICBjb3ZlciAyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMTkKICAgIC8vIGVuZ2luZS5jcmVhdGUodGhpcy5zdGVtKG5hbWUpLCBpdGVtX3NpemUsIHJlY29yZF9zaXplLCBCeXRlcyhyZWNvcmRfdHlwZSkpOwogICAgc3dhcAogICAgY2FsbHN1YiBzdGVtCiAgICBzd2FwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDQKICAgIC8vIGFzc2VydCh3IDw9IEJPWCAmJiByIDwgQk9YICYmIHcgKyByID4gMCwgIkVSUjpTSVpFIik7CiAgICBpbnRjIDQgLy8gMjA0OAogICAgPD0KICAgIGJ6IGxpc3RDcmVhdGVfYm9vbF9mYWxzZUA1CiAgICBkaWcgMgogICAgaW50YyA0IC8vIDIwNDgKICAgIDwKICAgIGJ6IGxpc3RDcmVhdGVfYm9vbF9mYWxzZUA1CiAgICBkaWcgMwogICAgZGlnIDMKICAgICsKICAgIGJ6IGxpc3RDcmVhdGVfYm9vbF9mYWxzZUA1CiAgICBpbnRjXzEgLy8gMQoKbGlzdENyZWF0ZV9ib29sX21lcmdlQDY6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDQKICAgIC8vIGFzc2VydCh3IDw9IEJPWCAmJiByIDwgQk9YICYmIHcgKyByID4gMCwgIkVSUjpTSVpFIik7CiAgICBhc3NlcnQgLy8gRVJSOlNJWkUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE0NQogICAgLy8gYXNzZXJ0KHIgPT09IDAgfHwgdyA8PSA0LCAiRVJSOlNJWkUiKTsKICAgIGRpZyAyCiAgICBieiBsaXN0Q3JlYXRlX2Jvb2xfdHJ1ZUA4CiAgICBkaWcgMwogICAgcHVzaGludCA0CiAgICA8PQogICAgYnogbGlzdENyZWF0ZV9ib29sX2ZhbHNlQDkKCmxpc3RDcmVhdGVfYm9vbF90cnVlQDg6CiAgICBpbnRjXzEgLy8gMQoKbGlzdENyZWF0ZV9ib29sX21lcmdlQDEwOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTQ1CiAgICAvLyBhc3NlcnQociA9PT0gMCB8fCB3IDw9IDQsICJFUlI6U0laRSIpOwogICAgYXNzZXJ0IC8vIEVSUjpTSVpFCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDYKICAgIC8vIGNvbnN0IHBlckJveDogdWludDY0ID0gciA9PT0gMCA/IDAgOiAxNjM4NCAvICg4ICogciArIDEpOwogICAgZGlnIDIKICAgIGJueiBsaXN0Q3JlYXRlX3Rlcm5hcnlfZmFsc2VAMTIKICAgIGludGNfMCAvLyAwCgpsaXN0Q3JlYXRlX3Rlcm5hcnlfbWVyZ2VAMTM6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNDcKICAgIC8vIGNvbnN0IG1ldGEgPSBzdGVtLmNvbmNhdChCeXRlcygiLm1ldGEiKSk7CiAgICBzd2FwCiAgICBieXRlYyA4IC8vICIubWV0YSIKICAgIGNvbmNhdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTQ5CiAgICAvLyBjb25zdCBbLCBmb3VuZF0gPSBvcC5Cb3gubGVuZ3RoKG1ldGEpOwogICAgZHVwCiAgICBib3hfbGVuCiAgICBidXJ5IDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1MAogICAgLy8gYXNzZXJ0KCFmb3VuZCwgIkVSUjpFWElTVFMiKTsKICAgICEKICAgIGFzc2VydCAvLyBFUlI6RVhJU1RTCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTEKICAgIC8vIG9wLkJveC5jcmVhdGUobWV0YSwgSEVBREVSICsgcmVjb3JkVHlwZS5sZW5ndGgpOwogICAgdW5jb3ZlciAyCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIGxlbgogICAgcHVzaGludCAyMQogICAgKwogICAgZHVwMgogICAgYm94X2NyZWF0ZQogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgdW5jb3ZlciA1CiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1CiAgICAvLyBCeXRlcy5mcm9tSGV4KCIwMSIpCiAgICBwdXNoYnl0ZXMgMHgwMQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1LTE1NgogICAgLy8gQnl0ZXMuZnJvbUhleCgiMDEiKQogICAgLy8gICAuY29uY2F0KHUxNih3KSkKICAgIHN3YXAKICAgIGNvbmNhdAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OTUKICAgIC8vIHJldHVybiBvcC5leHRyYWN0KG9wLml0b2IodmFsdWUpLCA2LCAyKTsKICAgIHVuY292ZXIgNQogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1NS0xNTcKICAgIC8vIEJ5dGVzLmZyb21IZXgoIjAxIikKICAgIC8vICAgLmNvbmNhdCh1MTYodykpCiAgICAvLyAgIC5jb25jYXQodTE2KHIpKQogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgdW5jb3ZlciA0CiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1LTE1OAogICAgLy8gQnl0ZXMuZnJvbUhleCgiMDEiKQogICAgLy8gICAuY29uY2F0KHUxNih3KSkKICAgIC8vICAgLmNvbmNhdCh1MTYocikpCiAgICAvLyAgIC5jb25jYXQodTE2KHBlckJveCkpCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1OQogICAgLy8gLmNvbmNhdChvcC5iemVybygxMikpCiAgICBwdXNoaW50IDEyCiAgICBiemVybwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTU1LTE1OQogICAgLy8gQnl0ZXMuZnJvbUhleCgiMDEiKQogICAgLy8gICAuY29uY2F0KHUxNih3KSkKICAgIC8vICAgLmNvbmNhdCh1MTYocikpCiAgICAvLyAgIC5jb25jYXQodTE2KHBlckJveCkpCiAgICAvLyAgIC5jb25jYXQob3AuYnplcm8oMTIpKQogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo5NQogICAgLy8gcmV0dXJuIG9wLmV4dHJhY3Qob3AuaXRvYih2YWx1ZSksIDYsIDIpOwogICAgc3dhcAogICAgaXRvYgogICAgZXh0cmFjdCA2IDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE1NS0xNjAKICAgIC8vIEJ5dGVzLmZyb21IZXgoIjAxIikKICAgIC8vICAgLmNvbmNhdCh1MTYodykpCiAgICAvLyAgIC5jb25jYXQodTE2KHIpKQogICAgLy8gICAuY29uY2F0KHUxNihwZXJCb3gpKQogICAgLy8gICAuY29uY2F0KG9wLmJ6ZXJvKDEyKSkKICAgIC8vICAgLmNvbmNhdCh1MTYoSEVBREVSICsgcmVjb3JkVHlwZS5sZW5ndGgpKQogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTUtMTYxCiAgICAvLyBCeXRlcy5mcm9tSGV4KCIwMSIpCiAgICAvLyAgIC5jb25jYXQodTE2KHcpKQogICAgLy8gICAuY29uY2F0KHUxNihyKSkKICAgIC8vICAgLmNvbmNhdCh1MTYocGVyQm94KSkKICAgIC8vICAgLmNvbmNhdChvcC5iemVybygxMikpCiAgICAvLyAgIC5jb25jYXQodTE2KEhFQURFUiArIHJlY29yZFR5cGUubGVuZ3RoKSkKICAgIC8vICAgLmNvbmNhdChyZWNvcmRUeXBlKSwKICAgIHVuY292ZXIgMgogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxNTQKICAgIC8vIDAsCiAgICBpbnRjXzAgLy8gMAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTUyLTE2MgogICAgLy8gb3AuQm94LnJlcGxhY2UoCiAgICAvLyAgIG1ldGEsCiAgICAvLyAgIDAsCiAgICAvLyAgIEJ5dGVzLmZyb21IZXgoIjAxIikKICAgIC8vICAgICAuY29uY2F0KHUxNih3KSkKICAgIC8vICAgICAuY29uY2F0KHUxNihyKSkKICAgIC8vICAgICAuY29uY2F0KHUxNihwZXJCb3gpKQogICAgLy8gICAgIC5jb25jYXQob3AuYnplcm8oMTIpKQogICAgLy8gICAgIC5jb25jYXQodTE2KEhFQURFUiArIHJlY29yZFR5cGUubGVuZ3RoKSkKICAgIC8vICAgICAuY29uY2F0KHJlY29yZFR5cGUpLAogICAgLy8gKTsKICAgIHN3YXAKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMjAKICAgIC8vIHRoaXMubGVhdmVCdWRnZXQoKTsKICAgIGNhbGxzdWIgbGVhdmVCdWRnZXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMxMgogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X2NyZWF0ZSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCmxpc3RDcmVhdGVfdGVybmFyeV9mYWxzZUAxMjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjE0NgogICAgLy8gY29uc3QgcGVyQm94OiB1aW50NjQgPSByID09PSAwID8gMCA6IDE2Mzg0IC8gKDggKiByICsgMSk7CiAgICBpbnRjXzMgLy8gOAogICAgZGlnIDMKICAgICoKICAgIGludGNfMSAvLyAxCiAgICArCiAgICBwdXNoaW50IDE2Mzg0CiAgICBzd2FwCiAgICAvCiAgICBiIGxpc3RDcmVhdGVfdGVybmFyeV9tZXJnZUAxMwoKbGlzdENyZWF0ZV9ib29sX2ZhbHNlQDk6CiAgICBpbnRjXzAgLy8gMAogICAgYiBsaXN0Q3JlYXRlX2Jvb2xfbWVyZ2VAMTAKCmxpc3RDcmVhdGVfYm9vbF9mYWxzZUA1OgogICAgaW50Y18wIC8vIDAKICAgIGIgbGlzdENyZWF0ZV9ib29sX21lcmdlQDYKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUubGlzdEluc2VydFtyb3V0aW5nXSgpIC0+IHZvaWQ6Cmxpc3RJbnNlcnQ6CiAgICBieXRlY18wIC8vICIiCiAgICBkdXBuIDQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMyOQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X2luc2VydCIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAzCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18xIC8vIDEKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuYm9vbAogICAgaW50Y18wIC8vIDAKICAgIGdldGJpdAogICAgc3dhcAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNAogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgc3dhcAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIHN3YXAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDYKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICBjb3ZlciAyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMzgKICAgIC8vIGVuZ2luZS5pbnNlcnQodGhpcy5zdGVtKG5hbWUpLCBwYWdlLCBmcmVzaCwgb2Zmc2V0LCBpdGVtcywgcmVjb3Jkcyk7CiAgICBjYWxsc3ViIHN0ZW0KICAgIGR1cAogICAgY292ZXIgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzUzCiAgICAvLyBjb25zdCBtZXRhID0gb3BlbihzdGVtKTsKICAgIGNhbGxzdWIgb3BlbgogICAgZHVwbiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMzYKICAgIC8vIGNvbnN0IHc6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1csIDIpOwogICAgaW50Y18xIC8vIDEKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMzNwogICAgLy8gcmV0dXJuIHcgPT09IDAgPyA0IDogdzsKICAgIGR1cAogICAgIQogICAgcHVzaGludCA0CiAgICBzd2FwCiAgICBzZWxlY3QKICAgIGNvdmVyIDMKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM1NQogICAgLy8gaWYgKHJlYWQobWV0YSwgT0ZGX1IsIDIpID4gMCkgcHV0KHN0ZW0sIG1ldGEsIGl0ZW1zLCB3aWR0aCwgcmVjb3Jkcyk7CiAgICBwdXNoaW50IDMKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM1NQogICAgLy8gaWYgKHJlYWQobWV0YSwgT0ZGX1IsIDIpID4gMCkgcHV0KHN0ZW0sIG1ldGEsIGl0ZW1zLCB3aWR0aCwgcmVjb3Jkcyk7CiAgICBieiBsaXN0SW5zZXJ0X2Vsc2VfYm9keUAyNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGR1cG4gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjM4CiAgICAvLyBjb25zdCByOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9SLCAyKTsKICAgIHB1c2hpbnQgMwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgY292ZXIgMwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjM5CiAgICAvLyBjb25zdCBwZXJCb3g6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1BFUl9CT1gsIDIpOwogICAgcHVzaGludCA1CiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBkdXAKICAgIGNvdmVyIDcKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI0MAogICAgLy8gY29uc3QgYml0bWFwOiB1aW50NjQgPSAocGVyQm94ICsgNykgLyA4OwogICAgcHVzaGludCA3CiAgICArCiAgICBpbnRjXzMgLy8gOAogICAgLwogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQyCiAgICAvLyBpZHMubGVuZ3RoICUgd2lkdGggPT09IDAgJiYgaWRzLmxlbmd0aCAqIHIgPT09IHJlY29yZHMubGVuZ3RoICogd2lkdGgsCiAgICBkaWcgMgogICAgbGVuCiAgICBkdXAKICAgIGNvdmVyIDMKICAgIGRpZyA2CiAgICAlCiAgICBibnogbGlzdEluc2VydF9ib29sX2ZhbHNlQDUKICAgIGRpZyAyCiAgICBkaWcgNQogICAgKgogICAgZGlnIDgKICAgIGxlbgogICAgZGlnIDcKICAgICoKICAgID09CiAgICBieiBsaXN0SW5zZXJ0X2Jvb2xfZmFsc2VANQogICAgaW50Y18xIC8vIDEKCmxpc3RJbnNlcnRfYm9vbF9tZXJnZUA2OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQxLTI0NAogICAgLy8gYXNzZXJ0KAogICAgLy8gICBpZHMubGVuZ3RoICUgd2lkdGggPT09IDAgJiYgaWRzLmxlbmd0aCAqIHIgPT09IHJlY29yZHMubGVuZ3RoICogd2lkdGgsCiAgICAvLyAgICJFUlI6REFUQUxFTiIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIEVSUjpEQVRBTEVOCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDUKICAgIC8vIGxldCBoaWdoOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9ISUdILCA0KTsKICAgIHB1c2hpbnRzIDExIDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgYnVyeSAxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQ2CiAgICAvLyBsZXQgYXQ6IHVpbnQ2NCA9IDA7CiAgICBpbnRjXzAgLy8gMAogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQ3CiAgICAvLyBsZXQgZGF0YUF0OiB1aW50NjQgPSAwOwogICAgaW50Y18wIC8vIDAKICAgIGNvdmVyIDUKCmxpc3RJbnNlcnRfd2hpbGVfdG9wQDc6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNDgKICAgIC8vIHdoaWxlIChhdCA8IGlkcy5sZW5ndGgpIHsKICAgIGRpZyAxCiAgICBkaWcgNAogICAgPAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQ4LTI3OQogICAgLy8gd2hpbGUgKGF0IDwgaWRzLmxlbmd0aCkgewogICAgLy8gICBlbnN1cmVCdWRnZXQoQlVER0VUX0hFQUQsIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQpOwogICAgLy8gICBjb25zdCBpZDogdWludDY0ID0gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSk7CiAgICAvLyAgIGFzc2VydChpZCA8PSBoaWdoLCAiRVJSOlNLSVAiKTsKICAgIC8vICAgY29uc3QgaW5kZXg6IHVpbnQ2NCA9IGlkICUgcGVyQm94OwogICAgLy8gICBjb25zdCBib3ggPSBzbG90c05hbWUoc3RlbSwgaWQgLyBwZXJCb3gpOwogICAgLy8gICBjb25zdCBbc2l6ZSwgZm91bmRdID0gb3AuQm94Lmxlbmd0aChib3gpOwogICAgLy8gICBlbnN1cmVCdWRnZXQoCiAgICAvLyAgICAgQlVER0VUX1JVTiArCiAgICAvLyAgICAgICBCVURHRVRfUFVUICogbG9uZ2VzdChwZXJCb3ggLSBpbmRleCwgKGlkcy5sZW5ndGggLSBhdCkgLyB3aWR0aCksCiAgICAvLyAgICAgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIC8vICAgKTsKICAgIC8vICAgbGV0IGZsYWdzID0gZm91bmQgPyBvcC5Cb3guZXh0cmFjdChib3gsIDAsIGJpdG1hcCkgOiBvcC5iemVybyhiaXRtYXApOwogICAgLy8gICBsZXQgbjogdWludDY0ID0gMDsKICAgIC8vICAgd2hpbGUgKAogICAgLy8gICAgIGluZGV4ICsgbiA8IHBlckJveCAmJgogICAgLy8gICAgIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgLy8gICAgIG9wLmJ0b2kob3AuZXh0cmFjdChpZHMsIGF0LCB3aWR0aCkpID09PSBpZCArIG4KICAgIC8vICAgKSB7CiAgICAvLyAgICAgYXNzZXJ0KCFvcC5nZXRCaXQoZmxhZ3MsIGluZGV4ICsgbiksICJFUlI6SU5VU0UiKTsKICAgIC8vICAgICBmbGFncyA9IG9wLnNldEJpdChmbGFncywgaW5kZXggKyBuLCAxKTsKICAgIC8vICAgICBuICs9IDE7CiAgICAvLyAgICAgYXQgKz0gd2lkdGg7CiAgICAvLyAgIH0KICAgIC8vICAgaWYgKGlkICsgbiA+IGhpZ2gpIGhpZ2ggPSBpZCArIG47CiAgICAvLyAgIGNvbnN0IGVuZDogdWludDY0ID0gYml0bWFwICsgKGluZGV4ICsgbikgKiByOwogICAgLy8gICBpZiAoIWZvdW5kKSBvcC5Cb3guY3JlYXRlKGJveCwgZW5kKTsKICAgIC8vICAgZWxzZSBpZiAoc2l6ZSA8IGVuZCkgb3AuQm94LnJlc2l6ZShib3gsIGVuZCk7CiAgICAvLyAgIG9wLkJveC5yZXBsYWNlKGJveCwgMCwgZmxhZ3MpOwogICAgLy8gICBvcC5Cb3gucmVwbGFjZShib3gsIGVuZCAtIG4gKiByLCBvcC5leHRyYWN0KHJlY29yZHMsIGRhdGFBdCwgbiAqIHIpKTsKICAgIC8vICAgZGF0YUF0ICs9IG4gKiByOwogICAgLy8gfQogICAgYnogbGlzdEluc2VydF9hZnRlcl93aGlsZUAyMwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjQ5CiAgICAvLyBlbnN1cmVCdWRnZXQoQlVER0VUX0hFQUQsIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQpOwogICAgcHVzaGludCAzMjAKICAgIGludGNfMCAvLyAwCiAgICBjYWxsc3ViIGVuc3VyZV9idWRnZXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1MAogICAgLy8gY29uc3QgaWQ6IHVpbnQ2NCA9IG9wLmJ0b2kob3AuZXh0cmFjdChpZHMsIGF0LCB3aWR0aCkpOwogICAgZGlnIDQKICAgIGRpZyAyCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIGRpZyAxMAogICAgZHVwCiAgICBjb3ZlciA0CiAgICBleHRyYWN0MwogICAgYnRvaQogICAgZHVwCiAgICBjb3ZlciAxMQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjUxCiAgICAvLyBhc3NlcnQoaWQgPD0gaGlnaCwgIkVSUjpTS0lQIik7CiAgICBkdXAKICAgIGRpZyAyMgogICAgPD0KICAgIGFzc2VydCAvLyBFUlI6U0tJUAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjUyCiAgICAvLyBjb25zdCBpbmRleDogdWludDY0ID0gaWQgJSBwZXJCb3g7CiAgICBkdXAKICAgIGRpZyAxNQogICAgZHVwCiAgICBjb3ZlciAzCiAgICAlCiAgICBkdXAKICAgIGNvdmVyIDMKICAgIGJ1cnkgMjIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1MwogICAgLy8gY29uc3QgYm94ID0gc2xvdHNOYW1lKHN0ZW0sIGlkIC8gcGVyQm94KTsKICAgIGRpZyAxCiAgICAvCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMDgKICAgIC8vIHJldHVybiBzdGVtLmNvbmNhdChCeXRlcygiLnNsb3RzWyIpKS5jb25jYXQoZGVjaW1hbChuKSkuY29uY2F0KEJ5dGVzKCJdIikpOwogICAgZGlnIDE0CiAgICBieXRlYyA1IC8vICIuc2xvdHNbIgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjYWxsc3ViIGRlY2ltYWwKICAgIGNvbmNhdAogICAgYnl0ZWNfMiAvLyAiXSIKICAgIGNvbmNhdAogICAgZHVwCiAgICBjb3ZlciA1CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNTQKICAgIC8vIGNvbnN0IFtzaXplLCBmb3VuZF0gPSBvcC5Cb3gubGVuZ3RoKGJveCk7CiAgICBib3hfbGVuCiAgICBkdXAKICAgIGNvdmVyIDQKICAgIGJ1cnkgMjcKICAgIGJ1cnkgMjIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1NwogICAgLy8gQlVER0VUX1BVVCAqIGxvbmdlc3QocGVyQm94IC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgc3dhcAogICAgLQogICAgZGlnIDgKICAgIHVuY292ZXIgMwogICAgLQogICAgdW5jb3ZlciAzCiAgICAvCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMjMKICAgIC8vIHJldHVybiBpbkJveCA8IGluQ2FsbCA/IGluQm94IDogaW5DYWxsOwogICAgZHVwMgogICAgPAogICAgc3dhcAogICAgY292ZXIgMgogICAgc2VsZWN0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNTcKICAgIC8vIEJVREdFVF9QVVQgKiBsb25nZXN0KHBlckJveCAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgIHB1c2hpbnQgNDUKICAgICoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1NgogICAgLy8gQlVER0VUX1JVTiArCiAgICBwdXNoaW50IDI2MAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjU2LTI1NwogICAgLy8gQlVER0VUX1JVTiArCiAgICAvLyAgIEJVREdFVF9QVVQgKiBsb25nZXN0KHBlckJveCAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgICsKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI1OAogICAgLy8gT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNTUtMjU5CiAgICAvLyBlbnN1cmVCdWRnZXQoCiAgICAvLyAgIEJVREdFVF9SVU4gKwogICAgLy8gICAgIEJVREdFVF9QVVQgKiBsb25nZXN0KHBlckJveCAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgIC8vICAgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIC8vICk7CiAgICBjYWxsc3ViIGVuc3VyZV9idWRnZXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2MAogICAgLy8gbGV0IGZsYWdzID0gZm91bmQgPyBvcC5Cb3guZXh0cmFjdChib3gsIDAsIGJpdG1hcCkgOiBvcC5iemVybyhiaXRtYXApOwogICAgYnogbGlzdEluc2VydF90ZXJuYXJ5X2ZhbHNlQDEwCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBkaWcgNQogICAgYm94X2V4dHJhY3QKICAgIGNvdmVyIDIKCmxpc3RJbnNlcnRfdGVybmFyeV9tZXJnZUAxMToKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2MQogICAgLy8gbGV0IG46IHVpbnQ2NCA9IDA7CiAgICBpbnRjXzAgLy8gMAogICAgY292ZXIgNQoKbGlzdEluc2VydF93aGlsZV90b3BAMTI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjMKICAgIC8vIGluZGV4ICsgbiA8IHBlckJveCAmJgogICAgZGlnIDE5CiAgICBkaWcgNgogICAgKwogICAgZHVwCiAgICBkaWcgMTYKICAgIDwKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2My0yNjQKICAgIC8vIGluZGV4ICsgbiA8IHBlckJveCAmJgogICAgLy8gYXQgPCBpZHMubGVuZ3RoICYmCiAgICBieiBsaXN0SW5zZXJ0X2FmdGVyX3doaWxlQDE2CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjQKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgZGlnIDQKICAgIGRpZyA4CiAgICA8CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjMtMjY0CiAgICAvLyBpbmRleCArIG4gPCBwZXJCb3ggJiYKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgYnogbGlzdEluc2VydF9hZnRlcl93aGlsZUAxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjY1CiAgICAvLyBvcC5idG9pKG9wLmV4dHJhY3QoaWRzLCBhdCwgd2lkdGgpKSA9PT0gaWQgKyBuCiAgICBkaWcgOAogICAgZGlnIDUKICAgIGRpZyAxMwogICAgZXh0cmFjdDMKICAgIGJ0b2kKICAgIGRpZyAxMwogICAgZGlnIDgKICAgICsKICAgID09CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjMtMjY1CiAgICAvLyBpbmRleCArIG4gPCBwZXJCb3ggJiYKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgLy8gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSkgPT09IGlkICsgbgogICAgYnogbGlzdEluc2VydF9hZnRlcl93aGlsZUAxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjY3CiAgICAvLyBhc3NlcnQoIW9wLmdldEJpdChmbGFncywgaW5kZXggKyBuKSwgIkVSUjpJTlVTRSIpOwogICAgdW5jb3ZlciAzCiAgICBkdXAKICAgIGRpZyAyCiAgICBnZXRiaXQKICAgICEKICAgIGFzc2VydCAvLyBFUlI6SU5VU0UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI2OAogICAgLy8gZmxhZ3MgPSBvcC5zZXRCaXQoZmxhZ3MsIGluZGV4ICsgbiwgMSk7CiAgICBzd2FwCiAgICBpbnRjXzEgLy8gMQogICAgc2V0Yml0CiAgICBjb3ZlciAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNjkKICAgIC8vIG4gKz0gMTsKICAgIHVuY292ZXIgNQogICAgaW50Y18xIC8vIDEKICAgICsKICAgIGNvdmVyIDUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3MAogICAgLy8gYXQgKz0gd2lkdGg7CiAgICB1bmNvdmVyIDMKICAgIGRpZyAxMAogICAgKwogICAgY292ZXIgMwogICAgYiBsaXN0SW5zZXJ0X3doaWxlX3RvcEAxMgoKbGlzdEluc2VydF9hZnRlcl93aGlsZUAxNjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3MgogICAgLy8gaWYgKGlkICsgbiA+IGhpZ2gpIGhpZ2ggPSBpZCArIG47CiAgICB1bmNvdmVyIDEyCiAgICBkaWcgNwogICAgKwogICAgZHVwCiAgICBidXJ5IDIyCiAgICBkaWcgMjIKICAgID4KICAgIGJ6IGxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAxOAogICAgZGlnIDIwCiAgICBidXJ5IDIyCgpsaXN0SW5zZXJ0X2FmdGVyX2lmX2Vsc2VAMTg6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNzMKICAgIC8vIGNvbnN0IGVuZDogdWludDY0ID0gYml0bWFwICsgKGluZGV4ICsgbikgKiByOwogICAgZGlnIDEwCiAgICAqCiAgICBkaWcgNQogICAgKwogICAgY292ZXIgNQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjc0CiAgICAvLyBpZiAoIWZvdW5kKSBvcC5Cb3guY3JlYXRlKGJveCwgZW5kKTsKICAgIGRpZyAyMgogICAgYm56IGxpc3RJbnNlcnRfZWxzZV9ib2R5QDIwCiAgICBkdXAKICAgIGRpZyA2CiAgICBib3hfY3JlYXRlCiAgICBwb3AKCmxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAyMjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI3NgogICAgLy8gb3AuQm94LnJlcGxhY2UoYm94LCAwLCBmbGFncyk7CiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDQKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNzcKICAgIC8vIG9wLkJveC5yZXBsYWNlKGJveCwgZW5kIC0gbiAqIHIsIG9wLmV4dHJhY3QocmVjb3JkcywgZGF0YUF0LCBuICogcikpOwogICAgdW5jb3ZlciA1CiAgICBkaWcgOQogICAgKgogICAgdW5jb3ZlciA1CiAgICBkaWcgMQogICAgLQogICAgZGlnIDEyCiAgICB1bmNvdmVyIDkKICAgIGR1cAogICAgY292ZXIgNAogICAgZGlnIDMKICAgIGV4dHJhY3QzCiAgICB1bmNvdmVyIDQKICAgIGNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNzgKICAgIC8vIGRhdGFBdCArPSBuICogcjsKICAgICsKICAgIGNvdmVyIDUKICAgIGIgbGlzdEluc2VydF93aGlsZV90b3BANwoKbGlzdEluc2VydF9lbHNlX2JvZHlAMjA6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyNzUKICAgIC8vIGVsc2UgaWYgKHNpemUgPCBlbmQpIG9wLkJveC5yZXNpemUoYm94LCBlbmQpOwogICAgZGlnIDE4CiAgICBkaWcgNgogICAgPAogICAgYnogbGlzdEluc2VydF9hZnRlcl9pZl9lbHNlQDIyCiAgICBkdXAKICAgIGRpZyA2CiAgICBib3hfcmVzaXplCiAgICBiIGxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAyMgoKbGlzdEluc2VydF90ZXJuYXJ5X2ZhbHNlQDEwOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjYwCiAgICAvLyBsZXQgZmxhZ3MgPSBmb3VuZCA/IG9wLkJveC5leHRyYWN0KGJveCwgMCwgYml0bWFwKSA6IG9wLmJ6ZXJvKGJpdG1hcCk7CiAgICBkaWcgMwogICAgYnplcm8KICAgIGNvdmVyIDIKICAgIGIgbGlzdEluc2VydF90ZXJuYXJ5X21lcmdlQDExCgpsaXN0SW5zZXJ0X2FmdGVyX3doaWxlQDIzOgogICAgYnVyeSAxCiAgICBidXJ5IDEKICAgIGJ1cnkgMQogICAgdW5jb3ZlciAyCiAgICBwb3AKICAgIHVuY292ZXIgMgogICAgcG9wCiAgICB1bmNvdmVyIDQKICAgIHBvcAogICAgdW5jb3ZlciA0CiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI4MAogICAgLy8gd3JpdGUzMihtZXRhLCBPRkZfSElHSCwgaGlnaCk7CiAgICBkdXAKICAgIHB1c2hpbnQgMTEKICAgIGRpZyAxMgogICAgY2FsbHN1YiB3cml0ZTMyCgpsaXN0SW5zZXJ0X2FmdGVyX2lmX2Vsc2VAMjU6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNTcKICAgIC8vIGlmIChyZWFkKG1ldGEsIE9GRl9XLCAyKSA+IDApCiAgICBpbnRjXzEgLy8gMQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzU3CiAgICAvLyBpZiAocmVhZChtZXRhLCBPRkZfVywgMikgPiAwKQogICAgYnogbGlzdEluc2VydF9lbHNlX2JvZHlAMjcKICAgIHVuY292ZXIgMgogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNTgKICAgIC8vIHNwbGljZShzdGVtLCBtZXRhLCBwYWdlLCBmcmVzaCwgb2Zmc2V0LCAwLCBpdGVtcyk7CiAgICB1bmNvdmVyIDIKICAgIHN3YXAKICAgIGRpZyA1CiAgICBkaWcgNQogICAgZGlnIDUKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDYKICAgIGNhbGxzdWIgc3BsaWNlCiAgICBwb3AKCmxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAyODoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMzOQogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzI5CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfaW5zZXJ0IiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKbGlzdEluc2VydF9lbHNlX2JvZHlAMjc6CiAgICB1bmNvdmVyIDMKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzYwCiAgICAvLyB3cml0ZTMyKG1ldGEsIE9GRl9DT1VOVCwgcmVhZChtZXRhLCBPRkZfQ09VTlQsIDQpICsgaXRlbXMubGVuZ3RoIC8gd2lkdGgpOwogICAgcHVzaGludHMgNyA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM2MAogICAgLy8gd3JpdGUzMihtZXRhLCBPRkZfQ09VTlQsIHJlYWQobWV0YSwgT0ZGX0NPVU5ULCA0KSArIGl0ZW1zLmxlbmd0aCAvIHdpZHRoKTsKICAgIHVuY292ZXIgMgogICAgbGVuCiAgICB1bmNvdmVyIDMKICAgIC8KICAgICsKICAgIHB1c2hpbnQgNwogICAgc3dhcAogICAgY2FsbHN1YiB3cml0ZTMyCiAgICBiIGxpc3RJbnNlcnRfYWZ0ZXJfaWZfZWxzZUAyOAoKbGlzdEluc2VydF9ib29sX2ZhbHNlQDU6CiAgICBpbnRjXzAgLy8gMAogICAgYiBsaXN0SW5zZXJ0X2Jvb2xfbWVyZ2VANgoKbGlzdEluc2VydF9lbHNlX2JvZHlAMjQ6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNTYKICAgIC8vIGVsc2UgYXNzZXJ0KHJlY29yZHMubGVuZ3RoID09PSAwLCAiRVJSOkRBVEFMRU4iKTsKICAgIHVuY292ZXIgNAogICAgbGVuCiAgICAhCiAgICBhc3NlcnQgLy8gRVJSOkRBVEFMRU4KICAgIGIgbGlzdEluc2VydF9hZnRlcl9pZl9lbHNlQDI1CgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmxpc3RSZW1vdmVbcm91dGluZ10oKSAtPiB2b2lkOgpsaXN0UmVtb3ZlOgogICAgYnl0ZWNfMCAvLyAiIgogICAgZHVwbiA5CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNDcKICAgIC8vIEBhYmltZXRob2QoeyBuYW1lOiAibGlzdF9yZW1vdmUiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgc3dhcAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMwogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgc3dhcAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNAogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgY292ZXIgMwogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIGNvdmVyIDMKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM1NQogICAgLy8gZW5naW5lLnJlbW92ZSh0aGlzLnN0ZW0obmFtZSksIHBhZ2UsIG9mZnNldCwgbiwgaWRzKTsKICAgIGNhbGxzdWIgc3RlbQogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNzQKICAgIC8vIGNvbnN0IG1ldGEgPSBvcGVuKHN0ZW0pOwogICAgY2FsbHN1YiBvcGVuCiAgICBkdXAKICAgIGNvdmVyIDQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMzNgogICAgLy8gY29uc3QgdzogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfVywgMik7CiAgICBpbnRjXzEgLy8gMQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgZHVwCiAgICBjb3ZlciA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMzcKICAgIC8vIHJldHVybiB3ID09PSAwID8gNCA6IHc7CiAgICBkdXAKICAgICEKICAgIGRpZyAxCiAgICBwdXNoaW50IDQKICAgIHVuY292ZXIgMgogICAgc2VsZWN0CiAgICBjb3ZlciA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozNzgKICAgIC8vIGlmIChzZXF1ZW5jZSkgewogICAgYm56IGxpc3RSZW1vdmVfaWZfYm9keUAyCiAgICBidXJ5IDEKICAgIGJ1cnkgMQogICAgZGlnIDQKCmxpc3RSZW1vdmVfYWZ0ZXJfaWZfZWxzZUAzOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGRpZyA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozODIKICAgIC8vIGlmIChyZWFkKG1ldGEsIE9GRl9SLCAyKSA+IDApIGZyZWUoc3RlbSwgbWV0YSwgZ29uZSwgd2lkdGgpOwogICAgcHVzaGludCAzCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozODIKICAgIC8vIGlmIChyZWFkKG1ldGEsIE9GRl9SLCAyKSA+IDApIGZyZWUoc3RlbSwgbWV0YSwgZ29uZSwgd2lkdGgpOwogICAgYnogbGlzdFJlbW92ZV9hZnRlcl9pZl9lbHNlQDE5CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZGlnIDQKICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjg5CiAgICAvLyBjb25zdCByOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9SLCAyKTsKICAgIHB1c2hpbnQgMwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgYnVyeSAxMwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjkwCiAgICAvLyBjb25zdCBwZXJCb3g6IHVpbnQ2NCA9IHJlYWQobWV0YSwgT0ZGX1BFUl9CT1gsIDIpOwogICAgcHVzaGludCA1CiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICBkdXAKICAgIGJ1cnkgMTQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI5MQogICAgLy8gY29uc3QgYml0bWFwOiB1aW50NjQgPSAocGVyQm94ICsgNykgLyA4OwogICAgcHVzaGludCA3CiAgICArCiAgICBpbnRjXzMgLy8gOAogICAgLwogICAgYnVyeSAxNgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjkyCiAgICAvLyBhc3NlcnQoaWRzLmxlbmd0aCAlIHdpZHRoID09PSAwLCAiRVJSOkRBVEFMRU4iKTsKICAgIGR1cAogICAgbGVuCiAgICBkdXAKICAgIGJ1cnkgOQogICAgZGlnIDMKICAgICUKICAgICEKICAgIGFzc2VydCAvLyBFUlI6REFUQUxFTgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MjkzCiAgICAvLyBsZXQgYXQ6IHVpbnQ2NCA9IDA7CiAgICBpbnRjXzAgLy8gMAogICAgYnVyeSAxNwoKbGlzdFJlbW92ZV93aGlsZV90b3BANToKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjI5NAogICAgLy8gd2hpbGUgKGF0IDwgaWRzLmxlbmd0aCkgewogICAgZGlnIDE2CiAgICBkaWcgOAogICAgPAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjk0LTMzMQogICAgLy8gd2hpbGUgKGF0IDwgaWRzLmxlbmd0aCkgewogICAgLy8gICBlbnN1cmVCdWRnZXQoQlVER0VUX0hFQUQsIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQpOwogICAgLy8gICBjb25zdCBpZDogdWludDY0ID0gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSk7CiAgICAvLyAgIGNvbnN0IGluZGV4OiB1aW50NjQgPSBpZCAlIHBlckJveDsKICAgIC8vICAgY29uc3QgYm94ID0gc2xvdHNOYW1lKHN0ZW0sIGlkIC8gcGVyQm94KTsKICAgIC8vICAgY29uc3QgW3NpemUsIGZvdW5kXSA9IG9wLkJveC5sZW5ndGgoYm94KTsKICAgIC8vICAgYXNzZXJ0KGZvdW5kLCAiRVJSOkRFQUQiKTsKICAgIC8vICAgbGV0IHNsb3RzOiB1aW50NjQgPSAoc2l6ZSAtIGJpdG1hcCkgLyByOwogICAgLy8gICBhc3NlcnQoaW5kZXggPCBzbG90cywgIkVSUjpERUFEIik7CiAgICAvLyAgIC8vIFRoZSBmcmVlIHNsb3RzIGF0IHRoZSBlbmQgb2YgdGhlIGJveCBhcmUgcGFpZCBmb3Igb25lIGJ5IG9uZSBiZWxvdy4KICAgIC8vICAgZW5zdXJlQnVkZ2V0KAogICAgLy8gICAgIEJVREdFVF9SVU4gKwogICAgLy8gICAgICAgQlVER0VUX0ZSRUUgKiBsb25nZXN0KHNsb3RzIC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgLy8gICAgIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQsCiAgICAvLyAgICk7CiAgICAvLyAgIGxldCBmbGFncyA9IG9wLkJveC5leHRyYWN0KGJveCwgMCwgYml0bWFwKTsKICAgIC8vICAgbGV0IG46IHVpbnQ2NCA9IDA7CiAgICAvLyAgIHdoaWxlICgKICAgIC8vICAgICBpbmRleCArIG4gPCBzbG90cyAmJgogICAgLy8gICAgIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgLy8gICAgIG9wLmJ0b2kob3AuZXh0cmFjdChpZHMsIGF0LCB3aWR0aCkpID09PSBpZCArIG4KICAgIC8vICAgKSB7CiAgICAvLyAgICAgYXNzZXJ0KG9wLmdldEJpdChmbGFncywgaW5kZXggKyBuKSwgIkVSUjpERUFEIik7CiAgICAvLyAgICAgZmxhZ3MgPSBvcC5zZXRCaXQoZmxhZ3MsIGluZGV4ICsgbiwgMCk7CiAgICAvLyAgICAgbiArPSAxOwogICAgLy8gICAgIGF0ICs9IHdpZHRoOwogICAgLy8gICB9CiAgICAvLyAgIHdoaWxlIChzbG90cyA+IDAgJiYgIW9wLmdldEJpdChmbGFncywgc2xvdHMgLSAxKSkgewogICAgLy8gICAgIGVuc3VyZUJ1ZGdldChCVURHRVRfQ1VULCBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0KTsKICAgIC8vICAgICBzbG90cyAtPSAxOwogICAgLy8gICB9CiAgICAvLyAgIGlmIChzbG90cyA9PT0gMCkgewogICAgLy8gICAgIG9wLkJveC5kZWxldGUoYm94KTsKICAgIC8vICAgfSBlbHNlIHsKICAgIC8vICAgICBvcC5Cb3gucmVwbGFjZShib3gsIDAsIGZsYWdzKTsKICAgIC8vICAgICBvcC5Cb3gucmVzaXplKGJveCwgYml0bWFwICsgc2xvdHMgKiByKTsKICAgIC8vICAgfQogICAgLy8gfQogICAgYnogbGlzdFJlbW92ZV9hZnRlcl9pZl9lbHNlQDE5CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTUKICAgIC8vIGVuc3VyZUJ1ZGdldChCVURHRVRfSEVBRCwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICBwdXNoaW50IDMyMAogICAgaW50Y18wIC8vIDAKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjk2CiAgICAvLyBjb25zdCBpZDogdWludDY0ID0gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSk7CiAgICBkdXAKICAgIGRpZyAxNwogICAgZHVwCiAgICBjb3ZlciAyCiAgICBkaWcgNQogICAgZHVwCiAgICBjb3ZlciA0CiAgICBleHRyYWN0MwogICAgYnRvaQogICAgZHVwCiAgICBidXJ5IDE4CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTcKICAgIC8vIGNvbnN0IGluZGV4OiB1aW50NjQgPSBpZCAlIHBlckJveDsKICAgIGR1cAogICAgZGlnIDE2CiAgICBkdXAKICAgIGNvdmVyIDMKICAgICUKICAgIGR1cAogICAgY292ZXIgMwogICAgYnVyeSAxOQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mjk4CiAgICAvLyBjb25zdCBib3ggPSBzbG90c05hbWUoc3RlbSwgaWQgLyBwZXJCb3gpOwogICAgc3dhcAogICAgLwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTA4CiAgICAvLyByZXR1cm4gc3RlbS5jb25jYXQoQnl0ZXMoIi5zbG90c1siKSkuY29uY2F0KGRlY2ltYWwobikpLmNvbmNhdChCeXRlcygiXSIpKTsKICAgIGRpZyA1CiAgICBieXRlYyA1IC8vICIuc2xvdHNbIgogICAgY29uY2F0CiAgICBzd2FwCiAgICBjYWxsc3ViIGRlY2ltYWwKICAgIGNvbmNhdAogICAgYnl0ZWNfMiAvLyAiXSIKICAgIGNvbmNhdAogICAgZHVwCiAgICBjb3ZlciA1CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyOTkKICAgIC8vIGNvbnN0IFtzaXplLCBmb3VuZF0gPSBvcC5Cb3gubGVuZ3RoKGJveCk7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwMAogICAgLy8gYXNzZXJ0KGZvdW5kLCAiRVJSOkRFQUQiKTsKICAgIGFzc2VydCAvLyBFUlI6REVBRAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzAxCiAgICAvLyBsZXQgc2xvdHM6IHVpbnQ2NCA9IChzaXplIC0gYml0bWFwKSAvIHI7CiAgICBkaWcgMjEKICAgIGR1cAogICAgY292ZXIgMwogICAgLQogICAgZGlnIDE4CiAgICAvCiAgICBkdXAKICAgIGJ1cnkgMTgKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwMgogICAgLy8gYXNzZXJ0KGluZGV4IDwgc2xvdHMsICJFUlI6REVBRCIpOwogICAgZGlnIDMKICAgIGRpZyAxCiAgICA8CiAgICBhc3NlcnQgLy8gRVJSOkRFQUQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwNgogICAgLy8gQlVER0VUX0ZSRUUgKiBsb25nZXN0KHNsb3RzIC0gaW5kZXgsIChpZHMubGVuZ3RoIC0gYXQpIC8gd2lkdGgpLAogICAgdW5jb3ZlciAzCiAgICAtCiAgICBkaWcgMTMKICAgIHVuY292ZXIgNAogICAgLQogICAgdW5jb3ZlciA0CiAgICAvCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoyMjMKICAgIC8vIHJldHVybiBpbkJveCA8IGluQ2FsbCA/IGluQm94IDogaW5DYWxsOwogICAgZHVwMgogICAgPAogICAgc3dhcAogICAgY292ZXIgMgogICAgc2VsZWN0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMDYKICAgIC8vIEJVREdFVF9GUkVFICogbG9uZ2VzdChzbG90cyAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgIHB1c2hpbnQgNTAKICAgICoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwNQogICAgLy8gQlVER0VUX1JVTiArCiAgICBwdXNoaW50IDI2MAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzA1LTMwNgogICAgLy8gQlVER0VUX1JVTiArCiAgICAvLyAgIEJVREdFVF9GUkVFICogbG9uZ2VzdChzbG90cyAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgICsKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwNwogICAgLy8gT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIGludGNfMCAvLyAwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMDQtMzA4CiAgICAvLyBlbnN1cmVCdWRnZXQoCiAgICAvLyAgIEJVREdFVF9SVU4gKwogICAgLy8gICAgIEJVREdFVF9GUkVFICogbG9uZ2VzdChzbG90cyAtIGluZGV4LCAoaWRzLmxlbmd0aCAtIGF0KSAvIHdpZHRoKSwKICAgIC8vICAgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCwKICAgIC8vICk7CiAgICBjYWxsc3ViIGVuc3VyZV9idWRnZXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMwOQogICAgLy8gbGV0IGZsYWdzID0gb3AuQm94LmV4dHJhY3QoYm94LCAwLCBiaXRtYXApOwogICAgaW50Y18wIC8vIDAKICAgIHVuY292ZXIgMgogICAgYm94X2V4dHJhY3QKICAgIHN3YXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxMAogICAgLy8gbGV0IG46IHVpbnQ2NCA9IDA7CiAgICBpbnRjXzAgLy8gMAogICAgYnVyeSA5CgpsaXN0UmVtb3ZlX3doaWxlX3RvcEA3OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzEyCiAgICAvLyBpbmRleCArIG4gPCBzbG90cyAmJgogICAgZGlnIDE1CiAgICBkaWcgOQogICAgKwogICAgZHVwCiAgICBidXJ5IDEyCiAgICBkaWcgMTMKICAgIDwKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxMi0zMTMKICAgIC8vIGluZGV4ICsgbiA8IHNsb3RzICYmCiAgICAvLyBhdCA8IGlkcy5sZW5ndGggJiYKICAgIGJ6IGxpc3RSZW1vdmVfd2hpbGVfdG9wQDEyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMTMKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgZGlnIDE4CiAgICBkaWcgMTAKICAgIDwKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxMi0zMTMKICAgIC8vIGluZGV4ICsgbiA8IHNsb3RzICYmCiAgICAvLyBhdCA8IGlkcy5sZW5ndGggJiYKICAgIGJ6IGxpc3RSZW1vdmVfd2hpbGVfdG9wQDEyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozMTQKICAgIC8vIG9wLmJ0b2kob3AuZXh0cmFjdChpZHMsIGF0LCB3aWR0aCkpID09PSBpZCArIG4KICAgIGR1cAogICAgZGlnIDE5CiAgICBkaWcgNgogICAgZXh0cmFjdDMKICAgIGJ0b2kKICAgIGRpZyAxNwogICAgZGlnIDEwCiAgICArCiAgICA9PQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzEyLTMxNAogICAgLy8gaW5kZXggKyBuIDwgc2xvdHMgJiYKICAgIC8vIGF0IDwgaWRzLmxlbmd0aCAmJgogICAgLy8gb3AuYnRvaShvcC5leHRyYWN0KGlkcywgYXQsIHdpZHRoKSkgPT09IGlkICsgbgogICAgYnogbGlzdFJlbW92ZV93aGlsZV90b3BAMTIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxNgogICAgLy8gYXNzZXJ0KG9wLmdldEJpdChmbGFncywgaW5kZXggKyBuKSwgIkVSUjpERUFEIik7CiAgICBzd2FwCiAgICBkdXAKICAgIGRpZyAxMQogICAgZHVwCiAgICBjb3ZlciAzCiAgICBnZXRiaXQKICAgIGFzc2VydCAvLyBFUlI6REVBRAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzE3CiAgICAvLyBmbGFncyA9IG9wLnNldEJpdChmbGFncywgaW5kZXggKyBuLCAwKTsKICAgIHN3YXAKICAgIGludGNfMCAvLyAwCiAgICBzZXRiaXQKICAgIHN3YXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxOAogICAgLy8gbiArPSAxOwogICAgZGlnIDgKICAgIGludGNfMSAvLyAxCiAgICArCiAgICBidXJ5IDkKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMxOQogICAgLy8gYXQgKz0gd2lkdGg7CiAgICBkaWcgMTgKICAgIGRpZyA1CiAgICArCiAgICBidXJ5IDE5CiAgICBiIGxpc3RSZW1vdmVfd2hpbGVfdG9wQDcKCmxpc3RSZW1vdmVfd2hpbGVfdG9wQDEyOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzIxCiAgICAvLyB3aGlsZSAoc2xvdHMgPiAwICYmICFvcC5nZXRCaXQoZmxhZ3MsIHNsb3RzIC0gMSkpIHsKICAgIGRpZyAxMgogICAgYnogbGlzdFJlbW92ZV9hZnRlcl93aGlsZUAxNQogICAgZGlnIDEyCiAgICBpbnRjXzEgLy8gMQogICAgLQogICAgZHVwCiAgICBidXJ5IDEzCiAgICBkaWcgMgogICAgc3dhcAogICAgZ2V0Yml0CiAgICBibnogbGlzdFJlbW92ZV9hZnRlcl93aGlsZUAxNQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzIyCiAgICAvLyBlbnN1cmVCdWRnZXQoQlVER0VUX0NVVCwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICBwdXNoaW50IDE0MAogICAgaW50Y18wIC8vIDAKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgZGlnIDExCiAgICBidXJ5IDEzCiAgICBiIGxpc3RSZW1vdmVfd2hpbGVfdG9wQDEyCgpsaXN0UmVtb3ZlX2FmdGVyX3doaWxlQDE1OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzI1CiAgICAvLyBpZiAoc2xvdHMgPT09IDApIHsKICAgIGRpZyAxMgogICAgYm56IGxpc3RSZW1vdmVfZWxzZV9ib2R5QDE3CiAgICBidXJ5IDEKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjMyNgogICAgLy8gb3AuQm94LmRlbGV0ZShib3gpOwogICAgc3dhcAogICAgYm94X2RlbAogICAgcG9wCiAgICBiIGxpc3RSZW1vdmVfd2hpbGVfdG9wQDUKCmxpc3RSZW1vdmVfZWxzZV9ib2R5QDE3OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzI4CiAgICAvLyBvcC5Cb3gucmVwbGFjZShib3gsIDAsIGZsYWdzKTsKICAgIHVuY292ZXIgMgogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgdW5jb3ZlciA0CiAgICBib3hfcmVwbGFjZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MzI5CiAgICAvLyBvcC5Cb3gucmVzaXplKGJveCwgYml0bWFwICsgc2xvdHMgKiByKTsKICAgIGRpZyAxMQogICAgZGlnIDEzCiAgICAqCiAgICBkaWcgMTcKICAgICsKICAgIGJveF9yZXNpemUKICAgIGIgbGlzdFJlbW92ZV93aGlsZV90b3BANQoKbGlzdFJlbW92ZV9hZnRlcl9pZl9lbHNlQDE5OgogICAgcG9wbiAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozODQKICAgIC8vIGlmICghc2VxdWVuY2UpIHsKICAgIGRpZyAxCiAgICBibnogbGlzdFJlbW92ZV9hZnRlcl9pZl9lbHNlQDIxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZGlnIDIKICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mzg1CiAgICAvLyB3cml0ZTMyKG1ldGEsIE9GRl9DT1VOVCwgcmVhZChtZXRhLCBPRkZfQ09VTlQsIDQpIC0gaWRzLmxlbmd0aCAvIHdpZHRoKTsKICAgIHB1c2hpbnRzIDcgNAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozODUKICAgIC8vIHdyaXRlMzIobWV0YSwgT0ZGX0NPVU5ULCByZWFkKG1ldGEsIE9GRl9DT1VOVCwgNCkgLSBpZHMubGVuZ3RoIC8gd2lkdGgpOwogICAgZGlnIDUKICAgIGxlbgogICAgZGlnIDMKICAgIC8KICAgIC0KICAgIHB1c2hpbnQgNwogICAgc3dhcAogICAgY2FsbHN1YiB3cml0ZTMyCgpsaXN0UmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMjE6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNTYKICAgIC8vIHRoaXMubGVhdmVCdWRnZXQoKTsKICAgIGNhbGxzdWIgbGVhdmVCdWRnZXQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM0NwogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X3JlbW92ZSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCmxpc3RSZW1vdmVfaWZfYm9keUAyOgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mzc5CiAgICAvLyBhc3NlcnQoaWRzLmxlbmd0aCA9PT0gMCwgIkVSUjpEQVRBTEVOIik7CiAgICBkaWcgNgogICAgbGVuCiAgICAhCiAgICBhc3NlcnQgLy8gRVJSOkRBVEFMRU4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM4MAogICAgLy8gZ29uZSA9IHNwbGljZShzdGVtLCBtZXRhLCBwYWdlLCBmYWxzZSwgb2Zmc2V0LCBuLCBCeXRlcygpKTsKICAgIGR1cAogICAgZGlnIDYKICAgIHVuY292ZXIgNAogICAgaW50Y18wIC8vIDAKICAgIHVuY292ZXIgNQogICAgZGlnIDEwCiAgICBieXRlY18wIC8vIDB4CiAgICBjYWxsc3ViIHNwbGljZQogICAgYiBsaXN0UmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMwoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5saXN0U2V0W3JvdXRpbmddKCkgLT4gdm9pZDoKbGlzdFNldDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM2NAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X3NldCIgfSkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAzCiAgICBkdXAKICAgIGxlbgogICAgaW50Y18zIC8vIDgKICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQudWludDY0CiAgICBidG9pCiAgICBzd2FwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyA0CiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgc3dhcAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzY2CiAgICAvLyBlbmdpbmUuc2V0KHRoaXMuc3RlbShuYW1lKSwgcGFnZSwgYXQsIGRhdGEpOwogICAgY2FsbHN1YiBzdGVtCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjM5NAogICAgLy8gY29uc3QgbWV0YSA9IG9wZW4oc3RlbSk7CiAgICBjYWxsc3ViIG9wZW4KICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mzk1CiAgICAvLyBjb25zdCByOiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9SLCAyKTsKICAgIHB1c2hpbnQgMwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgZHVwCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozOTYKICAgIC8vIGlmIChyID09PSAwKSB7CiAgICBibnogbGlzdFNldF9hZnRlcl9pZl9lbHNlQDMKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGR1cAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6Mzk3CiAgICAvLyBjb25zdCB3OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9XLCAyKTsKICAgIGludGNfMSAvLyAxCiAgICBpbnRjXzIgLy8gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGJveF9leHRyYWN0CiAgICBidG9pCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czozOTgKICAgIC8vIHNwbGljZShzdGVtLCBtZXRhLCBwYWdlLCBmYWxzZSwgYXQsIGRhdGEubGVuZ3RoIC8gdywgZGF0YSk7CiAgICB1bmNvdmVyIDIKICAgIGR1cAogICAgY292ZXIgMgogICAgbGVuCiAgICBzd2FwCiAgICAvCiAgICB1bmNvdmVyIDMKICAgIHVuY292ZXIgMwogICAgdW5jb3ZlciA1CiAgICBpbnRjXzAgLy8gMAogICAgdW5jb3ZlciA2CiAgICB1bmNvdmVyIDUKICAgIHVuY292ZXIgNgogICAgY2FsbHN1YiBzcGxpY2UKICAgIHBvcAoKbGlzdFNldF9hZnRlcl9pbmxpbmVkX3NyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjpzZXRANDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM2NwogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzY0CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3Rfc2V0IiB9KQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKbGlzdFNldF9hZnRlcl9pZl9lbHNlQDM6CiAgICB1bmNvdmVyIDUKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDAxCiAgICAvLyBhc3NlcnQoZGF0YS5sZW5ndGggPT09IHIsICJFUlI6REFUQUxFTiIpOwogICAgdW5jb3ZlciAyCiAgICBkdXAKICAgIGxlbgogICAgdW5jb3ZlciAyCiAgICBkdXAKICAgIGNvdmVyIDIKICAgID09CiAgICBhc3NlcnQgLy8gRVJSOkRBVEFMRU4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICB1bmNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQwMgogICAgLy8gY29uc3QgcGVyQm94OiB1aW50NjQgPSByZWFkKG1ldGEsIE9GRl9QRVJfQk9YLCAyKTsKICAgIHB1c2hpbnQgNQogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDAzCiAgICAvLyBjb25zdCBpbmRleDogdWludDY0ID0gYXQgJSBwZXJCb3g7CiAgICB1bmNvdmVyIDQKICAgIGR1cAogICAgY292ZXIgMgogICAgZGlnIDEKICAgICUKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQwNAogICAgLy8gY29uc3QgYm94ID0gc2xvdHNOYW1lKHN0ZW0sIGF0IC8gcGVyQm94KTsKICAgIHVuY292ZXIgMgogICAgZGlnIDIKICAgIC8KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEwOAogICAgLy8gcmV0dXJuIHN0ZW0uY29uY2F0KEJ5dGVzKCIuc2xvdHNbIikpLmNvbmNhdChkZWNpbWFsKG4pKS5jb25jYXQoQnl0ZXMoIl0iKSk7CiAgICB1bmNvdmVyIDUKICAgIGJ5dGVjIDUgLy8gIi5zbG90c1siCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18yIC8vICJdIgogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0MDUKICAgIC8vIGNvbnN0IFssIGZvdW5kXSA9IG9wLkJveC5sZW5ndGgoYm94KTsKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0MDYKICAgIC8vIGFzc2VydChmb3VuZCwgIkVSUjpERUFEIik7CiAgICBhc3NlcnQgLy8gRVJSOkRFQUQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQwNwogICAgLy8gYXNzZXJ0KG9wLmdldEJpdChvcC5Cb3guZXh0cmFjdChib3gsIGluZGV4IC8gOCwgMSksIGluZGV4ICUgOCksICJFUlI6REVBRCIpOwogICAgZGlnIDEKICAgIGludGNfMyAvLyA4CiAgICAvCiAgICBkaWcgMQogICAgc3dhcAogICAgaW50Y18xIC8vIDEKICAgIGJveF9leHRyYWN0CiAgICBkaWcgMgogICAgaW50Y18zIC8vIDgKICAgICUKICAgIGdldGJpdAogICAgYXNzZXJ0IC8vIEVSUjpERUFECiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0MDgKICAgIC8vIG9wLkJveC5yZXBsYWNlKGJveCwgKHBlckJveCArIDcpIC8gOCArIGluZGV4ICogciwgZGF0YSk7CiAgICB1bmNvdmVyIDIKICAgIHB1c2hpbnQgNwogICAgKwogICAgaW50Y18zIC8vIDgKICAgIC8KICAgIHVuY292ZXIgMgogICAgdW5jb3ZlciAzCiAgICAqCiAgICArCiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozNjYKICAgIC8vIGVuZ2luZS5zZXQodGhpcy5zdGVtKG5hbWUpLCBwYWdlLCBhdCwgZGF0YSk7CiAgICBiIGxpc3RTZXRfYWZ0ZXJfaW5saW5lZF9zcmMvbGlzdC9lbmdpbmUuYWxnby50czo6c2V0QDQKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUubGlzdE1vdmVbcm91dGluZ10oKSAtPiB2b2lkOgpsaXN0TW92ZToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM3NAogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X21vdmUiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMwogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNAogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNQogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgNgogICAgZHVwCiAgICBsZW4KICAgIGludGNfMSAvLyAxCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmJvb2wKICAgIGludGNfMCAvLyAwCiAgICBnZXRiaXQKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDcKICAgIGR1cAogICAgbGVuCiAgICBpbnRjXzMgLy8gOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM4NQogICAgLy8gdGhpcy5zdGVtKG5hbWUpLAogICAgdW5jb3ZlciA2CiAgICBjYWxsc3ViIHN0ZW0KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQyNQogICAgLy8gY29uc3QgbWV0YSA9IG9wZW4oc3RlbSk7CiAgICBkdXAKICAgIGNhbGxzdWIgb3BlbgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDI2CiAgICAvLyBjb25zdCBpdGVtcyA9IHNwbGljZShzdGVtLCBtZXRhLCBmcm9tUGFnZSwgZmFsc2UsIGZyb21PZmZzZXQsIG4sIEJ5dGVzKCkpOwogICAgZHVwMgogICAgdW5jb3ZlciA5CiAgICBpbnRjXzAgLy8gMAogICAgdW5jb3ZlciAxMAogICAgdW5jb3ZlciAxMAogICAgYnl0ZWNfMCAvLyAweAogICAgY2FsbHN1YiBzcGxpY2UKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQyNwogICAgLy8gc3BsaWNlKHN0ZW0sIG1ldGEsIHRvUGFnZSwgdG9GcmVzaCwgdG9PZmZzZXQsIDAsIGl0ZW1zKTsKICAgIGNvdmVyIDIKICAgIHVuY292ZXIgNQogICAgdW5jb3ZlciA1CiAgICB1bmNvdmVyIDUKICAgIGludGNfMCAvLyAwCiAgICB1bmNvdmVyIDYKICAgIGNhbGxzdWIgc3BsaWNlCiAgICBwb3AKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjM5MwogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mzc0CiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfbW92ZSIgfSkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4KCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUubGlzdERyb3Bbcm91dGluZ10oKSAtPiB2b2lkOgpsaXN0RHJvcDoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQwMQogICAgLy8gQGFiaW1ldGhvZCh7IG5hbWU6ICJsaXN0X2Ryb3AiIH0pCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAxCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMgogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDAzCiAgICAvLyBjb25zdCBsZWZ0ID0gZW5naW5lLmRyb3AodGhpcy5zdGVtKG5hbWUpLCBtYXhfYm94ZXMpOwogICAgc3dhcAogICAgY2FsbHN1YiBzdGVtCiAgICBkdXAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQzOAogICAgLy8gY29uc3QgbWV0YSA9IHN0ZW0uY29uY2F0KEJ5dGVzKCIubWV0YSIpKTsKICAgIGJ5dGVjIDggLy8gIi5tZXRhIgogICAgY29uY2F0CiAgICBkdXAKICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQzOQogICAgLy8gY29uc3QgW21ldGFMZW5ndGgsIGZvdW5kXSA9IG9wLkJveC5sZW5ndGgobWV0YSk7CiAgICBkdXAKICAgIGJveF9sZW4KICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ0MAogICAgLy8gYXNzZXJ0KGZvdW5kLCAiRVJSOk5FWElTVCIpOwogICAgYXNzZXJ0IC8vIEVSUjpORVhJU1QKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ0MQogICAgLy8gb3AuQm94LnJlcGxhY2UobWV0YSwgMCwgQnl0ZXMuZnJvbUhleCgiODEiKSk7CiAgICBkaWcgMQogICAgaW50Y18wIC8vIDAKICAgIHB1c2hieXRlcyAweDgxCiAgICBib3hfcmVwbGFjZQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTEyCiAgICAvLyByZXR1cm4gb3AuYnRvaShvcC5Cb3guZXh0cmFjdChtZXRhLCBhdCwgd2lkdGgpKTsKICAgIGRpZyAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NDIKICAgIC8vIGNvbnN0IHBlckJveDogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfUEVSX0JPWCwgMik7CiAgICBwdXNoaW50IDUKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIGNvdmVyIDQKICAgIGRpZyAxCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NDMKICAgIC8vIGxldCBwYWdlczogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfUEFHRVMsIDIpOwogICAgcHVzaGludCAxNwogICAgaW50Y18yIC8vIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjExMgogICAgLy8gcmV0dXJuIG9wLmJ0b2kob3AuQm94LmV4dHJhY3QobWV0YSwgYXQsIHdpZHRoKSk7CiAgICBib3hfZXh0cmFjdAogICAgYnRvaQogICAgY292ZXIgMwogICAgc3dhcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDQ0CiAgICAvLyBsZXQgaGlnaDogdWludDY0ID0gcmVhZChtZXRhLCBPRkZfSElHSCwgNCk7CiAgICBwdXNoaW50cyAxMSA0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIHVuY292ZXIgMgogICAgY292ZXIgNgoKbGlzdERyb3Bfd2hpbGVfdG9wQDI6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NDcKICAgIC8vIHdoaWxlIChwYWdlcyA+IDAgJiYgbGVmdCA+IDApIHsKICAgIGRpZyAyCiAgICBieiBsaXN0RHJvcF9hZnRlcl93aGlsZUA1CiAgICBkaWcgNgogICAgYnogbGlzdERyb3BfYWZ0ZXJfd2hpbGVANQogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDQ4CiAgICAvLyBlbnN1cmVCdWRnZXQoQlVER0VUX0RST1BfUEFHRSwgT3BVcEZlZVNvdXJjZS5Hcm91cENyZWRpdCk7CiAgICBwdXNoaW50IDI0MAogICAgaW50Y18wIC8vIDAKICAgIGNhbGxzdWIgZW5zdXJlX2J1ZGdldAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDQ5CiAgICAvLyBsZW5ndGggLT0gNDsKICAgIHN3YXAKICAgIHB1c2hpbnQgNAogICAgLQogICAgZHVwCiAgICBjb3ZlciAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgZGlnIDQKICAgIHN3YXAKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1MAogICAgLy8gb3AuQm94LmRlbGV0ZShwYWdlTmFtZShzdGVtLCByZWFkKG1ldGEsIGxlbmd0aCwgMikpKTsKICAgIGludGNfMiAvLyAyCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czoxMTIKICAgIC8vIHJldHVybiBvcC5idG9pKG9wLkJveC5leHRyYWN0KG1ldGEsIGF0LCB3aWR0aCkpOwogICAgYm94X2V4dHJhY3QKICAgIGJ0b2kKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjEwNAogICAgLy8gcmV0dXJuIHN0ZW0uY29uY2F0KEJ5dGVzKCJbIikpLmNvbmNhdChkZWNpbWFsKGlkKSkuY29uY2F0KEJ5dGVzKCJdIikpOwogICAgZGlnIDYKICAgIGJ5dGVjIDkgLy8gIlsiCiAgICBjb25jYXQKICAgIHN3YXAKICAgIGNhbGxzdWIgZGVjaW1hbAogICAgY29uY2F0CiAgICBieXRlY18yIC8vICJdIgogICAgY29uY2F0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTAKICAgIC8vIG9wLkJveC5kZWxldGUocGFnZU5hbWUoc3RlbSwgcmVhZChtZXRhLCBsZW5ndGgsIDIpKSk7CiAgICBib3hfZGVsCiAgICBwb3AKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1MQogICAgLy8gcGFnZXMgLT0gMTsKICAgIHVuY292ZXIgMgogICAgaW50Y18xIC8vIDEKICAgIC0KICAgIGNvdmVyIDIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1MgogICAgLy8gbGVmdCAtPSAxOwogICAgZGlnIDYKICAgIGludGNfMSAvLyAxCiAgICAtCiAgICBidXJ5IDcKICAgIGIgbGlzdERyb3Bfd2hpbGVfdG9wQDIKCmxpc3REcm9wX2FmdGVyX3doaWxlQDU6CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTQKICAgIC8vIG9wLkJveC5yZXNpemUobWV0YSwgbGVuZ3RoKTsKICAgIGRpZyAzCiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXNpemUKCmxpc3REcm9wX3doaWxlX3RvcEA2OgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDU1CiAgICAvLyB3aGlsZSAoaGlnaCA+IDAgJiYgbGVmdCA+IDApIHsKICAgIGR1cAogICAgYnogbGlzdERyb3BfYWZ0ZXJfd2hpbGVAOQogICAgZGlnIDUKICAgIGJ6IGxpc3REcm9wX2FmdGVyX3doaWxlQDkKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1NgogICAgLy8gZW5zdXJlQnVkZ2V0KEJVREdFVF9EUk9QX1NMT1RTLCBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0KTsKICAgIHB1c2hpbnQgMzQwCiAgICBpbnRjXzAgLy8gMAogICAgY2FsbHN1YiBlbnN1cmVfYnVkZ2V0CiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTcKICAgIC8vIGNvbnN0IG46IHVpbnQ2NCA9IChoaWdoIC0gMSkgLyBwZXJCb3g7CiAgICBpbnRjXzEgLy8gMQogICAgLQogICAgZGlnIDMKICAgIGR1cAogICAgY292ZXIgMgogICAgLwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTA4CiAgICAvLyByZXR1cm4gc3RlbS5jb25jYXQoQnl0ZXMoIi5zbG90c1siKSkuY29uY2F0KGRlY2ltYWwobikpLmNvbmNhdChCeXRlcygiXSIpKTsKICAgIGRpZyA1CiAgICBieXRlYyA1IC8vICIuc2xvdHNbIgogICAgY29uY2F0CiAgICBkaWcgMQogICAgY2FsbHN1YiBkZWNpbWFsCiAgICBjb25jYXQKICAgIGJ5dGVjXzIgLy8gIl0iCiAgICBjb25jYXQKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ1OAogICAgLy8gb3AuQm94LmRlbGV0ZShzbG90c05hbWUoc3RlbSwgbikpOwogICAgYm94X2RlbAogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NTkKICAgIC8vIGhpZ2ggPSBuICogcGVyQm94OwogICAgKgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDYwCiAgICAvLyBsZWZ0IC09IDE7CiAgICBkaWcgNQogICAgaW50Y18xIC8vIDEKICAgIC0KICAgIGJ1cnkgNgogICAgYiBsaXN0RHJvcF93aGlsZV90b3BANgoKbGlzdERyb3BfYWZ0ZXJfd2hpbGVAOToKICAgIHVuY292ZXIgMwogICAgcG9wCiAgICB1bmNvdmVyIDMKICAgIHBvcAogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDYyCiAgICAvLyBpZiAocGFnZXMgKyBoaWdoID09PSAwICYmIGxlZnQgPiAwKSB7CiAgICBkdXAyCiAgICArCiAgICBibnogbGlzdERyb3BfYWZ0ZXJfaWZfZWxzZUAxMgogICAgZGlnIDMKICAgIGJ6IGxpc3REcm9wX2FmdGVyX2lmX2Vsc2VAMTIKICAgIHBvcG4gMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDYzCiAgICAvLyBvcC5Cb3guZGVsZXRlKG1ldGEpOwogICAgYm94X2RlbAogICAgcG9wCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NjQKICAgIC8vIHJldHVybiAwOwogICAgaW50Y18wIC8vIDAKICAgIGJ1cnkgMQoKbGlzdERyb3BfYWZ0ZXJfaW5saW5lZF9zcmMvbGlzdC9lbmdpbmUuYWxnby50czo6ZHJvcEAxMzoKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQwNAogICAgLy8gdGhpcy5sZWF2ZUJ1ZGdldCgpOwogICAgY2FsbHN1YiBsZWF2ZUJ1ZGdldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDAxCiAgICAvLyBAYWJpbWV0aG9kKHsgbmFtZTogImxpc3RfZHJvcCIgfSkKICAgIGR1cAogICAgaXRvYgogICAgYnl0ZWMgNCAvLyAweDE1MWY3Yzc1CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKbGlzdERyb3BfYWZ0ZXJfaWZfZWxzZUAxMjoKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjk1CiAgICAvLyByZXR1cm4gb3AuZXh0cmFjdChvcC5pdG9iKHZhbHVlKSwgNiwgMik7CiAgICBzd2FwCiAgICBpdG9iCiAgICBleHRyYWN0IDYgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTE2CiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCBhdCwgdTE2KHZhbHVlKSk7CiAgICB1bmNvdmVyIDIKICAgIGR1cAogICAgY292ZXIgMgogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6NDY2CiAgICAvLyB3cml0ZTE2KG1ldGEsIE9GRl9QQUdFUywgcGFnZXMpOwogICAgcHVzaGludCAxNwogICAgLy8gc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6MTE2CiAgICAvLyBvcC5Cb3gucmVwbGFjZShtZXRhLCBhdCwgdTE2KHZhbHVlKSk7CiAgICB1bmNvdmVyIDIKICAgIGJveF9yZXBsYWNlCiAgICAvLyBzcmMvbGlzdC9lbmdpbmUuYWxnby50czo0NjcKICAgIC8vIHdyaXRlMzIobWV0YSwgT0ZGX0hJR0gsIGhpZ2gpOwogICAgcHVzaGludCAxMQogICAgdW5jb3ZlciAyCiAgICBjYWxsc3ViIHdyaXRlMzIKICAgIC8vIHNyYy9saXN0L2VuZ2luZS5hbGdvLnRzOjQ2OAogICAgLy8gcmV0dXJuIDE7CiAgICBpbnRjXzEgLy8gMQogICAgYnVyeSAxCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MDMKICAgIC8vIGNvbnN0IGxlZnQgPSBlbmdpbmUuZHJvcCh0aGlzLnN0ZW0obmFtZSksIG1heF9ib3hlcyk7CiAgICBiIGxpc3REcm9wX2FmdGVyX2lubGluZWRfc3JjL2xpc3QvZW5naW5lLmFsZ28udHM6OmRyb3BAMTMKCgovLyBzcmMvY3JhdGUuYWxnby50czo6Q3JhdGUucmVjbGFpbVtyb3V0aW5nXSgpIC0+IHZvaWQ6CnJlY2xhaW06CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MDkKICAgIC8vIEBhYmltZXRob2QoKQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBsZW4KICAgIGludGNfMyAvLyA4CiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LnVpbnQ2NAogICAgYnRvaQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDEyCiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MTEtNDE0CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDE1LTQyMgogICAgLy8gaXR4bgogICAgLy8gICAucGF5bWVudCh7CiAgICAvLyAgICAgc2VuZGVyOiBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIC8vICAgICByZWNlaXZlcjogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGFtb3VudCwKICAgIC8vICAgICBmZWU6IDAsCiAgICAvLyAgIH0pCiAgICAvLyAgIC5zdWJtaXQoKTsKICAgIGl0eG5fYmVnaW4KICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjQxNwogICAgLy8gc2VuZGVyOiBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIGdsb2JhbCBDdXJyZW50QXBwbGljYXRpb25BZGRyZXNzCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MTgKICAgIC8vIHJlY2VpdmVyOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgIHVuY292ZXIgMgogICAgaXR4bl9maWVsZCBBbW91bnQKICAgIGl0eG5fZmllbGQgUmVjZWl2ZXIKICAgIGl0eG5fZmllbGQgU2VuZGVyCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MTUtNDIxCiAgICAvLyBpdHhuCiAgICAvLyAgIC5wYXltZW50KHsKICAgIC8vICAgICBzZW5kZXI6IEdsb2JhbC5jdXJyZW50QXBwbGljYXRpb25BZGRyZXNzLAogICAgLy8gICAgIHJlY2VpdmVyOiBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICAvLyAgICAgYW1vdW50LAogICAgLy8gICAgIGZlZTogMCwKICAgIC8vICAgfSkKICAgIGludGNfMSAvLyAxCiAgICBpdHhuX2ZpZWxkIFR5cGVFbnVtCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MjAKICAgIC8vIGZlZTogMCwKICAgIGludGNfMCAvLyAwCiAgICBpdHhuX2ZpZWxkIEZlZQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NDE1LTQyMgogICAgLy8gaXR4bgogICAgLy8gICAucGF5bWVudCh7CiAgICAvLyAgICAgc2VuZGVyOiBHbG9iYWwuY3VycmVudEFwcGxpY2F0aW9uQWRkcmVzcywKICAgIC8vICAgICByZWNlaXZlcjogR2xvYmFsLmNyZWF0b3JBZGRyZXNzLAogICAgLy8gICAgIGFtb3VudCwKICAgIC8vICAgICBmZWU6IDAsCiAgICAvLyAgIH0pCiAgICAvLyAgIC5zdWJtaXQoKTsKICAgIGl0eG5fc3VibWl0CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czo0MDkKICAgIC8vIEBhYmltZXRob2QoKQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIHNyYy9jcmF0ZS5hbGdvLnRzOjpDcmF0ZS5zdGVtKG5hbWU6IGJ5dGVzKSAtPiBieXRlczoKc3RlbToKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI3OAogICAgLy8gcHJpdmF0ZSBzdGVtKG5hbWU6IHN0cmluZyk6IGJ5dGVzIHsKICAgIHByb3RvIDEgMQogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjY4CiAgICAvLyBUeG4uc2VuZGVyID09PSBHbG9iYWwuY3JlYXRvckFkZHJlc3MsCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNjctMjcwCiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIFR4bi5zZW5kZXIgPT09IEdsb2JhbC5jcmVhdG9yQWRkcmVzcywKICAgIC8vICAgIm9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcyIsCiAgICAvLyApOwogICAgYXNzZXJ0IC8vIG9ubHkgdGhlIGNyZWF0b3IgY2FuIGNhbGwgdGhpcwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MjcxCiAgICAvLyBhc3NlcnQodGhpcy5jb250cmFjdF9uYW1lLnZhbHVlICE9PSBCeXRlcygiIiksICJjb250cmFjdF9uYW1lIGlzIHJlcXVpcmVkIik7CiAgICBpbnRjXzAgLy8gMAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6NjEtNjQKICAgIC8vIGNvbnRyYWN0X25hbWUgPSBHbG9iYWxTdGF0ZTxieXRlcz4oewogICAgLy8gICBrZXk6ICJjb250cmFjdF9uYW1lIiwKICAgIC8vICAgaW5pdGlhbFZhbHVlOiBCeXRlcygiIiksCiAgICAvLyB9KTsKICAgIGJ5dGVjXzEgLy8gImNvbnRyYWN0X25hbWUiCiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyNzEKICAgIC8vIGFzc2VydCh0aGlzLmNvbnRyYWN0X25hbWUudmFsdWUgIT09IEJ5dGVzKCIiKSwgImNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQiKTsKICAgIGFwcF9nbG9iYWxfZ2V0X2V4CiAgICBhc3NlcnQgLy8gY2hlY2sgR2xvYmFsU3RhdGUgZXhpc3RzCiAgICBieXRlY18wIC8vICIiCiAgICAhPQogICAgYXNzZXJ0IC8vIGNvbnRyYWN0X25hbWUgaXMgcmVxdWlyZWQKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjI4MgogICAgLy8gb3AuZXh0cmFjdChzdGVtLCAwLCAyKSAhPT0gQnl0ZXMoIm9fIiksCiAgICBmcmFtZV9kaWcgLTEKICAgIGV4dHJhY3QgMCAyCiAgICBieXRlY18zIC8vICJvXyIKICAgICE9CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czoyODEtMjg0CiAgICAvLyBhc3NlcnQoCiAgICAvLyAgIG9wLmV4dHJhY3Qoc3RlbSwgMCwgMikgIT09IEJ5dGVzKCJvXyIpLAogICAgLy8gICAib18gYm94ZXMgYXJlIHdyaXR0ZW4gd2l0aCBzZXQiLAogICAgLy8gKTsKICAgIGFzc2VydCAvLyBvXyBib3hlcyBhcmUgd3JpdHRlbiB3aXRoIHNldAogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6Mjg1CiAgICAvLyByZXR1cm4gc3RlbTsKICAgIGZyYW1lX2RpZyAtMQogICAgcmV0c3ViCgoKLy8gc3JjL2NyYXRlLmFsZ28udHM6OkNyYXRlLmxlYXZlQnVkZ2V0KCkgLT4gdm9pZDoKbGVhdmVCdWRnZXQ6CiAgICAvLyBzcmMvY3JhdGUuYWxnby50czozMDEKICAgIC8vIDcwMCAqIChHbG9iYWwuZ3JvdXBTaXplIC0gVHhuLmdyb3VwSW5kZXggLSAxKSArIDIwLAogICAgZ2xvYmFsIEdyb3VwU2l6ZQogICAgdHhuIEdyb3VwSW5kZXgKICAgIC0KICAgIGludGNfMSAvLyAxCiAgICAtCiAgICBwdXNoaW50IDcwMAogICAgKgogICAgcHVzaGludCAyMAogICAgKwogICAgLy8gc3JjL2NyYXRlLmFsZ28udHM6MzAyCiAgICAvLyBPcFVwRmVlU291cmNlLkdyb3VwQ3JlZGl0LAogICAgaW50Y18wIC8vIDAKICAgIC8vIHNyYy9jcmF0ZS5hbGdvLnRzOjMwMC0zMDMKICAgIC8vIGVuc3VyZUJ1ZGdldCgKICAgIC8vICAgNzAwICogKEdsb2JhbC5ncm91cFNpemUgLSBUeG4uZ3JvdXBJbmRleCAtIDEpICsgMjAsCiAgICAvLyAgIE9wVXBGZWVTb3VyY2UuR3JvdXBDcmVkaXQsCiAgICAvLyApOwogICAgY2FsbHN1YiBlbnN1cmVfYnVkZ2V0CiAgICByZXRzdWIK","clear":"I3ByYWdtYSB2ZXJzaW9uIDExCiNwcmFnbWEgdHlwZXRyYWNrIGZhbHNlCgovLyBAYWxnb3JhbmRmb3VuZGF0aW9uL2FsZ29yYW5kLXR5cGVzY3JpcHQvYmFzZS1jb250cmFjdC5kLnRzOjpCYXNlQ29udHJhY3QuY2xlYXJTdGF0ZVByb2dyYW0oKSAtPiB1aW50NjQ6Cm1haW46CiAgICBwdXNoaW50IDEKICAgIHJldHVybgo="},"byteCode":{"approval":"CyAGAAECCIAQACYOAA1jb250cmFjdF9uYW1lAV0Cb18EFR98dQcuc2xvdHNbDWNvbnRyYWN0X3R5cGUNc2NoZW1hX2FwcF9pZAUubWV0YQFbAgAqBBkWa5MGb2JqZWN0AwaBATEYQAAjKShnJwYnDGcnByJnggIIcHJvdG9jb2wKc3RvcmVraXQvMWcxG0EAlDEZFEQxGESCEwQE1WoaBPLMxvIEDwZW6gTSpiKaBFpHzVMEXPk9nwSoYXzNBMCFCu4EjokAuQRue3i6BFOGyScEUwE72wR3DwNDBPxBMr0Ev5knCASM+os4BPNARboEGJz91ARO/1FtNhoAjhMCUgJxAqcCvALPAuMC8ANIA3EDswQLBDQEmQVfB4kJUwoUCoQLgQAigQUxGY4CACwAAQAxGEQxADIJEkQhBUQyCnMKSBREsTIKMglJsgkisgiyB7IAI7IQIrIBsyNDMRgUQ4oCAIv+gQoISTIMDUEAKrGBBrIQgQWyGScNsh4nDbIfi/+NAgALAASzQv/cMgCyAUL/9SKyAUL/74mKAQGL/4EKGIAKMDEyMzQ1Njc4OUwjWIv/gQoMQQABiYv/gQoKiP/YTFCJigMAi/+BgICAgBAMRIv/FlcEBIv9i/5PAruJigEBi/8nCFBJvUUBREkiI7qAAQESRImKBwEiKIH0AyKI/12L+iMkuhdJQQFli/8VSwEYQAFcI0SL+oERJLoXTIv6vUiL+oETJLoXgQSL+wsITgOL/EAA4k4Di/tLAgxEi/pLA4EEukkiWYv5JwlQTIj/R1AqUElOAowAJFlJTgaL/Yv+CEsBDkSL/gmL/xVPA0lOAwoISU4GSUsCC0mMASEEDkSL/UsCC0lOAk4Hi/5PAwtJTgdPA08DTwK6TgRAAEFPBEhPBEiLALxIi/pPAoEEKNJMgQQJi/pM0yMJFlcGAov6gRFPAruL+oMCBwS6F08CCE8CCYv6gQdPAoj+5YwAiU8CSEsFSwcNQQAFiwCLAdOLAE8FTwWL/9JLA0sFDEEABYsAiwHTTCQISwMWVwYCi/pOArtC/6SL+08DSU4CDkSL+oEPJLoXSYH//wMMRE8CgQQISU4Fi/pM00kWVwYCgAIAAFCL+ksFIk8D0kkjCBZXBgKL+oEPTwK7i/knCVBMiP40UCpQIrlEIwhMQv7IIkL+oTYaAUkiWSQISwEVEkRXAgAxADIJEkRJKBNEKUxnI0M2GgFJIlkkCEsBFRJEVwIASTEAMgkSRCcMEkAADUmABnNjaGVtYRJBAAgjRCcGTGcjQyJC//U2GgFJFSUSRBcxADIJEkQnB0xnI0MiKWVESRUWVwYCTFAnBExQsCNDIicGZURJFRZXBgJMUCcETFCwI0MiJwdlRBYnBExQsCNDNhoBSSJZJAhLARUSRFcCADYaAkkiWSQISwEVEkRXAgAxADIJEkQiKWVEKBNEK0sCUEm8SEsBv0kVTAFLAhUWVwYCTwNQTwIWJwpMUE8CUExQJwtMULAjQzYaAUkiWSQISwEVEkRXAgArTFBJvUUBRL5ISRUWVwYCTFAnBExQsCNDNhoBSSJZJAhLARUSRFcCAEkxADIJEkQiKWVEKBNEK0xQSb1FAUEAGEm8SEsBSRUWVwYCTFCABkzIWJYAAkxQsCNDNhoBSSJZJAhLARUSRFcCADYaAkkiWSQISwEVEkRXAgAxADIJEkQiKWVEKBNEK0sCUEm8SEsBv0kVTAFLAhUWVwYCTwNQTwIWJwpMUE8CUExQJwtMULAjQzYaAUkiWSQISwEVEkRXAgArTFBJvUUBRL5ISRUWVwYCTFAnBExQsCNDNhoBSSJZJAhLARUSRFcCADYaAkkiWSQISwEVEkRXAgAxADIJEkQiKWVEKBNEK0sCUEm9RQFESb5ISwJQSwG8SEsBTL+9SEwBSwIVFlcGAk8DUE8CFicKTFBPAlBMUCcLTFCwI0M2GgFJIlkkCEsBFRJEVwIANhoCSRUlEkQXSU4CNhoDSRUlEkQXTgI2GgRJIlkkCEsBFRJEVwIATgJMiAbQTCEEDkEAfksCIQQMQQB2SwNLAwhBAG4jREsCQQAISwOBBA5BAFsjREsCQABFIkwnCFBJvUUBFERPAklOAhWBFQhKuUhPBRZXBgKAAQFMUE8FFlcGAlBPBBZXBgJQgQyvUEwWVwYCUE8CUCJMu4gGeyNDJUsDCyMIgYCAAUwKQv+tIkL/oiJC/48oRwQ2GgFJIlkkCEsBFRJEVwIANhoCSRUlEkQXTDYaA0kVIxJEIlNMNhoESRUlEkQXTDYaBUkiWSQISwEVEkRXAgBMNhoGSSJZJAhLARUSRFcCAE4CiAXvSU4CiPr/RwIjJLoXSRSBBExNTgOBAyS6F0EBrkcCgQMkuhdOA4EFJLoXSU4HgQcIJQpMSwIVSU4DSwYYQAGHSwJLBQtLCBVLBwsSQQF4I0RJgwILBLoXRRAiTCJOBUsBSwQMQQEMgcACIoj6GEsESwJJTgJLCklOBFgXSU4LSUsWDkRJSw9JTgMYSU4DRRZLAQpLDicFUEyI+iRQKlBJTgW9SU4ERRtFFkwJSwhPAwlPAwpKDExOAk2BLQuBhAIIIoj5wUEAo0kiSwW6TgIiTgVLE0sGCElLEAxBADZLBEsIDEEALksISwVLDVgXSw1LCAgSQQAdTwNJSwJTFERMI1ROAk8FIwhOBU8DSwoITgNC/75PDEsHCElFFksWDUEABEsURRZLCgtLBQhOBUsWQAApSUsGuUhJIk8Eu08FSwkLTwVLAQlLDE8JSU4ESwNYTwROArsITgVC/wNLEksGDEH/1ElLBtNC/81LA69OAkL/XEUBRQFFAU8CSE8CSE8ESE8ESEmBC0sMiPleSSMkuhdBABhPAkhPAkxLBUsFSwUiTwaI+XZIiARgI0NPA0hJgwIHBLoXTwIVTwMKCIEHTIj5J0L/4SJC/oVPBBUUREL/uihHCTYaAUkiWSQISwEVEkRXAgA2GgJJFSUSRBdMNhoDSRUlEkQXTDYaBEkVJRJEF04DNhoFSSJZJAhLARUSRFcCAE4DiAPWSYj46ElOBCMkuhdJTgRJFEsBgQRPAk1OBEABUUUBRQFLBEsEgQMkuhdBAR9LBEmBAyS6F0UNgQUkuhdJRQ6BBwglCkUQSRVJRQlLAxgURCJFEUsQSwgMQQDxgcACIoj4C0lLEUlOAksFSU4EWBdJRRJJSxBJTgMYSU4DRRNMCksFJwVQTIj4HlAqUElOBUm9REsVSU4DCUsSCklFEksDSwEMRE8DCUsNTwQJTwQKSgxMTgJNgTILgYQCCCKI960iTwK6TCJFCUsPSwkISUUMSw0MQQA1SxJLCgxBAC1JSxNLBlgXSxFLCggSQQAdTElLC0lOA1NETCJUTEsIIwhFCUsSSwUIRRNC/71LDEEAHEsMIwlJRQ1LAkxTQAAOgYwBIoj3SEsLRQ1C/99LDEAACEUBTLxIQv8aTwJJIk8Eu0sLSw0LSxEI00L/B0YCSwFAABZLAkmDAgcEuhdLBRVLAwoJgQdMiPdpiAKGI0NLBhUURElLBk8EIk8FSwooiPeDQv6fNhoBSSJZJAhLARUSRFcCADYaAkkVJRJEF0w2GgNJFSUSRBdMNhoESSJZJAhLARUSRFcCAEyIAhtJTgKI9ytJgQMkuhdJQAAkSEkjJLoXTwJJTgIVTApPA08DTwUiTwZPBU8GiPcaSIgCBCNDTwVITwJJFU8CSU4CEkRPAoEFJLoXTwRJTgJLARhPAksCCk8FJwVQTIj2jFAqUEm9RQFESwElCksBTCO6SwIlGFNETwKBBwglCk8CTwMLCE8Cu0L/pjYaAUkiWSQISwEVEkRXAgA2GgJJFSUSRBc2GgNJFSUSRBc2GgRJFSUSRBc2GgVJFSUSRBc2GgZJFSMSRCJTNhoHSRUlEkQXTwaIAUZJiPZYSk8JIk8KTwooiPZjTgJPBU8FTwUiTwaI9lVIiAE/I0M2GgFJIlkkCEsBFRJEVwIANhoCSRUlEkQXTIgBBUlOAicIUElOAkm9REsBIoABgbtLAYEFJLoXTgRLAYERJLoXTgNMgwILBLoXTwJOBksCQQA2SwZBADGB8AEiiPVaTIEECUlOAksETCS6F0sGJwlQTIj1flAqULxITwIjCU4CSwYjCUUHQv/FSwNPAtNJQQAtSwVBACiB1AIiiPUbIwlLA0lOAgpLBScFUEsBiPVDUCpQvEgLSwUjCUUGQv/PTwNITwNISghAABhLA0EAE0YCvEgiRQGIAGVJFicETFCwI0NMFlcGAk8CSU4CgRFPAruBC08CiPUmI0UBQv/YNhoBSRUlEkQXMQAyCRJEsTIKMglPArIIsgeyACOyECKyAbMjQ4oBATEAMgkSRCIpZUQoE0SL/1cAAisTRIv/iTIEMRYJIwmBvAULgRQIIoj0aYk=","clear":"C4EBQw=="},"compilerInfo":{"compiler":"puya","compilerVersion":{"major":5,"minor":10,"patch":1}},"events":[{"name":"Written","args":[{"type":"string","name":"path"},{"type":"uint64","name":"length"},{"type":"byte[32]","name":"digest"}]},{"name":"Removed","args":[{"type":"string","name":"path"}]}],"templateVariables":{"DELETABLE":{"type":"AVMUint64"}}}';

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
    },
  };

  decodeReturnValue = {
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
