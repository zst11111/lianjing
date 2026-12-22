const { chromium } = require("playwright-core");
const assert = require("node:assert/strict"),
  { setup } = require("./fixture.cjs"),
  fs = require("node:fs");
let br;
(async () => {
  br = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  const { p, click } = await setup(br);
  const photo = async (mode) => {
    await p.waitForSelector("#localView[data-done]");
    const out = await p.locator("#localView").evaluate((c) => {
      const w = c.width,
        h = c.height,
        layer = c.getContext("2d").getImageData(0, 0, w, h).data;
      const alpha = (x, y) => layer[(y * w + x) * 4 + 3];
      const edge = (x) => {
        const rows = Array.from({ length: h }, (_, i) => i).filter(
          (i) => alpha(x, i) > 240,
        );
        return [rows.at(0), rows.at(-1)];
      };
      const edges = [edge(372), edge(1030), edge(977)];
      const gap = alpha(661, 311);
      const composite = document.createElement("canvas");
      composite.width = w;
      composite.height = h;
      const g = composite.getContext("2d");
      g.drawImage(c.previousElementSibling, 0, 0, w, h);
      g.drawImage(c, 0, 0);
      const pixels = g.getImageData(0, 0, w, h).data;
      const sample = (x, y) =>
        Array.from(pixels.slice(4 * (y * w + x), 4 * (y * w + x) + 3));
      return {
        edges,
        gap,
        compositeColors: [
          sample(891, 502),
          sample(760, 220),
          sample(1200, 196),
        ],
        src: composite.toDataURL("image/png").split(",")[1],
      };
    });
    fs.writeFileSync(
      "test-results/stripe-" + mode + ".png",
      Buffer.from(out.src, "base64"),
    );
    console.log(mode, JSON.stringify([out.edges, out.gap]));
    for (const edge of out.edges) assert.deepEqual(edge, [145, 708]);
    assert.equal(out.gap, mode === "closed" ? 255 : 0);
    if (mode === "half") {
      await p
        .locator("#stage")
        .screenshot({ path: "test-results/overlay-stage.png" });
      await click("full");
      const zoom = await p.locator(".magnify img").evaluate(async (im) => {
        await im.decode();
        const c = document.createElement("canvas");
        c.width = im.naturalWidth;
        c.height = im.naturalHeight;
        const g = c.getContext("2d");
        g.drawImage(im, 0, 0);
        const rgb = (x, y) =>
          Array.from(g.getImageData(x, y, 1, 1).data).slice(0, 3);
        return [rgb(891, 502), rgb(760, 220), rgb(1200, 196)];
      });
      for (const [i, rgb] of zoom.entries())
        rgb.forEach((v, j) =>
          assert(
            Math.abs(v - out.compositeColors[i][j]) < 16,
            "放大后应保持试挂的颜色和位置",
          ),
        );
      await click("close");
    }
  };
  await photo("half");
  await click("set:open3");
  await photo("closed");
  await click("set:open2");
  await click("set:tie2");
  await photo("tie");
})()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await br?.close();
  });
