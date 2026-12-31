const W = 1500,
  H = 1000,
  themes = [
    [
      "cream",
      "奶油风",
      "暖白墙面 · 浅木地板",
      "ivory",
      "large",
      "#f8f4ee",
      696,
    ],
    [
      "modern",
      "现代简约",
      "微水泥 · 深色木饰面",
      "gray",
      "full",
      "#3d4040",
      710,
    ],
    ["french", "法式", "精致线条 · 拼花地板", "ivory", "arch", "#fffaf1", 749],
    ["orient", "新中式", "胡桃木 · 格栅", "wood", "lattice", "#553b2d", 730],
    ["nordic", "北欧", "浅绿墙面 · 原木", "gray", "bay", "#f5f4ed", 738],
    ["loft", "工业风", "砖墙 · 哑黑窗框", "leather", "grid", "#2c3033", 722],
  ];
const parts = {
  ivory: ["奶油沙发", 565],
  gray: ["灰色沙发", 560],
  leather: ["皮沙发", 545],
  wood: ["木框沙发", 545],
  tree: ["橄榄树", 335],
  shelf: ["书架", 411],
  lamp: ["落地灯", 333],
  plant: ["盆栽", 206],
  table: ["茶几", 322],
  chair: ["单人椅", 226],
};
const types = {
  large: "大横窗",
  full: "落地窗",
  arch: "拱形窗",
  lattice: "中式格窗",
  bay: "飘窗",
  grid: "格子窗",
};
let serial = 0;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  copy = (o) => JSON.parse(JSON.stringify(o));
const put = (kind, x, y, scale = 1) => ({
  id: "piece" + ++serial,
  kind,
  x,
  y,
  scale,
  flip: false,
});
const design = (m) => themes.find((t) => t[0] === m.theme),
  bottom = (m) => design(m)[6];
const layouts = ["休闲客厅", "窗边阅读", "围坐会客"];
const papers = {
  original: ["原墙面", ""],
  linen: ["麦色亚麻", "#d1b58e"],
  mist: ["雾蓝细纹", "#99b6c2"],
  sage: ["青绿格纹", "#97aa98"],
  rose: ["浅杏花纹", "#e6bfa8"],
};
const walls = {
  cream: [114, 141, 1364, 534],
  modern: [85, 136, 1276, 560],
  french: [175, 153, 1145, 540],
  orient: [132, 139, 1240, 568],
  nordic: [61, 135, 1386, 573],
  loft: [87, 89, 1328, 613],
};
const sofas = ["ivory", "gray", "leather", "wood"];
function preset(t, variant = 0) {
  const [theme, , , sofa, type, color, floor] = t;
  const at = (x) => (["modern", "nordic", "loft"].includes(theme) ? W - x : x);
  const items = [
    put(
      ["orient", "loft"].includes(theme) ? "shelf" : "lamp",
      at(175),
      floor + 46,
    ),
    put(sofa, at(450), floor + 105),
    put("table", at(740), Math.min(961, floor + 236)),
    put("tree", at(1260), floor + 60),
  ];
  if (["french", "modern", "nordic"].includes(theme))
    items.push(put("chair", at(1090), Math.min(933, floor + 164)));
  const make = (kind, x, offset, scale) => put(kind, x, floor + offset, scale);
  const plan = {
    theme,
    variant,
    paper: "original",
    window: { type, color, x: theme === "french" ? 750 : at(838), scale: 1 },
    items,
  };
  if (variant === 1) {
    plan.window = { type: "bay", color, x: 865, scale: 0.95 };
    plan.items = [
      make("shelf", 219, 48),
      make("chair", 516, 139, 1.23),
      make("lamp", 1288, 46),
      make("plant", 1088, 96),
      make("table", 863, 201, 0.8),
    ];
  }
  if (variant === 2) {
    plan.window = { type: "full", color, x: 544, scale: 0.86 };
    plan.items = [
      make("tree", 187, 59),
      make(sofa, 1010, 99, 1.1),
      make("chair", 437, 135, 1.06),
      make("table", 767, 208),
      make("plant", 1367, 125, 0.91),
    ];
  }
  return plan;
}
function shape(m) {
  const a = m.window;
  const [width, height, offset] = {
    large: [716, 361, 153],
    full: [695, 515, 12],
    arch: [465, 480, 64],
    lattice: [655, 380, 135],
    bay: [724, 380, 132],
    grid: [670, 464, 59],
  }[a.type];
  const w = width * a.scale,
    h = Math.min(height, bottom(m) - offset - 142);
  return {
    x: clamp(a.x, 148 + w / 2, W - 148 - w / 2) - w / 2,
    y: bottom(m) - offset - h,
    w,
    h,
  };
}
// The editable scene and the bundled quick previews share a single layout.
function showroomLayout() {
  const layout = preset(themes.find(([id]) => id === "cream"));
  layout.window = { type: "full", color: "#614831", scale: 1, x: 750 };
  layout.items.find((item) => item.kind === "ivory").x = 319;
  layout.items.find((item) => item.kind === "tree").x = 1320;
  return layout;
}
function frame(scene) {
  const { x, y, w, h } = shape(scene);
  return [x / W, y / H, w / W, h / H];
}
function curtainBounds(scene) {
  const { y } = shape(scene);
  // The window glass ends above the floor. Anchor the drop to the room instead.
  return [
    Math.max(walls[scene.theme][1] + 9, y - 40) / H,
    (bottom(scene) - 1) / H,
  ];
}

export {
  H,
  W,
  bottom,
  clamp,
  copy,
  curtainBounds,
  design,
  frame,
  layouts,
  papers,
  parts,
  preset,
  put,
  shape,
  showroomLayout,
  sofas,
  themes,
  types,
  walls,
};
