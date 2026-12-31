const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { offlineURL } = require("../../scripts/paths.cjs");
let browser, page;
(async () => {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  page = await browser.newPage({ viewport: { width: 1366, height: 880 } });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.on("dialog", (d) => d.accept());
  const el = (op) => page.locator('[data-do="' + op + '"]').first();
  const click = async (op) => {
    await el(op).click();
  };
  const image = () => page.waitForSelector("#localView[data-done]");
  const shot = async (label) => {
    await page.evaluate(() =>
      Promise.all(
        Array.from(document.images).map((im) => im.decode().catch(() => {})),
      ),
    );
    // Option clicks scroll under the sticky preview on phones. Check the starting layout.
    await page.evaluate(() => window.scrollTo(0, 0));
    const positions = await page.evaluate(() => {
      const bar = document.querySelector(".steps");
      if (!bar) return null;
      const box = bar.getBoundingClientRect();
      const viewer = document
        .querySelector(".previewColumn .viewer")
        .getBoundingClientRect();
      return {
        below: box.top >= viewer.bottom - 1,
        aligned:
          Math.abs(viewer.left - box.left) < 1 &&
          Math.abs(viewer.right - box.right) < 1,
        fits: bar.scrollWidth <= bar.clientWidth + 1,
      };
    });
    if (label.startsWith("show")) assert.equal(positions, null);
    else
      assert.deepEqual(
        positions,
        { below: true, aligned: true, fits: true },
        label,
      );
    await page.screenshot({ path: "test-results/step-" + label + ".png" });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      label + " exceeds width",
    );
  };
  await page.goto(offlineURL);
  await page.waitForSelector(".roomOption canvas[data-ready]");
  assert.equal(await page.locator(".steps button").count(), 4);
  assert(await el("step:3").isDisabled());
  assert.equal(
    await page.locator("#localView,.presentation,[data-do=present]").count(),
    0,
  );
  await shot("home");
  for (const [width, height] of [
    [768, 1024],
    [712, 650],
    [820, 670],
    [320, 700],
    [390, 844],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    await shot("home-" + width);
  }
  await page.setViewportSize({ width: 1366, height: 880 });
  await click("chooseRoom:modern");
  const original = await page.locator("#stage img").getAttribute("src");
  await click("advance");
  await image();
  await shot("cloth");
  await click("select:ref1");
  await click("set:open1");
  await click("tint:4");
  await click("advance");
  await click("set:rod2");
  await click("set:valance3");
  await click("valanceTint:2");
  await image();
  await shot("hardware");
  await click("advance");
  await click("set:layers2");
  await click("set:sheerKind2");
  await click("set:sheerTint3");
  await image();
  await shot("sheer");
  await click("present");
  await image();
  await shot("show");
  const details = () => page.locator(".editChoice").allTextContents();
  const outfit = await details();
  assert.match(
    outfit.join(""),
    /松绿.*全开.*胡桃木.*水波幔.*燕麦.*格纹纱.*雾蓝/,
  );
  await click("cycleRoom:next");
  await image();
  assert.match((await details())[0], /法式/);
  assert.notEqual(
    await page.locator("#stage img").getAttribute("src"),
    original,
  );
  assert.deepEqual((await details()).slice(1), outfit.slice(1));
  await click("cycleRoom:prev");
  await image();
  await click("showRoom:french");
  await image();
  await click("showRoom:modern");
  await image();
  assert.equal(await page.locator("#stage img").getAttribute("src"), original);
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("show-phone");
  for (const [step, op] of [
    [1, "tint:1"],
    [2, "set:rod1"],
    [3, "set:layers1"],
    [0, "chooseRoom:nordic"],
  ]) {
    await click("step:" + step);
    await click(op);
    if (step !== 0) await image();
    await shot("edit-" + step);
    await click("present");
    await image();
  }
  assert.match((await details()).join(""), /北欧.*米白.*哑光黑.*不加纱帘/);
  await page.setViewportSize({ width: 320, height: 700 });
  await click("end");
  for (const step of [1, 2, 3]) {
    await click("advance");
    await image();
    await shot("narrow-" + step);
  }
  await click("end");
  await el("advance").waitFor();
  assert(await el("step:2").isDisabled());
  assert.deepEqual(errors, []);
  console.log(
    "Four steps, responsive controls, room comparisons, direct edits and reset OK",
  );
})()
  .catch(async (e) => {
    console.error(e);
    if (page) await page.screenshot({ path: "test-results/steps-error.png" });
    process.exitCode = 1;
  })
  .finally(async () => browser?.close());
