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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const a = await snap();
  await click("pinLook");
  await click("tint:5");
  await click("set:valance3");
  await click("valanceTint:1");
  await click("set:layers2");
  await click("set:sheer3");
  const b = await snap();
  assert.notEqual(a.hash, b.hash);
  for (const view of [0, 2, 3]) {
    await click("local:" + view);
    assert.equal(await p.locator("[data-needs-preview]").count(), 0);
  }
  await click("local:1");
  await click("compareLooks");
  const details = p.locator(".lookDetails");
  assert.match(
    await details.innerText(),
    /A · 暖砂亚麻 · 原色[\s\S]*B · 暖砂亚麻 · 雾蓝[\s\S]*米白/,
  );
  const split = p.locator(".lookStage input");
  const check = async () => {
    const imagePair = await p
      .locator(".lookStage img")
      .evaluateAll(async (imgs) => {
        await Promise.all(imgs.map((im) => im.decode()));
        return {
          same: imgs[0].src === imgs[1].src,
          sizes: imgs.map((im) => [im.naturalWidth, im.naturalHeight]),
        };
      });
    assert(!imagePair.same);
    assert.deepEqual(imagePair.sizes[0], imagePair.sizes[1]);
    assert(
      await p.evaluate(
        () =>
          document.querySelector("dialog").scrollWidth <=
          document.querySelector("dialog").clientWidth,
      ),
    );
  };
  await check();
  await p.screenshot({ path: "test-results/same-window.png" });
  await split.press("ArrowRight");
  assert.equal(await split.inputValue(), "51");
  await p.setViewportSize({ width: 360, height: 796 });
  await check();
  await p.screenshot({ path: "test-results/same-window-phone.png" });
  const rect = await split.boundingBox();
  const touch = await p.context().newCDPSession(p);
  const drag = (type, x) =>
    touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x
        ? [{ x: rect.x + rect.width * x, y: rect.y + rect.height / 2 }]
        : [],
    });
  await drag("touchStart", 0.51);
  await drag("touchMove", 0.64);
  await drag("touchMove", 0.78);
  await drag("touchEnd");
  await p.waitForFunction(
    () => Number(document.querySelector(".lookStage input").value) > 70,
    null,
    { timeout: 2500 },
  );
  await touch.detach();
  for (const pos of [0, 100, 50]) {
    await p.locator('[data-split="' + pos + '"]').click();
    assert.equal(await split.inputValue(), String(pos));
    assert.deepEqual(
      await p.locator(".lookLabel:visible").allTextContents(),
      pos === 50 ? ["A", "B"] : [pos === 100 ? "A" : "B"],
    );
  }
  await click("close");
  assert.deepEqual(await snap(), b);
  await click("select:ref1");
  await click("compareLooks");
  await click("restoreLook");
  assert.deepEqual(await snap(), a);
  await click("tint:4");
  const replacement = await snap();
  await click("pinLook");
  await click("tint:3");
  await click("compareLooks");
  await click("restoreLook");
  assert.deepEqual(await snap(), replacement);
  await click("clearLook");
  assert.equal(await p.locator('[data-do="compareLooks"]').count(), 0);
  await click("pinLook");
  await click("editLayout");
  await click("rs:apply");
  await click("step:1");
  const unchanged = await snap();
  assert.equal(await p.locator('[data-do="compareLooks"]').count(), 1);
  await click("editLayout");
  await click("rs:tab-theme");
  await click("rs:paper-mist");
  await click("rs:apply");
  await click("step:1");
  assert.notEqual((await snap()).hash, unchanged.hash);
  assert.equal(await p.locator('[data-do="compareLooks"]').count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Same-window comparison, restore, replacement, reset and mobile layout OK",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => browser?.close());
