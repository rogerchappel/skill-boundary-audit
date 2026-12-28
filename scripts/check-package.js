import { access, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const pkg = JSON.parse(await readFile("package.json", "utf8"));
const required = ["name", "version", "description", "bin", "exports", "license"];
for (const field of required) {
  if (!pkg[field]) throw new Error(`package.json missing ${field}`);
}

for (const path of ["README.md", "SKILL.md", "docs/PRD.md", "docs/TASKS.md", "docs/ORCHESTRATION.md"]) {
  await access(path);
}

if (process.argv.includes("--packed")) {
  const pack = spawnSync("npm", ["pack", "--dry-run", "--json"], { encoding: "utf8" });
  if (pack.status !== 0) throw new Error(`npm pack failed: ${pack.stderr || pack.stdout}`);
  const [result] = JSON.parse(pack.stdout);
  const packed = new Set(result.files.map(({ path }) => path));
  const targets = [
    ...Object.values(pkg.bin),
    ...Object.values(pkg.exports).filter((value) => typeof value === "string")
  ].map((path) => path.startsWith("./") ? path.slice(2) : path);
  for (const target of targets) {
    if (!packed.has(target)) throw new Error(`npm package is missing declared target: ${target}`);
  }
}

console.log(process.argv.includes("--packed")
  ? "package metadata and docs ok; declared package targets are packed"
  : "package metadata and docs ok");
