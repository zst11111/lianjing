import { photos, sprites, surface } from "./assets.js";
import { H, W, bottom, clamp, papers, parts, shape, walls } from "./layout.js";

let cache;
function clearBackdrop() {
  cache = null;
}
function box(m, it) {
  if (it === m.window) return shape(m);
  const pic = sprites[it.kind],
    size =
      parts[it.kind][1] *
      it.scale *
      clamp(1 + (it.y - bottom(m) - 95) / 1060, 0.86, 1.23);
  const wide = ["ivory", "gray", "wood", "leather", "chair", "table"].includes(
    it.kind,
  );
  const w = wide ? size : (size * pic.width) / pic.height,
    h = wide ? (size * pic.height) / pic.width : size;
  return { x: it.x - w / 2, y: it.y - h, w, h };
}
function limit(m, it) {
  if (it === m.window) {
    const rect = shape(m);
    it.x = rect.x + rect.w / 2;
  } else {
    it.y = clamp(it.y, bottom(m) + 24, 980);
    const { w } = box(m, it);
    it.x = clamp(it.x, w / 2 + 6, W - w / 2 - 6);
  }
}
function ellipse(c, x, y, w, h, strength) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(37,21,9,${strength})`);
  g.addColorStop(1, "rgba(37,21,9,0)");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function windowArt(c, m) {
  const { x, y, w, h } = shape(m),
    { type, color } = m.window;
  const arch = type === "arch",
    rim = arch ? Math.min(w * 0.5, h * 0.49) : 0;
  const outline = (inset) => {
    c.beginPath();
    c.moveTo(inset, h - inset);
    c.lineTo(inset, rim + inset);
    if (arch)
      c.ellipse(
        w / 2,
        rim,
        w / 2 - inset,
        rim - inset,
        0,
        Math.PI,
        Math.PI * 2,
      );
    else c.lineTo(w - inset, inset);
    c.lineTo(w - inset, h - inset);
    c.closePath();
  };
  c.save();
  c.translate(x, y);
  c.shadowColor = "#291c1270";
  c.shadowBlur = 24;
  c.shadowOffsetX = 8;
  c.shadowOffsetY = 10;
  outline(-8);
  c.fillStyle = "#877a67";
  c.fill();
  c.shadowColor = "transparent";
  outline(-6);
  c.fillStyle = color;
  c.fill();
  outline(7);
  c.strokeStyle = "#0006";
  c.lineWidth = 3;
  c.stroke();
  c.save();
  outline(10);
  c.clip();
  const bg = photos.outside,
    ratio = Math.max(w / bg.width, h / bg.height);
  c.drawImage(
    bg,
    (w - bg.width * ratio) / 2,
    (h - bg.height * ratio) / 2,
    bg.width * ratio,
    bg.height * ratio,
  );
  const light = c.createLinearGradient(0, 0, w, h);
  light.addColorStop(0, "#fff9");
  light.addColorStop(0.3, "#ffffff16");
  light.addColorStop(0.76, "#fff4");
  light.addColorStop(1, "#e1f5ff12");
  c.fillStyle = light;
  c.fillRect(0, 0, w, h);
  c.shadowColor = "#2822116b";
  c.shadowBlur = 8;
  c.shadowOffsetX = 3;
  c.shadowOffsetY = 3;
  const rail = (a, b, d, e, width = 9) => {
    c.beginPath();
    c.moveTo(a, b);
    c.lineTo(d, e);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
    c.save();
    c.shadowColor = "transparent";
    c.beginPath();
    c.moveTo(a - width * 0.38, b - 1);
    c.lineTo(d - width * 0.38, e - 1);
    c.strokeStyle = "#fff6";
    c.lineWidth = 1.5;
    c.stroke();
    c.restore();
  };
  const vertical = (p, width) => rail(w * p, 0, w * p, h, width),
    horizontal = (p, width) => rail(0, h * p, w, h * p, width);
  if (type === "full") {
    vertical(0.5, 16);
    vertical(0.22);
    vertical(0.78);
  }
  if (type === "large") {
    vertical(0.19, 12);
    vertical(0.81, 12);
  }
  if (type === "bay") {
    vertical(0.17, 14);
    vertical(0.83, 14);
    horizontal(0.23, 8);
  }
  if (type === "grid") {
    for (let i = 1; i < 5; i++) vertical(i / 5, 8);
    for (let i = 1; i < 4; i++) horizontal(i / 4, 8);
  }
  if (type === "lattice") {
    for (let i = 1; i < 6; i++) vertical(i / 6, 10);
    for (const v of [0.1, 0.23, 0.77, 0.9]) horizontal(v, 7);
    for (let i = 0; i < 6; i++)
      for (const p of [0, 0.77])
        rail(
          (w * (i + 0.5)) / 6,
          h * p,
          (w * (i + 0.5)) / 6,
          h * (p + 0.23),
          6,
        );
  }
  if (arch) {
    horizontal(rim / h, 12);
    for (let i = 1; i <= 5; i++) {
      const a = (Math.PI * i) / 6;
      rail(
        w / 2,
        rim,
        w / 2 + (Math.cos(a) * w) / 2,
        rim - Math.sin(a) * rim,
        7,
      );
    }
    for (let i = 1; i < 4; i++) rail((w * i) / 4, rim, (w * i) / 4, h, 9);
    horizontal((rim + (h - rim) * 0.5) / h, 8);
  }
  c.restore();
  if (type !== "full") {
    const bay = type === "bay";
    c.shadowColor = "#3e2d1f65";
    c.shadowBlur = 16;
    c.shadowOffsetY = 10;
    if (bay) {
      c.fillStyle = "#b3a58f";
      c.fillRect(-10, h, w + 20, 130);
      c.fillStyle = "#e8dfd0";
      c.fillRect(-8, h + 6, w + 16, 116);
      c.fillStyle = "#c7bdaa";
      for (let i = 1; i < 3; i++) c.fillRect((w * i) / 3, h + 8, 3, 110);
    }
    c.fillStyle = bay ? "#d3c5ab" : color;
    c.fillRect(-20, h, w + 40, bay ? 23 : 11);
    c.fillStyle = "#ffffff85";
    c.fillRect(-20, h, w + 40, 3);
  }
  c.restore();
}
function wallPaper(c, m) {
  if (!m.paper || m.paper === "original") return;
  const [x, y, w, h] = walls[m.theme],
    tile = surface(70, 70),
    a = tile.getContext("2d");
  a.fillStyle = papers[m.paper][1];
  a.fillRect(0, 0, 70, 70);
  a.strokeStyle = "#fff5";
  a.lineWidth = 1;
  const step = m.paper === "linen" ? 5 : m.paper === "mist" ? 14 : 35;
  for (let i = 0.5; i < 70; i += step) {
    a.beginPath();
    a.moveTo(i, 0);
    a.lineTo(i, 70);
    if (m.paper !== "mist") {
      a.moveTo(0, i);
      a.lineTo(70, i);
    }
    a.stroke();
  }
  if (m.paper === "rose") {
    for (let j = 0; j < 4; j++) {
      a.beginPath();
      a.ellipse(35, 35, 28, 8, (Math.PI * j) / 4, 0, 2 * Math.PI);
      a.stroke();
    }
  }
  c.save();
  c.globalCompositeOperation = "multiply";
  c.globalAlpha = 0.55;
  c.fillStyle = a.createPattern(tile, "repeat");
  c.fillRect(x, y, w, h);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 0.48;
  c.fillRect(x, y, w, h);
  c.restore();
}
function background(m) {
  const key = JSON.stringify([m.theme, m.paper, m.window]);
  if (cache?.key === key) return cache.canvas;
  const canvas = surface(),
    c = canvas.getContext("2d");
  c.drawImage(photos[m.theme], 0, 0, W, H);
  wallPaper(c, m);
  const { x, y, w, h } = shape(m);
  const g = c.createRadialGradient(
    x + w / 2,
    y + h / 2,
    w * 0.3,
    x + w / 2,
    y + h / 2,
    w,
  );
  g.addColorStop(0, "#fff7da70");
  g.addColorStop(1, "#fffbe000");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  windowArt(c, m);
  const floor = bottom(m);
  c.save();
  c.beginPath();
  c.moveTo(x + 20, floor + 1);
  c.lineTo(x + w - 12, floor + 1);
  c.lineTo(x + w + 100, H);
  c.lineTo(x - 250, H);
  c.closePath();
  const glow = c.createLinearGradient(0, floor, 0, H);
  glow.addColorStop(0, "#fff9e72b");
  glow.addColorStop(1, "#fffce400");
  c.fillStyle = glow;
  c.fill();
  c.restore();
  cache = { key, canvas };
  return canvas;
}
const sorted = (m) => [...m.items].sort((a, b) => a.y - b.y);
function draw(c, m, selected = null, objectsOnly = false) {
  c.save();
  c.scale(c.canvas.width / W, c.canvas.height / H);
  if (!objectsOnly) c.drawImage(background(m), 0, 0);
  for (const it of sorted(m)) {
    const { x, y, w, h } = box(m, it),
      mid = x + w / 2,
      slim = ["plant", "tree", "lamp"].includes(it.kind);
    ellipse(
      c,
      mid + 8,
      y + h - 3,
      w * (slim ? 0.46 : 0.69),
      Math.min(h * 0.25, 42),
      0.38,
    );
    ellipse(
      c,
      mid,
      y + h - 6,
      w * (slim ? 0.28 : 0.54),
      Math.min(h * 0.12, 23),
      0.47,
    );
    c.save();
    if (it.flip) {
      c.translate(mid * 2, 0);
      c.scale(-1, 1);
    }
    c.drawImage(sprites[it.kind], x, y, w, h);
    c.restore();
  }
  if (selected) {
    const { x, y, w, h } = box(m, selected);
    c.beginPath();
    c.roundRect(x - 6, y - 6, w + 12, h + 12, 12);
    c.strokeStyle = "#ffffffcf";
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = "#136454";
    c.lineWidth = 4;
    c.stroke();
  }
  c.restore();
}
function shot(m, width = W) {
  const c = surface(width, Math.round((width * H) / W));
  draw(c.getContext("2d"), m);
  return c.toDataURL("image/jpeg", 0.94);
}
function foreground(scene) {
  const layer = surface(),
    c = layer.getContext("2d");
  draw(c, scene, null, true);
  return layer;
}

export { box, clearBackdrop, draw, foreground, limit, shot, sorted };
