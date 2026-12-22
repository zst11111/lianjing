import test from "node:test";
import assert from "node:assert/strict";
import { drawPanel } from "../../apps/web/src/features/tryon/panel-geometry.js";
import { realProducts } from "../../apps/web/src/features/domain/samples.js";

// Record every visible interval, including reversed ones, in canvas coordinates.
function render(source, width, height, cutout) {
  const parts = [];
  let offset = 0,
    sign = 1;
  drawPanel(
    {
      save() {},
      restore() {
        offset = 0;
        sign = 1;
      },
      translate(x, y) {
        assert.equal(y, 0);
        offset = x;
      },
      scale(x, y) {
        assert.equal(y, 1);
        sign = x;
      },
      drawImage(img, ...args) {
        const [sx, sy, sw, sh, x, y, w, h] =
          args.length === 4 ? [0, 0, img.width, img.height, ...args] : args;
        assert.equal(sx, 0);
        assert.equal(sy, 0);
        assert.equal(sh, source.height);
        assert.ok(sw > 0 && sw <= source.width + 1e-8);
        assert.equal(y, 0);
        assert.equal(h, height);
        assert.ok(
          Math.abs(w - (sw * h) / sh) <= 0.51,
          "布料的横纵比例应一致，允许半像素取整",
        );
        const a = offset + sign * x,
          b = offset + sign * (x + w);
        parts.push([Math.min(a, b), Math.max(a, b)]);
      },
    },
    source,
    width,
    height,
    cutout,
  );
  assert.equal(parts[0][1], width);
  for (let i = 1; i < parts.length; i++)
    assert.equal(parts[i][1], parts[i - 1][0], "拼接处无空隙或重叠");
  assert.ok(parts.at(-1)[0] <= 0);
  return parts[0][1] - parts[0][0];
}

test("整帘参考和透明单片的可见宽度变化时保持帘长和褶皱比例", () => {
  const panels = realProducts.map(({ area: [l, t, r, b] }) => ({
    width: r - l,
    height: b - t,
  }));
  for (const source of [...panels, { width: 100, height: 400, cutout: true }]) {
    for (const height of [287, 564, 901]) {
      const spans = [53, 226, 420, 839].map((width) =>
        render(source, width, height, source.cutout),
      );
      assert.equal(new Set(spans).size, 1);
    }
  }
});
