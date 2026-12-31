const { chromium } = require("playwright-core");
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  { offlineURL } = require("../../scripts/paths.cjs");
let page, br;
(async () => {
  br = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  page = await br.newPage({ viewport: { width: 1150, height: 860 } });
  page.setDefaultTimeout(8500);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  page.on("dialog", (d) => d.accept());
  const el = (a) => page.locator('[data-do="' + a + '"]').first();
  const click = (a) => el(a).click();

  await page.goto(offlineURL, { timeout: 40000 });
  await el("roomGallery").waitFor();
  const shot4 = async (n) =>
    page.screenshot({ path: "test-results/roomv5-" + n + ".png" });
  await click("roomGallery");
  await el("rs:style-nordic").waitFor();
  await shot4("gallery");
  for (const theme of [
    "cream",
    "modern",
    "loft",
    "nordic",
    "orient",
    "french",
  ]) {
    await click("rs:style-" + theme);
    assert.equal(await page.locator(".roomGrid button").count(), 3);
    if (theme === "cream") await shot4("layouts");
    await click("rs:gallery");
  }
  await click("rs:style-cream");
  await click("rs:start-cream-2");
  const layoutShot = () =>
    page.locator("#roomCanvas").evaluate((c) => c.toDataURL().length);
  const init = await layoutShot();
  await click("rs:swap-leather");
  const swapped = await layoutShot();
  assert.notEqual(init, swapped);
  await click("rs:tab-theme");
  await click("rs:paper-mist");
  const paper = await layoutShot();
  assert.notEqual(swapped, paper);
  await click("rs:undo");
  assert.equal(await layoutShot(), swapped);
  await click("rs:redo");
  assert.equal(await layoutShot(), paper);
  await click("rs:tab-furniture");
  await click("rs:add-plant");
  await click("rs:apply");
  await click("advance");
  await click("select:ref2");
  await click("set:open1");
  await page.waitForSelector("#localView[data-done]");
  await shot4("custom");
  await click("step:0");
  await click("editLayout");
  await click("rs:tab-theme");
  assert(await el("rs:paper-mist").evaluate((e) => e.classList.contains("on")));
  await click("close");
  await click("end");
  await click("roomGallery");
  await click("rs:style-cream");
  await click("rs:start-cream-0");
  const shotCanvas = () =>
    page
      .locator("#roomCanvas")
      .evaluate((canvas) => canvas.toDataURL("image/jpeg", 0.94));
  const before = await shotCanvas();
  const b = await page.locator("#roomCanvas").boundingBox();
  await page.mouse.move(b.x + b.width * 0.32, b.y + b.height * 0.73);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.58, b.y + b.height * 0.78, {
    steps: 12,
  });
  await page.mouse.up();
  const after = await shotCanvas();
  assert.notEqual(after, before);
  await click("rs:undo");
  assert.equal(await shotCanvas(), before);
  await click("rs:redo");
  assert.equal(await shotCanvas(), after);
  await click("rs:add-shelf");
  await click("rs:add-plant");
  await click("rs:tab-list");
  assert.equal(await page.locator(".placed button").count(), 7);
  await click("rs:tab-window");
  for (const key of ["full", "lattice", "bay", "grid", "large", "arch"])
    await click("rs:window-" + key);
  await click("rs:color-34383a");
  await click("rs:tab-theme");
  await click("rs:theme-french");
  await click("rs:tab-list");
  assert.equal(await page.locator(".placed button").count(), 7);
  await click("rs:plain");
  const clean = await shotCanvas();
  const download = page.waitForEvent("download");
  await click("rs:download");
  const f = await download;
  assert.equal(
    fs.readFileSync(await f.path()).toString("base64"),
    clean.split(",")[1],
  );
  await click("rs:apply");
  await el("editLayout").waitFor();
  assert.equal(
    await page.locator("#stage img.scene").getAttribute("src"),
    clean,
  );
  await click("editLayout");
  await click("rs:plain");
  assert.equal(await shotCanvas(), clean);
  await click("close");
  await page.waitForTimeout(100);
  await click("advance");
  await click("review");
  assert((await page.locator("dialog").innerText()).includes("样板间布局"));
  await click("close");
  console.log(
    "desktop drag, undo/redo, all windows, save, reopen, stage match, recipe OK",
  );
  await page.close();
  page = await br.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(7000);
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  page.on("dialog", (d) => d.accept());
  await page.goto(offlineURL, { timeout: 30000 });
  await click("roomGallery");
  await click("rs:style-cream");
  await click("rs:start-cream-0");
  const input = await page.context().newCDPSession(page);
  const swipe = async (x1, y1, x2, y2) => {
    const box = await page.locator("#roomCanvas").boundingBox();
    for (let i = 0; i <= 7; i++) {
      const x = box.x + (x1 + ((x2 - x1) * i) / 6) * box.width,
        y = box.y + (y1 + ((y2 - y1) * i) / 6) * box.height;
      await input.send("Input.dispatchTouchEvent", {
        type: i === 0 ? "touchStart" : i === 7 ? "touchEnd" : "touchMove",
        touchPoints: i === 7 ? [] : [{ x, y }],
      });
    }
  };
  const m0 = await shotCanvas();
  await swipe(0.3, 0.73, 0.54, 0.75);
  assert.notEqual(m0, await shotCanvas());
  await click("rs:tab-window");
  const m1 = await shotCanvas();
  await swipe(0.45, 0.31, 0.3, 0.31);
  assert.notEqual(m1, await shotCanvas());
  await click("rs:window-full");
  await click("rs:tab-furniture");
  await click("rs:add-plant");
  await click("rs:remove");
  await click("rs:reset");
  await click("rs:tab-furniture");
  await shot4("touch");
  await click("rs:apply");
  await el("editLayout").waitFor();
  await click("advance");
  await click("quick");
  await page.setInputFiles(
    '[data-upload="half"]',
    "apps/web/public/samples/stone.jpg",
  );
  await page.waitForSelector('[data-drop="half"] img');
  await click("useQuick");
  await click("review");
  await page.waitForSelector(".confirmPics");
  assert.equal(await page.locator(".confirmPics img").count(), 2);
  assert.equal(
    await page.locator(".confirmPics img").first().getAttribute("src"),
    await page.locator("#stage img.scene").getAttribute("src"),
  );
  await click("close");
  console.log("mobile touch interactions and curtain upload OK");
  assert.deepEqual(errors, []);
})()
  .catch(async (e) => {
    console.error(e);
    if (page) {
      console.log((await page.locator("body").innerText()).slice(-550));
      await page.screenshot({ path: "test-results/v05-error.png" });
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await br?.close();
    process.exit(process.exitCode || 0);
  });
