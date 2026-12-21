import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { transaction } from "./transaction.mjs";

const directory = new URL("../../../../database/migrations/", import.meta.url);

export async function migrate(pool) {
  const files = readdirSync(directory)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  if (!files.length) throw Error("找不到数据库迁移文件");
  const migrations = files.map((name, index) => {
    if (
      !/^\d{3}_[a-z0-9_]+\.sql$/.test(name) ||
      Number(name.slice(0, 3)) !== index + 1
    )
      throw Error("数据库迁移编号必须从 001 连续递增");
    const sql = readFileSync(new URL(name, directory), "utf8").replaceAll(
      "\r\n",
      "\n",
    );
    return {
      name,
      sql,
      checksum: createHash("sha256").update(sql).digest("hex"),
    };
  });
  return transaction(pool, async (client) => {
    // Use the same lock as v0.5 so concurrent starts cannot apply a migration twice.
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtext('lianjing_schema'))",
    );
    await client.query(`CREATE TABLE IF NOT EXISTS lianjing_migrations (
      name text PRIMARY KEY,
      checksum text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const { rows } = await client.query(
      "SELECT name, checksum FROM lianjing_migrations ORDER BY name",
    );
    for (const [index, applied] of rows.entries()) {
      const migration = migrations[index];
      if (
        migration?.name !== applied.name ||
        migration.checksum !== applied.checksum
      )
        throw Error("数据库迁移历史不一致，请检查版本和迁移文件");
    }
    for (const { name, sql, checksum } of migrations.slice(rows.length)) {
      await client.query(sql);
      await client.query(
        "INSERT INTO lianjing_migrations(name,checksum) VALUES ($1,$2)",
        [name, checksum],
      );
    }
  });
}
