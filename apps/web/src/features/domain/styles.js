const modes = ["照样试装", "只换花色", "只改挂法"];
const options = {
  open: ["照原样", "全开", "半拉", "全闭"],
  side: ["照原样", "对开", "收向左", "收向右"],
  layers: ["照原样", "单层布帘", "布帘＋纱帘"],
  sheer: ["照原样", "全开", "半拉", "全闭"],
};
const labels = {
  open: "布帘开合",
  side: "方向",
  layers: "层次",
  sheer: "纱帘开合",
};
const defaults = () => ({ open: 0, side: 0, layers: 0, sheer: 0 });
const styleLine = (s) =>
  Object.keys(labels)
    .filter((k) => s[k])
    .map((k) => labels[k] + " · " + options[k][s[k]])
    .join("，") || "沿用整幅实拍";

// The style identifiers also appear in data-do attributes and the sample catalog.
const DOUBLE_LAYER = 2,
  CLOSED = 3;

/** Apply a single selection. A null valanceTint follows the cloth, while 0 pins its original color. */
export function updateStyle(style, field, value, isLocal) {
  if (field === "layers") {
    if (isLocal && value === DOUBLE_LAYER && !style.sheer) style.sheer = CLOSED;
    if (!isLocal && value !== DOUBLE_LAYER) style.sheer = 0;
  }
  style[field] = value;
}
export { defaults, labels, modes, options, styleLine };
