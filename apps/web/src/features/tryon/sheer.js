import { rgb } from "./material.js";
import { sheerColors } from "./options.js";

// Render translucent yarn and denser embroidered areas before the outer drapes.
function drawSheer(g, w, h, kind, tint, folds, scale) {
  const color = rgb(sheerColors[tint][1]);
  const tone = (light, alpha) =>
    "rgba(" +
    color
      .map((v) =>
        Math.round(light > 1 ? v + (255 - v) * (light - 1) : v * light),
      )
      .join(",") +
    "," +
    alpha +
    ")";
  g.save();
  const veil = g.createLinearGradient(0, 0, w, 0);
  for (let i = 0; i < folds; i++) {
    const stop = (u, b, a) => veil.addColorStop((i + u) / folds, tone(b, a));
    stop(0, 0.78, 0.8);
    stop(0.1, 0.88, 0.68);
    stop(0.25, 1, 0.51);
    stop(0.45, 1.22, 0.66);
    stop(0.63, 1, 0.55);
    stop(0.86, 0.96, 0.47);
  }
  veil.addColorStop(1, tone(0.78, 0.8));
  g.fillStyle = veil;
  g.fillRect(0, 0, w, h);
  const unit = Math.max(0.28, scale),
    step = 34 * unit;
  if (kind === 1 || kind === 2) {
    g.fillStyle = tone(1.55, 0.72);
    for (let x = step * 0.35; x < w; x += step) {
      g.fillRect(x, 0, (kind === 1 ? 6 : 2) * unit, h);
      g.fillRect(x + 9 * unit, 0, unit, h);
    }
    if (kind === 2)
      for (let y = step * 0.4; y < h; y += step) {
        g.fillRect(0, y, w, 2 * unit);
        g.fillRect(0, y + 5 * unit, w, unit);
      }
  } else if (kind === 3) {
    g.save();
    g.scale(unit, unit);
    g.strokeStyle = tone(1.7, 0.85);
    g.fillStyle = tone(1.6, 0.87);
    g.lineWidth = 1.6;
    g.shadowColor = tone(0.5, 0.44);
    g.shadowBlur = unit;
    g.shadowOffsetX = unit;
    for (let x = 31; x < w / unit + 22; x += 65) {
      for (let y = -92; y < h / unit; y += 92) {
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + 29, y + 32, x - 29, y + 60, x, y + 92);
        g.stroke();
        for (const [dx, dy, dir] of [
          [7, 24, 1],
          [1, 44, -1],
          [-8, 72, 1],
          [-3, 88, -1],
        ]) {
          g.save();
          g.translate(x + dx, y + dy);
          g.scale(dir, 1);
          g.beginPath();
          g.moveTo(0, 0);
          g.quadraticCurveTo(14, -1, 19, -19);
          g.quadraticCurveTo(2, -18, 0, 0);
          g.fill();
          g.restore();
        }
      }
    }
    g.restore();
  }
  g.fillStyle = tone(0.92, 0.44);
  g.fillRect(0, 0, w, 9 * unit);
  g.fillRect(0, h - 11 * unit, w, 10 * unit);
  g.fillStyle = tone(1.4, 0.65);
  g.fillRect(w - 2 * unit, 0, 2 * unit, h);
  g.restore();
}

export { drawSheer };
