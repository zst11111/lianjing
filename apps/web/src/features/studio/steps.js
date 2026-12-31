import { posePhoto, poses, readFrames } from "@lianjing/shared/catalog";
import { choices, sourceLine } from "../catalog/views.js";
import { refByFile } from "../domain/samples.js";
import { labels, options } from "../domain/styles.js";
import { localImage } from "../../services/assets.js";
import { same, studio } from "./session.js";
import { steps, display, roomModel } from "./journey.js";
import { TryOn } from "../tryon/preview.js";
import {
  colors,
  rods,
  valances,
  sheerKinds,
  sheerColors,
  openings,
} from "../tryon/options.js";
import { loadRoomAssets, surface } from "../rooms/assets.js";
import { draw } from "../rooms/scene.js";
import { themes, design, types } from "../rooms/layout.js";
import { btn, esc, icon, main, notify } from "../../components/dom.js";

function styleRow(k) {
  return `<div class="setting"><span>${labels[k]}</span><div class="modes">${options[k].map((t, i) => btn("set:" + k + i, "", !i && TryOn.available() ? "默认" : t, studio.draft.style[k] === i ? "on" : "", "", `aria-pressed="${studio.draft.style[k] === i}"`)).join("")}</div></div>`;
}
function fabricSample(item) {
  const active = same(item, studio.draft.product);
  const check = active ? "<b>" + icon("check", 13) + "</b>" : "";
  return btn(
    "select:" + item.id,
    "",
    `<span class="fabric"><img src="${localImage(item.main)}" alt="">${check}</span><span>${esc(item.name)}</span>`,
    "swatch" + (active ? " chosen" : ""),
    "",
    `aria-pressed="${active}"`,
  );
}
function poseChoices(p, s) {
  const active = s.open || 2;
  const buttons = poses.map(({ label }, i) => {
    const src = posePhoto(p, i + 1);
    return btn(
      "set:open" + (i + 1),
      "",
      (src
        ? '<img src="' + localImage(src) + '" alt="">'
        : "<small>缺图</small>") + label,
      active === i + 1 ? "on" : "",
      "",
      'aria-pressed="' + (active === i + 1) + '" ' + (src ? "" : "disabled"),
    );
  });
  const key = poses[active - 1].key;
  const calibrated = s.adjustments?.[key] ?? readFrames(p)[key];
  const note = p.layered
    ? "三档独立整幅 · 示例款"
    : p.sample
      ? "整幅示例 · 颜色供参考"
      : calibrated
        ? "已校准本档整幅图"
        : "普通照片请校准边界";
  return (
    '<div class="poseChoices" role="group" aria-label="布帘开合">' +
    buttons.join("") +
    '</div><div class="line poseNote"><small>' +
    note +
    "</small>" +
    (!p.sample && TryOn.available()
      ? btn("alignCloth", "", "校准整幅", "text")
      : "") +
    "</div>"
  );
}

export { fabricSample, styleRow, poseChoices };

const thumbs = new Map();
const compact = ["家装", "窗帘", "杆与帘头", "纱帘"];
const stepTitles = ["选择家装场景", "选择窗帘", "罗马杆与帘头", "选择纱帘"];
const nameOf = (d) => (d.privateRoom ? "我家实拍" : design(d.layout)[1]);
const selectedRoom = (d) =>
  d.privateRoom ? "实拍房间" : types[d.layout.window.type];
const action = (key, label, i = "next", cls = "text") =>
  btn(key, "", label + icon(i, 15), cls);
