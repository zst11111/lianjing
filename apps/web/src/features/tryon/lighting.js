import { clamp, luminance } from "./daylight.js";

// Estimate the indoor light on the corrected room. Window pixels contribute
// brightness only. The foreground mask excludes furniture near the glass.
function measureLight({ data, width, height }, [x, y, w, h]) {
  const side = () => ({ sum: 0, count: 0 });
  const left = side(),
    right = side(),
    pane = side();
  for (let row = 0; row < height; row++) {
    const v = ((row + 0.5) / height - y) / h;
    if (v < -0.28 || v > 0.96) continue;
    for (let col = 0; col < width; col++) {
      const u = ((col + 0.5) / width - x) / w;
      const i = (row * width + col) * 4;
      if (u < -0.5 || u > 1.5 || data[i + 3] < 224) continue;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      const luma = luminance(r, g, b);
      if (u > 0.04 && u < 0.96 && v > 0.04) {
        pane.sum += luma;
        pane.count++;
        continue;
      }
      if (u > -0.04 && u < 1.04 && v > -0.04) continue;
      const s = u < 0.5 ? left : right;
      s.sum += clamp(luma, 38, 229);
      s.count++;
    }
  }
  const ambient =
    (left.sum + right.sum + 155 * 8) / (left.count + right.count + 8);
  const mean = (s) => (s.sum + 12 * ambient) / (s.count + 12);
  const glass = pane.count ? pane.sum / pane.count : ambient;
  return {
    exposure: clamp(1 + (ambient - 165) / 510, 0.79, 1.08),
    direction: clamp((mean(right) - mean(left)) / 460, -0.13, 0.13),
    daylight: clamp((glass - 85) / 145) * clamp(0.85 + (glass - ambient) / 175),
  };
}

// Soft transition at each edge of the glass. The opening contributes diffuse
// light only, so the exterior scene never shows through an opaque panel.
function falloff(t) {
  const f = clamp(0.5 + t);
  return f * f * (3 - 2 * f);
}

// The input is a fresh copy of the transparent assembly, before foreground clipping.
// Work in display space with a bounded shadow lift and a soft highlight roll-off.
function relight({ data, width, height }, light, [x, y, w, h], margin = 0) {
  const { exposure, direction, daylight } = light;
  const drop = height - margin * 2;
  const across = new Float32Array(width);
  for (let col = 0; col < width; col++) {
    across[col] = falloff(Math.min(col - x, x + w - col) / (0.44 * drop));
  }
  for (let row = 0; row < height; row++) {
    const v = clamp((row - margin) / drop);
    const sky =
      daylight *
      falloff(Math.min(row - y, y + h - row) / (0.32 * drop)) *
      (1.16 - 0.4 * v);
    const shade = 1 - 0.15 * Math.exp(-v * 22) - 0.13 * Math.exp((v - 1) * 14);
    for (let col = 0; col < width; col++) {
      const i = (row * width + col) * 4;
      if (data[i + 3] < 64) continue;
      const sun = sky * across[col];
      const gain =
        (exposure + direction * ((2 * col) / width - 1) + 0.17 * (sun - 0.45)) *
        shade;
      const r = data[i],
        g = data[i + 1],
        b = data[i + 2];
      const shadow = (1 - luminance(r, g, b) / 255) ** 2;
      const fill = (4 * exposure + 5 * sun) * shadow;
      const red = r * gain + fill;
      const green = g * gain + fill;
      const blue = b * gain + fill;
      const peak = Math.max(red, green, blue);
      const rolloff =
        peak > 225 ? (225 + (30 * (peak - 225)) / (peak - 195)) / peak : 1;
      data[i] = red * rolloff;
      data[i + 1] = green * rolloff;
      data[i + 2] = blue * rolloff;
    }
  }
}

export { measureLight, relight };
