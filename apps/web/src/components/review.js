import { labels, options, styleLine } from "../features/domain/styles.js";
import { localImage } from "../services/assets.js";
import {
  aligned,
  approved,
  conflict,
  current,
  number,
  same,
  studio,
} from "../features/studio/session.js";
import { TryOn } from "../features/tryon/preview.js";
import { $, btn, esc, field, footer, popup, requireIt } from "./dom.js";

function summaryLine() {
  const v = studio.draft.anchor || current(),
    s = studio.draft.style;
  if (studio.draft.intent === 1)
    return `沿用方案 ${number(v)} 的挂法与层次，布帘选用${studio.draft.product.name}。`;
  if (studio.draft.intent === 2)
    return (
      `保留方案 ${number(v)} 的${v.product.name}，` +
      (Object.keys(labels)
        .filter((k) => s[k] !== v.style[k] && (k !== "sheer" || s.layers === 2))
        .map((k) => labels[k] + "改为" + options[k][s[k]])
        .join("，") || "当前挂法为" + styleLine(s)) +
      "。"
    );
  if (TryOn.available())
    return (
      (s.cutout ? "透明帘片，" : s.panelBox ? "框选帘片，" : "") +
      "布帘试色 · " +
      TryOn.colorName(s.tint) +
      "，" +
      styleLine({
        tie: s.tie || 1,
        open: s.open || 2,
        side: s.side || 1,
        layers: s.layers || 1,
      }) +
      "，" +
      TryOn.fittingSummary(s) +
      TryOn.sheerSummary(s)
    );
  return studio.draft.product.name + " · " + styleLine(s);
}
function review() {
  const { room, title, product, source, target, note } = studio.draft;
  const photos = [
    [studio.draft.layout ? "样板间布局" : "房间原图", room],
    ["窗帘款式", product.main],
    ["布料特写", product.detail],
    ["同款样图", product.extra],
  ];
  if (!same(product, source)) photos.push(["挂法参考", source.main]);
  const sample = aligned() && current()?.sample;
  popup(
    "本次选款",
    `<h3>${esc(title)} · ${esc(target)}</h3>
 <p>${esc(product.name)}\u3000${esc(product.code)}</p>
 <div class="references confirmPics">${photos
   .filter(([, src]) => src)
   .map(
     ([label, src]) =>
       `<figure><img src="${localImage(src)}" alt="${label}"><figcaption>${label}</figcaption></figure>`,
   )
   .join("")}</div>
 <h3>花色与挂法</h3><p>${esc(summaryLine())}</p>
 ${studio.draft.intent ? "<p>" + esc(styleLine(studio.draft.style)) + "</p>" : ""}
 ${!same(product, source) ? "<p>跨款搭配 · 挂法参考「" + esc(source.name) + "」，制作细节请与店员确认。</p>" : ""}
 ${note ? "<h3>补充要求</h3><p>" + esc(note) + "</p>" : ""}
 ${conflict() ? '<p class="warn">全闭时无法挽起，请回到试装工作台调整挂法。</p>' : sample ? "<p>样片仅供选款参考，颜色、质感和透光以实物为准。</p>" : TryOn.valid() ? "<p>试挂为本机搭配示意，花型与透光请以实物为准。</p>" : "<p>本次搭配暂无挂帘样片，以上图片为房间与窗帘参考。</p>"}`,
    btn("close", "", "返回", "outline") +
      (sample
        ? btn("inspect:" + studio.draft.index, "photo", "查看样片", "primary")
        : studio.page !== "studio"
          ? btn("backToStudio", "", "继续选款", "primary")
          : ""),
    "wide",
  );
}
function inspect(i) {
  const v = studio.draft.versions[i];
  popup(
    `核对 ${number(v)} · ${v.product.name}`,
    `<div class="audit">${[
      [studio.draft.room, "房间原图"],
      [v.src, "试装效果"],
      [v.product.main, "商品参考"],
      [v.product.detail, "面料特写"],
      [v.product.extra, "同款样图"],
      [same(v.product, v.source) ? null : v.source.main, "挂法参考"],
    ]
      .filter((x) => x[0])
      .map(
        ([src, label]) =>
          `<figure><button data-do="zoom:${i}"><img src="${localImage(src)}" alt="${label}"></button><figcaption>${label} · 点击放大</figcaption></figure>`,
      )
      .join(
        "",
      )}</div><p>${esc(v.target)}\u3000${styleLine(v.style)}\u3000${esc(v.note)}</p>
 ${
   v.sample
     ? "<p>样片仅供参考，花色与质感请以实物为准。</p>"
     : `<p>请核对目标窗、家具遮挡、花型方向与大小、拼接、层次及挂法。当前为${v.status}。</p>
 <label class="field">需补图或退回时记录原因<input id="reason" maxlength="120" value="${esc(v.reason)}" placeholder="如花型过密，请补同款平铺照"></label>`
 }`,
    v.sample
      ? btn("close", "", "完成", "primary")
      : btn("reject:" + i, "", "退回", "text") +
          btn("more:" + i, "", "需补图", "outline") +
          btn("approve:" + i, "check", "可展示", "primary"),
    "wide",
  );
}
function comparison(guest = false, left, right) {
  const list = guest ? approved() : studio.draft.versions;
  requireIt(list.length, "还没有可展示的方案");
  right =
    list.find((v) => v.num === right) ||
    (list.includes(current()) ? current() : list[0]);
  left =
    list.find((v) => v.num === left) || list.find((v) => v !== right) || right;
  const pane = (v, idx) =>
    `<figure><button data-do="enlarge:${v.num}"><img src="${localImage(v.src)}" alt=""></button><figcaption>${number(v)} · ${esc(v.product.name)}\u3000${v.sample ? "预制示例" : guest ? "AI 试装" : v.status}<br>${styleLine(v.style)}</figcaption>${idx ? btn("pin:" + v.num, "", "固定此版", "text") : ""}</figure>`;
  studio.temp = { guest, left: left.num, right: right.num };
  popup(
    guest ? "选款展示" : "方案对比 · 店内核对",
    `<div class="duo ${left === right ? "solo" : ""}">${left !== right ? pane(left, 0) : ""}${pane(right, 1)}</div>
 <div class="strip">${list.map((v) => `<button class="version ${v === right ? "picked" : ""}" data-do="right:${v.num}"><img src="${localImage(v.src)}" alt=""><span>${number(v)} · ${esc(v.product.name)}<small>${left === v ? "已固定" : "查看此版"}</small></span></button>`).join("")}</div>
 <p>AI 效果仅供选款参考，颜色、质感和透光以实物布样为准，安装以现场测量为准。</p>`,
    btn("close", "", "返回", "outline") +
      (guest
        ? btn(
            "deliver:" + right.num,
            "share",
            "交付方案 " + number(right),
            "primary",
          )
        : btn(
            "useVersion:" + right.num,
            "",
            "选用方案 " + number(right),
            "primary",
          )),
    "wide gallery",
  );
}
function delivery(n) {
  const v = approved().find((x) => x.num === n);
  requireIt(v, "请先核对该版本");
  popup(
    "交付预览 · 方案 " + number(v),
    `<img class="deliver" src="${localImage(v.src)}" alt=""><h3>${esc(v.product.name)} · ${styleLine(v.style)}</h3><p>仅交付上方效果图。AI 效果仅供参考，颜色和透光以实物布样为准。</p>`,
    btn("download:" + n, "down", "保存图片", "outline") +
      btn("share:" + n, "share", "系统分享", "primary"),
    "wide",
  );
}
async function exportImage(share, n) {
  const v = approved().find((x) => x.num === n);
  requireIt(v, "请核对当前版本");
  const src = v.src;
  const response = await fetch(src);
  requireIt(response.ok, "无法下载，请检查门店连接或重新配对");
  const blob = await response.blob();
  const name =
    "帘境-AI试装-" +
    number(v) +
    "-" +
    v.product.name.replace(/[\\/:*?"<>|]/g, "_") +
    "." +
    blob.type.split("/")[1];
  const file = new File([blob], name, { type: blob.type });
  if (share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: "方案 " + number(v) + " · " + v.product.name,
        text: "AI 试装仅供参考，颜色和透光以实物为准。",
      });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  if (share)
    $("#error").textContent =
      "当前浏览器不支持文件分享，已尝试下载图片，请在下载列表中查看。";
}
function enlarge(src, back) {
  popup(
    "查看大图",
    `<div class="magnify"><img src="${localImage(src)}" alt="放大图"></div>`,
    btn("magnify", "", "切换放大", "outline") +
      btn(back, "", "返回", "primary"),
    "fullscreen",
  );
}
function notes() {
  popup(
    "目标窗与补充要求",
    field(
      "target",
      "指定窗户",
      studio.draft.target,
      "例如 沙发后面的落地窗",
      "text",
      60,
    ) +
      `<label class="field">安装或保留细节<textarea id="remark" maxlength="300" placeholder="例如 保留原来的白纱和轨道">${esc(studio.draft.note)}</textarea></label><p>只换花色或只改挂法时，沿用所选版本的目标窗和要求。如需修改，请回到照样试装。</p>`,
    studio.draft.intent
      ? btn("close", "", "返回", "primary")
      : footer("applyNotes", "确认"),
  );
}

export { comparison, delivery, enlarge, exportImage, inspect, notes, review };
