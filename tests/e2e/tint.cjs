const { chromium } = require("playwright-core");
const assert = require("node:assert/strict"),
  { setup } = require("./fixture.cjs");
let br;
(async () => {
  br = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  const { p, click, snap } = await setup(br);
  const orig = await snap(),
    hashes = new Set([orig.hash]);
  const room = async () =>
    p.locator("#daylightRoom").evaluate((canvas) => {
      const source = document.querySelector("#stage img.scene");
      const copy = document.createElement("canvas");
      copy.width = canvas.width;
      copy.height = canvas.height;
      const ctx = copy.getContext("2d");
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      const sample = (g) => Array.from(g.getImageData(1150, 220, 8, 8).data);
      return { before: sample(ctx), after: sample(canvas.getContext("2d")) };
    });
  const initialRoom = await room();
  assert.notDeepEqual(initialRoom.after, initialRoom.before);
  for (const i of [1, 2, 3, 4, 5]) {
    await click("tint:" + i);
    const x = await snap();
    console.log(i, x.cloth);
    assert.equal(x.alpha, orig.alpha);
    assert.deepEqual(x.pole, orig.pole);
    assert.deepEqual(x.center, orig.center);
    hashes.add(x.hash);
  }
  assert.equal(hashes.size, 6);
  assert.deepEqual(await room(), initialRoom);
  await p.screenshot({ path: "test-results/tint-page.png", fullPage: true });
  await p.locator("#stage").screenshot({ path: "test-results/tint-stage.png" });
  await click("review");
  assert(
    (await p.locator(".audit,dialog[open]").first().innerText()).includes(
      "雾蓝",
    ),
  );
  await click("close");
  await click("tint:0");
  assert.deepEqual(await snap(), orig);
  await click("set:layers2");
  await click("set:sheer3");
  const sheer = await snap();
  await click("tint:4");
  const green = await snap();
  assert.deepEqual(sheer.center, green.center);
  assert.notEqual(sheer.hash, green.hash);
  await click("set:open1");
  await snap();
  assert.equal(
    await p.locator('[data-do="tint:4"]').getAttribute("aria-pressed"),
    "true",
  );
  await click("select:ref1");
  await snap();
  assert.equal(
    await p.locator('[data-do="tint:0"]').getAttribute("aria-pressed"),
    "true",
  );
  await click("select:ref2");
  await snap();
  assert.deepEqual(await room(), initialRoom);
  await p.setViewportSize({ width: 320, height: 700 });
  await click("tint:2");
  await snap();
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log(
    "Color previews, geometry, rod, sheer, reset, review and mobile OK",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await br?.close();
  });
