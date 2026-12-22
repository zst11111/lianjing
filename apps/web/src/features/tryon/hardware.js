import { canvas } from "./canvas.js";
import { rods } from "./options.js";

function rod(c, width, axis, r, index) {
  const tones = rods[index][2];
  c.save();
  c.translate(0, axis);
  c.shadowColor = "#160f083f";
  c.shadowBlur = r;
  c.shadowOffsetY = r * 0.75;
  const metal = c.createLinearGradient(0, -r, 0, r);
  tones.forEach((tone, i) => metal.addColorStop(i / 4, tone));
  c.fillStyle = metal;
  c.fillRect(-4 * r, -r, width + 8 * r, 2 * r);
  for (const dir of [-1, 1]) {
    c.save();
    c.translate(dir > 0 ? width : 0, 0);
    c.scale(dir * r, r);
    const band = c.createLinearGradient(0, -1.8, 0, 1.8);
    tones.forEach((tone, i) => band.addColorStop(i / 4, tone));
    const bead = (x, size) => {
      const cap = c.createRadialGradient(
        x - size * 0.3,
        -size * 0.45,
        0,
        x,
        0,
        size,
      );
      cap.addColorStop(0, tones[2]);
      cap.addColorStop(0.45, tones[1]);
      cap.addColorStop(1, tones[4]);
      c.fillStyle = cap;
      c.beginPath();
      c.arc(x, 0, size, 0, Math.PI * 2);
      c.fill();
    };
    c.fillStyle = band;
    c.fillRect(2.4, -1.52, 1, 3.04);
    if (index === 0) bead(5.7, 2.1);
    if (index === 1) c.fillRect(3.7, -1.6, 4, 3.2);
    if (index === 2) {
      bead(5.6, 2.3);
      bead(8.4, 1.16);
    }
    if (index === 3) {
      c.beginPath();
      c.moveTo(3.6, -2);
      c.lineTo(9, 0);
      c.lineTo(3.6, 2);
      c.fill();
    }
    c.restore();
  }
  c.restore();
}
// The valance spans the track even when the curtains are drawn to one side.
// Sample the tinted lower fabric, avoiding eyelets, to shade a separate drop.
function drawValance(c, sw, width, height, kind, r) {
  const w = width + 2 * r,
    h = Math.max(
      4,
      Math.round(Math.min(height, w * 0.95) * [0, 0.125, 0.155, 0.205][kind]),
    );
  const layer = canvas(w, h),
    g = layer.getContext("2d");
  const tile = canvas(64, 48),
    t = tile.getContext("2d");
  t.drawImage(
    sw,
    0,
    sw.height * 0.61,
    sw.width,
    sw.height * 0.32,
    0,
    0,
    64,
    48,
  );
  const tex = t.getImageData(0, 0, 64, 48).data,
    base = [0, 0, 0];
  // Transparent cutout edges should not darken the independent valance.
  let weight = 0;
  for (let i = 0; i < tex.length; i += 4) {
    const alpha = tex[i + 3] / 255;
    weight += alpha;
    for (let k = 0; k < 3; k++) base[k] += tex[i + k] * alpha;
  }
  for (let k = 0; k < 3; k++) base[k] /= Math.max(1, weight);
  const pixels = g.createImageData(w, h),
    d = pixels.data;
  const swags = Math.max(2, Math.min(5, Math.round((w / height) * 2)));
  const pleats = Math.max(8, Math.round((w / h) * 3.4));
  const wave = (v) => Math.cos(v * Math.PI * 2);
  for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w,
      arc = (u * swags) % 1,
      curve = 4 * arc * (1 - arc);
    const edge = Math.min(x, w - 1 - x) / h;
    const phase = u * pleats + 0.07 * wave(u * 6) + 0.03 * wave(u * 13);
    let depth = h;
    if (kind === 2) depth *= 0.978 + 0.022 * wave(phase);
    if (kind === 3) depth *= 0.3 + 0.7 * curve;
    for (let y = 0; y < depth; y++) {
      const v = (y + 0.5) / depth,
        dist = depth - y,
        i = 4 * (y * w + x);
      let shade,
        shine = 0;
      if (kind === 1) {
        shade = 0.98 + 0.065 * wave(u * 1.4) + 0.04 * wave(u * 4) - 0.15 * v;
        if (edge < 0.12) shade *= 0.72 + edge * 1.6;
      } else if (kind === 2) {
        const fold = phase + 0.045 * wave(u * 8 + v * 0.4);
        shade =
          0.92 +
          0.29 * wave(fold) -
          0.13 * wave(2 * fold + 0.14) -
          0.06 * wave(3 * fold);
        shine = 14 * Math.pow(Math.max(0, wave(fold - 0.08)), 3);
      } else {
        // Each swag gathers at its ends. Folds follow the curved lower edge.
        const fold =
          ((y + 0.5) / (depth + 0.01)) * 4.6 +
          0.07 * wave(arc * 2) -
          0.18 * v * v;
        shade =
          (0.96 + 0.27 * wave(fold) - 0.1 * wave(2 * fold + 0.18)) *
          (0.67 + 0.37 * Math.sqrt(curve));
        shine = 17 * Math.pow(Math.max(0, wave(fold - 0.07)), 3) * curve;
      }
      shade *=
        1 - 0.34 * Math.exp(-y / (r * 1.6)) - 0.15 * Math.exp(-edge * 32);
      const piping = dist / r;
      if (piping < 0.55) shade *= 0.54;
      else if (piping < 1.04) {
        shade *= 1.17;
        shine += 21;
      } else if (piping < 1.45) shade *= 0.68;
      if (kind === 1 && piping > 2.3 && piping < 2.65) shine += 24;
      const q = 4 * ((y % 48) * 64 + ((x + 13 * y) % 64));
      for (let k = 0; k < 3; k++)
        d[i + k] = (base[k] * 0.96 + tex[q + k] * 0.04) * shade + shine;
      d[i + 3] = 255 * Math.min(1, dist);
    }
  }
  g.putImageData(pixels, 0, 0);
  c.save();
  c.shadowBlur = r * 2;
  c.shadowOffsetY = r * 1.5;
  c.shadowColor = "#160e0b85";
  c.drawImage(layer, -r, 2 * r);
  c.restore();
}

export { drawValance, rod };
