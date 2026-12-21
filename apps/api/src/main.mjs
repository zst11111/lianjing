import http from "node:http";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { once } from "node:events";
import { loadConfig } from "./config/env.mjs";
import { createHandler } from "./handler.mjs";
import { openDatabase } from "./database/postgres.mjs";
import { createCatalog } from "./modules/catalog/catalog.mjs";
import { importLegacy } from "./modules/catalog/legacy.mjs";

const { home, root, port } = loadConfig();
const url = "http://127.0.0.1:" + port + "/";
const importing = process.argv.includes("--import");
const checking =
  process.argv.includes("--check-db") || process.argv.includes("--migrate");

function open() {
  if (process.argv.includes("--open"))
    execFile("rundll32.exe", ["url.dll,FileProtocolHandler", url]);
}

async function start() {
  if (!importing && !checking) {
    try {
      const response = await fetch(url + "api/status", {
        signal: AbortSignal.timeout(1000),
      });
      if ((await response.json()).app === "lianjing") return open();
    } catch {
      /* No existing studio is listening on this port. */
    }
  }
  const connectionString = process.env.DATABASE_URL?.trim();
  const db = await openDatabase({ home, connectionString });
  let running = false;
  try {
    const catalog = await createCatalog(db.pool);
    const initial = await catalog.read();
    if (
      importing ||
      (!checking &&
        !connectionString &&
        initial.revision === 0 &&
        existsSync(join(home, "store.json")))
    ) {
      const saved = await importLegacy(home, catalog);
      console.log("已导入", saved.products.length, "件商品，原文件保持不变。");
    }
    if (importing || checking) {
      const { rows } = await db.pool.query("SHOW server_version");
      console.log(
        "PostgreSQL",
        rows[0].server_version,
        "商品数",
        (await catalog.read()).products.length,
      );
      return;
    }
    const server = http.createServer(createHandler({ port, root, catalog }));
    server.listen(port, "127.0.0.1");
    await once(server, "listening");
    running = true;
    const stop = async () => {
      server.close();
      server.closeAllConnections();
      await db.close();
      process.exit(0);
    };
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
      process.once(signal, stop);
    console.log(
      "帘境   " + url + "   PostgreSQL 已连接，请保留此窗口，按 Ctrl+C 停止。",
    );
    open();
  } finally {
    if (!running) await db.close();
  }
}

start().catch((error) => {
  const message =
    error.code === "EADDRINUSE"
      ? "门店端口被占用"
      : error.code === "ENOENT"
        ? "找不到数据库工具、原始数据文件或本机密钥"
        : /^[\u4e00-\u9fa5]/.test(error.message)
          ? error.message
          : "请检查 PostgreSQL 连接、运行依赖、数据目录和 postgres.log";
  console.error("启动或导入失败，" + message);
  process.exitCode = 1;
});
