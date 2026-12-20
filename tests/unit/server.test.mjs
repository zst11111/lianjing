import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createCatalog } from '../../server/catalog.mjs';
import { parseData } from '../../server/media.mjs';
import { photoLimitBytes } from '../../shared/catalog.mjs';
import { createSharing } from '../../lan.mjs';

function store() {
  mkdirSync('test-results', { recursive: true });
  const home = mkdtempSync('test-results/unit-');
  return { home, ...createCatalog(home) };
}
const fabric = { id: 'fixture', name: '测试面料', code: 'TEST', main: '/samples/b183.jpg' };
const payload = (...products) => ({ products, plans: [], revision: 0 });
test('拒绝保存接待记录及商品中的顾客字段', () => {
  const db = store();
  assert.throws(() => db.commit({ ...payload(), plans: [{}] }), /仅允许保存商品/);
  for (const key of ['room', 'layers', 'note', 'layout']) {
    assert.throws(() => db.commit(payload({ ...fabric, [key]: 'private' })), /门店商品字段/);
    assert.throws(() => db.commit({ ...payload(fabric), [key]: 'private' }), /仅允许保存商品/);
  }
  assert.deepEqual(db.read(), payload());
  assert.deepEqual(readdirSync(db.home), ['photos']);
});
test('重复货号及旧版本提交均不会覆盖门店记录', () => {
  const db = store();
  assert.throws(() => db.commit(payload(fabric, { ...fabric, id: 'two', code: ' test ' })), /货号/);
  assert.throws(() => db.commit(payload(fabric, { ...fabric, code: 'SECOND' })), /编号重复/);
  db.commit(payload(fabric));
  assert.throws(() => db.commit(payload()), /更新/);
  assert.deepEqual(createCatalog(db.home).read(), { ...payload(fabric), revision: 1 });
});
test('门店端将图片上限按解码前的文件字节数计算，拒绝错误的 WebP 标头', () => {
  const jpeg = Buffer.alloc(photoLimitBytes + 1);
  jpeg.set([0xff, 0xd8, 0xff]);
  const prefix = 'data:image/jpeg;base64,';
  assert.equal(
    parseData(prefix + jpeg.subarray(0, photoLimitBytes).toString('base64')).bin.length,
    photoLimitBytes,
  );
  assert.throws(() => parseData(prefix + jpeg.toString('base64')), /15 MB/);
  assert.throws(
    () => parseData('data:image/webp;base64,' + Buffer.from('invalid!WEBP').toString('base64')),
    /有效/,
  );
});
test('重复引用同一张商品图只保留一份，删除最后一个引用后再释放', () => {
  const db = store();
  const main = 'data:image/jpeg;base64,' + readFileSync('public/samples/a114.jpg', 'base64');
  const { products } = db.commit(
    payload({ ...fabric, main }, { ...fabric, id: 'two', code: '2', main }),
  );
  const files = () => readdirSync(join(db.home, 'photos'));
  assert.equal(files().length, 1);
  db.commit({ revision: 1, plans: [], products: products.slice(1) });
  assert.equal(files().length, 1);
  db.commit({ revision: 2, plans: [], products: [] });
  assert.equal(files().length, 0);
});
test('配对码只可使用一次，断开后不保留设备会话', async (t) => {
  const address = '127.0.0.1';
  const sharing = createSharing(
    0,
    () => {},
    () => [{ address, name: 'test' }],
  );
  t.after(() => sharing.action({ command: 'stop' }));
  const { invite } = await sharing.action({ command: 'invite', address });
  let cookie;
  const response = {
    setHeader: (_, value) => {
      cookie = value.split(';')[0];
    },
  };
  sharing.join(invite.pin, response);
  assert.throws(() => sharing.join(invite.pin, response), /已失效/);
  const req = { headers: { cookie } };
  assert(sharing.authorize(req));
  await sharing.action({ command: 'stop' });
  assert(!sharing.authorize(req));
});
