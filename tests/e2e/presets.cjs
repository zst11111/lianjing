const { chromium } = require("playwright-core");
const assert = require("node:assert/strict"),
  { offlineURL } = require("../../scripts/paths.cjs");
let browser;
(async () => {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1200, height: 840 },
  });
  const click = (a) =>
    page
      .locator('[data-do="' + a + '"]')
      .first()
      .click({ timeout: 5000 });
  await page.goto(offlineURL);
  for (const op of ["advance", "advance", "advance", "present", "samples"])
    await click(op);
  await page.waitForSelector('[data-do="select:ref0"]');
  for (const [width, height] of [
    [320, 720],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1366, 860],
  ]) {
    await page.setViewportSize({ width, height });
    const layout = await page.evaluate(() => {
      const bounds = (selector) =>
        document.querySelector(selector).getBoundingClientRect();
      const stage = bounds("#stage"),
        panel = bounds(".settings"),
        nav = bounds("nav");
      return {
        fits: document.documentElement.scrollWidth <= innerWidth,
        roomFirst: stage.top < innerHeight * 0.23 && stage.bottom < innerHeight,
        separated:
          innerWidth <= 760
            ? panel.top > stage.bottom && nav.top > stage.bottom
            : panel.left > stage.right,
        visibleActions: [
          "roomGallery",
          "room",
          "quick",
          "pick",
          "full",
          "view:2",
        ].every((op) => {
          const b = bounds('[data-do="' + op + '"]');
          return b.width > 0 && b.left >= 0 && b.right <= innerWidth;
        }),
      };
    });
    assert.deepEqual(
      layout,
      { fits: true, roomFirst: true, separated: true, visibleActions: true },
      "screen " + width,
    );
  }
  await click("view:0");
  await page
    .locator('[data-do="view:0"][aria-pressed="true"]')
    .waitFor({ timeout: 2000 });
  await click("view:2");
  await page.locator("#stage .slider").press("ArrowRight");
  assert.equal(await page.locator("#stage .slider").inputValue(), "51");
  await click("view:1");
  const check = async (key) => {
    const actual = await page.evaluate(async () => {
      const img = document.querySelector("#stage img");
      await img.decode();
      return {
        shown: document.querySelector(".tryStyles [aria-pressed=true]")?.dataset
          .do,
        opening: document.querySelector(
          '[data-do^="set:open"][aria-pressed=true]',
        )?.dataset.do,
        correct:
          img.src ===
          document.querySelector(".tryStyles [aria-pressed=true] img").src,
      };
    });
    assert.deepEqual(actual, {
      shown: "showStyle:" + key,
      opening: "set:open" + (key === "open" ? 1 : key === "closed" ? 3 : 2),
      correct: true,
    });
  };
  for (const i of [0, 1, 2]) {
    await click("version:" + i);
    await check("half");
  }
  assert.equal(await page.locator(".tryStyles button").count(), 4);
  assert.doesNotMatch(await page.locator("body").innerText(), /绑带|收束|挽起/);
  for (const key of ["half", "open", "closed", "sheer"]) {
    await click("showStyle:" + key);
    for (const i of [0, 1, 2]) {
      await click("select:ref" + i);
      await check(key);
    }
  }
  await click("set:sheer1");
  await click("set:open2");
  await check("half");
  await page
    .locator("#stage")
    .screenshot({ path: "test-results/after-sample.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await click("select:ref1");
  await check("half");
  await click("showStyle:open");
  await click("select:ref0");
  await check("open");
  await click("set:open2");
  await check("half");
  await page.locator(".settings").evaluate((el) => el.scrollIntoView());
  const preview = await page.locator("#stage").boundingBox();
  assert(preview.y >= -1 && preview.y + preview.height < 420);
  await click("quick");
  await page.setInputFiles(
    '[data-upload="half"]',
    "apps/web/public/samples/pearl.jpg",
  );
  await page.waitForSelector('[data-drop="half"] img');
  await click("useQuick");
  const fabric = page.locator(".swatch.chosen .fabric img");
  assert.equal(
    await fabric.evaluate((img) => getComputedStyle(img).objectFit),
    "contain",
  );
  await page.waitForSelector("#localView[data-done]", { timeout: 7500 });
  await click("alignCloth");
  const box = page.locator("#frameBox");
  await box.waitFor();
  await page.locator('[data-edge="gapLeft"]').press("ArrowRight");
  await click("savePanel");
  await page.getByText(/已校准本档整幅图/).waitFor();
  assert.equal(await page.locator('[data-do="cutout:1"]').count(), 0);
  assert.match(await page.locator(".roomCaption h2").innerText(), /落地窗客厅/);
  await click("select:ref0");
  await page.waitForSelector("#localView[data-done]", { timeout: 7500 });
  assert.equal(await page.locator('[data-do="alignCloth"]').count(), 0);
  console.log("Desktop & mobile sample checks passed");
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
  });
