import { posePhoto, poses, readFrames } from "@lianjing/shared/catalog";
import { canvas, picture } from "./canvas.js";
import { normalize, reference } from "./daylight.js";
import { findGap, initialBounds } from "./panel-geometry.js";

// Only cache prepared fabric, never a customer's room. Release originals on
// product changes, including when a clerk replaces an individual photograph.
const cache = new WeakMap();

export function selectedPose(product, style) {
  const open = style.open || 2;
  const { key, label } = poses[open - 1];
  const src = posePhoto(product, open);
  const bounds = style.adjustments?.[key] ?? readFrames(product)[key];
  return { src, key, bounds, label };
}

// Use both panels together when removing transparent outer padding. An
// opening between them stays in place, even if it is off centre.
export function photoBounds(image, key) {
  const scale = Math.min(
    1,
    1024 / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const w = Math.max(1, Math.round(image.naturalWidth * scale));
  const h = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas(w, h).getContext("2d");
  ctx.drawImage(image, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  let left = w,
    top = h,
    right = 0,
    bottom = 0,
    clear = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] <= 32) {
        clear++;
        continue;
      }
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
  if (!right) throw Error("没有可见的窗帘，请上传完整窗帘照片。");
  if (clear < w * h * 0.001) return initialBounds(key);
  if (right - left < w * 0.05 || bottom - top < h * 0.05)
    throw Error("可见区域太小，请上传完整窗帘照片。");
  return [left / w, top / h, (right - left) / w, (bottom - top) / h];
}

export async function fullSource(product, { src, key, bounds }) {
  if (!src) throw Error("缺少对应开合的整幅窗帘图");
  const cached = cache.get(product);
  const id = JSON.stringify([key, bounds]);
  if (cached?.id === id && cached.src === src) return cached;
  const image = await picture(src);
  const box = bounds || photoBounds(image, key);
  const [x, y, w, h] = box.map(
    (v, i) => v * (i % 2 ? image.naturalHeight : image.naturalWidth),
  );
  const scale = Math.min(1, 1536 / Math.max(w, h));
  const cloth = canvas(
    Math.max(1, Math.round(w * scale)),
    Math.max(1, Math.round(h * scale)),
  );
  const g = cloth.getContext("2d", { willReadFrequently: true });
  g.drawImage(image, x, y, w, h, 0, 0, cloth.width, cloth.height);
  if (box.length === 6) {
    const l = Math.round(box[4] * cloth.width),
      r = Math.round(box[5] * cloth.width);
    g.clearRect(l, 0, r - l, cloth.height);
  }
  const pixels = g.getImageData(0, 0, cloth.width, cloth.height);
  // Remove only the built-in product shots' transparent framing margins.
  // Customer-supplied alpha and the alignment of both sides are preserved.
  if (product.sample)
    for (let i = 3; i < pixels.data.length; i += 4) {
      if (pixels.data[i] > 245) pixels.data[i] = 255;
      else if (pixels.data[i] < 12) pixels.data[i] = 0;
    }
  const gap = findGap(pixels);
  normalize(pixels, reference(pixels, true));
  g.putImageData(pixels, 0, 0);
  const result = { cloth, gap, src, id };
  cache.set(product, result);
  return result;
}
