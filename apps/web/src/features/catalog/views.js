import { posePhoto, poses } from "@lianjing/shared/catalog";
import {
  roomSources,
  realRoom,
  refByFile,
  sampleRoom,
} from "../domain/samples.js";
import { localImage } from "../../services/assets.js";
import { catalog, same, studio } from "../studio/session.js";
import { $, btn, esc, icon, main, popup } from "../../components/dom.js";

function choices() {
  const all = catalog();
  if (all.slice(0, 3).some((p) => same(p, studio.draft.product))) return all;
  return [
    studio.draft.product,
    ...all.filter((p) => p.id !== studio.draft.product.id),
  ];
}
function listPage() {
  const lib = studio.page === "library";
  main.innerHTML = `<div class="wrap"><div class="titlebar"><h1>${lib ? "窗帘库" : "我的方案"}</h1>${btn(lib ? "add" : "new", "plus", lib ? "添加窗帘" : "新建方案", "primary")}</div>${finder(lib)}<div class="cards" id="cards"></div></div>`;
  drawCards();
}
function finder(lib) {
  return `<div class="finder"><label>${icon("search")}<input id="search" value="${esc(studio.search)}" placeholder="${lib ? "搜索名称或货号" : "搜索方案名称或款式"}"></label>${lib ? '<div class="group">' + ["全部", "门店", "示例"].map((f) => btn("filter:" + f, "", f, f === studio.filter ? "on" : "")).join("") + "</div>" : ""}</div>`;
}
function drawCards() {
  const lib = studio.page !== "plans";
  const items = (lib ? catalog() : studio.db.plans).filter(
    (p) =>
      (!lib ||
        studio.filter === "全部" ||
        (studio.filter === "示例") === !!p.sample) &&
      [p.title, p.name, p.code, p.product?.name, p.product?.code]
        .join(" ")
        .toLowerCase()
        .includes(studio.search.trim().toLowerCase()),
  );
  $("#cards").innerHTML =
    items
      .map((p) => {
        const img = lib ? p.main : p.versions[p.index]?.src || p.room;
        const caption = lib
          ? p.code +
            " · " +
            (p.reference
              ? "整幅参考"
              : p.sample
                ? "示例款"
                : p.detail
                  ? "含面料细节"
                  : "门店款")
          : new Date(p.time).toLocaleDateString("zh-CN") +
            " · " +
            p.versions.length +
            " 版" +
            (p.room === sampleRoom ? " · 示例" : "");
        return `<article class="panel"><button class="cover" data-do="${lib ? "product" : "load"}:${p.id}"><img src="${localImage(img)}" loading="lazy" alt=""><strong>${esc(lib ? p.name : p.title)}</strong><small>${esc(caption)}</small></button><div class="line">${lib ? btn("select:" + p.id, "", "去试装", "text") + (!p.sample ? btn("edit:" + p.id, "pen", "", "round", "编辑窗帘") : btn("product:" + p.id, "", "详情", "text muted")) : btn("load:" + p.id, "", "打开方案", "text")}${!p.sample ? btn((lib ? "deleteProduct:" : "deletePlan:") + p.id, "trash", "", "round", "删除") : ""}</div></article>`;
      })
      .join("") ||
    `<div class="blank">${icon(lib ? "search" : "folder", 36)}<p>${studio.search ? "没有找到匹配项" : lib ? "还没有门店窗帘" : "保存后，方案会显示在这里"}</p>${btn(lib ? "add" : "studio", "", lib ? "添加窗帘" : "返回工作台", "outline")}</div>`;
}
function picker() {
  studio.search = "";
  studio.filter = "全部";
  popup(
    "全部款式",
    finder(true) + '<div class="cards" id="cards"></div>',
    btn("add", "plus", "添加窗帘", "primary"),
    "wide",
  );
  drawCards();
}
function posePhotos(p) {
  return (
    '<div class="references posePhotos">' +
    poses
      .map(({ label }, i) => {
        const src = posePhoto(p, i + 1);
        return (
          "<figure>" +
          (src
            ? '<img src="' + localImage(src) + '" alt="' + label + '整幅">'
            : "<small>缺图</small>") +
          "<figcaption>" +
          label +
          "</figcaption></figure>"
        );
      })
      .join("") +
    "</div>"
  );
}
function detail(p) {
  studio.temp = p;
  if (p.reference) {
    const source = refByFile(p.main);
    popup(
      p.name,
      `<p>${esc(p.code)} · 整幅参考，非门店商品</p><div class="realRef">${[
        p.main,
        p.extra,
      ]
        .filter(Boolean)
        .map(
          (src) =>
            `<figure><img src="${localImage(src)}" alt="窗帘实拍">${sourceLine(refByFile(src))}</figure>`,
        )
        .join("")}</div><p>${esc(source.note)}</p>${posePhotos(p)}`,
      btn("useTemp", "", "用于试装", "primary"),
      "wide",
    );
    return;
  }
  popup(
    p.name,
    `<p>${esc(p.code)} · ${p.sample ? "整幅示例 · 配色参考" : "门店窗帘"}</p>${posePhotos(p)}<div class="references">${[p.detail, p.extra].map((src, i) => (src ? '<figure><img src="' + localImage(src) + '" alt=""><figcaption>' + ["布料特写", "补充样图"][i] + "</figcaption></figure>" : "")).join("")}</div>`,
    btn("useTemp", "", "用于试装", "primary"),
    "wide",
  );
}
function sourceLine(r) {
  if (!r) return "";
  return `<small class="credit"><a target="_blank" rel="noopener noreferrer" href="${r.url}">${r.author}</a> · <a target="_blank" rel="noopener noreferrer" href="${r.license}">${r.cc}</a></small>`;
}
function roomList() {
  const list = [
    {
      id: "showroom",
      name: "落地窗客厅",
      main: realRoom,
      note: "样板间 · 3 款整帘，12 张搭配示例",
    },
    ...roomSources,
    {
      id: "old",
      name: "原版示例空间",
      main: sampleRoom,
      note: "AI 示意房间 · 6 款纯色预览",
    },
  ];
  popup(
    "选择房间",
    `<div class="spaces">${list.map((r) => `<article class="panel"><button class="cover" data-do="changeSpace:${r.id}"><img src="${localImage(r.main)}" alt=""><strong>${r.name}</strong><small>${r.note}</small></button>${r.url ? sourceLine(r) : ""}</article>`).join("")}</div><p>落地窗客厅可直接切换挂法。实拍房间来自 Wikimedia Commons，可用来选布、选挂法和查看搭配清单。</p>`,
    btn("room", "up", "上传自己的房间", "primary"),
    "wide",
  );
}

export { choices, detail, drawCards, listPage, picker, roomList, sourceLine };
