import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { photo, sample, parseData, check } from './media.mjs';
import { imageKeys, productKeys } from '../shared/catalog.mjs';

const catalogKeys = new Set(['revision', 'products', 'plans']);
function validate(body) {
  check(
    body &&
      Object.keys(body).every((key) => catalogKeys.has(key)) &&
      Array.isArray(body.plans) &&
      !body.plans.length &&
      Array.isArray(body.products),
    '本版本仅允许保存商品资料',
  );
  const ids = new Set(),
    codes = new Set();
  for (const item of body.products) {
    check(
      item &&
        Object.entries(item).every(
          ([key, value]) => productKeys.includes(key) && typeof value === 'string',
        ),
      '只能保存门店商品字段',
    );
    check(item.id && item.name?.trim() && item.code?.trim() && item.main, '请填写完整商品信息');
    check(/^[a-zA-Z0-9-]{1,64}$/.test(item.id), '记录编号无效');
    check(!ids.has(item.id), '商品记录编号重复');
    ids.add(item.id);
    check(item.name.length <= 24 && item.code.length <= 30, '请检查商品名称和货号');
    const code = item.code.trim().toLowerCase();
    check(!codes.has(code), '该货号已经由其他店员添加');
    codes.add(code);
  }
}

async function transaction(pool, write) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await write(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function createCatalog(pool) {
  await transaction(pool, async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('lianjing_schema'))");
    await client.query(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  });

  async function read() {
    // A single snapshot keeps the revision and product list consistent.
    const { rows } = await pool.query(`
      SELECT revision, id, name, code, main, detail, extra
      FROM lianjing_catalog LEFT JOIN lianjing_products ON true ORDER BY position`);
    const products = rows
      .filter((row) => row.id !== null)
      .map((row) =>
        Object.fromEntries(productKeys.filter((key) => row[key] !== null).map((key) => [key, row[key]])),
      );
    return { products, plans: [], revision: rows[0].revision };
  }

  async function readPhoto(path) {
    const { rows } = await pool.query('SELECT content FROM lianjing_photos WHERE path = $1', [path]);
    return rows[0]?.content;
  }

  async function commit(body, { legacyRevision } = {}) {
    validate(body);
    const uploads = new Map(),
      refs = new Set();
    const products = body.products.map((product) => {
      const row = { ...product };
      for (const key of imageKeys) {
        const value = row[key];
        if (!value || sample.test(value)) continue;
        if (value.startsWith('data:image/')) {
          const { bin, ext } = parseData(value);
          row[key] = '/photos/' + createHash('sha256').update(bin).digest('hex') + '.' + ext;
          uploads.set(row[key], bin);
        }
        check(photo.test(row[key]), '图片已失效，请重新上传');
        refs.add(row[key]);
      }
      return row;
    });

    return transaction(pool, async (client) => {
      const { rows } = await client.query('SELECT revision FROM lianjing_catalog FOR UPDATE');
      check(body.revision === rows[0].revision, '其他页面已更新数据，请刷新后重试');
      const revision = legacyRevision ?? body.revision + 1;
      for (const [path, bin] of uploads) {
        await client.query('INSERT INTO lianjing_photos VALUES ($1,$2) ON CONFLICT DO NOTHING', [
          path,
          bin,
        ]);
      }
      const paths = [...refs];
      const found = await client.query('SELECT path FROM lianjing_photos WHERE path = ANY($1::text[])', [
        paths,
      ]);
      check(found.rowCount === refs.size, '图片已失效，请重新上传');

      // Clients submit the complete ordered list. Commit it together with its images.
      await client.query('DELETE FROM lianjing_products');
      await client.query(
        `
        INSERT INTO lianjing_products (id,name,code,main,detail,extra,position)
        SELECT item->>'id', item->>'name', item->>'code', item->>'main',
               item->>'detail', item->>'extra', n
        FROM jsonb_array_elements($1::jsonb) WITH ORDINALITY AS source(item, n)`,
        [JSON.stringify(products)],
      );
      await client.query('DELETE FROM lianjing_photos WHERE NOT (path = ANY($1::text[]))', [paths]);
      await client.query('UPDATE lianjing_catalog SET revision = $1', [revision]);
      return { products, plans: [], revision };
    });
  }
  return { read, readPhoto, commit };
}
