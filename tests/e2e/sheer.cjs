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
  await snap();
  const screenshot = async (name) => {
    await p
      .locator("#stage")
      .screenshot({ path: "test-results/veil-" + name + ".png" });
  };
  const pick = async (key) => {
    await click("set:" + key);
    return snap();
  };

  await click("tint:5");
  await pick("valance3");
  await click("valanceTint:1");
  await snap();
  await pick("layers2");
  await pick("sheer3");
  const inspect = async () => {
    const x = await snap();
    return p.locator("#localView").evaluate((c, x) => {
      const g = c.getContext("2d"),
        pixel = (a, b) => Array.from(g.getImageData(a, b, 1, 1).data);
      return { ...x, head: pixel(661, 203), sheer: pixel(600, 403) };
    }, x);
  };
  const base = await inspect();
  const colors = new Set(),
    patterns = new Set();
  for (let i = 0; i < 6; i++) {
    await pick("sheerTint" + i);
    const sample = await inspect();
    colors.add(sample.sheer.join());
    assert.deepEqual(sample.head, base.head);
    assert.deepEqual(sample.cloth, base.cloth);
    assert.deepEqual(sample.headerRod, base.headerRod);
  }
  assert.equal(colors.size, 6);
  await pick("sheerTint1");
  for (let i = 0; i < 4; i++) {
    const sample = await pick("sheerKind" + i);
    patterns.add(sample.hash);
    assert.deepEqual(sample.cloth, base.cloth);
    await screenshot("sheer" + i);
  }
  assert.equal(patterns.size, 4);
  await p.screenshot({ path: "test-results/sheer-ui.png", fullPage: true });
  await click("review");
  const list = await p.locator("dialog[open]").innerText();
  console.log(list.slice(-195));
  for (const text of ["雾蓝", "米白", "杏米", "绣叶纱", "纱帘开合 · 全闭"])
    assert(list.includes(text));
  await click("close");
  const before = await inspect();
  await p.locator("#localView").evaluate((c) => {
    window.controlImage = c
      .getContext("2d")
      .getImageData(0, 0, c.width, c.height).data;
    console.log("Saved reference");
  });
  const verifyRestore = async () => {
    const after = await inspect();
    const diff = await p.locator("#localView").evaluate((c) => {
      const pixels = c
        .getContext("2d")
        .getImageData(0, 0, c.width, c.height).data;
      let changed = 0,
        max = 0,
        sum = 0,
        first = null;
      for (let i = 0; i < pixels.length; i++)
        if (pixels[i] !== window.controlImage[i]) {
          const d = Math.abs(pixels[i] - window.controlImage[i]);
          changed++;
          sum += d;
          max = Math.max(max, d);
          first ??= [
            (i >> 2) % c.width,
            Math.floor(i / 4 / c.width),
            pixels[i],
            window.controlImage[i],
          ];
        }
      return { changed, max, sum, first };
    });
    console.log("restoration diff", diff);
    assert.equal(diff.changed, 0);
    for (const key of ["cloth", "head", "sheer", "headerRod", "alpha"])
      assert.deepEqual(after[key], before[key]);
  };
  await click("local:3");
  const solo = await inspect();
  assert.notDeepEqual(solo.cloth, before.cloth);
  assert.deepEqual(solo.sheer, before.sheer);
  await screenshot("solo");
  assert.doesNotMatch(
    await p.locator(".settings").innerText(),
    /绑带|收束|挽起/,
  );
  await pick("sheer2");
  await pick("sheerSide3");
  assert.equal(
    await p.locator('[data-do="local:3"]').getAttribute("aria-pressed"),
    "true",
  );
  await screenshot("solo-half");
  await pick("sheerSide1");
  await pick("sheer3");
  await click("local:1");
  await verifyRestore();
  await pick("layers1");
  assert.equal(await p.locator('[data-do="set:sheerKind3"]').count(), 0);
  await pick("layers2");
  await verifyRestore();
  await pick("open3");
  await click("local:3");
  await snap();
  await pick("sheerTint4");
  await click("local:1");
  await snap();
  await pick("open2");
  await p.setViewportSize({ width: 320, height: 720 });
  await pick("sheerKind2");
  await p.locator(".sheerSamples").scrollIntoViewIfNeeded();
  await p.screenshot({ path: "test-results/sheer-phone.png" });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log(
    "All sheer color, texture, independence, solo, summary, restore and phone tests passed",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await br?.close();
  });
