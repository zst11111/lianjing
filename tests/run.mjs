import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
mkdirSync(new URL("../test-results/", import.meta.url), { recursive: true });
const suites = [
  "journey",
  "layers",
  "compare",
  "cutout",
  "presets",
  "rooms",
  "privacy",
  "stripe",
  "tint",
  "trim",
  "sheer",
];
for (const name of process.argv.length > 2 ? process.argv.slice(2) : suites) {
  if (!suites.includes(name)) throw Error("未知测试 " + name);
  console.log("Browser suite", name);
  const run = spawnSync(process.execPath, ["tests/e2e/" + name + ".cjs"], {
    cwd: root,
    stdio: "inherit",
    timeout: 180000,
  });
  if (run.error) throw run.error;
  if (run.status !== 0) process.exit(run.status || 1);
}
