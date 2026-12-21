import { canvas, picture } from "./canvas.js";
import { normalize, reference } from "./daylight.js";

// The key is the selected product object. Do not keep quick uploads alive
// after a reception, or modify the supplemental image saved in the catalog.
const prepared = new WeakMap();
export async function cutoutSource(product) {
  const src = product.extra;
  if (
    !src ||
    !/^(data:image\/png;base64,|\/photos\/[a-f0-9]{64}\.png$)/i.test(src)
  )
    throw Error("请将左侧单片透明 PNG 放在补充样图中。");
  const cached = prepared.get(product);
  if (cached?.src === src) return cached.panel;
  const image = await picture(src);
  const scale = Math.min(
    1,
    1536 / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const w = Math.max(1, Math.round(image.naturalWidth * scale));
  const h = Math.max(1, Math.round(image.naturalHeight * scale));
  const sample = canvas(w, h).getContext("2d", { willReadFrequently: true });
  sample.drawImage(image, 0, 0, w, h);
  const pixels = sample.getImageData(0, 0, w, h);
  let left = w,
    top = h,
    right = -1,
    bottom = -1,
    clear = 0,
    fabric = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const alpha = pixels.data[4 * (y * w + x) + 3];
      if (alpha < 12) clear++;
      if (alpha < 24) continue;
      fabric++;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  if (fabric < 64 || right - left < 3 || bottom - top < 7)
    throw Error("没有清晰的帘片，请检查补充样图。");
  if (clear < w * h * 0.01)
    throw Error("补充样图缺少透明背景，请先抠出单片窗帘并留少量透明边距。");
  normalize(pixels, reference(pixels, true));
  const panel = canvas(right - left + 1, bottom - top + 1);
  panel.getContext("2d").putImageData(pixels, -left, -top);
  prepared.set(product, { src, panel });
  return panel;
}
