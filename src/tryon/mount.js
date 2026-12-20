import { curtainBounds } from '../rooms/layout.js';

function mount(rect, w, h, layout) {
  const [u, v, s, t] = rect,
    pad = Math.min(0.048, s * 0.1);
  const [head, hem] = layout
    ? curtainBounds(layout)
    : [Math.max(0.01, v - t * 0.075), Math.min(0.995, v + t + t * 0.04)];
  const x = Math.max(0, Math.round((u - pad) * w)),
    y = Math.round(head * h);
  const width = Math.max(1, Math.min(w, Math.round((u + s + pad) * w)) - x);
  return { x, y, width, height: Math.max(1, Math.round(hem * h) - y) };
}

export { mount };
