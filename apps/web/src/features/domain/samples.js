import { uid } from "../../utils/id.js";
import { defaults } from "./styles.js";

const realSources = [
  {
    id: "b183",
    name: "酒红拼花",
    author: "Zohasheikh",
    cc: "CC BY-SA 4.0",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    url: "https://commons.wikimedia.org/wiki/File:Traditional_Indian_Red_Curtains.jpg",
    note: "挂环、叶纹横带与几何织边。仅拍到上半幅，样片下摆为示意。",
    main: "/samples/b183.jpg",
  },
  {
    id: "a85",
    name: "橄榄花影",
    author: "JIP",
    cc: "CC BY-SA 4.0",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    url: "https://commons.wikimedia.org/wiki/File:Curtains_at_Alpen_Adria_Stadthotel.jpg",
    note: "酒店阳台门的花卉外帘与白纱。注意花型大小及原图的暖光。",
    main: "/samples/a85.jpg",
  },
  {
    id: "a120",
    name: "青黛连菱",
    author: "Øyvind Holmstad",
    cc: "CC BY-SA 4.0",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    url: "https://commons.wikimedia.org/wiki/File:Gardiner_gr%C3%B8nn_B_W.JPG",
    note: "深青色连续菱纹。附同款远景，可检查图案的疏密。",
    main: "/samples/a120.jpg",
  },
  {
    id: "a119",
    name: "青黛连菱 · 远景",
    author: "Øyvind Holmstad",
    cc: "CC BY-SA 4.0",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    url: "https://commons.wikimedia.org/wiki/File:Gardiner_gr%C3%B8nn_A_W.JPG",
    note: "同款窗帘的另一视角。",
    main: "/samples/a119.jpg",
  },
  {
    id: "b178",
    name: "素色叶脉",
    author: "Øyvind Holmstad",
    cc: "CC BY-SA 4.0",
    license: "https://creativecommons.org/licenses/by-sa/4.0/",
    url: "https://commons.wikimedia.org/wiki/File:Stuegardiner_med_l%C3%B8vm%C3%B8nster_W.JPG",
    note: "叶片线条与透光纹理的近照。",
    main: "/samples/b178.jpg",
  },
  {
    id: "b31",
    name: "彩蝶薄纱",
    author: "Fr Maxim Massalitin",
    cc: "CC BY-SA 2.0",
    license: "https://creativecommons.org/licenses/by-sa/2.0/",
    url: "https://commons.wikimedia.org/wiki/File:Curtain_with_butterfly_motifs.jpg",
    note: "局部拍摄，适合测试透光和蝶形图案。",
    main: "/samples/b31.jpg",
  },
  {
    id: "c5",
    name: "复古帘幔",
    author: "Howie Luvzus",
    cc: "CC BY 2.0",
    license: "https://creativecommons.org/licenses/by/2.0/",
    url: "https://commons.wikimedia.org/wiki/File:1850s_House_Red_Drapes.jpg",
    note: "新奥尔良历史住宅博物馆的双窗红色帘幔，适合测试对称结构。",
    main: "/samples/c5.jpg",
  },
  {
    id: "a114",
    name: "暖橙花团",
    author: "Raumi75",
    cc: "CC BY-SA 3.0",
    license: "https://creativecommons.org/licenses/by-sa/3.0/",
    url: "https://commons.wikimedia.org/wiki/File:Flaechenvorhang.jpg",
    note: "平板轨道帘。测试大花型的间距和面板拼接。",
    main: "/samples/a114.jpg",
  },
  {
    id: "d2",
    name: "阳台客厅",
    author: "Shixart1985",
    cc: "CC BY 2.0",
    license: "https://creativecommons.org/licenses/by/2.0/",
    url: "https://commons.wikimedia.org/wiki/File:Modern_living_room_with_stylish_furniture_and_a_view_of_the_outdoors_in_a_cozy_apartment_setting.jpg",
    note: "已有深色旧帘，含 3 款 AI 试装",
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
const realRoom = realSources[8].main;
const realProducts = [0, 1, 2, 4, 5, 6, 7].map((pos, i) => {
  const ref = realSources[pos];
  return {
    id: "ref" + i,
    name: ref.name,
    code: "R-00" + (i + 1),
    main: ref.main,
    sample: true,
    reference: ref.id,
    ...(i === 2 ? { extra: realSources[3].main } : {}),
  };
});
const refByFile = (src) => realSources.find((r) => r.main === src);
function trialHome() {
  const versions = realProducts.slice(0, 3).map((product) => ({
    product,
    mode: 0,
    note: "",
    sample: true,
    src: "/samples/" + sampleSets[product.id].half + ".png",
  }));
  return {
    id: uid(),
    room: realRoom,
    title: "阳台客厅",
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
// A sample is a complete pre-rendered scene. Never overlay fabric or synthesize a missing view.
const previews = {
  half: { label: "半拉垂放", tie: 1, open: 2, sheer: 1 },
  tie: { label: "绑带挽起", tie: 2, open: 2, sheer: 1 },
  open: { label: "全开", tie: 1, open: 1, sheer: 1 },
  closed: { label: "全闭", tie: 1, open: 3, sheer: 1 },
  sheer: { label: "合上白纱", tie: 1, open: 2, sheer: 3 },
};
const sampleSets = {
  ref0: {
    half: "trial0",
    tie: "style0-tie",
    open: "style0-open",
    closed: "style0-closed",
    sheer: "style0-sheer",
  },
  ref1: {
    half: "style1-half",
    tie: "trial1",
    open: "style1-open",
    closed: "style1-closed",
  },
  ref2: {
    half: "style2-half",
    tie: "trial2",
    open: "style2-open",
    closed: "style2-closed",
  },
};
function sampleStyle(key) {
  const { tie, open, sheer } = previews[key];
  return { tie, open, side: 1, layers: 2, sheer };
}
function initial(
  room = realRoom,
  title = "阳台客厅",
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
  realSources,
  refByFile,
  sampleRoom,
  sampleSets,
  sampleStyle,
  samples,
};
