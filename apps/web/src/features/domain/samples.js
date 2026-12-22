import { uid } from "../../utils/id.js";
import { defaults } from "./styles.js";

// Each catalogue entry points to a complete front view. The fabric rectangle
// is measured in the 440px-wide proof, below the hardware and above the floor.
const curtainPhotos = [
  [
    "sand",
    "暖砂亚麻",
    "beige-curtains-hang-over-a-window-with-a-lamp-mV8h5SOM8g8",
    [85, 86, 203, 493],
  ],
  [
    "stone",
    "岩灰柔缎",
    "two-grey-curtains-hang-over-a-window-2OBBekMc3Tc",
    [100, 55, 211, 365],
  ],
  [
    "navy",
    "深海藏青",
    "dark-blue-curtains-hang-from-a-rod-above-a-window-klsrZSfp51c",
    [106, 56, 211, 369],
  ],
  [
    "cream",
    "奶油杏白",
    "cream-curtains-hang-over-a-window-in-a-room-pr6A8BOpM14",
    [109, 57, 208, 363],
  ],
  [
    "mist",
    "银雾浅灰",
    "two-light-gray-curtains-hang-on-a-window-SxDIyQuSPDs",
    [86, 48, 195, 422],
  ],
  [
    "slate",
    "烟蓝织纹",
    "two-grey-curtains-hang-covering-a-window-C0MjwuLb5l8",
    [85, 48, 197, 423],
  ],
  [
    "pearl",
    "珍珠米白",
    "cream-colored-curtains-hang-from-a-black-rod-JNbm7sCaLHE",
    [94, 43, 205, 424],
  ],
].map(([id, name, slug, area]) => ({
  id,
  name,
  area,
  main: "/samples/" + id + ".jpg",
  author: "GLOBALDSIO IT SOLUTION",
  url: "https://unsplash.com/photos/" + slug,
  license: "https://unsplash.com/license",
  cc: "Unsplash License",
  note: "整幅正面示例。试挂取一侧从杆下到下摆的布面，配件独立展示。名称和材质仅供门店演示。",
}));
const roomSources = [
  {
    id: "d2",
    name: "阳台客厅",
    author: "Shixart1985",
    cc: "CC BY 2.0",
    license: "https://creativecommons.org/licenses/by/2.0/",
    url: "https://commons.wikimedia.org/wiki/File:Modern_living_room_with_stylish_furniture_and_a_view_of_the_outdoors_in_a_cozy_apartment_setting.jpg",
    note: "已有深色旧帘，仅供空间参考",
    main: "/samples/d2.jpg",
  },
  {
    id: "d0",
    name: "湖景客厅",
    author: "Shixart1985",
    cc: "CC BY 2.0",
    license: "https://creativecommons.org/licenses/by/2.0/",
    url: "https://commons.wikimedia.org/wiki/File:Modern_living_room_with_large_windows_showing_view_of_trees_and_lake_in_daylight.jpg",
    note: "大面积玻璃门与强逆光",
    main: "/samples/d0.jpg",
  },
  {
    id: "d1",
    name: "红砖公寓",
    author: "Scott Webb",
    cc: "CC0 1.0",
    license: "https://creativecommons.org/publicdomain/zero/1.0/",
    url: "https://commons.wikimedia.org/wiki/File:Apartment-1851201_960_720.jpg",
    note: "转角分格窗与座椅遮挡",
    main: "/samples/d1.jpg",
  },
  {
    id: "d3",
    name: "伦敦公寓",
    author: "Alexander Pemberton (socios)",
    cc: "CC0 1.0",
    license: "https://creativecommons.org/publicdomain/zero/1.0/",
    url: "https://commons.wikimedia.org/wiki/File:Coffee_table_corner_in_a_London_apartment_(Unsplash).jpg",
    note: "斜拍落地窗与前景单椅",
    main: "/samples/d3.jpg",
  },
  {
    id: "d4",
    name: "斜顶客厅",
    author: "Shixart1985",
    cc: "CC BY 2.0",
    license: "https://creativecommons.org/licenses/by/2.0/",
    url: "https://commons.wikimedia.org/wiki/File:A_stylish_living_area_features_a_modern_kitchen,_comfortable_seating,_and_large_windows_allowing_ample_natural_ligh.jpg",
    note: "侧面多窗与沙发遮挡",
    main: "/samples/d4.jpg",
  },
];
const realRoom = "/samples/showroom.jpg";
const realProducts = curtainPhotos.map((photo, i) => ({
  id: "ref" + i,
  name: photo.name,
  code: "R-00" + (i + 1),
  main: photo.main,
  sample: true,
  reference: photo.id,
  area: photo.area,
}));
const refByFile = (src) =>
  curtainPhotos.find((r) => r.main === src) ||
  roomSources.find((r) => r.main === src);
