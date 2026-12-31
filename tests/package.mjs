import {
  readFileSync,
  writeFileSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  realpathSync,
} from "node:fs";
import { join, dirname, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { unzipSync } from "fflate";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import paths from "../scripts/paths.cjs";
const prefix = join(realpathSync(tmpdir()), "lianjing-release-");
const test = mkdtempSync(prefix);
try {
  for (const name of ["开发源码", "门店内测版"]) {
    const dev = name === "开发源码";
    const files = unzipSync(readFileSync(paths.outputPath(name + ".zip")));
    const list = Object.keys(files).map((f) =>
      f.slice(paths.archiveRoot.length + 1),
    );
    assert.equal(
      list.includes("brife.md"),
      dev,
      "单店需求文档仅随开发源码分发",
    );
    assert.deepEqual(
      list.filter((f) => f.includes(".env")),
      dev ? [".env.example"] : [],
    );
    assert(
      !list.some((f) =>
        /^(data|test-results)\/|\.key$|store\.json$|node_modules\/(eslint|prettier|playwright-core)\//.test(
          f,
        ),
      ),
    );
    if (dev) {
      assert(!list.some((f) => f.startsWith("node_modules/")));
      continue;
    }
    for (const file of [
      "apps/web/public/index.html",
      "apps/web/public/app.js",
      "apps/web/src/styles/style.css",
      "apps/web/src/styles/mobile.css",
      "apps/web/src/styles/rooms.css",
      "apps/web/src/styles/studio.css",
      "apps/web/src/styles/journey.css",
      "node_modules/@lianjing/shared/package.json",
      "database/migrations/001_catalog.sql",
      "启动帘境.cmd",
    ])
      assert(list.includes(file), file);
    for (const [path, content] of Object.entries(files)) {
      assert(path.startsWith(paths.archiveRoot + "/"));
      const target = resolve(test, path);
      assert(target.startsWith(test + sep));
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
    }
  }
  const cwd = join(test, paths.archiveRoot);
  const home = join(cwd, "data");
  mkdirSync(home);
  writeFileSync(
    join(home, "store.json"),
    JSON.stringify({
      products: [
        JSON.parse(
          readFileSync(
            new URL("../database/seeds/test-catalog.json", import.meta.url),
            "utf8",
          ),
        ),
      ],
      plans: [],
      revision: 4,
    }),
  );
  for (const flag of ["--import", "--check-db"]) {
    const result = execFileSync(process.execPath, ["server.mjs", flag], {
      cwd,
      encoding: "utf8",
      env: { ...process.env, LIANJING_DATA: home, DATABASE_URL: "" },
    });
    console.log(result);
    assert.match(result, /商品数 1/);
  }
} finally {
  if (realpathSync(test).startsWith(prefix)) rmSync(test, { recursive: true });
}
