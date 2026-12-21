import { localImage } from "../../services/assets.js";
import { H, W, themes } from "./layout.js";

const photos = {},
  sprites = {};
let ready;
function loadRoomAssets() {
  if (!ready)
    ready = Promise.all(
      [...themes.map((t) => t[0]), "outside", "seat", "items"].map(
        async (id) => {
          const file =
            "/rooms/" + id + (["seat", "items"].includes(id) ? ".png" : ".jpg");
          const im = new Image();
          im.src = localImage(file);
          await im.decode();
          photos[id] = im;
        },
      ),
    )
      .then(() => {
        extract(photos.seat, 2, ["ivory", "gray", "leather", "wood"]);
        extract(photos.items, 3, [
          "tree",
          "shelf",
          "lamp",
          "plant",
          "table",
          "chair",
        ]);
      })
      .catch((e) => {
        ready = null;
        console.error(e);
        throw Error("样板间素材未加载，请重新打开完整的内测版。");
      });
  return ready;
}
function surface(w = W, h = H) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function extract(im, n, keys) {
  const w = im.naturalWidth,
    h = im.naturalHeight,
    src = surface(w, h),
    ctx = src.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(im, 0, 0);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const bounds =
    n === 2
      ? [
          [0, 0.5, 1],
          [0, 0.5, 1],
        ]
      : [
          [0, 1 / 3, 2 / 3, 1],
          [0, 0.5, 1],
        ];
  keys.forEach((key, i) => {
    const col = i % n,
      row = Math.floor(i / n);
    const x1 = Math.round(bounds[0][col] * w),
      y1 = Math.round(bounds[1][row] * h);
    const x2 = Math.round(bounds[0][col + 1] * w),
      y2 = Math.round(bounds[1][row + 1] * h);
    let l = x2,
      t = y2,
      r = x1,
      b = y1;
    for (let y = y1; y < y2; y++)
      for (let x = x1; x < x2; x++) {
        if (pixels[(y * w + x) * 4 + 3] > 60) {
          l = Math.min(l, x);
          r = Math.max(r, x);
          t = Math.min(t, y);
          b = Math.max(b, y);
        }
      }
    const c = surface(r - l + 1, b - t + 1);
    c.getContext("2d").drawImage(im, -l, -t);
    sprites[key] = c;
  });
}

export { loadRoomAssets, photos, sprites, surface };
