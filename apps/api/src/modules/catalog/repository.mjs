import { transaction } from "../../database/transaction.mjs";
import { check } from "../../utils/check.mjs";
import { productKeys } from "@lianjing/shared/catalog";

export function catalogRepository(pool) {
  async function read() {
    // A single snapshot keeps the revision and product list consistent.
    const { rows } = await pool.query(`
      SELECT revision, id, name, code, main, detail, extra, opened, half, closed, framing
      FROM lianjing_catalog LEFT JOIN lianjing_products ON true ORDER BY position`);
    const products = rows
      .filter((row) => row.id !== null)
      .map((row) =>
        Object.fromEntries(
          productKeys
            .filter((key) => row[key] !== null)
            .map((key) => [key, row[key]]),
        ),
      );
    return { products, plans: [], revision: rows[0].revision };
  }

  async function readPhoto(path) {
    const { rows } = await pool.query(
      "SELECT content FROM lianjing_photos WHERE path = $1",
      [path],
    );
    return rows[0]?.content;
  }

  function save(
    { revision: expected, products, uploads, refs },
    legacyRevision,
  ) {
    return transaction(pool, async (client) => {
      const { rows } = await client.query(
        "SELECT revision FROM lianjing_catalog FOR UPDATE",
      );
      check(expected === rows[0].revision, "其他页面已更新数据，请刷新后重试");
      const revision = legacyRevision ?? expected + 1;
      for (const [path, bin] of uploads) {
        await client.query(
          "INSERT INTO lianjing_photos VALUES ($1,$2) ON CONFLICT DO NOTHING",
          [path, bin],
        );
      }
      const paths = [...refs];
      const found = await client.query(
        "SELECT path FROM lianjing_photos WHERE path = ANY($1::text[])",
        [paths],
      );
      check(found.rowCount === refs.size, "图片已失效，请重新上传");

      // Clients submit the complete ordered list. Commit it together with its images.
      await client.query("DELETE FROM lianjing_products");
      await client.query(
        `
        INSERT INTO lianjing_products (id,name,code,main,detail,extra,opened,half,closed,framing,position)
        SELECT item->>'id', item->>'name', item->>'code', item->>'main',
               item->>'detail', item->>'extra', item->>'opened', item->>'half',
               item->>'closed', item->>'framing', n
        FROM jsonb_array_elements($1::jsonb) WITH ORDINALITY AS source(item, n)`,
        [JSON.stringify(products)],
      );
      await client.query(
        "DELETE FROM lianjing_photos WHERE NOT (path = ANY($1::text[]))",
        [paths],
      );
      await client.query("UPDATE lianjing_catalog SET revision = $1", [
        revision,
      ]);
      return { products, plans: [], revision };
    });
  }
  return { read, readPhoto, save };
}
