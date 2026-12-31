import test from "node:test";
import assert from "node:assert/strict";
import {
  adjustFrame,
  calibratedLayers,
  originalFrame,
} from "../../apps/web/src/features/tryon/window-frame.js";
test("移动窗区和四角缩放始终留在照片内", () => {
  const original = [0.15, 0.15, 0.6, 0.5];
  for (const part of ["move", "nw", "ne", "sw", "se"])
    for (const dx of [-2, 0, 2])
      for (const dy of [-2, 0, 2]) {
        const [x, y, w, h] = adjustFrame(original, part, dx, dy);
        assert(x >= 0 && y >= 0 && x + w <= 1.000001 && y + h <= 1.000001);
        assert(w >= 0.05 - 1e-10 && h >= 0.05 - 1e-10);
      }
  assert.deepEqual(adjustFrame(original, "move", -1, 1), [0, 0.5, 0.6, 0.5]);
});
test("手动框选支持无识别结果，重复校准只改目标窗并保留原始遮罩", () => {
  const a = [0.05, 0.1, 0.25, 0.6],
    b = [0.55, 0.13, 0.3, 0.6];
  for (const result of [undefined, { frames: [] }]) {
    const next = calibratedLayers(result, 0, a);
    assert.deepEqual(next.frames, [a]);
    assert.deepEqual(originalFrame(next, 0), originalFrame(result, 0));
  }
  const init = { frames: [a, b], mask: {} };
  const changed = calibratedLayers(init, 1, [0.6, 0.2, 0.3, 0.55]);
  const again = calibratedLayers(changed, 1, [0.66, 0.2, 0.3, 0.55]);
  assert.deepEqual(originalFrame(again, 1), b);
  assert.deepEqual(again.frames[0], a);
  assert.deepEqual(init.frames, [a, b]);
  assert.equal(again.mask, init.mask);
});
