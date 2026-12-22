import test from "node:test";
import assert from "node:assert/strict";
import { photoAdvice } from "../../apps/web/src/features/catalog/room-photo.js";

test("实拍提醒区分尺寸、曝光及透明像素，允许清晰竖照", () => {
  const tips = (levels, w = 600) =>
    photoAdvice(
      w,
      1100,
      levels.flatMap((v) => [v, v, v, v < 0 ? 0 : 255]),
    ).tips;
  assert.deepEqual(tips([0, 170, 138, 255]), []);
  assert.match(tips([130], 599)[0], /600/);
  assert.match(tips([0, 20, 125, -1])[0], /偏暗/);
  assert.match(tips([255, 139])[0], /过亮/);
  assert.match(tips([-1])[0], /透明/);
});
