// Copies the Superbox library next to the contracts before a build. The
// compiler writes the path of every source file into the TEAL; a file under
// `node_modules` gets an absolute path, which differs from machine to machine.
//
// The copy names its boxes in the notation of ARC-87, so that a name of a
// list parses as a path: the metadata box of `name` is `name.meta`, where
// the library has `name_m`, and data box 3 is `name[3]`, where it has
// `name_3`. The script fails when the library no longer has the lines that
// it changes.
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const library = join(
  dirname(require.resolve("@d13co/superbox/package.json")),
  "smart_contracts/superbox/lib",
);
const target = join(dirname(fileURLToPath(import.meta.url)), "../src/superbox");

rmSync(target, { recursive: true, force: true });
cpSync(library, target, { recursive: true });

const names = join(target, "utils.algo.ts");
let source = readFileSync(names, "utf8");
for (const [from, to] of [
  [
    "return Bytes(name).concat(Bytes('_')).concat(Bytes(itoa(num)))",
    "return Bytes(name).concat(Bytes('[')).concat(Bytes(itoa(num))).concat(Bytes(']'))",
  ],
  [
    "Box<SuperboxMeta>({ key: Bytes(name).concat(Bytes('_m')) })",
    "Box<SuperboxMeta>({ key: Bytes(name).concat(Bytes('.meta')) })",
  ],
]) {
  if (!source.includes(from)) {
    throw new Error(`The Superbox library has no line "${from}".`);
  }
  source = source.replace(from, to);
}
writeFileSync(names, source);