function progress({ step, reached }) {
  return (
    '<div class="steps" role="group" aria-label="选配进度">' +
    steps
      .map((label, i) => {
        const done = i < reached && i !== step;
        return btn(
          "step:" + i,
          "",
          "<b>" +
            (done ? icon("check", 16) : i + 1) +
            "</b><span>" +
            label +
            "</span><em>" +
            compact[i] +
            "</em>",
          done ? "stepDone" : "",
          label,
          (step === i ? 'aria-current="step" ' : "") +
            (i > reached ? "disabled" : ""),
        );
      })
      .join("<i></i>") +
    "</div>"
  );
}
function roomOption(cmd, id, title, src, active) {
  const img = src
    ? '<img src="' + localImage(src) + '" alt="">'
    : '<canvas data-theme="' +
      id +
      '" width="390" height="260" aria-hidden="true"></canvas>';
  return btn(
    cmd + ":" + id,
    "",
    "<span>" +
      img +
      (active ? "<b>" + icon("check", 14) + "</b>" : "") +
      "</span><strong>" +
      esc(title) +
      "</strong>",
    "roomOption",
    "",
    'aria-pressed="' + active + '"',
  );
}
function roomGrid(show = false) {
  const { journey, draft } = studio;
  const home = journey.home || draft;
  const active = draft.presetKey;
  let buttons = "";
  if (show && !home.presetKey)
    buttons += roomOption(
      "showRoom",
      "home",
      home.privateRoom ? "我家实拍" : "我的布置",
      home.room,
      !journey.home,
    );
  for (const [id, title] of themes)
    buttons += roomOption(
      show ? "showRoom" : "chooseRoom",
      id,
      title,
      null,
      active === id,
    );
  return (
    '<div class="roomOptions" role="group" aria-label="装修风格">' +
    buttons +
    "</div>"
  );
}
async function fillRooms() {
  const grid = main.querySelector(".roomOptions");
  if (!grid?.querySelector("[data-theme]")) return;
  try {
    await loadRoomAssets();
    for (const theme of themes) {
      if (!grid.isConnected) return;
      const key = theme[0],
        el = grid.querySelector('[data-theme="' + key + '"]');
      if (!el) continue;
      if (!thumbs.has(key)) {
        const canvas = surface(el.width, el.height);
        draw(canvas.getContext("2d"), roomModel(theme));
        thumbs.set(key, canvas);
      }
      el.getContext("2d").drawImage(thumbs.get(key), 0, 0);
      el.dataset.ready = "true";
    }
  } catch (e) {
    if (grid.isConnected) notify(e.message);
  }
}
function rooms(d) {
  return (
    btn(
      "room",
      "up",
      d.privateRoom ? "更换房间照片" : "上传我家照片",
      "ownPhoto",
      "上传房间实拍",
    ) +
    '<div class="line"><h2>装修风格</h2>' +
    action("roomGallery", "全部布局") +
    "</div>" +
    roomGrid()
  );
}
function photoTools(d) {
  if (!d.privateRoom) return "";
  const n = d.layers?.frames.length || 0;
  return (
    '<div class="photoCalibration"><span class="tryNote" role="status">' +
    (d.processing
      ? "正在本机识别窗户和前景…"
      : n
        ? "已选窗户 " + ((d.which || 0) + 1) + " / " + n
        : "未识别到窗户，请手动框选。") +
    "</span>" +
    (n > 1 ? btn("nextWindow", "", "换窗", "text") : "") +
    (d.processing
      ? ""
      : btn("calibrate", "", n ? "校准窗区" : "手动框选", "outline")) +
    (d.failed ? btn("retryRoom", "", "重试", "text") : "") +
    "</div>"
  );
}
function roomPreview(d) {
  return (
    '<div class="viewer"><div class="stage" id="stage"><img class="scene" src="' +
    localImage(d.room) +
    '" alt="房间原图">' +
    '<span class="tag">' +
    (d.privateRoom ? "实拍 · 仅本次使用" : "样板间 · " + nameOf(d)) +
    "</span>" +
    btn("full", "full", "", "expandPhoto", "放大查看") +
    "</div>" +
    photoTools(d) +
    "</div>"
  );
}
function cloth(d) {
  return (
    '<div class="line"><h2>窗帘款式</h2>' +
    action("pick", "全部款式") +
    "</div>" +
    '<div class="swatches">' +
    choices().slice(0, 4).map(fabricSample).join("") +
    "</div>" +
    '<div class="line productInfo"><small>' +
    esc(d.product.code) +
    "</small>" +
    btn("detail", "photo", "查看整幅", "text") +
    "</div>" +
    "<h2>布帘开合</h2>" +
    poseChoices(d.product, d.style) +
    "<h2>布帘颜色</h2>" +
    TryOn.colorRow() +
    styleRow("side")
  );
}
function panel(d, flow) {
  const { step, reached } = flow;
  const confirm = reached === display || step === display - 1;
  const next = confirm
    ? reached === display
      ? "返回效果展示"
      : "查看装修效果"
    : "下一步<span> · " + steps[step + 1] + "</span>";
  const canContinue = step !== 0 || (!d.processing && TryOn.valid());
  const body = [
    () => rooms(d),
    () => cloth(d),
    () => TryOn.fittingRows(),
    () => TryOn.sheerControls(),
  ][step]();
  const head =
    step === 1
      ? btn("quick", "up", "上传窗帘", "text", "上传窗帘实拍")
      : "<small>0" + (step + 1) + " / 04</small>";
  return (
    '<aside class="settings selectionPanel">' +
    '<div class="line selectionHead"><h1>' +
    stepTitles[step] +
    "</h1>" +
    head +
    "</div>" +
    '<div class="stepBody">' +
    body +
    "</div>" +
    '<div class="stepActions">' +
    (step > 0 && reached < display
      ? btn("step:" + (step - 1), "back", "上一步", "outline")
      : "") +
    btn(
      confirm ? "present" : "advance",
      "",
      next + icon("next", 17),
      "primary",
      "",
      canContinue ? "" : "disabled",
    ) +
    "</div></aside>"
  );
}
function roomCaption(d, step) {
  const label = d.privateRoom
    ? d.title
    : d.title.includes(" · ")
      ? d.title
      : nameOf(d) + " · " + d.title;
  return (
    '<div class="line roomCaption"><div class="group"><h2>' +
    esc(label) +
    "</h2>" +
    btn("rename", "pen", "", "round", "修改方案名称") +
    "</div>" +
    (step === 0 && d.layout
      ? btn("editLayout", "sofa", "布置房间", "outline")
      : step > 0
        ? btn("review", "list", "搭配清单", "text")
        : "") +
    "</div>"
  );
}
function editSummary(d) {
  const { product: p, style: s } = d;
  const lines = [
    [nameOf(d), selectedRoom(d), "home"],
    [p.name, colors[s.tint || 0][0] + " · " + openings[s.open || 2], "curtain"],
    [
      rods[s.rod || 0][0],
      s.valance
        ? valances[s.valance] +
          " · " +
          (s.valanceTint == null ? "随布帘" : colors[s.valanceTint][0])
        : "无帘头",
      "list",
    ],
    s.layers === 2
      ? [
          sheerKinds[s.sheerKind || 0],
          sheerColors[s.sheerTint || 0][0] + " · " + openings[s.sheer || 1],
          "half",
        ]
      : ["不加纱帘", "单层布帘", "open"],
  ];
  return (
    '<aside class="lookPanel"><div class="line"><h2>当前搭配</h2>' +
    btn("notes", "pen", "备注", "text") +
    "</div>" +
    lines
      .map(([title, sub, i], idx) =>
        btn(
          "step:" + idx,
          "",
          "<i>" +
            icon(i, 21) +
            "</i><span><small>" +
            steps[idx] +
            "</small><strong>" +
            esc(title) +
            "</strong><em>" +
            esc(sub) +
            "</em></span>" +
            icon("next", 16),
          "editChoice",
          "修改" + steps[idx],
        ),
      )
      .join("") +
    btn("review", "list", "查看搭配清单", "primary generate") +
    ((studio.journey.home || d).privateRoom
      ? ""
      : btn("samples", "photo", "浏览预制样片", "text")) +
    "</aside>"
  );
}
function displayRoom(d, live) {
  const arrows =
    btn("cycleRoom:prev", "next", "", "cycleRoom prevRoom", "上一种装修风格") +
    btn("cycleRoom:next", "next", "", "cycleRoom nextRoom", "下一种装修风格");
  return (
    '<div class="wrap journey presentation"><div class="line showTitle"><h1>效果展示</h1><span>' +
    esc(nameOf(d)) +
    " · " +
    esc(d.product.name) +
    "</span></div>" +
    '<div class="showGrid"><section class="lookMain">' +
    live(arrows) +
    '<div class="sceneRail"><div class="line"><h2>换个装修风格</h2><small>保留当前窗帘搭配</small></div>' +
    roomGrid(true) +
    "</div></section>" +
    editSummary(d) +
    "</div></div>"
  );
}
export function renderJourney(live) {
  const { draft: d, journey: flow } = studio;
  const first = flow.step === 0,
    show = flow.step === display;
  const previous = main.querySelector(".stepBody");
  const scroll = previous?.scrollTop || 0;
  const keep = main.firstElementChild?.dataset.step === String(flow.step);
  const credit = refByFile(d.product.main);
  main.innerHTML = show
    ? displayRoom(d, live)
    : '<div class="wrap journey" data-step="' +
      flow.step +
      '"><div class="choiceGrid"><section class="previewColumn">' +
      (first ? roomPreview(d) : live()) +
      progress(flow) +
      roomCaption(d, flow.step) +
      (first || !credit
        ? ""
        : '<div class="photoCredits">选色参考 ' +
          sourceLine(credit) +
          "</div>") +
      "</section>" +
      panel(d, flow) +
      "</div></div>";
  if (keep && !show) main.querySelector(".stepBody").scrollTop = scroll;
  if (show || first) fillRooms();
  if (!first) TryOn.paint();
}
