import { voile } from "../domain/layered-samples.js";
import { canvas, picture } from "./canvas.js";
import { tintPanel } from "./material.js";
import { sheerColors } from "./options.js";

// Cache only the bundled product layer, never the current room or its mask.
let source;
export async function drawVoile(ctx, width, height, tint = 0) {
  source ??= picture(voile.src).catch((error) => {
    source = null;
    throw error;
  });
  const image = await source;
  const [x, y, w, h] = voile.bounds.map(
    (v, i) => v * (i % 2 ? image.naturalHeight : image.naturalWidth),
  );
  const fabric = canvas(width, height);
  const g = fabric.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(image, x, y, w, h, 0, 0, width, height);
  const layer = tint ? tintPanel(fabric, 0, sheerColors[tint][1]) : fabric;
  ctx.save();
  ctx.globalAlpha = voile.opacity;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}
