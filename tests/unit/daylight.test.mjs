import test from "node:test";
import assert from "node:assert/strict";
import {
  diffuseFolds,
  finish,
  normalize,
  reference,
} from "../../apps/web/src/features/tryon/daylight.js";
import {
  measureLight,
  relight,
} from "../../apps/web/src/features/tryon/lighting.js";

function image(width, height, pixel) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) data.set(pixel(x, y), (y * width + x) * 4);
  return { data, width, height };
}

test("同一块中性表面在冷暖灯光下校正到相近的日光基准，商品色偏调整有上限", () => {
  const preview = (r, b, fabric) => {
    const shot = image(20, 20, () => [r, 172, b, 255]);
    normalize(shot, reference(shot, fabric));
    finish(shot);
    return shot.data.slice(0, 3);
  };
  for (const fabric of [false, true]) {
    const warm = preview(189, 155, fabric);
    const cool = preview(155, 189, fabric);
    assert(Math.abs(warm[0] - cool[0]) < (fabric ? 24 : 16));
    assert(Math.abs(warm[2] - cool[2]) < (fabric ? 24 : 16));
  }
  const red = image(20, 20, () => [190, 35, 48, 255]);
  assert.deepEqual(reference(red, true).balance, [1, 1, 1]);
  const masked = image(20, 20, () => [250, 220, 220, 0]);
  assert.deepEqual(reference(masked), {
    balance: [1, 1, 1],
    exposure: 1,
    lift: 0,
  });
});

test("黑白明暗顺序保持一致，暗褶反差收敛，横向亮纹不串色", () => {
  const ramp = image(256, 1, (x) => [x, x, x, 255]);
  normalize(ramp, { balance: [1.12, 1, 0.88], exposure: 1.18, lift: 0.6 });
  finish(ramp);
  for (let i = 4; i < ramp.data.length; i++)
    assert(ramp.data[i] >= ramp.data[i - 4]);
  const drops = image(24, 2, (x, y) =>
    y ? [228, 211, 199, 255] : [x % 2 ? 150 : 30, 16, 22, 255],
  );
  const border = drops.data.slice(24 * 4);
  diffuseFolds(drops);
  assert(
    drops.data[4] < 150 && drops.data[0] > 30 && drops.data[4] > drops.data[0],
  );
  assert.deepEqual(drops.data.slice(24 * 4), border);
});

test("窗外只影响明暗，局部照明保持帘片位置和纱帘透明度", () => {
  const box = [0.25, 0.1, 0.5, 0.8];
  const read = (view) =>
    measureLight(
      image(100, 100, (x, y) => {
        if (x >= 25 && x < 75 && y >= 10 && y < 90) return view;
        return x < 50 ? [130, 130, 130, 255] : [175, 175, 175, 255];
      }),
      box,
    );
  const bright = read([200, 220, 110, 255]),
    dark = read([45, 45, 45, 255]);
  assert(bright.daylight > dark.daylight);
  assert.equal(bright.exposure, dark.exposure);
  assert(bright.direction > 0);
  const layer = image(100, 100, (x) => [
    115,
    115,
    115,
    x === 0 ? 0 : x === 1 ? 138 : 255,
  ]);
  const original = layer.data.slice();
  relight(layer, bright, [25, 10, 50, 80]);
  const value = (x) => layer.data[4 * (5000 + x)];
  assert(value(50) > value(90) && value(90) > value(10));
  assert.equal(value(50), layer.data[4 * 5050 + 1]);
  finish(layer);
  for (let i = 3; i < original.length; i += 4)
    assert.equal(layer.data[i], original[i]);
  assert.deepEqual(layer.data.slice(0, 4), original.slice(0, 4));
});

test("先给独立图层统一调色与合成后统一调色相差不超过一级", () => {
  const grade = (rgb) => {
    const pixel = image(1, 1, () => [...rgb, 255]);
    finish(pixel);
    return Array.from(pixel.data.slice(0, 3));
  };
  const mix = (a, b, alpha) =>
    a.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)));
  const room = [211, 180, 164],
    sheer = [94, 150, 186];
  for (const alpha of [0, 0.2, 0.5, 0.72, 1]) {
    const direct = grade(mix(sheer, room, alpha));
    const split = mix(grade(sheer), grade(room), alpha);
    assert(direct.every((n, i) => Math.abs(n - split[i]) <= 1));
  }
});
