import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = fileURLToPath(new URL("../", import.meta.url));
const workflowDirectory = join(root, ".github", "workflows");
const failures = [];
const yamlFiles = [
  ...readdirSync(workflowDirectory)
    .filter(
      (filename) => filename.endsWith(".yml") || filename.endsWith(".yaml"),
    )
    .map((filename) => join(workflowDirectory, filename)),
  join(root, ".github", "dependabot.yml"),
];

for (const path of yamlFiles) {
  const filename = relative(root, path);
  const source = readFileSync(path, "utf8");

  try {
    parse(source);
  } catch (error) {
    failures.push(`${filename}: invalid YAML: ${error.message}`);
    continue;
  }

  for (const match of source.matchAll(/^\s+uses:\s*([^\s#]+)/gm)) {
    const target = match[1];
    if (target.startsWith("./") || target.startsWith("docker://")) continue;
    const revision = target.slice(target.lastIndexOf("@") + 1);
    if (!/^[a-f0-9]{40}$/i.test(revision)) {
      failures.push(
        `${filename}: action is not pinned to a full SHA: ${target}`,
      );
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    "GitHub YAML is valid and external workflow actions use full commit SHAs.",
  );
}
