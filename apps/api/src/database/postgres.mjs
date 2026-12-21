import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { once } from "node:events";
import { join } from "node:path";
import pg from "pg";

async function localPostgres(home) {
  const { initdb, pg_ctl } =
    process.platform === "win32"
      ? await import("@embedded-postgres/windows-x64")
      : { initdb: "initdb", pg_ctl: "pg_ctl" };
  const dir = join(home, "postgres");
  const key = join(home, "postgres.key");
  const user = "lianjing";
  const host = "127.0.0.1";
  const run = (bin, args) =>
    execFileSync(bin, args, {
      windowsHide: true,
      stdio: "ignore",
      timeout: 60000,
    });
  mkdirSync(home, { recursive: true });
  if (!existsSync(join(dir, "PG_VERSION"))) {
    if (!existsSync(key))
      writeFileSync(key, randomBytes(32).toString("hex") + "\n", {
        mode: 0o600,
        flag: "wx",
      });
    run(initdb, [
      "-D",
      dir,
      "-U",
      user,
      "--auth=scram-sha-256",
      "--pwfile=" + key,
      "--encoding=UTF8",
      "--locale=C",
    ]);
  }
  const password = readFileSync(key, "utf8").trim();
  const probe = createServer().listen(0, host);
  await once(probe, "listening");
  const port = probe.address().port;
  probe.close();
  await once(probe, "close");
  const control = (...args) =>
    run(pg_ctl, ["-D", dir, "-w", "-t", "30", ...args]);
  control(
    "start",
    "-l",
    join(home, "postgres.log"),
    "-o",
    "-h " + host + " -p " + port,
  );
  function stop() {
    process.off("exit", stop);
    control("stop", "-m", "fast");
  }
  process.once("exit", stop);
  return {
    options: { host, port, user, password, database: "postgres" },
    stop,
  };
}

export async function openDatabase({ home, connectionString }) {
  if (connectionString && !/^postgres(ql)?:\/\//i.test(connectionString)) {
    throw Error("DATABASE_URL 需要使用 PostgreSQL 连接串");
  }
  const local = connectionString ? null : await localPostgres(home);
  const pool = new pg.Pool({
    ...(local?.options ?? { connectionString }),
    connectionTimeoutMillis: 8000,
    max: 6,
  });
  pool.on("error", () => console.error("PostgreSQL 连接已断开"));
  async function close() {
    try {
      await pool.end();
    } finally {
      local?.stop();
    }
  }
  try {
    await pool.query("SELECT 1");
    return { pool, close };
  } catch (error) {
    await close();
    throw error;
  }
}
