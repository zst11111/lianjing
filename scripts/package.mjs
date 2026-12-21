import {
  readFileSync,
  readdirSync,
  lstatSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import { basename, join } from "node:path";
import { root, archiveRoot, outputPath } from "./paths.cjs";
import { strict as assert } from "node:assert";
import { zipSync, unzipSync } from "fflate";

const runtime = [
  "server.mjs",
  "apps/api/src",
  "apps/api/package.json",
  "database/migrations",
  "vendor/qr",
  "apps/web/public",
  "启动帘境.cmd",
  "docs/使用说明.md",
  "docs/实拍素材来源.md",
  "docs/示例素材.md",
  "docs/离线识别说明.md",
  "docs/LICENSE-TensorFlow.txt",
];
const development = [
  "apps/web/src",
  "apps/web/package.json",
  "packages/shared/package.json",
  "packages/shared/src",
  "database/seeds",
  ".github/workflows",
  ".gitattributes",
  "CONTRIBUTING.md",
  "scripts",
  "tests",
  "docs/开发指南.md",
  "package.json",
  "package-lock.json",
  "eslint.config.mjs",
  ".prettierrc.json",
  ".prettierignore",
  ".editorconfig",
  ".gitignore",
  ".env.example",
  "README.md",
  "brife.md",
];
// Source archives can be rebuilt without Git, so enforce exclusions here as well.
const localNames = new Set([
  "data",
  "postgres",
  "photos",
  "uploads",
  "private",
  "secrets",
  "backups",
  "test-results",
  "node_modules",
  ".npmrc",
]);
function collect(name, files, destination = name) {
  const file = join(root, name);
  const stat = lstatSync(file);
  assert(!stat.isSymbolicLink(), "不能收录链接 " + name);
  if (name !== ".env.example") {
    const entry = basename(file).toLowerCase();
    const local =
      localNames.has(entry) ||
      entry.startsWith(".env") ||
      entry.startsWith("store.json") ||
      /\.env(\.|$)|\.(tmp|key|pem|p12|pfx|crt|db|sqlite3?|bak|log)$/.test(
        entry,
      );
    assert(!local, "不能收录本机文件 " + name);
  }
  if (stat.isDirectory()) {
    for (const entry of readdirSync(file))
      collect(name + "/" + entry, files, destination + "/" + entry);
    return;
  }
  const level = /\.(png|jpg|jpeg)$/.test(name) ? 0 : 6;
  files[archiveRoot + "/" + destination] = [readFileSync(file), { level }];
}
function archive(label, includes) {
  const files = {};
  for (const item of includes) collect(item, files);
  if (label === "门店内测版") {
    for (const entry of ["package.json", "src"]) {
      collect(
        "packages/shared/" + entry,
        files,
        "node_modules/@lianjing/shared/" + entry,
      );
    }
  }
  const zip = zipSync(files);
  const restored = unzipSync(zip);
  assert.equal(Object.keys(restored).length, Object.keys(files).length);
  for (const [name, [data]] of Object.entries(files))
    assert(data.equals(restored[name]), name);
  const file = outputPath(label + ".zip");
  writeFileSync(file + ".tmp", zip);
  renameSync(file + ".tmp", file);
  console.log(label, Object.keys(files).length, "files verified");
}
// Only the offline Windows store needs installed production dependencies.
const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
const dependencies = Object.entries(lock.packages)
  .filter(
    ([name, info]) =>
      name.startsWith("node_modules/") && !info.dev && !info.link,
  )
  .map(([name]) => name);
archive("门店内测版", [...runtime, "apps/web/src/styles", ...dependencies]);
archive("开发源码", [...runtime, ...development]);
