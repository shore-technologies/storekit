import { getArc56ReturnValue } from '@algorandfoundation/algokit-utils/types/app-arc56';
import { AppClient as _AppClient, } from '@algorandfoundation/algokit-utils/types/app-client';
import { AppFactory as _AppFactory } from '@algorandfoundation/algokit-utils/types/app-factory';
export const APP_SPEC = { "arcs": [], "name": "Lodash", "desc": "Object Storage on Algorand\n\n    Attributes\n    ----------\n    public : BoxMap\n        Boxes that store the object\n    ", "structs": {}, "methods": [{ "name": "set", "args": [{ "name": "path", "type": "string" }, { "name": "value", "type": "string" }], "returns": { "type": "void" }, "events": [], "actions": { "create": [], "call": ["NoOp"] } }, { "name": "get", "args": [{ "name": "path", "type": "string" }], "returns": { "type": "string" }, "events": [], "actions": { "create": [], "call": ["NoOp"] } }, { "name": "remove", "args": [{ "name": "path", "type": "string" }], "returns": { "type": "void" }, "events": [], "actions": { "create": [], "call": ["NoOp"] } }, { "name": "concat", "desc": "Concatenates a value to an existing box.", "args": [{ "name": "path", "type": "string" }, { "name": "value", "type": "string" }], "returns": { "type": "void" }, "events": [], "actions": { "create": [], "call": ["NoOp"] } }, { "name": "reclaim", "args": [{ "name": "amount", "type": "uint64" }], "returns": { "type": "void" }, "events": [], "actions": { "create": [], "call": ["NoOp"] } }], "state": { "schema": { "global": { "ints": 0, "bytes": 0 }, "local": { "ints": 0, "bytes": 0 } }, "keys": { "global": {}, "local": {}, "box": {} }, "maps": { "global": {}, "local": {}, "box": {} } }, "source": { "approval": "I3ByYWdtYSB2ZXJzaW9uIDExCiNwcmFnbWEgdHlwZXRyYWNrIGZhbHNlCgovLyBhbGdvcHkuYXJjNC5BUkM0Q29udHJhY3QuYXBwcm92YWxfcHJvZ3JhbSgpIC0+IHVpbnQ2NDoKbWFpbjoKICAgIGludGNibG9jayAwIDEgMiBUTVBMX0RFTEVUQUJMRQogICAgYnl0ZWNibG9jayAweDZmNzI2ZDVmCiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weTo3CiAgICAvLyBjbGFzcyBMb2Rhc2goQVJDNENvbnRyYWN0KToKICAgIHR4biBOdW1BcHBBcmdzCiAgICBieiBtYWluX2JhcmVfcm91dGluZ0AxNAogICAgdHhuIE9uQ29tcGxldGlvbgogICAgIQogICAgYXNzZXJ0CiAgICB0eG4gQXBwbGljYXRpb25JRAogICAgYXNzZXJ0CiAgICBwdXNoYnl0ZXNzIDB4YTg2MTdjY2QgMHhjMDg1MGFlZSAweDhlODkwMGI5IDB4NTMwMTNiZGIgMHg0ZWZmNTE2ZCAvLyBtZXRob2QgInNldChzdHJpbmcsc3RyaW5nKXZvaWQiLCBtZXRob2QgImdldChzdHJpbmcpc3RyaW5nIiwgbWV0aG9kICJyZW1vdmUoc3RyaW5nKXZvaWQiLCBtZXRob2QgImNvbmNhdChzdHJpbmcsc3RyaW5nKXZvaWQiLCBtZXRob2QgInJlY2xhaW0odWludDY0KXZvaWQiCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAwCiAgICBtYXRjaCBzZXQgZ2V0IHJlbW92ZSBjb25jYXQgcmVjbGFpbQogICAgZXJyCgptYWluX2JhcmVfcm91dGluZ0AxNDoKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjcKICAgIC8vIGNsYXNzIExvZGFzaChBUkM0Q29udHJhY3QpOgogICAgaW50Y18wIC8vIE5vT3AKICAgIHB1c2hpbnQgNSAvLyBEZWxldGVBcHBsaWNhdGlvbgogICAgdHhuIE9uQ29tcGxldGlvbgogICAgbWF0Y2ggbWFpbl9fX2FsZ29weV9kZWZhdWx0X2NyZWF0ZUAxNSBtYWluX29uX2RlbGV0ZUAxNgogICAgZXJyCgptYWluX29uX2RlbGV0ZUAxNjoKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjE4CiAgICAvLyBAYmFyZW1ldGhvZChhbGxvd19hY3Rpb25zPVsiRGVsZXRlQXBwbGljYXRpb24iXSkKICAgIHR4biBBcHBsaWNhdGlvbklECiAgICBhc3NlcnQKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjIwCiAgICAvLyBhc3NlcnQgVHhuLnNlbmRlciA9PSBHbG9iYWwuY3JlYXRvcl9hZGRyZXNzCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICBhc3NlcnQKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjIxCiAgICAvLyBhc3NlcnQgVGVtcGxhdGVWYXJbVUludDY0XSgiREVMRVRBQkxFIikKICAgIGludGNfMyAvLyBUTVBMX0RFTEVUQUJMRQogICAgYXNzZXJ0CiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weToxOAogICAgLy8gQGJhcmVtZXRob2QoYWxsb3dfYWN0aW9ucz1bIkRlbGV0ZUFwcGxpY2F0aW9uIl0pCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgptYWluX19fYWxnb3B5X2RlZmF1bHRfY3JlYXRlQDE1OgogICAgdHhuIEFwcGxpY2F0aW9uSUQKICAgICEKICAgIHJldHVybgoKCi8vIGNvbnRyYWN0cy5sb2Rhc2guTG9kYXNoLnNldFtyb3V0aW5nXSgpIC0+IHZvaWQ6CnNldDoKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjIzCiAgICAvLyBAYWJpbWV0aG9kKCkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICB0eG5hIEFwcGxpY2F0aW9uQXJncyAyCiAgICBkdXAKICAgIGludGNfMCAvLyAwCiAgICBleHRyYWN0X3VpbnQxNiAvLyBvbiBlcnJvcjogaW52YWxpZCBhcnJheSBsZW5ndGggaGVhZGVyCiAgICBpbnRjXzIgLy8gMgogICAgKwogICAgZGlnIDEKICAgIGxlbgogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC5keW5hbWljX2FycmF5PGFyYzQudWludDg+CiAgICBleHRyYWN0IDIgMAogICAgLy8gL2hvbWUvemVyby9JZGVhUHJvamVjdHMvc3RvcmUta2l0L2NvbnRyYWN0cy9sb2Rhc2gucHk6MjUKICAgIC8vIGFzc2VydCBUeG4uc2VuZGVyID09IEdsb2JhbC5jcmVhdG9yX2FkZHJlc3MKICAgIHR4biBTZW5kZXIKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgPT0KICAgIGFzc2VydAogICAgLy8gL2hvbWUvemVyby9JZGVhUHJvamVjdHMvc3RvcmUta2l0L2NvbnRyYWN0cy9sb2Rhc2gucHk6MjYKICAgIC8vIGxvZyhiIlNldHRpbmcge3BhdGh9IHRvIHt2YWx1ZX0iKQogICAgcHVzaGJ5dGVzIDB4NTM2NTc0NzQ2OTZlNjcyMDdiNzA2MTc0Njg3ZDIwNzQ2ZjIwN2I3NjYxNmM3NTY1N2QKICAgIGxvZwogICAgLy8gL2hvbWUvemVyby9JZGVhUHJvamVjdHMvc3RvcmUta2l0L2NvbnRyYWN0cy9sb2Rhc2gucHk6MjcKICAgIC8vIHNlbGYucHVibGljW3BhdGhdID0gdmFsdWUKICAgIGJ5dGVjXzAgLy8gMHg2ZjcyNmQ1ZgogICAgdW5jb3ZlciAyCiAgICBjb25jYXQKICAgIGR1cAogICAgYm94X2RlbAogICAgcG9wCiAgICBzd2FwCiAgICBib3hfcHV0CiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weToyMwogICAgLy8gQGFiaW1ldGhvZCgpCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gY29udHJhY3RzLmxvZGFzaC5Mb2Rhc2guZ2V0W3JvdXRpbmddKCkgLT4gdm9pZDoKZ2V0OgogICAgLy8gL2hvbWUvemVyby9JZGVhUHJvamVjdHMvc3RvcmUta2l0L2NvbnRyYWN0cy9sb2Rhc2gucHk6MjkKICAgIC8vIEBhYmltZXRob2QoKQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjMxCiAgICAvLyBhc3NlcnQgVHhuLnNlbmRlciA9PSBHbG9iYWwuY3JlYXRvcl9hZGRyZXNzCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICBhc3NlcnQKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjMyCiAgICAvLyBsb2coYiJHZXR0aW5nIHtwYXRofSB0byB7dmFsdWV9IikKICAgIHB1c2hieXRlcyAweDQ3NjU3NDc0Njk2ZTY3MjA3YjcwNjE3NDY4N2QyMDc0NmYyMDdiNzY2MTZjNzU2NTdkCiAgICBsb2cKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjMzCiAgICAvLyBhc3NlcnQgcGF0aCBpbiBzZWxmLnB1YmxpYwogICAgYnl0ZWNfMCAvLyAweDZmNzI2ZDVmCiAgICBzd2FwCiAgICBjb25jYXQKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICBhc3NlcnQKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjM0CiAgICAvLyByZXR1cm4gc2VsZi5wdWJsaWNbcGF0aF0KICAgIGJveF9nZXQKICAgIHBvcAogICAgLy8gL2hvbWUvemVyby9JZGVhUHJvamVjdHMvc3RvcmUta2l0L2NvbnRyYWN0cy9sb2Rhc2gucHk6MjkKICAgIC8vIEBhYmltZXRob2QoKQogICAgZHVwCiAgICBsZW4KICAgIGl0b2IKICAgIGV4dHJhY3QgNiAyCiAgICBzd2FwCiAgICBjb25jYXQKICAgIHB1c2hieXRlcyAweDE1MWY3Yzc1CiAgICBzd2FwCiAgICBjb25jYXQKICAgIGxvZwogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIGNvbnRyYWN0cy5sb2Rhc2guTG9kYXNoLnJlbW92ZVtyb3V0aW5nXSgpIC0+IHZvaWQ6CnJlbW92ZToKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjM2CiAgICAvLyBAYWJpbWV0aG9kKCkKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDEKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weTozOAogICAgLy8gYXNzZXJ0IFR4bi5zZW5kZXIgPT0gR2xvYmFsLmNyZWF0b3JfYWRkcmVzcwogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgYXNzZXJ0CiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weTozOQogICAgLy8gbG9nKGIiUmVtb3Zpbmcge3BhdGh9IikKICAgIHB1c2hieXRlcyAweDUyNjU2ZDZmNzY2OTZlNjcyMDdiNzA2MTc0Njg3ZAogICAgbG9nCiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weTo0MAogICAgLy8gaWYgcGF0aCBpbiBzZWxmLnB1YmxpYzoKICAgIGJ5dGVjXzAgLy8gMHg2ZjcyNmQ1ZgogICAgc3dhcAogICAgY29uY2F0CiAgICBkdXAKICAgIGJveF9sZW4KICAgIGJ1cnkgMQogICAgYnogcmVtb3ZlX2FmdGVyX2lmX2Vsc2VAMwogICAgLy8gL2hvbWUvemVyby9JZGVhUHJvamVjdHMvc3RvcmUta2l0L2NvbnRyYWN0cy9sb2Rhc2gucHk6NDEKICAgIC8vIGRlbCBzZWxmLnB1YmxpY1twYXRoXQogICAgZHVwCiAgICBib3hfZGVsCiAgICBwb3AKCnJlbW92ZV9hZnRlcl9pZl9lbHNlQDM6CiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weTozNgogICAgLy8gQGFiaW1ldGhvZCgpCiAgICBpbnRjXzEgLy8gMQogICAgcmV0dXJuCgoKLy8gY29udHJhY3RzLmxvZGFzaC5Mb2Rhc2guY29uY2F0W3JvdXRpbmddKCkgLT4gdm9pZDoKY29uY2F0OgogICAgLy8gL2hvbWUvemVyby9JZGVhUHJvamVjdHMvc3RvcmUta2l0L2NvbnRyYWN0cy9sb2Rhc2gucHk6NDMKICAgIC8vIEBhYmltZXRob2QoKQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBpbnRjXzAgLy8gMAogICAgZXh0cmFjdF91aW50MTYgLy8gb24gZXJyb3I6IGludmFsaWQgYXJyYXkgbGVuZ3RoIGhlYWRlcgogICAgaW50Y18yIC8vIDIKICAgICsKICAgIGRpZyAxCiAgICBsZW4KICAgID09CiAgICBhc3NlcnQgLy8gaW52YWxpZCBudW1iZXIgb2YgYnl0ZXMgZm9yIGFyYzQuZHluYW1pY19hcnJheTxhcmM0LnVpbnQ4PgogICAgZXh0cmFjdCAyIDAKICAgIHR4bmEgQXBwbGljYXRpb25BcmdzIDIKICAgIGR1cAogICAgaW50Y18wIC8vIDAKICAgIGV4dHJhY3RfdWludDE2IC8vIG9uIGVycm9yOiBpbnZhbGlkIGFycmF5IGxlbmd0aCBoZWFkZXIKICAgIGludGNfMiAvLyAyCiAgICArCiAgICBkaWcgMQogICAgbGVuCiAgICA9PQogICAgYXNzZXJ0IC8vIGludmFsaWQgbnVtYmVyIG9mIGJ5dGVzIGZvciBhcmM0LmR5bmFtaWNfYXJyYXk8YXJjNC51aW50OD4KICAgIGV4dHJhY3QgMiAwCiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weTo0NgogICAgLy8gYXNzZXJ0IFR4bi5zZW5kZXIgPT0gR2xvYmFsLmNyZWF0b3JfYWRkcmVzcwogICAgdHhuIFNlbmRlcgogICAgZ2xvYmFsIENyZWF0b3JBZGRyZXNzCiAgICA9PQogICAgYXNzZXJ0CiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weTo0NwogICAgLy8gbG9nKGIiQWRkaW5nIHt2YWx1ZX0gdG8ge3BhdGh9IikKICAgIHB1c2hieXRlcyAweDQxNjQ2NDY5NmU2NzIwN2I3NjYxNmM3NTY1N2QyMDc0NmYyMDdiNzA2MTc0Njg3ZAogICAgbG9nCiAgICAvLyAvaG9tZS96ZXJvL0lkZWFQcm9qZWN0cy9zdG9yZS1raXQvY29udHJhY3RzL2xvZGFzaC5weTo0OAogICAgLy8gYXNzZXJ0IHBhdGggaW4gc2VsZi5wdWJsaWMKICAgIGJ5dGVjXzAgLy8gMHg2ZjcyNmQ1ZgogICAgdW5jb3ZlciAyCiAgICBjb25jYXQKICAgIGR1cAogICAgYm94X2xlbgogICAgYnVyeSAxCiAgICBhc3NlcnQKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjQ5CiAgICAvLyBzZWxmLnB1YmxpY1twYXRoXSA9IHNlbGYucHVibGljW3BhdGhdICsgdmFsdWUKICAgIGR1cAogICAgYm94X2dldAogICAgcG9wCiAgICB1bmNvdmVyIDIKICAgIGNvbmNhdAogICAgZGlnIDEKICAgIGJveF9kZWwKICAgIHBvcAogICAgYm94X3B1dAogICAgLy8gL2hvbWUvemVyby9JZGVhUHJvamVjdHMvc3RvcmUta2l0L2NvbnRyYWN0cy9sb2Rhc2gucHk6NDMKICAgIC8vIEBhYmltZXRob2QoKQogICAgaW50Y18xIC8vIDEKICAgIHJldHVybgoKCi8vIGNvbnRyYWN0cy5sb2Rhc2guTG9kYXNoLnJlY2xhaW1bcm91dGluZ10oKSAtPiB2b2lkOgpyZWNsYWltOgogICAgLy8gL2hvbWUvemVyby9JZGVhUHJvamVjdHMvc3RvcmUta2l0L2NvbnRyYWN0cy9sb2Rhc2gucHk6NTEKICAgIC8vIEBhYmltZXRob2QoKQogICAgdHhuYSBBcHBsaWNhdGlvbkFyZ3MgMQogICAgZHVwCiAgICBsZW4KICAgIHB1c2hpbnQgOAogICAgPT0KICAgIGFzc2VydCAvLyBpbnZhbGlkIG51bWJlciBvZiBieXRlcyBmb3IgYXJjNC51aW50NjQKICAgIGJ0b2kKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjUzCiAgICAvLyBhc3NlcnQgVHhuLnNlbmRlciA9PSBHbG9iYWwuY3JlYXRvcl9hZGRyZXNzCiAgICB0eG4gU2VuZGVyCiAgICBnbG9iYWwgQ3JlYXRvckFkZHJlc3MKICAgID09CiAgICBhc3NlcnQKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjU0CiAgICAvLyBsb2coYiJSZWNsYWltaW5nIE1CUiIpCiAgICBwdXNoYnl0ZXMgMHg1MjY1NjM2YzYxNjk2ZDY5NmU2NzIwNGQ0MjUyCiAgICBsb2cKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjU1CiAgICAvLyBpdHhuLlBheW1lbnQoc2VuZGVyPUdsb2JhbC5jdXJyZW50X2FwcGxpY2F0aW9uX2FkZHJlc3MsIHJlY2VpdmVyPUdsb2JhbC5jcmVhdG9yX2FkZHJlc3MsIGFtb3VudD1hbW91bnQsIGZlZT0wKS5zdWJtaXQoKQogICAgaXR4bl9iZWdpbgogICAgZ2xvYmFsIEN1cnJlbnRBcHBsaWNhdGlvbkFkZHJlc3MKICAgIGdsb2JhbCBDcmVhdG9yQWRkcmVzcwogICAgdW5jb3ZlciAyCiAgICBpdHhuX2ZpZWxkIEFtb3VudAogICAgaXR4bl9maWVsZCBSZWNlaXZlcgogICAgaXR4bl9maWVsZCBTZW5kZXIKICAgIGludGNfMSAvLyBwYXkKICAgIGl0eG5fZmllbGQgVHlwZUVudW0KICAgIGludGNfMCAvLyAwCiAgICBpdHhuX2ZpZWxkIEZlZQogICAgaXR4bl9zdWJtaXQKICAgIC8vIC9ob21lL3plcm8vSWRlYVByb2plY3RzL3N0b3JlLWtpdC9jb250cmFjdHMvbG9kYXNoLnB5OjUxCiAgICAvLyBAYWJpbWV0aG9kKCkKICAgIGludGNfMSAvLyAxCiAgICByZXR1cm4K", "clear": "I3ByYWdtYSB2ZXJzaW9uIDExCiNwcmFnbWEgdHlwZXRyYWNrIGZhbHNlCgovLyBhbGdvcHkuYXJjNC5BUkM0Q29udHJhY3QuY2xlYXJfc3RhdGVfcHJvZ3JhbSgpIC0+IHVpbnQ2NDoKbWFpbjoKICAgIHB1c2hpbnQgMQogICAgcmV0dXJuCg==" }, "bareActions": { "create": ["NoOp"], "call": ["DeleteApplication"] } };
class BinaryStateValue {
    value;
    constructor(value) {
        this.value = value;
    }
    asByteArray() {
        return this.value;
    }
    asString() {
        return this.value !== undefined ? Buffer.from(this.value).toString('utf-8') : undefined;
    }
}
/**
 * Exposes methods for constructing `AppClient` params objects for ABI calls to the Lodash smart contract
 */
