const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { offlineURL } = require("../../scripts/paths.cjs");

let browser;
(async () => {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  const page = await browser.newPage({
    viewport: { width: 1366, height: 940 },
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) errors.push("Unexpected external request");
  });
  const click = (op) =>
    page
      .locator('[data-do="' + op + '"]')
      .first()
      .click();
  const frame = async () => {
    await page.waitForSelector("#localView[data-done]");
    return page.locator("#localView").evaluate((canvas) => {
      const { width: w, height: h } = canvas;
      const g = canvas.getContext("2d");
      const { data } = g.getImageData(0, 0, w, h);
      const offset = (x, y) => 4 * (Math.floor(y * h) * w + Math.floor(x * w));
      const rgb = (x, y) =>
        Array.from(data.slice(offset(x, y), offset(x, y) + 4));
      const painted = [];
      for (let x = 0; x < w; x++)
        if (data[4 * (Math.floor(0.42 * h) * w + x) + 3] > 230) painted.push(x);
      const column = painted[10];
      let top = 0;
      if (column != null)
        while (top < h && data[4 * (top * w + column) + 3] < 235) top++;
      return {
        top,
        width: painted.length,
        center: rgb(0.5, 0.42),
        cloth: rgb(0.25, 0.42),
        sofa: rgb(0.29, 0.72),
      };
    });
  };
  const shot = (name) =>
    page
      .locator("#stage")
      .screenshot({ path: "test-results/voile-" + name + ".png" });
  await page.goto(offlineURL);
  await click("advance");
  assert.equal(
    await page.locator('[data-do="select:sage"]').getAttribute("aria-pressed"),
    "true",
  );
  const half = await frame();
  await shot("half");
  await click("set:open3");
  const closed = await frame();
  await shot("closed");
  await click("set:open1");
  const opened = await frame();
  await shot("open");
  assert(opened.width < half.width && half.width < closed.width);
  assert(
    opened.width > 0 &&
      half.center[3] === 0 &&
      opened.center[3] === 0 &&
      closed.center[3] > 245,
  );
  assert(
    Math.abs(opened.top - half.top) < 4 && Math.abs(half.top - closed.top) < 4,
  );
  assert.equal(closed.sofa[3], 0);
  await click("advance");
  await click("advance");
  await click("set:layers2");
  const full = await frame();
  await shot("double");
  await page.setViewportSize({ width: 744, height: 658 });
  await page.evaluate(() => window.scrollTo(0, 0));
  const rect = await page.locator("#stage").boundingBox();
  assert(Math.abs(rect.width / rect.height - 1.5) < 0.02);
  await page.screenshot({ path: "test-results/layered-nav.png" });
  await page.evaluate(() => window.scrollTo(0, 130));
  const bar = await page.locator(".steps").boundingBox();
  const viewer = await page.locator(".viewer").boundingBox();
  assert(bar.y >= viewer.y + viewer.height - 1);
  await page.setViewportSize({ width: 1366, height: 940 });
  assert(full.center[3] > 100 && full.center[3] < 235);
  // Canvas interpolation along the weave can round a channel by one level.
  const sameCloth = (a, b) =>
    assert(
      a.every((v, i) => Math.abs(v - b[i]) <= 1),
      JSON.stringify([a, b]),
    );
  sameCloth(full.cloth, opened.cloth);
  await click("local:3");
  const only = await frame();
  assert.deepEqual(full.center, only.center);
  assert.notDeepEqual(full.cloth, only.cloth);
  await click("local:1");
  await click("set:sheerTint3");
  const blue = await frame();
  assert.notDeepEqual(blue.center, full.center);
  sameCloth(blue.cloth, full.cloth);
  await click("set:sheerTint0");
  await click("present");
  assert.deepEqual(await frame(), full);
  await page.screenshot({ path: "test-results/layered-show.png" });
  await click("showRoom:modern");
  await frame();
  await click("showRoom:cream");
  assert.deepEqual(await frame(), full);
  await click("step:3");
  await click("set:layers1");
  assert.deepEqual(await frame(), opened);
  assert.deepEqual(errors, []);
  console.log(
    "Full poses, alignment, foreground, sheer, tint and offline reuse OK",
  );
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => browser?.close());
