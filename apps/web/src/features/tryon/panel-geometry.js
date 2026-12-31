// Each pose is a single full-width image. Gap boundaries are fractions of
// the marked rectangle, not of the room. Transparent sources supply their own gap.
export function initialBounds(key) {
  const box = [0, 0, 1, 1];
  if (key === "closed") return box;
  return [...box, ...(key === "opened" ? [0.13, 0.87] : [0.28, 0.72])];
}

export function adjustBounds(rect, part, dx) {
  const out = rect.slice();
  if (part === "gapLeft")
    out[4] = Math.max(0.01, Math.min(rect[5] - 0.01, rect[4] + dx / rect[2]));
  if (part === "gapRight")
    out[5] = Math.min(0.99, Math.max(rect[4] + 0.01, rect[5] + dx / rect[2]));
  return out;
}

// Locate the largest empty internal span without assuming a symmetrical pair.
// Outer transparent margins and tiny holes in the material are not an opening.
export function findGap({ data, width, height }) {
  let first = -1,
    last = -1,
    gap = null;
  for (let x = 0; x < width; x++) {
    let y = 0;
    while (y < height && data[4 * (y * width + x) + 3] <= 32) y++;
    if (y === height) continue;
    if (first === -1) first = x;
    if (
      last >= 0 &&
      x - last - 1 >= width * 0.02 &&
      (!gap || x - last - 1 > gap[1] - gap[0])
    )
      gap = [last + 1, x];
    last = x;
  }
  if (first < 0) throw Error("图片里没有可见的布帘，请重新上传整幅图。");
  return gap;
}

// The original placement is one draw. A one-sided view only translates the
// two actual image regions until their inner edges meet. Nothing is reflected.
export function drawPair(ctx, source, width, height, side, gap) {
  if (!gap || side === 1) {
    ctx.drawImage(source, 0, 0, width, height);
    return;
  }
  const [left, right] = gap;
  const lw = Math.round((width * left) / source.width);
  const rw = width - Math.round((width * right) / source.width);
  const start = side === 2 ? 0 : width - lw - rw;
  ctx.drawImage(source, 0, 0, left, source.height, start, 0, lw, height);
  ctx.drawImage(
    source,
    right,
    0,
    source.width - right,
    source.height,
    start + lw,
    0,
    rw,
    height,
  );
}
