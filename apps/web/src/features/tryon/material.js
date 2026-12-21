import { canvas, picture } from "./canvas.js";
import { diffuseFolds, normalize, reference } from "./daylight.js";
import { colors, rods } from "./options.js";

// Full-height, unobstructed drops in our matching front-facing sample previews.
// Source rectangles exclude the sample room, floor and furniture. The last
// value locates the rod axis relative to the top of the fabric in source px.
const drops = {
  ref0: ["/samples/style0-closed.png", 782, 181, 210, 475, 13],
  ref1: ["/samples/style1-closed.png", 552, 182, 180, 470, 2],
  ref2: ["/samples/style2-closed.png", 555, 181, 186, 473, 2],
};
const samplePanels = new Map();
// Work on a copy of the source fabric, before composing the rod, sheer,
// tieback, room or furniture. Always start from the original on color changes.
const rgb = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
function tintPanel(source, index, drop, rodIndex) {
  if (!index && !(drop === drops.ref0 && rodIndex)) return source;
  const target = index && rgb(colors[index][1]),
    metal = rgb(rods[rodIndex][2][2]);
  const { width: w, height: h } = source,
    out = canvas(w, h),
    g = out.getContext("2d");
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
    // Parts of the rod are photographed through the rings in this sample.
    if (
      drop === drops.ref0 &&
      i < 4 * w * 24 &&
      d[i + 1] > d[i + 2] * 1.35 &&
      d[i + 1] > 35
    ) {
      if (rodIndex) {
        const brightness = d[i] / 220;
        for (let j = 0; j < 3; j++) d[i + j] = metal[j] * brightness;
      }
      continue;
    }
    if (!target) continue;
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
async function panelSource(src, p, drop) {
  if (!drop) return strip(await picture(src), p);
  if (samplePanels.has(src)) return samplePanels.get(src);
  const panel = strip(await picture(src), p, drop);
  if (drop === drops.ref0) {
    // Register the embroidered border once on the sample, independently
    // of any room. Keep the eyelets and the entire plain hem unchanged.
    const copy = canvas(panel.width, panel.height),
      g = panel.getContext("2d");
    copy.getContext("2d").drawImage(panel, 0, 0);
    const valleys = [7, 48, 91, 134, 175, 217];
    for (let x = 0; x < panel.width; x++) {
      const d = Math.min(...valleys.map((v) => Math.abs(v - x)));
      const shift = 1.75 * Math.cos(Math.min(1, d / 19) * Math.PI);
      const edges = [24, 43, 82, 179, 220],
        offsets = [0, shift, shift, 0.5 * shift, 0];
      for (let i = 1; i < edges.length; i++) {
        const y = edges[i - 1],
          h = edges[i] - y;
        g.drawImage(
          copy,
          x,
          y + offsets[i - 1],
          1,
          h + offsets[i] - offsets[i - 1],
          x,
          y,
          1,
          h,
        );
      }
    }
  }
  samplePanels.set(src, panel);
  return panel;
}
const areas = {
  ref4: [0.09, 0.14, 0.32, 0.75],
  ref5: [0.284, 0.28, 0.04, 0.22],
  ref6: [0.155, 0.06, 0.222, 0.73],
};
function strip(im, p, drop) {
  const [x, y, w, h] = drop
    ? drop.slice(1)
    : (p.sample
        ? areas[p.id] || [0, 0, 1, 1]
        : p.detail
          ? [0, 0, 1, 1]
          : [0.12, 0.15, 0.16, 0.66]
      ).map((n, i) => n * (i % 2 ? im.height : im.width));
  const sw = drop ? canvas(w, h) : canvas(258, 660);
  const g = sw.getContext("2d", { willReadFrequently: true });
  g.drawImage(im, x, y, w, h, 0, 0, sw.width, sw.height);
  const pixels = g.getImageData(0, 0, sw.width, sw.height);
  normalize(pixels, reference(pixels, true));
  if (drop) diffuseFolds(pixels);
  g.putImageData(pixels, 0, 0);
  return sw;
}

export { drops, panelSource, rgb, tintPanel };
