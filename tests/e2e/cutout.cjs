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
      c.width = kind === "opened" ? 600 : 500;
      c.height = kind === "opened" ? 430 : 330;
      const ctx = c.getContext("2d");
      if (kind === "opened") ctx.translate(50, 50);
      if (kind !== "empty") {
        ctx.fillStyle = "#bc271f";
        ctx.fillRect(
          0,
          0,
          kind === "opened" ? 48 : kind === "half" ? 130 : 236,
          330,
        );
        ctx.fillStyle = "#1e38bd";
        const right = kind === "opened" ? 401 : kind === "half" ? 324 : 236;
        ctx.fillRect(right, 0, 500 - right, 330);
        if (kind === "closed") {
          ctx.fillStyle = "#29932c";
          ctx.fillRect(215, 0, 65, 330);
        }
      }
      return c.toDataURL().split(",")[1];
    }, kind);
    return {
      name: kind + ".png",
      mimeType: "image/png",
      buffer: Buffer.from(bytes, "base64"),
    };
  };
  const upload = async (key) => {
    await p.setInputFiles('[data-upload="' + key + '"]', await png(key));
    await p.waitForSelector('[data-drop="' + key + '"] img');
  };
  await click("quick");
  await click("useQuick");
  await p.getByText(/请至少上传一种开合/).waitFor();
  await p.setInputFiles('[data-upload="half"]', await png("empty"));
  await p.getByText(/没有可见的窗帘/).waitFor();
  await upload("opened");
  await upload("half");
  await upload("closed");
  await click("editPhoto:opened");
  assert.equal(await p.locator('[data-edge="gapLeft"]').count(), 0);
  await p.keyboard.press("Escape");
  assert.equal(await p.locator(".poseUploads img").count(), 3);
  await click("useQuick");
  const colors = () =>
    p.locator("#localView").evaluate((c) => {
      const g = c.getContext("2d");
      return [273, 415, 661, 945, 1040].map((x) =>
        Array.from(g.getImageData(x, 311, 1, 1).data),
      );
    });
  const half = await snap();
  const [left, inside, middle, , right] = await colors();
  assert(
    left[0] > left[2] && right[2] > right[0],
    "左右必须来自同一整幅原图，保留不同的颜色",
  );
  assert.equal(inside[3], 255);
  assert.equal(middle[3], 0);
  await click("set:open1");
  const open = await snap();
  const top = await p
    .locator("#localView")
    .evaluate((c) => c.getContext("2d").getImageData(276, 166, 1, 1).data[3]);
  assert.equal(top, 255, "透明外边距不应让帘顶脱离挂杆");
  const [, gap, , wide] = await colors();
  assert.equal(gap[3], 0);
  assert.equal(wide[3], 255, "右帘比左帘宽");
  assert.notEqual(open.hash, half.hash);
  await click("set:open3");
  const closed = await snap();
  assert.equal(closed.center[3], 255);
  assert(
    closed.center[1] > closed.center[0] && closed.center[1] > closed.center[2],
    "全闭保留独有的绿色中缝",
  );
  await click("tint:4");
  const green = await snap();
  assert.equal(closed.alpha, green.alpha);
  assert.notEqual(closed.hash, green.hash);
  await click("tint:0");
  assert.deepEqual(await snap(), closed);
  await click("set:open2");
  assert.deepEqual(await snap(), half);
  await click("alignCloth");
  await p.locator('[data-edge="nw"]').press("Shift+ArrowRight");
  await click("savePanel");
  const marked = await snap();
  assert.notEqual(marked.hash, half.hash);
  await click("set:open1");
  assert.deepEqual(await snap(), open);
  await click("set:open2");
  assert.deepEqual(await snap(), marked);
  await click("alignCloth");
  await click("resetFrame");
  await click("close");
  assert.deepEqual(await snap(), marked);
  await click("review");
  assert.match(await p.locator("dialog").innerText(), /整幅试挂/);
  await click("close");
  await click("quick");
  await upload("closed");
  await click("useQuick");
  assert.deepEqual(await snap(), closed);
  assert.equal(await p.locator(".poseChoices button:disabled").count(), 2);
  assert.equal(
    await p.locator('[data-do="set:open3"]').getAttribute("aria-pressed"),
    "true",
  );
  await p.setViewportSize({ width: 360, height: 780 });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log(
    "Three full-width poses, asymmetric fabric, independent framing, missing images and tint OK",
  );
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => browser?.close());
