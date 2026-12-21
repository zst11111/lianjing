import { initial } from "../domain/samples.js";
import { localImage } from "../../services/assets.js";
import { loadRoomAssets, sprites, surface } from "./assets.js";
import {
  H,
  W,
  bottom,
  copy,
  design,
  layouts,
  papers,
  parts,
  preset,
  put,
  sofas,
  themes,
  types,
} from "./layout.js";
import { box, clearBackdrop, draw, limit, shot, sorted } from "./scene.js";
import { leave, studio } from "../studio/session.js";
import { $, btn, modal, notify, popup } from "../../components/dom.js";

let model,
  focus,
  tab,
  undoStack = [],
  redo = [],
  drag,
  thumbs;
const button = (op, text, cls = "", extra = "") =>
  btn("rs:" + op, "", text, cls, "", extra);
const selected = () =>
  focus === "window" ? model.window : model.items.find((i) => i.id === focus);
const label = (it) =>
  it === model.window ? types[it.type] : parts[it.kind][0];
function savePoint(prev = model) {
  undoStack.push(copy(prev));
  if (undoStack.length > 40) undoStack.shift();
  redo = [];
}
function abandon() {
  if (!model) return;
  model = null;
  drag = null;
  undoStack = [];
  redo = [];
  focus = null;
  clearBackdrop();
}
function gallery() {
  popup(
    "选择装修风格",
    '<div class="roomIntro">没带照片？选一个接近的样板间，再调整窗户和家具。</div><div class="roomGrid">' +
      themes
        .map(
          (t) =>
            `<button data-do="rs:style-${t[0]}"><img src="${localImage(thumbs[t[0]])}" alt=""><strong>${t[1]}</strong><small>${t[2]} · 3 套布局</small></button>`,
        )
        .join("") +
      "</div>",
    btn("spaces", "photo", "实拍示例", "outline") +
      btn("room", "up", "上传房间照", "primary"),
    "wide roomGallery",
  );
}
function showLayouts(key) {
  const style = themes.find((t) => t[0] === key);
  popup(
    style[1] + " · 选择布局",
    '<div class="roomIntro">选一套窗户位置和家具摆放接近的布局，进入后可以继续调整。</div><div class="roomGrid">' +
      layouts
        .map((title, i) => {
          const layout = preset(style, i);
          const pic = (thumbs[key + i] ??= shot(layout, 510));
          return button(
            "start-" + key + "-" + i,
            `<img src="${localImage(pic)}" alt=""><strong>${title}</strong><small>${types[layout.window.type]} · ${layout.items.length} 件家具</small>`,
          );
        })
        .join("") +
      "</div>",
    button("gallery", "返回风格", "outline"),
    "wide roomGallery",
  );
}
async function open(edit = false) {
  await loadRoomAssets();
  if (!thumbs) {
    thumbs = {};
    for (const t of themes) thumbs[t[0]] = shot(preset(t), 480);
    for (const [k, c] of Object.entries(sprites)) {
      const mini = surface(144, 110),
        ratio = Math.min(140 / c.width, 106 / c.height);
      mini
        .getContext("2d")
        .drawImage(
          c,
          (144 - c.width * ratio) / 2,
          (110 - c.height * ratio) / 2,
          c.width * ratio,
          c.height * ratio,
        );
      thumbs[k] = mini.toDataURL();
    }
  }
  if (edit && studio.draft.layout) start(copy(studio.draft.layout));
  else gallery();
}
function start(m) {
  abandon();
  model = m;
  tab = "furniture";
  focus = model.items[1]?.id || "window";
  popup(
    "布置样板间",
    `<div class="roomWork"><section class="roomBoard">
   <div class="roomTools"><strong id="roomName"></strong><div>${button("undo", "撤销")}${button("redo", "重做")}${button("reset", "重置")}</div></div>
   <canvas id="roomCanvas" width="1500" height="1000" tabindex="0" aria-label="可拖动家具和窗户，方向键微调"></canvas>
   <div id="roomSelection"></div>
   </section><section class="roomPanel"><div class="roomTabs"></div><div id="roomOptions"></div></section></div>`,
    button("plain", "隐藏选框", "text") +
      button("download", "保存场景图", "outline") +
      button("apply", "用此场景试装", "primary"),
    "roomDialog",
  );
  const canvas = $("#roomCanvas");
  const coords = (e) => {
    const r = canvas.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * W) / r.width,
      ((e.clientY - r.top) * H) / r.height,
    ];
  };
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return;
    const [px, py] = coords(e);
    const it = [...sorted(model).reverse(), model.window].find((o) => {
      const { x, y, w, h } = box(model, o);
      if (px < x || py < y || px > x + w || py > y + h) return false;
      if (o === model.window || o === selected()) return true;
      const p = sprites[o.kind],
        u = (px - x) / w;
      return (
        p
          .getContext("2d")
          .getImageData(
            Math.floor((o.flip ? 1 - u : u) * p.width),
            Math.floor(((py - y) * p.height) / h),
            1,
            1,
          ).data[3] > 15
      );
    });
    focus = it ? it.id || "window" : null;
    if (it) {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        prev: copy(model),
        it,
        dx: px - it.x,
        dy: py - (it.y || 0),
      };
      if (focus === "window") tab = "window";
      else if (tab === "window") tab = "furniture";
    }
    update();
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const [x, y] = coords(e),
      it = drag.it;
    it.x = Math.round(x - drag.dx);
    if (it !== model.window) it.y = Math.round(y - drag.dy);
    limit(model, it);
    paint();
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        if (JSON.stringify(drag.prev) !== JSON.stringify(model))
          savePoint(drag.prev);
        drag = null;
        update();
      };
  canvas.onkeydown = (e) => {
    if (e.key.startsWith("Arrow") && selected()) {
      e.preventDefault();
      act(e.key.slice(5).toLowerCase());
    }
  };
  update();
}
const paint = () => draw($("#roomCanvas").getContext("2d"), model, selected());
function update() {
  const it = selected(),
    win = it === model.window;
  $("#roomName").textContent =
    design(model)[1] + " · " + types[model.window.type];
  $('[data-do="rs:undo"]').disabled = !undoStack.length;
  $('[data-do="rs:redo"]').disabled = !redo.length;
  $("#roomSelection").innerHTML = it
    ? `<div class="roomTune"><strong>${label(it)}</strong>
   ${button("left", "←", "", 'aria-label="向左"')}${button("right", "→", "", 'aria-label="向右"')}${win ? "" : button("up", "↑", "", 'aria-label="向后"') + button("down", "↓", "", 'aria-label="向前"')}
   ${win ? "" : button("flip", "镜像") + button("remove", "移除", "removePiece")}</div>
   <label class="roomScale">${win ? "窗宽" : "大小"}<input id="roomSize" type="range" min="60" max="145" step="5" value="${Math.round(it.scale * 100)}"><output>${Math.round(it.scale * 100)}%</output></label>`
    : "<p>点选窗户或家具，然后拖动或调整大小。</p>";
  if (it) {
    const s = $("#roomSize");
    let prev = null;
    s.oninput = () => {
      if (!prev) prev = copy(model);
      it.scale = +s.value / 100;
      limit(model, it);
      s.nextElementSibling.textContent = s.value + "%";
      paint();
    };
    s.onchange = () => {
      if (prev) {
        savePoint(prev);
        prev = null;
        update();
        $("#roomSize")?.focus({ preventScroll: true });
      }
    };
  }
  $(".roomTabs").innerHTML = Object.entries({
    furniture: "家具",
    window: "窗户",
    theme: "装修",
    list: "已放置",
  })
    .map(([k, t]) => button("tab-" + k, t, tab === k ? "on" : ""))
    .join("");
  let content = "";
  if (tab === "furniture")
    content = `<p>点选添加，再拖到合适的位置。</p><div class="partsGrid">${Object.keys(
      parts,
    )
      .map((k) =>
        button(
          "add-" + k,
          `<img src="${localImage(thumbs[k])}" alt="">${parts[k][0]}`,
        ),
      )
      .join("")}</div>`;
  if (tab === "furniture" && sofas.includes(it?.kind)) {
    content =
      '<p>替换选中的沙发，保留位置和大小</p><div class="partsGrid swapSofa">' +
      sofas
        .map((k) =>
          button(
            "swap-" + k,
            `<img src="${localImage(thumbs[k])}" alt="">${parts[k][0]}`,
            it.kind === k ? "on" : "",
          ),
        )
        .join("") +
      "</div>" +
      content;
  }
  if (tab === "window")
    content = `<p>窗户可以沿墙面左右拖动。</p><div class="windowGrid">${Object.entries(
      types,
    )
      .map(([k, t]) =>
        button(
          "window-" + k,
          `<span class="frameIcon ${k}"></span>${t}`,
          model.window.type === k ? "on" : "",
        ),
      )
      .join("")}</div><p>窗框颜色</p><div class="roomColors">${[
      ["34383a", "炭黑"],
      ["faf8ee", "象牙白"],
      ["81583c", "胡桃木"],
    ]
      .map(([color, name]) =>
        button(
          "color-" + color,
          `<i style="background:#${color}"></i>${name}`,
          model.window.color === "#" + color ? "on" : "",
        ),
      )
      .join("")}</div>`;
  if (tab === "theme")
    content = `<p>主墙墙纸 · 保留地面与家具</p><div class="paperList">${Object.entries(
      papers,
    )
      .map(([k, [label, color]]) =>
        button(
          "paper-" + k,
          `<i style="background:${color || "#f7f5f1"}"></i>${label}`,
          model.paper === k ? "on" : "",
        ),
      )
      .join(
        "",
      )}</div><p>整体风格 · 更换墙面与地板</p><div class="roomThemes">${themes.map((t) => button("theme-" + t[0], `<img src="${localImage(thumbs[t[0]])}" alt="">${t[1]}`, t[0] === model.theme ? "on" : "")).join("")}</div>`;
  if (tab === "list")
    content = `<p>被挡住的物件也可以从这里选中。</p><div class="placed">${[model.window, ...sorted(model)].map((o, i) => button("pick-" + (o.id || "window"), (i || "窗") + "　" + label(o), it === o ? "on" : "")).join("")}</div>`;
  const boxEl = $("#roomOptions"),
    offset = boxEl.dataset.tab === tab ? boxEl.scrollTop : 0;
  boxEl.innerHTML = content;
  boxEl.dataset.tab = tab;
  boxEl.scrollTop = offset;
  paint();
}
function act(id, resetScreen) {
  const [op, k, num] = id.split("-");
  if (op === "style") return showLayouts(k);
  if (op === "gallery") return gallery();
  if (op === "start") {
    start(
      preset(
        themes.find((t) => t[0] === k),
        Number(num) || 0,
      ),
    );
    return;
  }
  if (!model || drag) return;
  const it = selected();
  if (op === "apply") {
    if (
      studio.draft.layout &&
      JSON.stringify(model) === JSON.stringify(studio.draft.layout)
    ) {
      modal.close();
      return;
    }
    if (studio.draft.privateRoom && !leave()) return;
    if (
      studio.draft.versions.some((v) => !v.sample) &&
      !confirm("更换场景会清空当前试装效果，请确认已保存需保留的图片。继续吗？")
    )
      return;
    const previous = studio.draft,
      scene = copy(model);
    studio.draft = initial(
      shot(model),
      design(model)[1] + " · " + layouts[model.variant],
      previous.product,
    );
    studio.draft.layout = scene;
    studio.draft.note = previous.layout ? previous.note : "";
    studio.draft.style = { ...previous.style };
    studio.draft.source = previous.source;
    studio.draft.target = "主墙上的" + types[scene.window.type];
    resetScreen();
    studio.dirty = true;
    abandon();
    notify("场景已就绪，可以选择窗帘或继续布置");
    return;
  }
  if (op === "download") {
    const a = document.createElement("a");
    a.href = shot(model);
    a.download = "帘境-" + design(model)[1] + "-布局参考.jpg";
    a.click();
    return;
  }
  if (op === "plain") {
    focus = null;
    update();
    return;
  }
  if (op === "tab") {
    tab = k;
    if (k === "window") focus = "window";
    update();
    return;
  }
  if (op === "pick") {
    focus = k;
    update();
    return;
  }
  if (op === "undo" || op === "redo") {
    const src = op === "undo" ? undoStack : redo,
      dst = op === "undo" ? redo : undoStack;
    if (src.length) {
      dst.push(copy(model));
      model = src.pop();
      if (!selected()) focus = null;
    }
    update();
    return;
  }
  if (op === "add" && model.items.length >= 24)
    throw Error("该布局已有 24 件家具，请先移除不需要的物件。");
  savePoint();
  switch (op) {
    case "paper":
      model.paper = k;
      break;
    case "swap":
      it.kind = k;
      break;
    case "reset":
      model = preset(design(model), model.variant);
      focus = null;
      break;
    case "add": {
      const nearWall = ["shelf", "lamp", "tree"].includes(k);
      const x = nearWall
        ? model.items.filter((o) => o.x < 380).length <=
          model.items.filter((o) => o.x > 1120).length
          ? 212
          : 1288
        : k === "plant"
          ? 1094
          : 760 + ((model.items.length % 3) - 1) * 130;
      const obj = put(
        k,
        x,
        nearWall ? bottom(model) + 57 : Math.min(938, bottom(model) + 155),
      );
      model.items.push(obj);
      focus = obj.id;
      limit(model, obj);
      break;
    }
    case "remove":
      model.items = model.items.filter((o) => o !== it);
      focus = null;
      break;
    case "flip":
      it.flip = !it.flip;
      break;
    case "theme": {
      const floor = bottom(model);
      model.theme = k;
      model.paper = "original";
      for (const o of model.items) {
        o.y += bottom(model) - floor;
        limit(model, o);
      }
      break;
    }
    case "window":
      model.window.type = k;
      focus = "window";
      break;
    case "color":
      model.window.color = "#" + k;
      focus = "window";
      break;
    case "left":
      it.x -= 20;
      break;
    case "right":
      it.x += 20;
      break;
    case "up":
      if (it !== model.window) it.y -= 14;
      break;
    case "down":
      if (it !== model.window) it.y += 14;
      break;
  }
  if (selected()) limit(model, selected());
  update();
}
const RoomStudio = { open, act, abandon };

export { RoomStudio };
