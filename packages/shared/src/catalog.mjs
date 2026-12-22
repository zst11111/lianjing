// Shared by the browser bundle and the store server.
export const photoLimitMB = 15;
export const photoLimitBytes = photoLimitMB * 1024 * 1024;

// The cover is kept for older clients. Only keyed photos define a pose.
export const poses = [
  { key: "opened", label: "全开" },
  { key: "half", label: "半拉" },
  { key: "closed", label: "全闭" },
];
export const imageKeys = [
  "main",
  "detail",
  "extra",
  ...poses.map((p) => p.key),
];
export const productKeys = ["id", "name", "code", ...imageKeys, "framing"];

export const hasPoses = (product) => poses.some(({ key }) => product[key]);
export const posePhoto = (product, open) =>
  product[poses[open - 1]?.key] ||
  (open === 2 && !hasPoses(product) ? product.main : "");
export const availableOpen = (product, open) => {
  if (open && posePhoto(product, open)) return open;
  return [2, 1, 3].find((i) => posePhoto(product, i));
};

// Boxes are [left, top, width, height] in the source photo. Two optional
// numbers mark the window gap relative to the selected box. Empty means alpha.
export function readFrames(product) {
  if (!product.framing) return {};
  const invalid = () => {
    throw Error("请重新校准整幅窗帘的边界");
  };
  let frames;
  try {
    frames = JSON.parse(product.framing);
  } catch {
    invalid();
  }
  if (
    !frames ||
    Array.isArray(frames) ||
    typeof frames !== "object" ||
    product.framing.length > 1300
  )
    invalid();
  for (const [key, rect] of Object.entries(frames)) {
    if (
      !poses.some((p) => p.key === key) ||
      !product[key] ||
      !Array.isArray(rect) ||
      ![4, 6].includes(rect.length) ||
      !rect.every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
    )
      invalid();
    const [x, y, w, h, l, r] = rect;
    if (
      w < 0.049 ||
      h < 0.049 ||
      x + w > 1.000001 ||
      y + h > 1.000001 ||
      (rect.length === 6 && (key === "closed" || l <= 0 || r >= 1 || l >= r))
    )
      invalid();
  }
  return frames;
}
