import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const artifacts = join(dirname(fileURLToPath(import.meta.url)), "../artifacts");
for (const name of readdirSync(artifacts)) {
  if (!name.endsWith(".teal")) continue;
  const path = join(artifacts, name);
  const source = readFileSync(path, "utf8");
  const normalized = source.replace(/^([ \t]*\/\/)[ \t]+$/gm, "$1");
  if (normalized !== source) writeFileSync(path, normalized);
}
