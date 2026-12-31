// Window geometry is relative to the original photo, independent of display size.
const minimum = 0.05;
const limit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function adjustFrame([x, y, w, h], part, dx, dy) {
  if (part === "move")
    return [limit(x + dx, 0, 1 - w), limit(y + dy, 0, 1 - h), w, h];
  let right = x + w,
    bottom = y + h;
  if (part.includes("w")) x = Math.min(right - minimum, Math.max(0, x + dx));
  if (part.includes("n")) y = Math.min(bottom - minimum, Math.max(0, y + dy));
  if (part.includes("e")) right = limit(right + dx, x + minimum, 1);
  if (part.includes("s")) bottom = limit(bottom + dy, y + minimum, 1);
  return [x, y, right - x, bottom - y];
}

export function originalFrame(layers, index) {
  return (
    layers?.originals?.[index] ??
    layers?.frames[index] ?? [0.2, 0.16, 0.6, 0.67]
  );
}

// A new object also invalidates the lighting cache for this photo.
export function calibratedLayers(layers, index, rect) {
  const frames = layers?.frames.slice() ?? [];
  const originals = layers?.originals?.slice() ?? frames.slice();
  originals[index] = originalFrame(layers, index);
  frames[index] = rect.slice();
  return { ...layers, frames, originals };
}
