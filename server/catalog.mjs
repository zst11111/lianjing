import { readFileSync, existsSync, mkdirSync, writeFileSync, renameSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

import { photo, sample, parseData, check } from './media.mjs';
import { imageKeys, productKeys } from '../shared/catalog.mjs';
const catalogKeys = new Set(['revision', 'products', 'plans']);
function validate(products) {
  const ids = new Set();
  for (const item of products) {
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
  }
  const codes = products.map((p) => p.code.trim().toLowerCase());
  check(new Set(codes).size === codes.length, '该货号已经由其他店员添加');
}
function refs(state) {
  return new Set(
    state.products.flatMap((p) => imageKeys.map((key) => p[key])).filter((url) => photo.test(url)),
  );
}
// The data directory is supplied by the caller. Tests always use an isolated store.
export function createCatalog(home) {
  const folder = join(home, 'photos'),
    db = join(home, 'store.json');
  mkdirSync(folder, { recursive: true });
  let state = existsSync(db)
    ? JSON.parse(readFileSync(db, 'utf8'))
    : { revision: 0, products: [], plans: [] };
  if (state.plans.length) throw Error('请使用独立的数据目录，避免混入旧版顾客资料');

  function resolveImage(value, files) {
    if (!value.startsWith('data:image/')) {
      check(
        sample.test(value) || (photo.test(value) && existsSync(join(home, value))),
        '图片已失效，请重新上传',
      );
      return value;
    }
    const { bin, ext } = parseData(value);
    const name = '/photos/' + createHash('sha256').update(bin).digest('hex') + '.' + ext;
    files.set(name, bin);
    return name;
  }
  function commit(body) {
    check(body && Object.keys(body).every((key) => catalogKeys.has(key)), '本版本仅允许保存商品资料');
    check(body.revision === state.revision, '其他页面已更新数据，请刷新后重试');
    check(
      Array.isArray(body.plans) && !body.plans.length && Array.isArray(body.products),
      '本版本仅允许保存商品资料',
    );
    validate(body.products);
    const files = new Map();
    const products = body.products.map((product) => {
      const row = { ...product };
      for (const key of imageKeys) if (row[key]) row[key] = resolveImage(row[key], files);
      return row;
    });
    const next = { products, plans: [], revision: state.revision + 1 };
    // Publish metadata only after writing all referenced images. Clean up after the rename.
    const old = refs(state),
      current = refs(next);
    for (const [name, bin] of files)
      if (!existsSync(join(home, name))) writeFileSync(join(home, name), bin);
    writeFileSync(db + '.tmp', JSON.stringify(next));
    renameSync(db + '.tmp', db);
    state = next;
    for (const name of old)
      if (!current.has(name)) {
        try {
          unlinkSync(join(home, name));
        } catch {}
      }
    return state;
  }

  return { read: () => structuredClone(state), commit };
}
