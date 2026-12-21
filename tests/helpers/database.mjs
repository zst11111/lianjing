import { mkdtempSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../../apps/api/src/database/postgres.mjs";
import { createCatalog } from "../../apps/api/src/modules/catalog/catalog.mjs";

// Always initialise a fresh cluster. Never read the store's .env or DATABASE_URL.
export async function testDatabase() {
  const prefix = join(realpathSync(tmpdir()), "lianjing-pg-");
  const home = mkdtempSync(prefix);
  const db = await openDatabase({ home });
  async function close() {
    await db.close();
    if (realpathSync(home).startsWith(prefix))
      rmSync(home, { recursive: true });
  }
  try {
    const catalog = await createCatalog(db.pool);
    return { home, pool: db.pool, catalog, close };
  } catch (error) {
    await close();
    throw error;
  }
}
