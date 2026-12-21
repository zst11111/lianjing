import { mergeProduct } from "../../apps/web/src/features/catalog/merge.js";
import test from "node:test";
import assert from "node:assert/strict";
import { initial } from "../../apps/web/src/features/domain/samples.js";
import {
  defaults,
  updateStyle,
} from "../../apps/web/src/features/domain/styles.js";
import {
  preset,
  frame,
  themes,
  layouts,
  bottom,
  W,
  H,
} from "../../apps/web/src/features/rooms/layout.js";
import { mount } from "../../apps/web/src/features/tryon/mount.js";

test("每次接待均创建独立的样式和预览记录", () => {
  const first = initial(),
    next = initial();
  first.style.tint = 3;
  first.versions[0].style.open = 3;
  assert.equal(next.style.tint, undefined);
  assert.equal(next.versions[0].style.open, 2);
});
test("布帘、纱帘和帘头的试色互不覆盖", () => {
  const style = defaults();
  const select = (key, value) => updateStyle(style, key, value, true);
  select("valanceTint", 0);
  select("sheerTint", 3);
  select("tint", 5);
  assert.equal(style.valanceTint, 0);
  assert.equal(style.sheerTint, 3);
  select("valanceTint", null);
  assert.equal(style.valanceTint ?? style.tint, 5);
});
test("纱帘开合只调整自身绑带，恢复双层时保留选择", () => {
  const style = { ...defaults(), open: 1, tie: 1 };
  updateStyle(style, "layers", 2, true);
  assert.equal(style.sheer, 3);
  updateStyle(style, "sheerTie", 2, true);
  assert.equal(style.sheer, 2);
  updateStyle(style, "sheerKind", 3, true);
  updateStyle(style, "layers", 1, true);
  updateStyle(style, "layers", 2, true);
  assert.equal(style.sheerKind, 3);
  assert.equal(style.sheerTie, 2);
  updateStyle(style, "sheer", 3, true);
  assert.equal(style.sheerTie, 1);
  assert.equal(style.open, 1);
  assert.equal(style.tie, 1);
});
test("所有样板间共享水平帘顶，帘长落在墙脚以内", () => {
  for (const theme of themes)
    for (const index of layouts.keys()) {
      const room = preset(theme, index);
      const rect = frame(room);
      const { x, y, width, height } = mount(rect, W, H, room);
      assert(x >= 0 && width > 0 && x + width <= W);
      assert(y > 0 && y <= Math.round(rect[1] * H));
      assert.equal(y + height, bottom(room) - 1);
    }
});
test("实拍窗户靠近两侧时图层不超出画布", () => {
  for (const x of [0, 0.8]) {
    const box = mount([x, 0.05, 0.2, 0.9], 1000, 800);
    assert(box.x >= 0 && box.x + box.width <= 1000);
    assert(box.y >= 0 && box.y + box.height <= 800);
  }
});

test("合并其他设备的新增商品，拒绝覆盖同款的并发修改", () => {
  const item = { id: "one", code: "A" };
  const other = { id: "two", code: "B" };
  const edited = { ...item, code: "C" };
  assert.deepEqual(mergeProduct([item], [other, item], item.id, edited), [
    edited,
    other,
  ]);
  assert.deepEqual(
    mergeProduct([item], [{ code: "A", id: "one" }], item.id, edited),
    [edited],
  );
  assert.deepEqual(mergeProduct([item], [other, item], item.id, null), [other]);
  assert.throws(() => mergeProduct([item], [edited], item.id, null), /修改/);
});
