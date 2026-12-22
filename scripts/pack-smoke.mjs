import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const packagesDirectory = join(root, "packages");
const packages = new Map();

for (const entry of readdirSync(packagesDirectory, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const packagePath = join(packagesDirectory, entry.name, "package.json");
  try {
    const manifest = JSON.parse(readFileSync(packagePath, "utf8"));
    if (manifest.name?.startsWith("@store-kit/")) {
      packages.set(manifest.name, { manifest });
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

if (packages.size === 0) throw new Error("No @store-kit packages found.");

function runNpm(args, cwd) {
  const result = spawnSync("npm", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `npm ${args.join(" ")} failed in ${cwd}\n${result.stdout}\n${result.stderr}`,
    );
  }
  return result.stdout.trim();
}

function dependencyClosure(name, ordered = [], seen = new Set()) {
  if (seen.has(name)) return ordered;
  seen.add(name);
  const packageInfo = packages.get(name);
  for (const dependency of Object.keys({
    ...packageInfo.manifest.dependencies,
    ...packageInfo.manifest.peerDependencies,
  })) {
    if (packages.has(dependency)) dependencyClosure(dependency, ordered, seen);
  }
  ordered.push(name);
  return ordered;
}

async function verifyExports(packageInfo, projectDirectory) {
  const require = createRequire(join(projectDirectory, "package.json"));
  const packageName = packageInfo.manifest.name;
  for (const subpath of Object.keys(packageInfo.manifest.exports)) {
    const specifier =
      subpath === "." ? packageName : `${packageName}/${subpath.slice(2)}`;
    const resolved = require.resolve(specifier);
    if (resolved.endsWith(".js")) {
      await import(pathToFileURL(resolved).href);
    } else if (resolved.endsWith(".json")) {
      await import(pathToFileURL(resolved).href, { with: { type: "json" } });
    }
  }
}

const temporaryDirectory = mkdtempSync(join(tmpdir(), "storekit-pack-smoke-"));
const packageTarballs = new Map();

try {
  const tarballDirectory = join(temporaryDirectory, "tarballs");
  mkdirSync(tarballDirectory);

  for (const [name] of packages) {
    const result = JSON.parse(
      runNpm(
        [
          "pack",
          "--workspace",
          name,
          "--json",
          "--pack-destination",
          tarballDirectory,
        ],
        root,
      ),
    );
    packageTarballs.set(name, join(tarballDirectory, result[0].filename));
  }

  for (const [name, packageInfo] of packages) {
    const projectDirectory = join(
      temporaryDirectory,
      name.replaceAll("/", "-"),
    );
    mkdirSync(projectDirectory);

    const dependencyNames = dependencyClosure(name);
    const fileDependencies = Object.fromEntries(
      dependencyNames.map((dependency) => [
        dependency,
        `file:${packageTarballs.get(dependency)}`,
      ]),
    );
    // A project names its framework itself, as the guide tells it to: the
    // peers of the package, in the versions that the package is tested with.
    const peerDependencies = Object.fromEntries(
      Object.keys(packageInfo.manifest.peerDependencies ?? {})
        .filter((peer) => !packages.has(peer))
        .map((peer) => [peer, packageInfo.manifest.devDependencies[peer]]),
    );
    writeFileSync(
      join(projectDirectory, "package.json"),
      JSON.stringify(
        {
          name: "storekit-pack-smoke",
          private: true,
          type: "module",
          dependencies: { ...peerDependencies, ...fileDependencies },
        },
        null,
        2,
      ),
    );

    runNpm(
      ["install", "--ignore-scripts", "--no-audit", "--no-fund"],
      projectDirectory,
    );
    await verifyExports(packageInfo, projectDirectory);

    if (name === "@store-kit/objects" || name === "@store-kit/history") {
      const tree = JSON.parse(
        runNpm(["ls", "--omit=dev", "--all", "--json"], projectDirectory),
      );
      const forbidden = new Set([
        "@store-kit/core",
        "@tanstack/store",
        "@txnlab/use-wallet",
        "chalk",
      ]);
      const found = [];
      const visit = (dependencies = {}) => {
        for (const [dependency, value] of Object.entries(dependencies)) {
          if (forbidden.has(dependency)) found.push(dependency);
          visit(value.dependencies);
        }
      };
      visit(tree.dependencies);
      if (found.length > 0) {
        throw new Error(
          `${name} pulled forbidden dependencies: ${found.join(", ")}`,
        );
      }
    }

    console.log(`Packed, installed, and imported ${name}`);
  }
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}