export class LodashParamsFactory {
    /**
     * Constructs a no op call for the set(string,string)void ABI method
     *
     * @param params Parameters for the call
     * @returns An `AppClientMethodCallParams` object for the call
     */
    static set(params) {
        return {
            ...params,
            method: 'set(string,string)void',
            args: Array.isArray(params.args) ? params.args : [params.args.path, params.args.value],
        };
    }
    /**
     * Constructs a no op call for the get(string)string ABI method
     *
     * @param params Parameters for the call
     * @returns An `AppClientMethodCallParams` object for the call
     */
    static get(params) {
        return {
            ...params,
            method: 'get(string)string',
            args: Array.isArray(params.args) ? params.args : [params.args.path],
        };
    }
    /**
     * Constructs a no op call for the remove(string)void ABI method
     *
     * @param params Parameters for the call
     * @returns An `AppClientMethodCallParams` object for the call
     */
    static remove(params) {
        return {
            ...params,
            method: 'remove(string)void',
            args: Array.isArray(params.args) ? params.args : [params.args.path],
        };
    }
    /**
     * Constructs a no op call for the concat(string,string)void ABI method
     *
     * Concatenates a value to an existing box.
     *
     * @param params Parameters for the call
     * @returns An `AppClientMethodCallParams` object for the call
     */
    static concat(params) {
        return {
            ...params,
            method: 'concat(string,string)void',
            args: Array.isArray(params.args) ? params.args : [params.args.path, params.args.value],
        };
    }
    /**
     * Constructs a no op call for the reclaim(uint64)void ABI method
     *
     * @param params Parameters for the call
     * @returns An `AppClientMethodCallParams` object for the call
     */
    static reclaim(params) {
        return {
            ...params,
            method: 'reclaim(uint64)void',
            args: Array.isArray(params.args) ? params.args : [params.args.amount],
        };
    }
}
/**
 * A factory to create and deploy one or more instance of the Lodash smart contract and to create one or more app clients to interact with those (or other) app instances
 */
