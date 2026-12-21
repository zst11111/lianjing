import { workerSource } from "../../services/assets.js";
import { canvas } from "./canvas.js";

function predict(im, task) {
  const scale = Math.min(481 / Math.max(im.width, im.height), 1);
  const w = Math.round(im.width * scale),
    h = Math.round(im.height * scale);
  if (Math.min(w, h) < 64) throw Error("照片过窄或过小");
  const g = canvas(w, h).getContext("2d");
  g.drawImage(im, 0, 0, w, h);
  const pixels = g.getImageData(0, 0, w, h).data.buffer;
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerSource());
    const finish = (error, data) => {
      clearTimeout(timer);
      worker.terminate();
      task.cancel = null;
      if (error) reject(Error("识别暂不可用"));
      else resolve(data);
    };
    const timer = setTimeout(() => finish(true), 45000);
    task.cancel = () => finish(true);
    worker.onerror = (e) => finish(e.message || true);
    worker.onmessage = (e) => finish(e.data.error, e.data);
    worker.postMessage({ w, h, pixels }, [pixels]);
  });
}
// ADE20K semantic classes. Keep the original pixels for objects in front of the window.
const front = new Set([
  8, 11, 13, 16, 18, 20, 24, 25, 31, 32, 34, 36, 37, 40, 42, 45, 46, 58, 63, 65,
  67, 68, 70, 76, 90, 98, 99, 100, 111, 126, 136,
]);
function decode({ width: w, height: h, result: map }) {
  const c = canvas(w, h),
    ctx = c.getContext("2d"),
    pixels = ctx.createImageData(w, h);
  const windows = new Uint8Array(w * h);
  for (let i = 0; i < map.length; i++) {
    if (front.has(map[i])) pixels.data[4 * i + 3] = 255;
    if (map[i] === 9 || map[i] === 64) windows[i] = 1;
  }
  ctx.putImageData(pixels, 0, 0);
  const objects = [],
    stack = [];
  for (let i = 0; i < w * h; i++) {
    if (!windows[i]) continue;
    let l = w,
      r = 0,
      t = h,
      b = 0,
      count = 0;
    stack.push(i);
    windows[i] = 0;
    while (stack.length) {
      const j = stack.pop(),
        x = j % w,
        y = (j / w) | 0;
      l = Math.min(x, l);
      r = Math.max(x, r);
      t = Math.min(t, y);
      b = Math.max(b, y);
      count++;
      for (const n of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w])
        if (windows[n]) {
          windows[n] = 0;
          stack.push(n);
        }
    }
    if (count > w * h * 0.007 && r - l > w * 0.065 && b - t > h * 0.12)
      objects.push({
        count,
        rect: [l / w, t / h, (r - l + 1) / w, (b - t + 1) / h],
      });
  }
  return {
    oldCurtain: map.reduce((n, k) => n + (k === 19), 0) > w * h * 0.035,
    mask: c,
    frames: objects
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((o) => o.rect),
  };
}

export { decode, predict };
