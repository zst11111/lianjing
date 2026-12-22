import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { createCatalog } from "../../apps/api/src/modules/catalog/catalog.mjs";
import { openDatabase } from "../../apps/api/src/database/postgres.mjs";
import { importLegacy } from "../../apps/api/src/modules/catalog/legacy.mjs";
import { testDatabase } from "../helpers/database.mjs";
import { createSharing } from "../../apps/api/src/modules/sharing/lan.mjs";

let database, db;
before(async () => {
  database = await testDatabase();
  db = database.catalog;
});
after(async () => database?.close());
beforeEach(async () => {
  await database.pool.query(
    "TRUNCATE lianjing_photos, lianjing_products; UPDATE lianjing_catalog SET revision = 0",
  );
});
const fabric = JSON.parse(
  readFileSync(
    new URL("../../database/seeds/test-catalog.json", import.meta.url),
    "utf8",
  ),
);
const payload = (...products) => ({ products, plans: [], revision: 0 });
test("升级已有商品库时保留记录和版本，并发启动只执行一次迁移", async () => {
  const saved = await db.commit(payload(fabric));
  // Simulate the original schema, which had no migration history.
  await database.pool.query("DROP TABLE lianjing_migrations");
  const [a, b] = await Promise.all([
    createCatalog(database.pool),
    createCatalog(database.pool),
  ]);
  assert.deepEqual(await a.read(), saved);
  assert.deepEqual(await b.read(), saved);
  const history = await database.pool.query(
    "SELECT name FROM lianjing_migrations WHERE name = '001_catalog.sql'",
  );
  assert.equal(history.rowCount, 1);
});