export class LodashFactory {
    /**
     * The underlying `AppFactory` for when you want to have more flexibility
     */
    appFactory;
    /**
     * Creates a new instance of `LodashFactory`
     *
     * @param params The parameters to initialise the app factory with
     */
    constructor(params) {
        this.appFactory = new _AppFactory({
            ...params,
            appSpec: APP_SPEC,
        });
    }
    /** The name of the app (from the ARC-32 / ARC-56 app spec or override). */
    get appName() {
        return this.appFactory.appName;
    }
    /** The ARC-56 app spec being used */
    get appSpec() {
        return APP_SPEC;
    }
    /** A reference to the underlying `AlgorandClient` this app factory is using. */
    get algorand() {
        return this.appFactory.algorand;
    }
    /**
     * Returns a new `AppClient` client for an app instance of the given ID.
     *
     * Automatically populates appName, defaultSender and source maps from the factory
     * if not specified in the params.
     * @param params The parameters to create the app client
     * @returns The `AppClient`
     */
    getAppClientById(params) {
        return new LodashClient(this.appFactory.getAppClientById(params));
    }
    /**
     * Returns a new `AppClient` client, resolving the app by creator address and name
     * using AlgoKit app deployment semantics (i.e. looking for the app creation transaction note).
     *
     * Automatically populates appName, defaultSender and source maps from the factory
     * if not specified in the params.
     * @param params The parameters to create the app client
     * @returns The `AppClient`
     */
    async getAppClientByCreatorAndName(params) {
        return new LodashClient(await this.appFactory.getAppClientByCreatorAndName(params));
    }
    /**
     * Idempotently deploys the Lodash smart contract.
     *
     * @param params The arguments for the contract calls and any additional parameters for the call
     * @returns The deployment result
     */
    async deploy(params = {}) {
        const result = await this.appFactory.deploy({
            ...params,
        });
        return { result: result.result, appClient: new LodashClient(result.appClient) };
    }
    /**
     * Get parameters to create transactions (create and deploy related calls) for the current app. A good mental model for this is that these parameters represent a deferred transaction creation.
     */
    params = {
        /**
         * Gets available create methods
         */
        create: {
            /**
             * Creates a new instance of the Lodash smart contract using a bare call.
             *
             * @param params The params for the bare (raw) call
             * @returns The params for a create call
             */
            bare: (params) => {
                return this.appFactory.params.bare.create(params);
            },
        },
        /**
         * Gets available deployDelete methods
         */
        deployDelete: {
            /**
             * Deletes an existing instance of the Lodash smart contract using a bare call.
             *
             * @param params The params for the bare (raw) call
             * @returns The params for a deployDelete call
             */
            bare: (params) => {
                return this.appFactory.params.bare.deployDelete(params);
            },
        },
    };
    /**
     * Create transactions for the current app
     */
    createTransaction = {
        /**
         * Gets available create methods
         */
        create: {
            /**
             * Creates a new instance of the Lodash smart contract using a bare call.
             *
             * @param params The params for the bare (raw) call
             * @returns The transaction for a create call
             */
            bare: (params) => {
                return this.appFactory.createTransaction.bare.create(params);
            },
        },
    };
    /**
     * Send calls to the current app
     */
    send = {
        /**
         * Gets available create methods
         */
        create: {
            /**
             * Creates a new instance of the Lodash smart contract using a bare call.
             *
             * @param params The params for the bare (raw) call
             * @returns The create result
             */
            bare: async (params) => {
                const result = await this.appFactory.send.bare.create(params);
                return { result: result.result, appClient: new LodashClient(result.appClient) };
            },
        },
    };
}
/**
 * A client to make calls to the Lodash smart contract
 */
