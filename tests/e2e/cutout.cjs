const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { setup } = require("./fixture.cjs");
let browser;
(async () => {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  const { p, click, snap } = await setup(browser);
  const png = async (kind) => {
    const bytes = await p.evaluate((kind) => {
      const c = document.createElement("canvas");
      c.width = 120;
      c.height = 420;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#9b5b39";
      if (kind === "opaque") ctx.fillRect(0, 0, 120, 420);
      if (kind === "valid") {
        ctx.fillRect(10, 10, 100, 400);
        ctx.clearRect(55, 100, 55, 185);
      }
      return c.toDataURL().split(",")[1];
    }, kind);
    return {
      name: "panel.png",
      mimeType: "image/png",
      buffer: Buffer.from(bytes, "base64"),
    };
  };
  const upload = async (key, file) => {
    await p.setInputFiles('[data-upload="' + key + '"]', file);
    await p.waitForSelector('[data-drop="' + key + '"] img');
  };
  const select = async (extra) => {
    await click("quick");
    await upload("main", "apps/web/public/samples/stone.jpg");
    await upload("extra", extra);
    await click("useQuick");
    const normal = await snap();
    await click("cutout:1");
    return normal;
  };
  for (const [file, warning] of [
    ["apps/web/public/samples/stone.jpg", "透明 PNG"],
    [await png("empty"), "没有清晰"],
    [await png("opaque"), "缺少透明背景"],
  ]) {
    const before = await select(file);
    await p.locator("#toast").filter({ hasText: warning }).waitFor();
    assert.deepEqual(await snap(), before);
  }
  const normal = await select(await png("valid"));
  await p.waitForSelector('[data-do="cutout:1"][aria-pressed=true]');
  const panel = await snap();
  assert.notEqual(panel.hash, normal.hash);
  const shape = await p.locator("#localView").evaluate((c) => {
    const g = c.getContext("2d");
    return [
      [428, 151],
      [428, 420],
      [896, 420],
      [896, 685],
      [295, 420],
      [1030, 420],
    ].map(([x, y]) => g.getImageData(x, y, 1, 1).data[3]);
  });
  assert.deepEqual(shape, [255, 0, 0, 255, 255, 255]);
  await click("tint:4");
  const green = await snap();
  assert.equal(green.alpha, panel.alpha);
  assert.notEqual(green.hash, panel.hash);
  await click("review");
  assert.match(await p.locator("dialog").innerText(), /透明帘片/);
  await click("close");
  await click("tint:0");
  await click("cutout:0");
  assert.deepEqual(await snap(), normal);
  await click("panelBox");
  await p.locator('[data-edge="nw"]').press("Shift+ArrowRight");
  await click("savePanel");
  const marked = await snap();
  assert.notEqual(marked.hash, normal.hash);
  await click("panelBox");
  await click("resetFrame");
  await click("close");
  assert.deepEqual(await snap(), marked);
  await click("review");
  assert.match(await p.locator("dialog").innerText(), /框选帘片/);
  await click("close");
  await click("cutout:1");
  assert.deepEqual(await snap(), panel);
  await click("set:valance1");
  await click("set:open1");
  await click("set:layers2");
  await snap();
  await p.setViewportSize({ width: 360, height: 780 });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("select:ref0");
  await snap();
  assert.equal(await p.locator('[data-do="cutout:1"]').count(), 0);
  console.log(
    "Transparent panels, invalid input, crop, mirror, colour and reset OK",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => browser?.close());
