// Rebuild only the bundled quick previews. Render the same layers as the
// interactive studio, without a database, network access or customer photos.
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import paths from "./paths.cjs";
import {
  realProducts,
  sampleSets,
} from "../apps/web/src/features/domain/samples.js";

const web = join(paths.root, "apps/web");
const pub = join(web, "public");
const { outputFiles } = await build({
  stdin: {
    resolveDir: join(web, "src/features"),
    contents: `
      import {loadRoomAssets} from "./rooms/assets.js";
      import {showroomLayout} from "./rooms/layout.js";
      import {shot} from "./rooms/scene.js";
      import {initial,realProducts,sampleStyle} from "./domain/samples.js";
      import {studio} from "./studio/session.js";
      import {TryOn} from "./tryon/preview.js";
      const layout=showroomLayout();
      globalThis.prepare=async()=>{
        await loadRoomAssets();
        studio.draft=initial(shot(layout),"落地窗客厅");
        studio.draft.layout=layout;
        return studio.draft.room;
      };
      globalThis.preview=async([id,key])=>{
        studio.draft.product=realProducts.find(p=>p.id===id);
        studio.draft.style=sampleStyle(key);
        const target=document.querySelector(".viewer");
        target.innerHTML=TryOn.stage();
        await TryOn.paint();
        if(!target.querySelector("#localView[data-done]"))throw Error("无法完成试挂 "+id+" "+key);
        return TryOn.full();
      };
    `,
  },
  bundle: true,
  platform: "browser",
  write: false,
});
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
  headless: true,
});
try {
  const page = await browser.newPage();
  await page.route("**/*", (route) => {
    const { origin, pathname } = new URL(route.request().url());
    if (origin !== "http://studio.test") return route.abort();
    if (pathname === "/")
      return route.fulfill({
        contentType: "text/html",
        body: '<main id="app"><div class="viewer"></div></main><dialog id="modal"></dialog><div id="toast"></div>',
      });
    if (!/^\/(rooms|samples)\/[\w-]+\.(jpg|png)$/.test(pathname))
      return route.abort();
    return route.fulfill({
      body: readFileSync(join(pub, pathname)),
      contentType: pathname.endsWith(".jpg") ? "image/jpeg" : "image/png",
    });
  });
  await page.goto("http://studio.test/");
  await page.addScriptTag({ content: outputFiles[0].text });
  const results = new Map([
    ["showroom", await page.evaluate(() => globalThis.prepare())],
  ]);
  for (const p of realProducts) {
    for (const [key, name] of Object.entries(sampleSets[p.id] || {})) {
      results.set(
        name,
        await page.evaluate((args) => globalThis.preview(args), [p.id, key]),
      );
    }
  }
  for (const src of results.values())
    assert(src.startsWith("data:image/jpeg;base64,"));
  for (const [name, src] of results)
    writeFileSync(
      join(pub, "samples", name + ".jpg"),
      Buffer.from(src.split(",")[1], "base64"),
    );
  console.log("样板间与试挂图已生成", results.size);
} finally {
  await browser.close();
}
