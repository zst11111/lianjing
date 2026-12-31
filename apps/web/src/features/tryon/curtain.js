import { usesVoile } from "../domain/layered-samples.js";
import { drawVoile } from "./voile.js";
import { canvas } from "./canvas.js";
import { fullSource, selectedPose } from "./cutout.js";
import { drawValance, rod } from "./hardware.js";
import { drawPair } from "./panel-geometry.js";
import { tintPanel } from "./material.js";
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
  const pose = selectedPose(p, style);
  const src = pose.src;
  const key = JSON.stringify([
    width,
    height,
    style,
    p.id,
    pose.bounds,
    p.sampleColor,
  ]);
  if (curtain?.key === key && curtain.src === src) return curtain;
  const finish = style.rod || 0;
  const margin = Math.ceil(height * 0.08) + 12;
  const layer = canvas(width + 2 * margin, height + 2 * margin);
  const c = layer.getContext("2d", { willReadFrequently: true });
  c.translate(margin, margin);
  const radius = Math.max(1, Math.round((3 * height) / 475));
  if (style.layers === 2 && usesVoile(style)) {
    await drawVoile(c, width, height, style.sheerTint);
  } else if (style.layers === 2) {
    const side = style.sheerSide || 1;
    const fraction = [0, 0.19, 0.54, 1][style.sheer || 1];
    const span = (width * fraction) / (side === 1 ? 2 : 1);
    for (const right of [false, true]) {
      if ((right && side === 2) || (!right && side === 3)) continue;
      const pw = Math.max(
        1,
        right && side === 1 && fraction === 1
          ? Math.floor(span)
          : Math.round(span),
      );
      const sheer = canvas(pw, height);
      drawSheer(
        sheer.getContext("2d", { willReadFrequently: true }),
        pw,
        height,
        style.sheerKind || 0,
        style.sheerTint || 0,
        Math.max(3, Math.round((pw / width) * 16)),
        height / 475,
      );
      c.save();
      if (right) {
        c.translate(width, 0);
        c.scale(-1, 1);
      }
      c.shadowColor = "#21170414";
      c.shadowBlur = Math.max(2, height * 0.048);
      c.shadowOffsetX = (right ? 1 : -1) * height * 0.017;
      c.shadowOffsetY = height * 0.012;
      c.drawImage(sheer, 0, 0);
      c.restore();
    }
  }
  if (style.sheerOnly || !style.valance) rod(c, width, radius, radius, finish);
  if (style.sheerOnly) return { layer, margin, key, src };
  const { cloth, gap } = await fullSource(p, pose);
  const fabric = tintPanel(cloth, style.tint, p.sampleColor);
  const side = style.side || 1;
  const left = gap ? (width * gap[0]) / cloth.width : width;
  const right = gap ? width * (1 - gap[1] / cloth.width) : 0;
  c.save();
  if (!gap || side !== 1) {
    c.translate(side === 3 ? width - left - right : 0, 0);
    hemShadow(c, left + right, height);
  } else {
    hemShadow(c, left, height);
    c.translate(width - right, 0);
    hemShadow(c, right, height);
  }
  c.restore();
  c.save();
  c.imageSmoothingQuality = "high";
  c.shadowColor = "#271e1766";
  c.shadowBlur = Math.max(2, height * 0.048);
  c.shadowOffsetY = height * 0.012;
  drawPair(c, fabric, width, height, side, gap);
  c.restore();
  if (style.valance) {
    const tint = style.valanceTint ?? style.tint;
    const head =
      tint === style.tint ? fabric : tintPanel(cloth, tint, p.sampleColor);
    drawValance(c, head, width, height, style.valance, radius);
    rod(c, width, radius, radius, finish);
  }
  return { layer, margin, key, src };
}
export { curtainLayer };