test("拒绝保存接待记录及商品中的顾客字段", async () => {
  await assert.rejects(
    db.commit({ ...payload(), plans: [{}] }),
    /仅允许保存商品/,
  );
  for (const key of ["room", "layers", "note", "layout"]) {
    await assert.rejects(
      db.commit(payload({ ...fabric, [key]: "private" })),
      /门店商品字段/,
    );
    await assert.rejects(
      db.commit({ ...payload(fabric), [key]: "private" }),
      /仅允许保存商品/,
    );
  }
  assert.deepEqual(await db.read(), payload());
});
test("重复货号及旧版本提交均不会覆盖门店记录", async () => {
  await assert.rejects(
    db.commit(payload(fabric, { ...fabric, id: "two", code: " test " })),
    /货号/,
  );
  await assert.rejects(
    db.commit(payload(fabric, { ...fabric, code: "SECOND" })),
    /编号重复/,
  );
  await db.commit(payload(fabric));
  await assert.rejects(db.commit(payload()), /更新/);
  assert.deepEqual(await (await createCatalog(database.pool)).read(), {
    ...payload(fabric),
    revision: 1,
  });
});
test("独立连接串与本机连接池看到相同的商品和版本", async () => {
  const { rows } = await database.pool.query(
    "SELECT inet_server_port() AS port",
  );
  const password = readFileSync(
    join(database.home, "postgres.key"),
    "utf8",
  ).trim();
  const connectionString =
    "postgresql://lianjing:" +
    password +
    "@127.0.0.1:" +
    rows[0].port +
    "/postgres";
  const external = await openDatabase({ connectionString });
  try {
    const second = await createCatalog(external.pool);
    await second.commit(payload(fabric));
    assert.deepEqual(await db.read(), { ...payload(fabric), revision: 1 });
  } finally {
    await external.close();
  }
});
test("两台设备并发更新时只有一份提交生效", async () => {
  const results = await Promise.allSettled(
    ["A", "B"].map((code) => db.commit(payload({ ...fabric, code }))),
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.match(
    results.find((r) => r.status === "rejected").reason.message,
    /更新/,
  );
  assert.deepEqual(
    await db.read(),
    results.find((r) => r.status === "fulfilled").value,
  );
});
const jpeg = readFileSync("apps/web/public/samples/cream.jpg");
const main = "data:image/jpeg;base64," + jpeg.toString("base64");
test("商品图去重，最后一个引用移除后释放", async () => {
  const { products } = await db.commit(
    payload(
      { ...fabric, main },
      { ...fabric, id: "two", code: "2", main, detail: "" },
    ),
  );
  assert.deepEqual((await db.read()).products, products);
  const path = products[0].main;
  assert.equal(path, products[1].main);
  assert.deepEqual(await db.readPhoto(path), jpeg);
  await db.commit({ revision: 1, plans: [], products: products.slice(1) });
  assert.deepEqual(await db.readPhoto(path), jpeg);
  await db.commit({ revision: 2, plans: [], products: [] });
  assert.equal(await db.readPhoto(path), undefined);
});
test("引用缺失图片时整笔事务回滚，不留新增图片", async () => {
  await assert.rejects(
    db.commit(
      payload({
        ...fabric,
        main,
        detail: "/photos/" + "a".repeat(64) + ".png",
      }),
    ),
    /已失效/,
  );
  assert.equal(
    (await database.pool.query("SELECT path FROM lianjing_photos")).rowCount,
    0,
  );
  assert.deepEqual(await db.read(), payload());
});
test("旧库保持版本、图片和顺序，拒绝接待数据和重复导入", async () => {
  const folder = join(database.home, "photos");
  mkdirSync(folder);
  const name = createHash("sha256").update(jpeg).digest("hex") + ".jpeg";
  writeFileSync(join(folder, name), jpeg);
  const old = {
    ...payload(
      { ...fabric, main: "/photos/" + name },
      { ...fabric, id: "2", code: "2" },
    ),
    revision: 7,
  };
  const file = join(database.home, "store.json");
  writeFileSync(file, JSON.stringify({ ...old, plans: [{}] }));
  await assert.rejects(importLegacy(database.home, db), /接待/);
  writeFileSync(file, JSON.stringify(old));
  await importLegacy(database.home, db);
  assert.deepEqual(await db.read(), old);
  assert.deepEqual(await db.readPhoto(old.products[0].main), jpeg);
  await assert.rejects(importLegacy(database.home, db), /禁止覆盖/);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), old);
  assert.deepEqual(readFileSync(join(folder, name)), jpeg);
});
test("配对码只可使用一次，断开后不保留设备会话", async (t) => {
  const address = "127.0.0.1";
  const sharing = createSharing(
    0,
    () => {},
    () => [{ address, name: "test" }],
  );
  t.after(() => sharing.action({ command: "stop" }));
  const { invite } = await sharing.action({ command: "invite", address });
  let cookie;
  const response = {
    setHeader: (_, value) => {
      cookie = value.split(";")[0];
    },
  };
  sharing.join(invite.pin, response);
  assert.throws(() => sharing.join(invite.pin, response), /已失效/);
  const req = { headers: { cookie } };
  assert(sharing.authorize(req));
  await sharing.action({ command: "stop" });
  assert(!sharing.authorize(req));
});

test("三种开合独立读写，校准与整幅图绑定，删图不影响其他开合", async () => {
  const opened =
    "data:image/jpeg;base64," +
    readFileSync("apps/web/public/samples/stone.jpg").toString("base64");
  const closed =
    "data:image/jpeg;base64," +
    readFileSync("apps/web/public/samples/navy.jpg").toString("base64");
  const framing = JSON.stringify({ half: [0, 0, 1, 1, 0.26, 0.68] });
  const item = { ...fabric, main, opened, half: main, closed, framing };
  await assert.rejects(
    db.commit(
      payload({
        ...item,
        framing: JSON.stringify({ closed: [0, 0, 1, 1, 0.2, 0.8] }),
      }),
    ),
    /校准/,
  );
  const saved = await db.commit(payload(item));
  assert.deepEqual(await (await createCatalog(database.pool)).read(), saved);
  const p = saved.products[0];
  assert.equal(p.main, p.half);
  assert.equal(new Set([p.opened, p.half, p.closed]).size, 3);
  await db.commit({ ...saved, products: [{ ...p, opened: "" }] });
  assert.equal(await db.readPhoto(p.opened), undefined);
  assert.deepEqual(await db.readPhoto(p.half), jpeg);
  assert(await db.readPhoto(p.closed));
});
