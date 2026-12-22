// Initial left panel on a full photograph, as fractions of image width/height.
export const initialPanel = [0.25, 0.16, 0.21, 0.67];

// Size the fabric once by the drop. The opening is a viewport: retreat behind
// the outer edge when narrow, or extend from the same fold when fully closed.
// Keep the finished inner edge (including transparent cut-outs) on the right.
export function drawPanel(g, source, width, height, cutout = false) {
  const span = Math.max(1, Math.round((source.width * height) / source.height));
  const start = width - span;
  g.drawImage(source, start, 0, span, height);
  if (start <= 0) return;
  const band = cutout ? Math.max(1, Math.round(span / 3)) : span;
  const slice = (source.width * band) / span;
  for (let end = start, flip = true; end > 0; end -= band, flip = !flip) {
    g.save();
    g.translate(flip ? end : end - band, 0);
    if (flip) g.scale(-1, 1);
    g.drawImage(source, 0, 0, slice, source.height, 0, 0, band, height);
    g.restore();
  }
}