export class LodashClient {
    /**
     * The underlying `AppClient` for when you want to have more flexibility
     */
    appClient;
    constructor(appClientOrParams) {
        this.appClient = appClientOrParams instanceof _AppClient ? appClientOrParams : new _AppClient({
            ...appClientOrParams,
            appSpec: APP_SPEC,
        });
    }
    /**
     * Checks for decode errors on the given return value and maps the return value to the return type for the given method
     * @returns The typed return value or undefined if there was no value
     */
    decodeReturnValue(method, returnValue) {
        return returnValue !== undefined ? getArc56ReturnValue(returnValue, this.appClient.getABIMethod(method), APP_SPEC.structs) : undefined;
    }
    /**
     * Returns a new `LodashClient` client, resolving the app by creator address and name
     * using AlgoKit app deployment semantics (i.e. looking for the app creation transaction note).
     * @param params The parameters to create the app client
     */
    static async fromCreatorAndName(params) {
        return new LodashClient(await _AppClient.fromCreatorAndName({ ...params, appSpec: APP_SPEC }));
    }
    /**
     * Returns an `LodashClient` instance for the current network based on
     * pre-determined network-specific app IDs specified in the ARC-56 app spec.
     *
     * If no IDs are in the app spec or the network isn't recognised, an error is thrown.
     * @param params The parameters to create the app client
     */
    static async fromNetwork(params) {
        return new LodashClient(await _AppClient.fromNetwork({ ...params, appSpec: APP_SPEC }));
    }
    /** The ID of the app instance this client is linked to. */
    get appId() {
        return this.appClient.appId;
    }
    /** The app address of the app instance this client is linked to. */
    get appAddress() {
        return this.appClient.appAddress;
    }
    /** The name of the app. */
    get appName() {
        return this.appClient.appName;
    }
    /** The ARC-56 app spec being used */
    get appSpec() {
        return this.appClient.appSpec;
    }
    /** A reference to the underlying `AlgorandClient` this app client is using. */
    get algorand() {
        return this.appClient.algorand;
    }
    /**
     * Get parameters to create transactions for the current app. A good mental model for this is that these parameters represent a deferred transaction creation.
     */
    params = {
        /**
         * Gets available delete methods
         */
        delete: {
            /**
             * Deletes an existing instance of the Lodash smart contract using a bare call.
             *
             * @param params The params for the bare (raw) call
             * @returns The delete result
             */
            bare: (params) => {
                return this.appClient.params.bare.delete(params);
            },
        },
        /**
         * Makes a clear_state call to an existing instance of the Lodash smart contract.
         *
         * @param params The params for the bare (raw) call
         * @returns The clearState result
         */
        clearState: (params) => {
            return this.appClient.params.bare.clearState(params);
        },
        /**
         * Makes a call to the Lodash smart contract using the `set(string,string)void` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call params
         */
        set: (params) => {
            return this.appClient.params.call(LodashParamsFactory.set(params));
        },
        /**
         * Makes a call to the Lodash smart contract using the `get(string)string` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call params
         */
        get: (params) => {
            return this.appClient.params.call(LodashParamsFactory.get(params));
        },
        /**
         * Makes a call to the Lodash smart contract using the `remove(string)void` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call params
         */
        remove: (params) => {
            return this.appClient.params.call(LodashParamsFactory.remove(params));
        },
        /**
         * Makes a call to the Lodash smart contract using the `concat(string,string)void` ABI method.
         *
         * Concatenates a value to an existing box.
         *
         * @param params The params for the smart contract call
         * @returns The call params
         */
        concat: (params) => {
            return this.appClient.params.call(LodashParamsFactory.concat(params));
        },
        /**
         * Makes a call to the Lodash smart contract using the `reclaim(uint64)void` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call params
         */
        reclaim: (params) => {
            return this.appClient.params.call(LodashParamsFactory.reclaim(params));
        },
    };
    /**
     * Create transactions for the current app
     */
    createTransaction = {
        /**
         * Gets available delete methods
         */
        delete: {
            /**
             * Deletes an existing instance of the Lodash smart contract using a bare call.
             *
             * @param params The params for the bare (raw) call
             * @returns The delete result
             */
            bare: (params) => {
                return this.appClient.createTransaction.bare.delete(params);
            },
        },
        /**
         * Makes a clear_state call to an existing instance of the Lodash smart contract.
         *
         * @param params The params for the bare (raw) call
         * @returns The clearState result
         */
        clearState: (params) => {
            return this.appClient.createTransaction.bare.clearState(params);
        },
        /**
         * Makes a call to the Lodash smart contract using the `set(string,string)void` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call transaction
         */
        set: (params) => {
            return this.appClient.createTransaction.call(LodashParamsFactory.set(params));
        },
        /**
         * Makes a call to the Lodash smart contract using the `get(string)string` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call transaction
         */
        get: (params) => {
            return this.appClient.createTransaction.call(LodashParamsFactory.get(params));
        },
        /**
         * Makes a call to the Lodash smart contract using the `remove(string)void` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call transaction
         */
        remove: (params) => {
            return this.appClient.createTransaction.call(LodashParamsFactory.remove(params));
        },
        /**
         * Makes a call to the Lodash smart contract using the `concat(string,string)void` ABI method.
         *
         * Concatenates a value to an existing box.
         *
         * @param params The params for the smart contract call
         * @returns The call transaction
         */
        concat: (params) => {
            return this.appClient.createTransaction.call(LodashParamsFactory.concat(params));
        },
        /**
         * Makes a call to the Lodash smart contract using the `reclaim(uint64)void` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call transaction
         */
        reclaim: (params) => {
            return this.appClient.createTransaction.call(LodashParamsFactory.reclaim(params));
        },
    };
    /**
     * Send calls to the current app
     */
    send = {
        /**
         * Gets available delete methods
         */
        delete: {
            /**
             * Deletes an existing instance of the Lodash smart contract using a bare call.
             *
             * @param params The params for the bare (raw) call
             * @returns The delete result
             */
            bare: (params) => {
                return this.appClient.send.bare.delete(params);
            },
        },
        /**
         * Makes a clear_state call to an existing instance of the Lodash smart contract.
         *
         * @param params The params for the bare (raw) call
         * @returns The clearState result
         */
        clearState: (params) => {
            return this.appClient.send.bare.clearState(params);
        },
        /**
         * Makes a call to the Lodash smart contract using the `set(string,string)void` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call result
         */
        set: async (params) => {
            const result = await this.appClient.send.call(LodashParamsFactory.set(params));
            return { ...result, return: result.return };
        },
        /**
         * Makes a call to the Lodash smart contract using the `get(string)string` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call result
         */
        get: async (params) => {
            const result = await this.appClient.send.call(LodashParamsFactory.get(params));
            return { ...result, return: result.return };
        },
        /**
         * Makes a call to the Lodash smart contract using the `remove(string)void` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call result
         */
        remove: async (params) => {
            const result = await this.appClient.send.call(LodashParamsFactory.remove(params));
            return { ...result, return: result.return };
        },
        /**
         * Makes a call to the Lodash smart contract using the `concat(string,string)void` ABI method.
         *
         * Concatenates a value to an existing box.
         *
         * @param params The params for the smart contract call
         * @returns The call result
         */
        concat: async (params) => {
            const result = await this.appClient.send.call(LodashParamsFactory.concat(params));
            return { ...result, return: result.return };
        },
        /**
         * Makes a call to the Lodash smart contract using the `reclaim(uint64)void` ABI method.
         *
         * @param params The params for the smart contract call
         * @returns The call result
         */
        reclaim: async (params) => {
            const result = await this.appClient.send.call(LodashParamsFactory.reclaim(params));
            return { ...result, return: result.return };
        },
    };
    /**
     * Clone this app client with different params
     *
     * @param params The params to use for the the cloned app client. Omit a param to keep the original value. Set a param to override the original value. Setting to undefined will clear the original value.
     * @returns A new app client with the altered params
     */
    clone(params) {
        return new LodashClient(this.appClient.clone(params));
    }
    /**
     * Methods to access state for the current Lodash app
     */
    state = {};
    newGroup() {
        const client = this;
        const composer = this.algorand.newGroup();
        let promiseChain = Promise.resolve();
        const resultMappers = [];
        return {
            /**
             * Add a set(string,string)void method call against the Lodash contract
             */
            set(params) {
                promiseChain = promiseChain.then(async () => composer.addAppCallMethodCall(await client.params.set(params)));
                resultMappers.push(undefined);
                return this;
            },
            /**
             * Add a get(string)string method call against the Lodash contract
             */
            get(params) {
                promiseChain = promiseChain.then(async () => composer.addAppCallMethodCall(await client.params.get(params)));
                resultMappers.push((v) => client.decodeReturnValue('get(string)string', v));
                return this;
            },
            /**
             * Add a remove(string)void method call against the Lodash contract
             */
            remove(params) {
                promiseChain = promiseChain.then(async () => composer.addAppCallMethodCall(await client.params.remove(params)));
                resultMappers.push(undefined);
                return this;
            },
            /**
             * Add a concat(string,string)void method call against the Lodash contract
             */
            concat(params) {
                promiseChain = promiseChain.then(async () => composer.addAppCallMethodCall(await client.params.concat(params)));
                resultMappers.push(undefined);
                return this;
            },
            /**
             * Add a reclaim(uint64)void method call against the Lodash contract
             */
            reclaim(params) {
                promiseChain = promiseChain.then(async () => composer.addAppCallMethodCall(await client.params.reclaim(params)));
                resultMappers.push(undefined);
                return this;
            },
            get delete() {
                return {
                    bare: (params) => {
                        promiseChain = promiseChain.then(() => composer.addAppDelete(client.params.delete.bare(params)));
                        return this;
                    },
                };
            },
            /**
             * Add a clear state call to the Lodash contract
             */
            clearState(params) {
                promiseChain = promiseChain.then(() => composer.addAppCall(client.params.clearState(params)));
                return this;
            },
            addTransaction(txn, signer) {
                promiseChain = promiseChain.then(() => composer.addTransaction(txn, signer));
                return this;
            },
            async composer() {
                await promiseChain;
                return composer;
            },
            async simulate(options) {
                await promiseChain;
                const result = await (!options ? composer.simulate() : composer.simulate(options));
                return {
                    ...result,
                    returns: result.returns?.map((val, i) => resultMappers[i] !== undefined ? resultMappers[i](val) : val.returnValue)
                };
            },
            async send(params) {
                await promiseChain;
                const result = await composer.send(params);
                return {
                    ...result,
                    returns: result.returns?.map((val, i) => resultMappers[i] !== undefined ? resultMappers[i](val) : val.returnValue)
                };
            }
        };
    }
}
//# sourceMappingURL=client.js.map