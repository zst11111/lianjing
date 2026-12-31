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
  const orig = await snap();
  const screenshot = async (name) => {
    await p
      .locator("#stage")
      .screenshot({ path: "test-results/trim-" + name + ".png" });
  };
  const pick = async (key) => {
    await click("set:" + key);
    return snap();
  };
  const rods = new Set();
  for (let i = 0; i < 4; i++) {
    const result = await pick("rod" + i);
    assert.deepEqual(result.cloth, orig.cloth);
    rods.add(result.pole.join(","));
    await screenshot("rod" + i);
  }
  assert.equal(rods.size, 4);
  const heads = new Set();
  await click("tint:5");
  const blue = await snap();
  for (let i = 0; i < 4; i++) {
    const result = await pick("valance" + i);
    assert.deepEqual(result.cloth, blue.cloth);
    heads.add(result.hash);
    await screenshot("head" + i);
  }
  assert.equal(heads.size, 4);
  await p.screenshot({ path: "test-results/trim-ui.png", fullPage: true });
  const top = () =>
    p
      .locator("#localView")
      .evaluate((c) =>
        Array.from(c.getContext("2d").getImageData(661, 203, 1, 1).data),
      );
  const swatch = await top();
  assert(swatch[2] > swatch[0]);
  const tintHead = async (id) => {
    await click("valanceTint:" + id);
    return snap();
  };
  const white = await tintHead(1);
  const whiteTop = await top();
  assert.notDeepEqual(whiteTop, swatch);
  assert.deepEqual(white.cloth, blue.cloth);
  assert.deepEqual(white.headerRod, (await tintHead(2)).headerRod);
  assert.deepEqual(await tintHead(1), white);
  await screenshot("contrast");
  await p.screenshot({
    path: "test-results/trim-contrast-ui.png",
    fullPage: true,
  });
  await click("review");
  const selected = await p.locator("dialog[open]").innerText();
  assert(selected.includes("雾蓝") && selected.includes("水波幔（米白）"));
  await click("close");
  await click("tint:4");
  assert.notDeepEqual((await snap()).cloth, blue.cloth);
  assert.deepEqual(await top(), whiteTop);
  await pick("valance2");
  await pick("valance0");
  assert.equal(await p.locator(".valancePalette").count(), 0);
  await pick("valance3");
  assert.deepEqual(await top(), whiteTop);
  await click("tint:5");
  await snap();
  await tintHead(0);
  const rawTop = await top();
  assert(rawTop[0] > rawTop[2]);
  await tintHead("follow");
  assert.deepEqual(await top(), swatch);
  await click("tint:0");
  await snap();
  const warm = await top();
  assert(warm[0] > warm[2]);
  assert.deepEqual(warm, rawTop);
  await pick("rod2");
  await screenshot("warm");
  await click("review");
  const checklist = await p.locator("dialog[open]").innerText();
  assert(checklist.includes("胡桃木葫芦") && checklist.includes("水波幔"));
  await click("close");
  await pick("valance0");
  assert.deepEqual(await pick("rod0"), orig);
  await pick("open3");
  await pick("rod1");
  await pick("valance2");
  await screenshot("closed");
  await pick("open2");
  await pick("side2");
  await click("select:ref2");
  await snap();
  await screenshot("side");
  await click("step:2");
  for (const key of ["rod1", "valance2"])
    assert.equal(
      await p
        .locator('[data-do="set:' + key + '"]')
        .getAttribute("aria-pressed"),
      "true",
    );
  await p.setViewportSize({ width: 320, height: 700 });
  await pick("valance1");
  await tintHead(3);
  assert.equal(
    await p.locator('[data-do="valanceTint:3"]').getAttribute("aria-pressed"),
    "true",
  );
  await p.locator(".valancePalette").scrollIntoViewIfNeeded();
  await p.screenshot({ path: "test-results/trim-contrast-phone.png" });
  assert(
    await p.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll(".fittings button")].every(
          (b) => b.scrollWidth <= b.clientWidth + 1,
        ),
    ),
  );
  await p.locator(".fittings").first().scrollIntoViewIfNeeded();
  await p.screenshot({ path: "test-results/trim-mobile.png" });
  console.log(
    "Four rods, four valance settings, switching, tint, checklist, one side, full closure and mobile OK",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await br?.close();
  });
