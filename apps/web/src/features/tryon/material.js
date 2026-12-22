import { initialPanel } from "./panel-geometry.js";
import { canvas, picture } from "./canvas.js";
import { diffuseFolds, normalize, reference } from "./daylight.js";
import { colors } from "./options.js";

const samplePanels = new Map();
// Work on a copy of the source fabric, before composing the rod, sheer,
// tieback, room or furniture. Always start from the original on color changes.
const rgb = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
function tintPanel(source, index) {
  if (!index) return source;
  const target = rgb(colors[index][1]);
  const { width: w, height: h } = source,
    out = canvas(w, h),
    g = out.getContext("2d", { willReadFrequently: true });
  g.drawImage(source, 0, 0);
  const image = g.getImageData(0, 0, w, h),
    d = image.data;
  const lightness = (i) => 0.25 * d[i] + 0.55 * d[i + 1] + 0.2 * d[i + 2];
  let sum = 0,
    count = 0;
  for (let i = 0; i < d.length; i += 4)
    if (d[i + 3]) {
      sum += lightness(i);
      count++;
    }
  const mid = Math.max(1, sum / Math.max(1, count));
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const value = lightness(i);
    const shadow = Math.pow(Math.min(1, value / mid), 0.47);
    const highlight = Math.min(
      1,
      Math.max(0, (value - mid) / Math.max(1, 255 - mid)),
    );
    for (let j = 0; j < 3; j++)
      d[i + j] = target[j] * shadow + (255 - target[j]) * highlight;
  }
  g.putImageData(image, 0, 0);
  return out;
}
async function panelSource(src, p, box) {
  if (p.area && samplePanels.has(src)) return samplePanels.get(src);
  const im = await picture(src);
  const w = im.naturalWidth,
    h = im.naturalHeight;
  let rect;
  if (p.area) {
    const [x1, y1, x2, y2] = p.area.map((v) => Math.round((v * w) / 440));
    rect = [x1, y1, x2 - x1, y2 - y1];
  } else if (box || (!p.sample && !p.detail)) {
    rect = (box ?? initialPanel).map((v, i) => v * (i % 2 ? h : w));
  } else rect = [0, 0, w, h];
  const [x, y, width, height] = rect;
  const ratio = Math.min(1, 1536 / Math.max(width, height));
  const sw = canvas(
    Math.max(1, Math.round(width * ratio)),
    Math.max(1, Math.round(height * ratio)),
  );
  const g = sw.getContext("2d", { willReadFrequently: true });
  g.drawImage(im, x, y, width, height, 0, 0, sw.width, sw.height);
  const pixels = g.getImageData(0, 0, sw.width, sw.height);
  normalize(pixels, reference(pixels, true));
  if (p.area || box) diffuseFolds(pixels);
  g.putImageData(pixels, 0, 0);
  if (p.area) samplePanels.set(src, sw);
  return sw;
}

export { panelSource, rgb, tintPanel };
