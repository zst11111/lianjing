import { choices, listPage, sourceLine } from "../catalog/views.js";
import { previews, realRoom, refByFile } from "../domain/samples.js";
import { labels, modes, options, styleLine } from "../domain/styles.js";
import { localImage, offline } from "../../services/assets.js";
import {
  aligned,
  approved,
  canFitHere,
  conflict,
  current,
  demoOnly,
  getSet,
  number,
  same,
  studio,
} from "./session.js";
import { TryOn } from "../tryon/preview.js";
import { $, btn, esc, icon, main } from "../../components/dom.js";

function styleRow(k, icons = []) {
  return `<div class="setting"><span>${labels[k]}</span><div class="modes">${options[k].map((t, i) => btn("set:" + k + i, icons[i] || "", !i && TryOn.available() ? "默认" : t, studio.draft.style[k] === i ? "on" : "", "", `aria-pressed="${studio.draft.style[k] === i}"`)).join("")}</div></div>`;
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
function settingsPanel() {
  const p = studio.draft.product,
    s = studio.draft.style,
    v = current(),
    local = TryOn.available(),
    fixed = studio.draft.intent === 2,
    locked = studio.draft.intent === 1;
  return `<aside class="panel settings" aria-label="窗帘搭配">
 <div class="line panelHead"><h2>${icon("curtain", 23)}窗帘搭配</h2>${btn("quick", "up", "上传窗帘", "text", "上传窗帘实拍")}</div>
 ${local ? "" : `<div class="intent" role="group" aria-label="试装模式">${modes.map((t, i) => btn("intent:" + i, "", t, i === studio.draft.intent ? "active" : "", "", `aria-pressed="${i === studio.draft.intent}" ${i && !v ? "disabled" : ""}`)).join("")}</div>`}
 <div class="line"><h2>窗帘面料</h2>${btn("pick", "", "全部款式 " + icon("next", 15), "text")}</div>
 ${
   fixed
     ? `<div class="locked"><img src="${localImage(p.main)}" alt="">${esc(p.name)} · 已锁定面料</div>`
     : `<div class="swatches">${choices().slice(0, 3).map(fabricSample).join("")}</div>`
 }
 <div class="line productInfo"><small>货号 ${esc(p.code)}</small>${btn("detail", "photo", "查看整幅", "text")}</div>
 ${panelChoice(p, s)}
 ${local ? '<div class="line"><h2>布帘颜色</h2><small>示意色 · 以实物为准</small></div>' + TryOn.colorRow() : ""}
 <hr><div class="line"><h2>${local ? "布帘样式" : "窗帘样式"}</h2>${local ? "<small>换款保留挂法</small>" : btn("source", "", "参考 · " + esc(studio.draft.source.name) + icon("next", 14), "text muted")}</div>
 ${
   locked
     ? `<div class="locked">沿用 ${number(studio.draft.anchor || v)} 的挂法 · ${styleLine(s)}</div>`
     : styleRow("tie", ["", "half", "open"]) +
       styleRow("open") +
       (conflict()
         ? '<p class="warn">全闭时无法挽起，请改为竖直放下或调整开合。</p>'
         : "") +
       (TryOn.available()
         ? styleRow("side") +
           "<hr><h2>罗马杆与帘头</h2>" +
           TryOn.fittingRows() +
           TryOn.sheerControls()
         : styleRow("layers") +
           (s.layers === 2 ? styleRow("sheer") : "") +
           styleRow("side"))
 }
 ${!TryOn.available() && !aligned() ? `<p class="warn" role="status">${hint()}</p>` : ""}
 <div class="line extras">${btn("notes", "pen", studio.draft.note || studio.draft.target !== "主要窗户" ? "查看目标窗与要求" : "指定窗户 / 补充要求", "text")}</div>
 <div id="action">${action()}</div>
 ${local ? "" : btn("roomGallery", "sofa", "进入样板间，自由搭配布帘与纱帘" + icon("next", 14), "studioLink")}
 </aside>`;
}
function panelChoice(p, s) {
  if (!TryOn.available() || p.sample || studio.draft.intent === 1) return "";
  const source = s.cutout ? "cutout:1" : s.panelBox ? "panelBox" : "cutout:0";
  const modes = [
    ["cutout:0", "面料模拟"],
    ["panelBox", s.panelBox ? "重选帘片" : "框选帘片"],
  ];
  if (p.extra) modes.push(["cutout:1", "透明帘片"]);
  const choices = modes.map(([op, label]) => {
    const active = source === op;
    return btn(
      op,
      "",
      label,
      active ? "on" : "",
      "",
      'aria-pressed="' + active + '"',
    );
  });
  return (
    '<div class="setting"><span>布帘来源</span><div class="modes">' +
    choices.join("") +
    "</div></div>"
  );
}
function action() {
  if (conflict()) return btn("fix", "", "改为竖直放下", "primary generate");
  return btn("review", "list", "查看搭配清单", "primary generate");
}
function versionList() {
  return `<div class="history"><div class="line"><h2>${icon("clock", 18)}本次方案 <small>${studio.draft.versions.length}</small></h2><div class="group">
 ${current() && aligned() ? btn("inspect:" + studio.draft.index, "check", "核对", "text") : ""}
 ${studio.draft.versions.length > 1 ? btn("compare", "compare", "并排对比", "text") : ""}</div></div>
 <div class="strip">${studio.draft.versions.map((r, i) => `<button data-do="version:${i}" class="version ${i === studio.draft.index && aligned() ? "picked" : ""}"><img src="${localImage(r.src)}" alt=""><span>${number(r)}\u3000${esc(r.product.name)}<small>${esc(r.status)}${r.preview ? " · " + previews[r.preview].label : r.style.tie ? " · " + options.tie[r.style.tie] : ""}</small></span></button>`).join("") || "<small>当前房间暂无挂帘样片。</small>"}</div></div>`;
}
function roomBar() {
  const { layout, privateRoom, title } = studio.draft;
  const [style, room, ...rest] = title.split(" · ");
  const heading =
    layout && style && room && !rest.length
      ? `<span class="decorStyle">${esc(style)}<span> · </span></span>${esc(room)}`
      : esc(title);
  const change = layout
    ? btn("editLayout", "sofa", "继续布置", "sceneLink")
    : privateRoom
      ? ""
      : btn("spaces", "", "切换房间" + icon("chevron", 14), "sceneLink");
  return `<div class="roomBar">
    <div class="group title"><h1 title="${esc(title)}">${heading}</h1>${btn("rename", "pen", "", "round", "修改方案名称")}${change}</div>
    <div class="group roomActions">
      ${btn("roomGallery", "sofa", "预设场景", "outline")}
      ${btn("room", "up", privateRoom ? "更换照片" : "上传房间", "outline", "上传房间实拍")}
    </div>
  </div>`;
}
function switchView(v) {
  const buttons = ["原图", "效果图", "对比"].map((t, i) =>
    btn(
      "view:" + i,
      i === 2 ? "compare" : "",
      t,
      "",
      "",
      `aria-pressed="${studio.view === i}" ${i && (!v || !aligned()) ? "disabled" : ""}`,
    ),
  );
  return (
    '<div class="viewSwitch" role="group" aria-label="切换预览">' +
    buttons.join("") +
    "</div>"
  );
}
function preview(local, v) {
  return `<div class="viewer">
    <div class="stage" id="stage" aria-live="polite">
      ${local ? TryOn.stage() : stage()}
      ${btn("full", "full", "", "expandPhoto", "放大查看")}
      ${local ? "" : switchView(v)}
    </div>
    ${local ? TryOn.tools() : ""}
  </div>`;
}
function render() {
  header();
  if (studio.page !== "studio") return listPage();
  const v = current(),
    ready = approved().length > 0,
    local = TryOn.available();
  main.innerHTML = `<div class="wrap layout ${local ? "localStudio" : "sampleStudio"}"><section class="left">
    ${roomBar()}
    ${preview(local, v)}
    ${local ? "" : quickBar()}
 ${
   local
     ? ""
     : `${versionList()}
 <div class="line handoff"><small>${!v ? "从房间原图开始" : !aligned() ? "当前显示原图 · 这组搭配暂无样片" : v.sample ? "样片仅供选款参考" : "方案 " + number(v) + " · " + v.status}</small>${ready ? btn("guest", "share", "顾客展示", "primary") : demoOnly() ? btn("compare", "compare", "浏览示例", "outline") : v ? btn("inspect:" + studio.draft.index, "check", "审核图片", "outline") : ""}</div>
 `
 }
 ${trialCredits()}</section>${settingsPanel()}</div>`;
  if (local) TryOn.paint();
  const picked = $(".version.picked"),
    strip = $(".strip");
  if (picked && strip.scrollWidth > strip.clientWidth)
    strip.scrollLeft = picked.offsetLeft - strip.firstElementChild.offsetLeft;
}
function header() {
  $("header").innerHTML =
    `<div class="wrap top"><button data-do="studio" class="brand"><img src="${localImage("/mark.svg")}" alt=""><span>帘境<small>LIANJING</small></span></button>
 <nav>${[
   ["studio", "desk", "试装工作台"],
   ["library", "shelf", "窗帘库"],
   ["selection", "bookmark", "本次选款"],
 ]
   .map(([id, i, label]) =>
     btn(id, i, label, studio.page === id ? "active" : ""),
   )
   .join("")}</nav>
 <div class="tools">${offline ? "" : btn("devices", "phone", "<span>" + (studio.db.remote ? "已连接门店" : "手机 / 平板") + "</span>", "devices", studio.db.remote ? "设备连接" : "连接手机或平板")}${studio.page === "studio" ? btn("end", "", "结束接待", "endVisit") + btn("new", "plus", "新试装", "primary newVisit") : ""}</div></div>`;
}
function stage() {
  const v = current();
  if (!studio.draft.room)
    return `<button data-do="room" class="emptyRoom">${icon("photo", 40)}<strong>上传顾客的房间照片</strong><span>点击选取或拖入 JPG、PNG、WebP</span></button>`;
  const missing = !aligned();
  const before = studio.view === 0 || !v || missing;
  return `<img class="scene" src="${localImage(before ? studio.draft.room : v.src)}" alt="${before ? "房间原图" : "试装效果图"}">
 ${studio.view === 2 && v ? `<img class="scene split" src="${localImage(studio.draft.room)}" alt="原图"><div class="handle">${icon("compare")}</div><input type="range" aria-label="拖动对比原图和效果图" value="50" min="0" max="100" class="slider"><span class="tag rightTag">${v.sample ? "示例" : "试装"}效果</span>` : ""}
 ${missing ? missingPreview() : ""}
 <span class="tag">${studio.view === 2 || before ? (studio.draft.layout ? "样板间布局" : "房间原图") : (v.sample ? "" : "方案 " + number(v) + " · ") + esc(v.product.name) + (v.preview ? " · " + previews[v.preview].label : "")}</span>`;
}
function missingPreview() {
  if (canFitHere()) return btn("fitHere", "curtain", "在此房间试挂", "missing");
  return '<span class="missing">' + esc(hint()) + "</span>";
}
function quickBar() {
  const set = getSet();
  if (!set || studio.draft.intent === 1) return "";
  const chosen =
    studio.view && aligned() && current()?.sample ? current().preview : null;
  return `<div class="tryStyles" aria-label="切换预制挂法">${Object.entries(set)
    .map(
      ([key, file]) =>
        `<button data-do="showStyle:${key}" aria-pressed="${key === chosen}"><span><img src="${localImage("/samples/" + file + ".jpg")}" alt=""></span>${previews[key].label}</button>`,
    )
    .join("")}</div>`;
}
function hint() {
  if (conflict()) return "全闭时无法挽起，请调整开合或改为垂放";
  if (canFitHere())
    return "这组搭配暂无样片，点图中的「在此房间试挂」即可预览。";
  if (studio.draft.layout)
    return "这里显示你布置的房间。选好窗帘后，可查看房间和窗帘的搭配清单。";
  return getSet()
    ? "这组搭配暂无样片，可从图片下方选择其他挂法"
    : "这组搭配暂无样片，可查看房间与窗帘的搭配清单";
}

function trialCredits() {
  const room = refByFile(studio.draft.room);
  const fabric = refByFile(
    studio.view !== 0 && current()
      ? current().product.main
      : studio.draft.product.main,
  );
  if (!room && !fabric) return "";
  return `<div class="photoCredits">${room ? "空间 " + sourceLine(room) : ""} ${fabric ? "窗帘 " + sourceLine(fabric) : ""}${studio.draft.room === realRoom && current()?.sample && studio.view !== 0 ? " · 样板间试挂示意" : ""}</div>`;
}

export { render };
