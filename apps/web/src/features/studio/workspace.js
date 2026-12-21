import { choices, listPage, sourceLine } from "../catalog/views.js";
import { previews, realRoom, refByFile } from "../domain/samples.js";
import { labels, modes, options, styleLine } from "../domain/styles.js";
import { localImage, offline } from "../../services/assets.js";
import {
  aligned,
  approved,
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
function settingsPanel() {
  const p = studio.draft.product,
    s = studio.draft.style,
    v = current(),
    locked = studio.draft.intent === 1;
  return `<aside class="panel">
 ${TryOn.available() ? "" : `<div class="intent">${modes.map((t, i) => btn("intent:" + i, "", t, i === studio.draft.intent ? "active" : "", "", i && !v ? "disabled" : "")).join("")}</div>`}
 <div class="line"><h2>窗帘面料</h2>${studio.draft.intent === 2 ? "<small>已锁定该款面料</small>" : btn("pick", "", "全部款式 " + icon("next", 15), "text")}</div>
 ${
   studio.draft.intent === 2
     ? `<div class="locked"><img src="${localImage(p.main)}" alt="">${esc(p.name)} · ${esc(p.code)}</div>`
     : `<div class="swatches">${choices()
         .slice(0, 3)
         .map(
           (item) =>
             `<button class="swatch ${same(item, p) ? "chosen" : ""}" data-do="select:${item.id}"><span class="fabric"><img src="${localImage(item.main)}" alt="">${same(item, p) ? "<b>" + icon("check", 14) + "</b>" : ""}</span><span>${esc(item.name)}</span></button>`,
         )
         .join("")}</div>`
 }
 <div class="line">${studio.draft.intent === 2 ? "" : btn("quick", "up", "现场拍 / 选图", "text")}${btn("detail", "", esc(p.code) + " · 查看实拍", "text muted")}</div>
 ${panelChoice(p, s)}
 ${TryOn.available() ? '<div class="line"><h2>布帘颜色</h2><small>示意色 · 以实物为准</small></div>' + TryOn.colorRow() : btn("roomGallery", "", "进入样板间选布帘、纱帘和帘头 " + icon("next", 15), "text")}
 <hr><div class="line"><h2>${TryOn.available() ? "布帘样式" : "窗帘样式"}</h2>${TryOn.available() ? "<small>换款保留挂法</small>" : btn("source", "photo", "参考 · " + esc(studio.draft.source.name), "text muted")}</div>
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
 <div id="action">${action()}</div></aside>`;
}
function panelChoice(p, s) {
  if (!TryOn.available() || p.sample || !p.extra) return "";
  const choices = ["面料模拟", "透明帘片"].map((label, i) => {
    const active = !!s.cutout === !!i;
    return btn(
      "cutout:" + i,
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
  return btn("review", "check", "查看搭配清单", "primary generate");
}
function versionList() {
  return `<div class="history"><div class="line"><h2>${icon("clock", 18)}本次方案 <small>${studio.draft.versions.length}</small></h2><div class="group">
 ${studio.draft.versions.length > 1 ? btn("compare", "compare", "并排对比", "text") : ""}</div></div>
 <div class="strip">${studio.draft.versions.map((r, i) => `<button data-do="version:${i}" class="version ${i === studio.draft.index && aligned() ? "picked" : ""}"><img src="${localImage(r.src)}" alt=""><span>${number(r)}\u3000${esc(r.product.name)}<small>${esc(r.status)}${r.preview ? " · " + previews[r.preview].label : r.style.tie ? " · " + options.tie[r.style.tie] : ""}</small></span></button>`).join("") || "<small>当前房间暂无挂帘样片。</small>"}</div></div>`;
}
function render() {
  header();
  if (studio.page !== "studio") return listPage();
  const v = current(),
    ready = approved().length > 0,
    local = TryOn.available();
  main.innerHTML = `<div class="wrap">
 <div class="titlebar"><div class="group title"><h1>${esc(studio.draft.title)}</h1>${btn("rename", "pen", "", "round", "修改方案名称")}${studio.draft.layout ? '<span class="badge">可编辑样板间</span>' : refByFile(studio.draft.room) ? '<span class="badge">实拍空间</span>' : ""}</div>
 <div class="group">${btn("end", "", "结束接待", "outline")}${btn("new", "plus", "新试装", "primary")}</div></div>
 <div class="entryStrip">
 <div><h2>家庭场景</h2>${btn("roomGallery", "home", "预设场景", "startLayout")}${btn("room", "up", "房间实拍", "", "上传房间实拍")}</div>
 <div><h2>窗帘</h2>${btn("pick", "shelf", "预设窗帘")}${btn("quick", "up", "上传实拍", "", "上传窗帘实拍")}</div>
 </div><div class="layout"><section class="left">
 <div class="panel viewer">
 <div class="stage" id="stage" aria-live="polite">${local ? TryOn.stage() : stage()}${studio.draft.layout ? btn("editLayout", "pen", "继续布置", "spaceSwitch") : studio.draft.privateRoom ? btn("room", "photo", "更换照片", "spaceSwitch") : btn("spaces", "photo", "实拍示例", "spaceSwitch")}</div>
 ${
   local
     ? TryOn.tools()
     : `${quickBar()}
 <div class="bar">${btn("room", "up", "房间照片", "photoButton", "选取房间照片")}
 <div class="seg">${["原图", "效果图", "对比"].map((t, i) => btn("view:" + i, i === 2 ? "compare" : "", t, studio.view === i ? "selected" : "", "", i && (!v || !aligned()) ? "disabled" : "")).join("")}</div>
 <div class="group exports">${v && aligned() ? btn("inspect:" + studio.draft.index, "check", "核对", "text") : ""}${btn("full", "full", "", "round", "放大查看")}</div>
 </div>`
 }</div>
 ${
   local
     ? ""
     : `${versionList()}
 <div class="line handoff"><small>${!v ? (studio.draft.layout ? "样板间布局 · 仅供选款参考" : "从房间原图开始") : !aligned() ? "当前显示原图 · 这组搭配暂无样片" : v.sample ? "样片仅供选款参考" : "方案 " + number(v) + " · " + v.status}</small>${ready ? btn("guest", "share", "顾客展示", "primary") : demoOnly() ? btn("compare", "compare", "浏览示例", "outline") : v ? btn("inspect:" + studio.draft.index, "check", "审核图片", "outline") : ""}</div>
 `
 }
 ${trialCredits()}</section>${settingsPanel()}</div></div>`;
  if (local) TryOn.paint();
  const picked = $(".version.picked"),
    strip = $(".strip");
  if (picked && strip.scrollWidth > strip.clientWidth)
    strip.scrollLeft = picked.offsetLeft - strip.firstElementChild.offsetLeft;
}
function header() {
  $("header").innerHTML =
    `<div class="wrap top"><button data-do="studio" class="brand"><img src="${localImage("/mark.svg")}" alt="">帘境</button>
 <nav>${[
   ["studio", "home", "试装工作台"],
   ["library", "shelf", "窗帘库"],
   ["selection", "check", "本次选款"],
 ]
   .map(([id, i, label]) =>
     btn(id, i, label, studio.page === id ? "active" : ""),
   )
   .join("")}</nav>
 <div class="tools">${offline ? "" : btn("devices", "phone", "<span>" + (studio.db.remote ? "已连接门店" : "手机 / 平板") + "</span>", "devices", studio.db.remote ? "设备连接" : "连接手机或平板")}</div></div>`;
}
function stage() {
  const v = current();
  if (!studio.draft.room)
    return `<button data-do="room" class="emptyRoom">${icon("photo", 40)}<strong>上传顾客的房间照片</strong><span>点击选取或拖入 JPG、PNG、WebP</span></button>`;
  const before = studio.view === 0 || !v || !aligned();
  return `<img class="scene" src="${localImage(before ? studio.draft.room : v.src)}" alt="${before ? "房间原图" : "试装效果图"}">
 ${studio.view === 2 && v ? `<img class="scene split" src="${localImage(studio.draft.room)}" alt="原图"><div class="handle">${icon("compare")}</div><input type="range" aria-label="拖动对比原图和效果图" value="50" min="0" max="100" class="slider"><span class="tag rightTag">${v.sample ? "示例" : "试装"}效果</span>` : ""}
 ${!aligned() && !studio.draft.layout ? '<span class="missing">' + esc(hint()) + "</span>" : ""}
 <span class="tag">${studio.view === 2 || before ? (studio.draft.layout ? "样板间布局" : "房间原图") : (v.sample ? "预制示例 " + number(v) : "方案 " + number(v)) + " · " + esc(v.product.name) + (v.preview ? " · " + previews[v.preview].label : "")}</span>`;
}
function quickBar() {
  const set = getSet();
  if (!set || studio.draft.intent === 1) return "";
  const chosen =
    studio.view && aligned() && current()?.sample ? current().preview : null;
  return `<div class="tryStyles" aria-label="切换预制挂法">${Object.entries(set)
    .map(
      ([key, file]) =>
        `<button data-do="showStyle:${key}" aria-pressed="${key === chosen}"><span><img src="${localImage("/samples/" + file + ".png")}" alt=""></span>${previews[key].label}</button>`,
    )
    .join("")}</div>`;
}
function hint() {
  if (conflict()) return "全闭时无法挽起，请调整开合或改为垂放";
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
  return `<div class="photoCredits">${room ? "空间 " + sourceLine(room) : ""} ${fabric ? "窗帘 " + sourceLine(fabric) : ""}${studio.draft.room === realRoom && current()?.sample && studio.view !== 0 ? ' · AI 改编图 <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>' : ""}</div>`;
}

export { render };
