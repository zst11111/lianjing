import { availableOpen } from "@lianjing/shared/catalog";
import { uid } from "../../utils/id.js";
import { defaults } from "./styles.js";

// Whole reference photographs are for the catalogue only. The three
// neutral transparent assets below are independent full-width poses.
const examplePoses = {
  framing: JSON.stringify({
    opened: [0.011, 0.018, 0.978, 0.96],
    half: [0.019, 0.024, 0.962, 0.952],
    closed: [0.022, 0.024, 0.956, 0.951],
  }),
  opened: "/samples/pair-open.png",
  half: "/samples/pair-half.png",
  closed: "/samples/pair-closed.png",
};
const curtainPhotos = [
  [
    "sand",
    "暖砂亚麻",
    "beige-curtains-hang-over-a-window-with-a-lamp-mV8h5SOM8g8",
  ],
  ["stone", "岩灰柔缎", "two-grey-curtains-hang-over-a-window-2OBBekMc3Tc"],
  [
    "navy",
    "深海藏青",
    "dark-blue-curtains-hang-from-a-rod-above-a-window-klsrZSfp51c",
  ],
  [
    "cream",
    "奶油杏白",
    "cream-curtains-hang-over-a-window-in-a-room-pr6A8BOpM14",
  ],
  ["mist", "银雾浅灰", "two-light-gray-curtains-hang-on-a-window-SxDIyQuSPDs"],
  ["slate", "烟蓝织纹", "two-grey-curtains-hang-covering-a-window-C0MjwuLb5l8"],
  [
    "pearl",
    "珍珠米白",
    "cream-colored-curtains-hang-from-a-black-rod-JNbm7sCaLHE",
  ],
].map(([id, name, slug]) => ({
  id,
  name,
  main: "/samples/" + id + ".jpg",
  author: "GLOBALDSIO IT SOLUTION",
  url: "https://unsplash.com/photos/" + slug,
  license: "https://unsplash.com/license",
  cc: "Unsplash License",
  note: "整幅图仅供选色参考。试挂采用同一组全开、半拉、全闭的整幅示例分别上色，非该款实拍。",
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
  ...examplePoses,
  sampleColor: [
    null,
    "#77716b",
    "#29344a",
    "#dfd1bd",
    "#afaead",
    "#69717c",
    "#e2dccf",
  ][i],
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
  main: i ? "/samples/look" + i + ".png" : "/samples/after.png",
  detail: "/samples/" + i + ".png",
  ...examplePoses,
  sampleColor: [
    "#c6ab89",
    "#909b82",
    "#976547",
    "#e4e1de",
    "#8390a1",
    "#b7827e",
  ][i],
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
  half: { label: "半拉垂放", open: 2, sheer: 1 },
  open: { label: "全开", open: 1, sheer: 1 },
  closed: { label: "全闭", open: 3, sheer: 1 },
  sheer: { label: "合上白纱", open: 2, sheer: 3 },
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
  const { open, sheer } = previews[key];
  return { open, side: 1, layers: 2, sheer };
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
    style: {
      ...(versions[0]?.style || defaults()),
      ...(!versions.length && !product.sample
        ? { open: availableOpen(product) }
        : {}),
    },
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
