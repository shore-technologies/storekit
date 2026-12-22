import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const packagesDirectory = join(root, "packages");
const manifests = [];

for (const entry of readdirSync(packagesDirectory, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const path = join(packagesDirectory, entry.name, "package.json");
  try {
    const manifest = JSON.parse(readFileSync(path, "utf8"));
    if (manifest.name?.startsWith("@store-kit/"))
      manifests.push({ path, manifest });
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const packageNames = new Set(manifests.map(({ manifest }) => manifest.name));
const dryRun = process.argv.includes("--dry-run");
if (manifests.length !== 5) {
  throw new Error(
    `Expected five @store-kit packages, found ${manifests.length}.`,
  );
}

// A canary is the next in line: one more than the highest index that any of
// the five packages has on npm. A publish that stopped half-way leaves its
// index to the packages that got it, and the next one takes a new index.
const base = "0.1.0-canary.";
let highest = -1;
for (const name of packageNames) {
  const url = `https://registry.npmjs.org/${name.replace("/", "%2f")}`;
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}.`);
  }
  const { versions } = await response.json();
  for (const published of Object.keys(versions ?? {})) {
    const index = published.startsWith(base)
      ? published.slice(base.length)
      : "";
    if (/^(0|[1-9][0-9]*)$/.test(index)) {
      highest = Math.max(highest, Number(index));
    }
  }
}

const version = `${base}${highest + 1}`;

for (const { path, manifest } of manifests) {
  manifest.version = version;
  for (const section of [
    "dependencies",
    "devDependencies",
    "peerDependencies",
  ]) {
    for (const dependency of Object.keys(manifest[section] ?? {})) {
      if (packageNames.has(dependency)) manifest[section][dependency] = version;
    }
  }
  if (!dryRun) writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
}

if (process.env.GITHUB_OUTPUT) {
  writeFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`, {
    flag: "a",
  });
}
console.log(version);
