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
  await page.waitForSelector('[data-do="select:ref0"]');
  const check = async (key) => {
    const actual = await page.evaluate(async () => {
      const img = document.querySelector("#stage img");
      await img.decode();
      return {
        shown: document.querySelector(".tryStyles [aria-pressed=true]")?.dataset
          .do,
        style:
          document
            .querySelector('[data-do="set:tie2"]')
            .getAttribute("aria-pressed") === "true"
            ? 2
            : 1,
        correct:
          img.src ===
          document.querySelector(".tryStyles [aria-pressed=true] img").src,
      };
    });
    assert.deepEqual(actual, {
      shown: "showStyle:" + key,
      style: key === "tie" ? 2 : 1,
      correct: true,
    });
  };
  for (const i of [0, 1, 2]) {
    await click("version:" + i);
    await check("half");
  }
  for (const key of ["half", "tie", "half", "open", "closed"]) {
    await click("showStyle:" + key);
    for (const i of [0, 1, 2]) {
      await click("select:ref" + i);
      await check(key);
    }
  }
  await click("set:open2");
  await click("set:tie0");
  await check("half");
  await page
    .locator("#stage")
    .screenshot({ path: "test-results/after-sample.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await click("select:ref1");
  await check("half");
  await click("showStyle:tie");
  await click("select:ref0");
  await check("tie");
  await click("set:tie1");
  await check("half");
  console.log("Desktop & mobile sample checks passed");
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
  });
