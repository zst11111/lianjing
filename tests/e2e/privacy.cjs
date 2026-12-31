const { chromium } = require("playwright-core");
const { createServer } = require("node:http");
const { once } = require("node:events");
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  { offlineURL } = require("../../scripts/paths.cjs");
let page, br, database;
const server = createServer();
(async () => {
  const { testDatabase } = await import("../helpers/database.mjs");
  database = await testDatabase();
  const { catalog, home } = database;
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  const endpoint = "http://127.0.0.1:" + port + "/";
  Object.assign(process.env, {
    DEEPSEEK_API_KEY: "unused",
    IMAGE_API_KEY: "unused",
    IMAGE_ENDPOINT: "https://example.invalid",
    IMAGE_MODEL: "unused",
  });
  // Bind our own port before issuing any test writes. Never reuse a running store.
  const { createHandler } = await import("../../apps/api/src/handler.mjs");
  server.on("request", createHandler({ port, catalog, root: "apps/web" }));
  const requests = [],
    folder = "apps/web/public/samples/";
  assert.deepEqual(await (await fetch(endpoint + "api/status")).json(), {
    app: "lianjing",
  });
  assert(!("settings" in (await (await fetch(endpoint + "api/state")).json())));
  for (const file of [
    ".env",
    ".env.example",
    "data/postgres.key",
    "src/main.js",
    "package.json",
  ]) {
    assert.equal((await fetch(endpoint + file)).status, 404, file);
  }
  for (const file of [
    "samples/sage-open.png",
    "samples/sage-half.png",
    "samples/sage-closed.png",
    "samples/voile-closed.png",
    "styles/style.css",
    "styles/rooms.css",
    "styles/studio.css",
    "styles/journey.css",
    "styles/mobile.css",
    "join.html",
    "join.js",
  ]) {
    assert.equal((await fetch(endpoint + file)).status, 200, file);
  }
  for (const route of ["settings", "analyze", "generate"]) {
    const res = await fetch(endpoint + "api/" + route, {
      method: "POST",
      headers: { "content-type": "application/json", "x-studio": "1" },
      body: "{}",
    });
    assert.equal(res.status, 404);
  }
  br = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  page = await br.newPage({ viewport: { width: 1150, height: 860 } });
  page.setDefaultTimeout(8500);
  const errors = [];
  page.on("requestfailed", (r) => {
    if (r.url().startsWith("file:")) errors.push(r.url().slice(0, 100));
  });
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  page.on("dialog", (d) => d.accept());
  const el = (a) => page.locator('[data-do="' + a + '"]').first();
  const click = (a) => el(a).click();
  const size = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(100);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  };
  const shot = async (name) =>
    page.screenshot({
      path: "test-results/local05-" + name + ".png",
      fullPage: true,
    });
  const clean = async () =>
    assert.doesNotMatch(
      await page.locator("body").innerText(),
      /DeepSeek|API|密钥|出图|接口|计费|额度|辅助分析|模型|费用|扣费|服务商|配置|演示模式/i,
    );
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      (!r.url().startsWith(endpoint) || r.method() === "POST")
    )
      requests.push(r.url());
  });
  await page.goto(endpoint);
  await el("new").waitFor();
  await click("roomGallery");
  await click("rs:style-modern");
  await click("rs:start-modern-0");
  await click("rs:apply");
  await el("editLayout").waitFor();
  await click("end");
  await shot("tablet");
  await size(768, 1024);
  await shot("portrait");
  await size(320, 720);
  await size(390, 844);
  await shot("phone");
  const openSamples = async () => {
    for (const step of [1, 2, 3]) {
      await click("advance");
      await page.locator('.journey[data-step="' + step + '"]').waitFor();
    }
    await click("present");
    await click("samples");
  };
  await openSamples();
  await click("compare");
  await click("right:3");
  await click("pin:3");
  await click("close");
  await click("intent:2");
  await click("set:open3");
  assert.equal(await el("fix").count(), 0);
  assert.equal(await el("set:open3").getAttribute("aria-pressed"), "true");
  await click("set:layers2");
  await click("set:sheer3");
  await click("set:layers1");
  assert(!(await el("set:sheer3").count()));
  await click("end");
  await clean();
  await openSamples();
  await click("devices");
  await clean();
  await click("close");
  await click("spaces");
  await clean();
  await click("close");
  await click("selection");
  await clean();
  await page.getByRole("button", { name: "查看样片" }).click();
  await clean();
  await click("close");
  await click("showStyle:open");
  assert(
    (await page.locator("#stage .scene").getAttribute("src")).includes(
      "sand-open",
    ),
  );
  await click("select:ref2");
  await click("review");
  await clean();
  await click("close");
  await click("new");
  await click("freshRoom");
  const up = async (k, f) => {
    await page.setInputFiles('[data-upload="' + k + '"]', folder + f);
    await page.waitForSelector('[data-drop="' + k + '"] img');
  };
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      console.log(m.text().slice(0, 180));
  });
  const advice = page.locator("#photoAdvice");
  const dimRoom = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 240;
    c.getContext("2d").fillRect(0, 0, c.width, c.height);
    return c.toDataURL().split(",")[1];
  });
  await page.setInputFiles('[data-upload="room"]', {
    name: "dim.png",
    mimeType: "image/png",
    buffer: Buffer.from(dimRoom, "base64"),
  });
  await advice.waitFor();
  assert.match(await advice.innerText(), /160 × 240[\s\S]*不足 600[\s\S]*偏暗/);
  assert(await el("applyRoom").isEnabled());
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("unset:room");
  assert(await advice.isHidden());
  await up("room", "room.png");
  assert.match(await advice.innerText(), /像素/);
  assert.doesNotMatch(await advice.innerText(), /偏暗|不足 600/);
  await click("applyRoom");
  const painted = async () => {
    await page.waitForSelector("#localView[data-done]", { timeout: 55000 });
    return page
      .locator("#localView")
      .evaluate((c) => c.toDataURL("image/jpeg").length);
  };
  await page.waitForFunction(
    () => !document.querySelector(".tryNote")?.innerText.includes("正在"),
    null,
    { timeout: 52000 },
  );
  console.log(await page.locator(".tryNote").innerText());
  for (const op of [
    "advance",
    "advance",
    "advance",
    "present",
    "showRoom:modern",
    "showRoom:home",
    "step:1",
  ])
    await click(op);
  assert(await el("local:1").isEnabled());
  const orig = await painted();
  assert.equal(await page.locator("#daylightRoom").count(), 1);
  await shot("test-try");
  await click("pinLook");
  await click("tint:5");
  await click("compareLooks");
  await click("restoreLook");
  assert.equal(await painted(), orig);
  await click("calibrate");
  await page.locator('[data-edge="se"]').press("Shift+ArrowLeft");
  await click("close");
  assert.equal(await painted(), orig);
  await click("calibrate");
  const corner = page.locator('[data-edge="se"]');
  const point = await corner.boundingBox();
  await page.mouse.move(point.x + 18, point.y + 18);
  await page.mouse.down();
  await page.mouse.move(point.x - 27, point.y - 18, { steps: 5 });
  await page.mouse.up();
  await shot("calibrate");
  await click("saveFrame");
  assert.notEqual(await painted(), orig);
  assert.equal(await el("compareLooks").count(), 0);
  await click("calibrate");
  await click("resetFrame");
  await click("saveFrame");
  assert.equal(await painted(), orig);
  await click("tint:5");
  assert.notEqual(await painted(), orig);
  await click("tint:0");
  assert.equal(await painted(), orig);
  await click("step:2");
  await click("set:rod1");
  const blackRod = await painted();
  assert.notEqual(blackRod, orig);
  await click("set:valance3");
  assert.notEqual(await painted(), blackRod);
  await click("set:valance0");
  await click("set:rod0");
  assert.equal(await painted(), orig);
  await click("local:2");
  assert.notEqual(await painted(), orig);
  assert.equal(await page.locator("#daylightRoom").count(), 0);
  await shot("test-layer");
  await click("local:0");
  assert.equal(await page.locator("#daylightRoom").count(), 0);
  assert.equal(await page.locator("#localView[data-done]").count(), 0);
  await click("local:1");
  assert.equal(await painted(), orig);
  assert.equal(await page.locator("#daylightRoom").count(), 1);
  await click("step:1");
  await click("set:open3");
  assert.notEqual(await painted(), orig);
  await click("library");
  await click("add");
  await page.setInputFiles('[data-upload="half"]', folder + "room.png");
  await page.getByText(/当前房间照片仅供本次试装/).waitFor();
  await click("close");
  await click("studio");
  assert(await painted());

  await click("quick");
  await up("half", "stone.jpg");
  await page.locator("dialog details summary").click();
  await up("detail", "navy.jpg");
  await page.fill("#pname", "店内样布");
  await click("useQuick");
  await click("set:open2");
  await click("set:side1");
  await click("step:3");
  await click("set:layers2");
  await click("set:sheer3");
  const fabric = await painted();
  await click("set:sheerKind2");
  assert.notEqual(await painted(), fabric);
  await click("set:sheerTint3");
  const blueSheer = await painted();
  await click("local:3");
  assert.notEqual(await painted(), blueSheer);
  await click("local:1");
  assert.equal(await painted(), blueSheer);
  await click("step:1");
  await click("tint:4");
  assert.notEqual(await painted(), fabric);
  await click("step:2");
  await click("set:rod2");
  await click("set:valance1");
  await painted();
  const linkedHead = await painted();
  await click("valanceTint:2");
  assert.notEqual(await painted(), linkedHead);
  await click("present");
  await click("notes");
  await page.fill("#target", "沙发旁");
  await click("applyNotes");
  await click("review");
  await clean();
  const checklist = await page.locator("dialog").innerText();
  assert(checklist.includes("试色 · 松绿"));
  assert(
    checklist.includes("罗马杆 · 胡桃木葫芦") &&
      checklist.includes("帘头 · 平幔"),
  );
  assert(checklist.includes("平幔（燕麦）"));
  assert(checklist.includes("纱帘 · 雾蓝 格纹纱"));
  for (const text of [
    "店内样布",
    "沙发旁",
    "半拉",
    "对开",
    "纱帘开合 · 全闭",
    "布料特写",
    "本机搭配示意",
  ])
    assert(checklist.includes(text), text);
  assert.equal(await page.locator(".confirmPics img").count(), 3);
  assert.deepEqual(requests, []);
  await click("close");
  await click("end");
  assert.equal(await page.locator(".steps button").count(), 4);
  assert(await el("step:3").isDisabled());
  assert(!fs.existsSync(home + "/store.json"));
  assert.deepEqual(await catalog.read(), {
    products: [],
    plans: [],
    revision: 0,
  });
  assert(
    await page.evaluate(
      () =>
        !document.querySelector('#localView, .trybar, [data-upload="room"]') &&
        !document.querySelector('img[src^="data:image/jpeg"]') &&
        !localStorage.length &&
        !sessionStorage.length,
    ),
  );
  const bad = await fetch(endpoint + "api/state", {
    method: "POST",
    headers: { "content-type": "application/json", "x-studio": "1" },
    body: JSON.stringify({
      revision: 0,
      plans: [],
      products: [
        {
          id: "test",
          name: "A",
          code: "A",
          main: "/samples/slate.jpg",
          room: "test",
        },
      ],
    }),
  });
  assert.equal(bad.status, 400);

  await click("library");
  await click("add");
  await page.fill("#pname", "紫色花帘");
  await page.fill("#code", "P-12");
  await up("opened", "stone.jpg");
  await up("half", "sand.jpg");
  await up("closed", "navy.jpg");
  await click("editPhoto:half");
  await page.locator('[data-edge="gapLeft"]').press("Shift+ArrowRight");
  await click("applyPhoto");
  assert.equal(await page.inputValue("#code"), "P-12");
  assert.equal(await page.locator(".poseUploads img").count(), 3);
  await click("storeProduct");
  await page.getByText("紫色花帘", { exact: true }).waitFor();
  const saved = await catalog.read();
  const product = saved.products[0];
  assert.equal(product.half, product.main);
  assert.equal(new Set([product.opened, product.half, product.closed]).size, 3);
  assert(Math.abs(JSON.parse(product.framing).half[4] - 0.3) < 0.001);
  const photo = endpoint + saved.products[0].main.slice(1);
  assert.equal((await fetch(photo)).status, 200);
  assert.equal(saved.plans.length, 0);
  assert.equal(saved.products.length, 1);
  assert(!JSON.stringify(saved).includes("沙发旁"));
  assert.deepEqual(requests, [endpoint + "api/state"]);
  await click("studio");
  await click("advance");
  await click("pick");
  await page.fill("#search", "P-12");
  await click("deleteProduct:" + saved.products[0].id);
  await page.locator("dialog #cards .blank").waitFor();
  assert.equal(await page.locator("dialog #cards article").count(), 0);
  assert.equal(await page.inputValue("#search"), "P-12");
  assert.deepEqual((await catalog.read()).products, []);
  assert.equal((await fetch(photo)).status, 404);
  await click("close");
  await click("quick");
  await up("half", "stone.jpg");
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  );
  assert.equal(
    await page
      .locator('dialog[open], dialog img, dialog input[type="file"]')
      .count(),
    0,
  );
  await click("advance");
  await click("quick");
  assert.equal(await page.locator("dialog .upload img").count(), 0);
  await click("close");
  assert.deepEqual(requests, [endpoint + "api/state", endpoint + "api/state"]);
  console.log("local-only UI, upload privacy, samples and catalog OK");
  await page.goto(offlineURL, { timeout: 30000 });
  await openSamples();
  await click("source");
  await click("pickSource");
  await click("setSource:ref1");
  await click("review");
  assert((await page.locator("dialog").innerText()).includes("跨款"));
  await click("close");
  await click("select:ref2");
  await click("intent:2");
  await click("set:open3");
  await click("review");
  assert(
    await page
      .locator("dialog")
      .innerText()
      .then((x) => x.includes("全闭") && !/绑带|收束|挽起/.test(x)),
  );
  await click("close");
  await click("spaces");
  await click("changeSpace:d1");
  await click("spaces");
  await click("changeSpace:old");
  assert.equal(await page.locator(".version").count(), 6);
  await click("library");
  await click("studio");
  assert(
    await page.evaluate(() =>
      [...document.images].every((im) => /^(data:|blob:)/.test(im.src)),
    ),
  );
  assert.deepEqual(errors, []);
  await click("room");
  await up("room", "d2.jpg");
  await click("applyRoom");
  await el("advance").click({ timeout: 55000 });
  await painted();
  await shot("offline-photo");
  await click("pinLook");
  await click("end");
  await page.evaluate(() => {
    const NativeWorker = window.Worker;
    window.Worker = class {
      constructor() {
        window.Worker = NativeWorker;
        throw Error("simulated offline recognition failure");
      }
    };
  });
  await click("room");
  await up("room", "d2.jpg");
  await click("applyRoom");
  await click("calibrate");
  await page.locator('[data-edge="move"]').press("ArrowLeft");
  await click("saveFrame");
  await click("advance");
  await painted();
  assert.match(await page.locator(".tryNote").innerText(), /盖住家具/);
  assert.equal(await el("compareLooks").count(), 0);
  await click("end");
  assert.equal(await page.locator("#localView, #daylightRoom").count(), 0);
  await click("room");
  await up("room", "d3.jpg");
  await click("applyRoom");
  await click("end");
  assert(
    await page.evaluate(
      () =>
        !document.querySelector('#localView, .trybar, [data-upload="room"]') &&
        !document.querySelector('img[src^="data:image/jpeg"]'),
    ),
  );
  assert.deepEqual(errors, []);
  console.log("offline OK");
})()
  .catch(async (e) => {
    console.error(e);
    if (page) {
      console.log((await page.locator("body").innerText()).slice(-550));
      await page.screenshot({ path: "test-results/local05-error.png" });
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    server.close();
    server.closeAllConnections();
    await br?.close();
    await database?.close();
  });
