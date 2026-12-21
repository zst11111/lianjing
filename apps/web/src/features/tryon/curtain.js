import { canvas } from "./canvas.js";
import { cutoutSource } from "./cutout.js";
import { drawValance, rod } from "./hardware.js";
import { drops, panelSource, tintPanel } from "./material.js";
import { drawSheer } from "./sheer.js";

// A short contact shadow at the hem, separate from the diffuse wall shadow.
function hemShadow(c, width, height) {
  c.save();
  c.translate(width / 2, height);
  c.scale(width * 0.69, Math.max(2, height * 0.037));
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, "#281d17a3");
  shadow.addColorStop(0.52, "#281d1742");
  shadow.addColorStop(1, "#281d1700");
  c.fillStyle = shadow;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// One transparent assembly in local coordinates. Both panels start on row 0.
// Its position, the room photo and foreground mask are never part of this cache.
async function curtainLayer(p, style, width, height, curtain) {
  const drop = p.sample && drops[p.id],
    src = style.cutout ? p.extra : drop ? drop[0] : p.detail || p.main;
  const key = JSON.stringify([width, height, style, p.id, !!p.detail]);
  if (curtain?.key === key && curtain.src === src) return curtain;
  const finish = style.rod || 0;
  const source = style.sheerOnly
    ? null
    : style.cutout
      ? await cutoutSource(p)
      : await panelSource(src, p, drop);
  const sw = source && tintPanel(source, style.tint, drop, finish);
  const margin = Math.ceil(height * 0.08) + 12;
  const layer = canvas(width + 2 * margin, height + 2 * margin),
    c = layer.getContext("2d");
  c.translate(margin, margin);
  const open = style.open || 2,
    side = style.side || 1,
    sheerSide = style.sheerSide || 1;
  const amount = (o) => (o === 3 ? 1 : o === 1 ? 0.19 : 0.54);
  const scale = height / (drop && !style.sheerOnly ? sw.height : 475);
  function panel(right, sheer) {
    c.save();
    if (right) {
      c.translate(width, 0);
      c.scale(-1, 1);
    }
    const opening = sheer ? style.sheer || 1 : open,
      paired = (sheer ? sheerSide : side) === 1;
    const span = (width * amount(opening)) / (paired ? 2 : 1);
    const tied = (sheer ? style.sheerTie : style.tie) === 2 && opening !== 3;
    const pw = Math.max(
        1,
        sheer && paired && opening === 3 && right
          ? Math.floor(span)
          : Math.round(span),
      ),
      ph = height;
    const cloth = canvas(pw, ph),
      g = cloth.getContext("2d");
    const folds = Math.max(3, Math.round((pw / width) * 16));
    g.imageSmoothingQuality = "high";
    if (sheer) {
      drawSheer(
        g,
        pw,
        ph,
        style.sheerKind || 0,
        style.sheerTint || 0,
        folds,
        height / 475,
      );
    } else if (style.cutout) {
      // Keep the entire single drop, including any transparent openings.
      g.drawImage(sw, 0, 0, pw, ph);
    } else {
      // Reuse the entire hanging length, with identical scale on both sides.
      const repeats = Math.max(
        1,
        Math.round(pw / (drop ? sw.width * scale : width * 0.27)),
      );
      for (let i = 0; i < repeats; i++) {
        const left = Math.round((i * pw) / repeats),
          rightEdge = Math.round(((i + 1) * pw) / repeats);
        g.save();
        g.translate(i % 2 ? rightEdge : left, 0);
        if (i % 2) g.scale(-1, 1);
        g.drawImage(sw, 0, 0, rightEdge - left, ph);
        g.restore();
      }
    }
    if (!sheer && !drop && !style.cutout) {
      const shade = g.createLinearGradient(0, 0, pw, 0);
      for (let j = 0; j < folds; j++) {
        const at = (x, color) => shade.addColorStop((j + x) / folds, color);
        at(0, "#21170f62");
        at(0.12, "#2b1a1238");
        at(0.32, "#50352500");
        at(0.48, "#fff8e728");
        at(0.67, "#fff8e700");
        at(0.9, "#21170f25");
      }
      shade.addColorStop(1, "#21170f62");
      g.fillStyle = shade;
      g.fillRect(0, 0, pw, ph);
      const gradient = g.createLinearGradient(0, 0, 0, ph);
      gradient.addColorStop(0, "#27170866");
      gradient.addColorStop(0.08, "#4633220a");
      gradient.addColorStop(0.67, "#42302002");
      gradient.addColorStop(1, "#2f201d50");
      g.fillStyle = gradient;
      g.fillRect(0, 0, pw, ph);
      g.fillStyle = "#22180f22";
      g.fillRect(0, ph * 0.98, pw, ph * 0.02);
    }
    if (!sheer) hemShadow(c, tied ? pw * 0.61 : pw, ph);
    c.shadowColor = sheer ? "#21170414" : "#271e1766";
    c.shadowBlur = Math.max(2, ph * 0.048);
    c.shadowOffsetX = (right ? 1 : -1) * ph * 0.017;
    c.shadowOffsetY = ph * 0.012;
    if (!tied) {
      c.drawImage(cloth, 0, 0);
    } else {
      // Ease into a broad tie at the wall, then let the hem fall nearly straight.
      const hung = canvas(pw, ph),
        ctx = hung.getContext("2d");
      const knot = 0.61,
        band = 0.038,
        edge = (z) => {
          if (z < knot) {
            const u = z / knot;
            return [0.08 * u * u, 1 - 0.55 * u * u];
          }
          const u = (z - knot) / (1 - knot);
          return [0.08 * (1 - u), 0.45 + 0.16 * u];
        };
      for (let row = 0; row < ph; row++) {
        const [left, rightEdge] = edge(row / ph);
        ctx.drawImage(
          cloth,
          0,
          row,
          pw,
          1,
          pw * left,
          row,
          pw * (rightEdge - left),
          1,
        );
      }
      const by = (knot - band / 2) * ph,
        bh = band * ph;
      const ribbon = ctx.createLinearGradient(0, by, 0, by + bh);
      ribbon.addColorStop(0, "#8b6c46");
      ribbon.addColorStop(0.2, "#e4c898");
      ribbon.addColorStop(0.7, "#af8a53");
      ribbon.addColorStop(1, "#735333");
      ctx.fillStyle = ribbon;
      ctx.shadowColor = "#25190966";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 3;
      ctx.beginPath();
      ctx.roundRect(
        pw * 0.055,
        by,
        pw * 0.44,
        bh,
        Math.min(pw * 0.04, bh * 0.25),
      );
      ctx.fill();
      c.drawImage(hung, 0, 0);
    }
    c.restore();
  }
  if (style.layers === 2) {
    if (sheerSide !== 3) panel(false, true);
    if (sheerSide !== 2) panel(true, true);
  }
  const radius = Math.max(1, Math.round(3 * scale));
  if (style.sheerOnly) {
    rod(c, width, radius, radius, finish);
    return { layer, margin, key, src };
  }
  if (!style.valance)
    rod(c, width, Math.round((drop ? drop[5] : 2) * scale), radius, finish);
  if (side !== 3) panel(false, false);
  if (side !== 2) panel(true, false);
  if (style.valance) {
    // A null selection follows the cloth. Zero explicitly pins the untinted fabric.
    const headTint = style.valanceTint ?? style.tint;
    const head =
      headTint === style.tint ? sw : tintPanel(source, headTint, drop, finish);
    drawValance(c, head, width, height, style.valance, radius);
    rod(c, width, radius, radius, finish);
  }
  return { layer, margin, key, src };
}

export { curtainLayer };
