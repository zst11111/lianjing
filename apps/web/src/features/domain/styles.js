const modes = ["照样试装", "只换花色", "只改挂法"];
const options = {
  tie: ["照原样", "竖直放下", "绑带挽起"],
  open: ["照原样", "全开", "半拉", "全闭"],
  side: ["照原样", "对开", "收向左", "收向右"],
  layers: ["照原样", "单层布帘", "布帘＋纱帘"],
  sheer: ["照原样", "全开", "半拉", "全闭"],
};
const labels = {
  tie: "收束",
  open: "布帘开合",
  side: "方向",
  layers: "层次",
  sheer: "纱帘开合",
};
const defaults = () => ({ tie: 0, open: 0, side: 0, layers: 0, sheer: 0 });
const styleLine = (s) =>
  Object.keys(labels)
    .filter((k) => s[k])
    .map((k) => labels[k] + " · " + options[k][s[k]])
    .join("，") || "沿用整幅实拍";

// The style identifiers also appear in data-do attributes and the sample catalog.
const FULLY_OPEN = 1,
  HALF_OPEN = 2,
  STRAIGHT = 1,
  TIED = 2,
  DOUBLE_LAYER = 2,
  CLOSED = 3;

/** Apply a single selection. A null valanceTint follows the cloth, while 0 pins its original color. */
export function updateStyle(style, field, value, isLocal, hasPresets = false) {
  if (isLocal || hasPresets) {
    if (field === "open" && value === FULLY_OPEN && style.tie === TIED)
      style.tie = STRAIGHT;
    if (field === "tie" && value === TIED && style.open === FULLY_OPEN)
      style.open = HALF_OPEN;
  }
  if (isLocal) {
    if (field === "layers" && value === DOUBLE_LAYER && !style.sheer)
      style.sheer = CLOSED;
    if (field === "sheerTie" && value === TIED) style.sheer = HALF_OPEN;
    if (field === "sheer" && value !== HALF_OPEN) style.sheerTie = STRAIGHT;
  } else if (field === "layers" && value !== DOUBLE_LAYER) style.sheer = 0;
  style[field] = value;
}
export { defaults, labels, modes, options, styleLine };
