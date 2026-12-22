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

const sha = process.env.GITHUB_SHA;
if (!/^[a-f0-9]{40}$/i.test(sha ?? "")) {
  throw new Error("GITHUB_SHA must be a full 40-character commit SHA.");
}

const now = new Date();
const timestamp = [
  now.getUTCFullYear(),
  String(now.getUTCMonth() + 1).padStart(2, "0"),
  String(now.getUTCDate()).padStart(2, "0"),
  String(now.getUTCHours()).padStart(2, "0"),
  String(now.getUTCMinutes()).padStart(2, "0"),
].join("");
const version = `0.1.0-canary.${timestamp}.${sha.slice(0, 7)}`;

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