function trialHome() {
  const versions = realProducts.slice(0, 3).map((product) => ({
    product,
    mode: 0,
    note: "",
    sample: true,
    src: "/samples/" + sampleSets[product.id].half + ".jpg",
  }));
  return {
    id: uid(),
    room: realRoom,
    title: "落地窗客厅",
    product: versions[0].product,
    mode: 0,
    note: "",
    versions,
    index: 0,
  };
}
const sampleRoom = "/samples/room.png";
const samples = [
  "燕麦亚麻",
  "鼠尾草绿",
  "焦糖丝绒",
  "云雾白纱",
  "烟雨蓝灰",
  "干枯玫瑰",
].map((name, i) => ({
  id: "s" + i,
  name,
  code: "LJ-00" + (i + 1),
  main: "/samples/" + i + ".png",
  sample: true,
}));
const demo = (p, mode) =>
  !p?.sample
    ? null
    : mode === 0
      ? p.id === "s0"
        ? "/samples/after.png"
        : "/samples/look" + p.id[1] + ".png"
      : mode === 2 && p.id === "s0"
        ? "/samples/look6.png"
        : null;
const classicHome = () => ({
  versions: samples.map((product) => ({
    src: demo(product, 0),
    product,
    note: "",
    sample: true,
  })),
});
// Quick previews are rendered by scripts/render-samples.mjs using the same app layers.
const previews = {
  half: { label: "半拉垂放", tie: 1, open: 2, sheer: 1 },
  tie: { label: "绑带挽起", tie: 2, open: 2, sheer: 1 },
  open: { label: "全开", tie: 1, open: 1, sheer: 1 },
  closed: { label: "全闭", tie: 1, open: 3, sheer: 1 },
  sheer: { label: "合上白纱", tie: 1, open: 2, sheer: 3 },
};
const sampleSets = Object.fromEntries(
  realProducts
    .slice(0, 3)
    .map((p) => [
      p.id,
      Object.fromEntries(
        Object.keys(previews).map((key) => [key, p.reference + "-" + key]),
      ),
    ]),
);
function sampleStyle(key) {
  const { tie, open, sheer } = previews[key];
  return { tie, open, side: 1, layers: 2, sheer };
}
function initial(
  room = realRoom,
  title = "落地窗客厅",
  product = realProducts[0],
) {
  const versions =
    room === realRoom
      ? trialHome().versions
      : room === sampleRoom
        ? classicHome().versions
        : [];
  versions.forEach((v, i) =>
    Object.assign(v, {
      num: i + 1,
      style: defaults(),
      source: v.product,
      target: "主要窗户",
      status: "预制示例",
    }),
  );
  if (room === realRoom)
    versions.forEach((v) => {
      v.preview = "half";
      v.style = sampleStyle(v.preview);
    });
  return {
    room,
    title,
    versions,
    index: versions.length ? 0 : -1,
    next: versions.length + 1,
    product: versions[0]?.product || product,
    source: versions[0]?.product || product,
    style: { ...(versions[0]?.style || defaults()) },
    intent: 0,
    note: "",
    target: "主要窗户",
  };
}

export {
  initial,
  previews,
  realProducts,
  realRoom,
  roomSources,
  refByFile,
  sampleRoom,
  sampleSets,
  sampleStyle,
  samples,
};
