import test from "node:test";
import assert from "node:assert/strict";
import {
  realProducts,
  samples,
} from "../../apps/web/src/features/domain/samples.js";
import { posePhoto, availableOpen, readFrames } from "@lianjing/shared/catalog";
import {
  drawPair,
  findGap,
  adjustBounds,
  initialBounds,
} from "../../apps/web/src/features/tryon/panel-geometry.js";

test("全开、半拉、全闭分别提供完整示例，缺图不借用其他开合", () => {
  for (const p of [...realProducts, ...samples]) {
    assert.equal(new Set([1, 2, 3].map((i) => posePhoto(p, i))).size, 3);
    assert.equal(Object.keys(readFrames(p)).length, 3);
  }
  const legacy = { main: "original" };
  assert.equal(posePhoto(legacy, 2), "original");
  assert.equal(posePhoto(legacy, 3), "");
  const one = { main: "closed", closed: "closed" };
  assert.equal(availableOpen(one, 2), 3);
  assert.equal(posePhoto(one, 2), "");
  assert.equal(availableOpen({ ...one, opened: "opened" }, 1), 1);
  assert.throws(
    () => readFrames({ ...one, framing: '{"half":[0,0,1,1]}' }),
    /校准/,
  );
});

test("整幅一次绘制，收向左或右只平移原照片的两边", () => {
  const source = { width: 100, height: 60 };
  const calls = [];
  const ctx = { drawImage: (...args) => calls.push(args) };
  drawPair(ctx, source, 500, 300, 1, [10, 78]);
  assert.deepEqual(calls.pop(), [source, 0, 0, 500, 300]);
  drawPair(ctx, source, 500, 300, 2, [10, 78]);
  drawPair(ctx, source, 500, 300, 3, [10, 78]);
  assert.deepEqual(calls, [
    [source, 0, 0, 10, 60, 0, 0, 50, 300],
    [source, 78, 0, 22, 60, 50, 0, 110, 300],
    [source, 0, 0, 10, 60, 340, 0, 50, 300],
    [source, 78, 0, 22, 60, 390, 0, 110, 300],
  ]);
});

test("透窗区来自真实透明度或当前照片的独立校准", () => {
  const data = new Uint8ClampedArray(400);
  const image = { data, width: 100, height: 1 };
  assert.throws(() => findGap(image), /可见/);
  data.fill(255, 8, 44);
  data.fill(255, 280, 388);
  assert.deepEqual(findGap(image), [11, 70]);
  assert.deepEqual(initialBounds("half"), [0, 0, 1, 1, 0.28, 0.72]);
  assert.deepEqual(initialBounds("closed"), [0, 0, 1, 1]);
  const box = [0.1, 0, 0.5, 1, 0.2, 0.7];
  assert.deepEqual(
    adjustBounds(box, "gapLeft", 0.05).map((v) => Math.round(v * 100)),
    [10, 0, 50, 100, 30, 70],
  );
  assert(adjustBounds(box, "gapRight", -1)[5] > box[4]);
});
