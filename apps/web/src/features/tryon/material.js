import { canvas } from "./canvas.js";
import { colors } from "./options.js";

// Work on a copy of the source fabric, before composing the rod, sheer,
// room or furniture. Always start from the original on color changes.
const rgb = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
function tintPanel(source, index, originalColor) {
  if (!index && !originalColor) return source;
  const target = rgb(index ? colors[index][1] : originalColor);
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
export { rgb, tintPanel };
