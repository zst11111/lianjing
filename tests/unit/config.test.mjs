import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";
import test from "node:test";
import { loadConfig } from "../../apps/api/src/config/env.mjs";

function fixture(t) {
  for (const key of ["LIANJING_PORT", "LIANJING_DATA", "IMAGE_API_KEY"]) {
    const previous = process.env[key];
    delete process.env[key];
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
  }
  mkdirSync("test-results", { recursive: true });
  return mkdtempSync(resolve("test-results/config-"));
}

test("没有 .env 时门店可按默认配置直接运行", (t) => {
  const base = fixture(t);
  assert.deepEqual(loadConfig(base), {
    port: 4289,
    home: join(base, "data"),
    root: join(base, "apps/web"),
  });
});

test("相对路径以项目为准，已有环境变量优先，密钥不转交请求处理器", (t) => {
  const base = fixture(t);
  writeFileSync(
    join(base, ".env"),
    'LIANJING_PORT=4321\nLIANJING_DATA="./store data"\nIMAGE_API_KEY=fixture\n',
  );
  process.env.LIANJING_PORT = "5432";
  assert.deepEqual(loadConfig(base), {
    port: 5432,
    home: join(base, "store data"),
    root: join(base, "apps/web"),
  });
  assert.equal(process.env.IMAGE_API_KEY, "fixture");
  process.env.LIANJING_PORT = "65536";
  assert.throws(() => loadConfig(base), /LIANJING_PORT/);
});

test("仓库配置模板中的数据库连接串和 AI 选项保持空白", () => {
  const values = parseEnv(
    readFileSync(new URL("../../.env.example", import.meta.url), "utf8"),
  );
  for (const key of [
    "DATABASE_URL",
    "DEEPSEEK_API_KEY",
    "IMAGE_API_KEY",
    "IMAGE_ENDPOINT",
    "IMAGE_MODEL",
  ]) {
    assert(values[key] === "", key + " 需要保留为空");
  }
});
