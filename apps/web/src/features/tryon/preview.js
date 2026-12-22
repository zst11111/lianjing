import { localImage } from "../../services/assets.js";
import { frame } from "../rooms/layout.js";
import { foreground } from "../rooms/scene.js";
import { conflict, studio } from "../studio/session.js";
import { canvas, picture } from "./canvas.js";
import {
  colorRow,
  fittingRows,
  fittingSummary,
  sheerControls,
  sheerSummary,
} from "./controls.js";
import { curtainLayer } from "./curtain.js";
import { referenceControls } from "./compare.js";
import { finish, normalize, reference } from "./daylight.js";
import { measureLight, relight } from "./lighting.js";
import { mount } from "./mount.js";
import { colors } from "./options.js";
import { decode, predict } from "./segment.js";
import { $, btn, esc, notify } from "../../components/dom.js";

// All photo-derived data belongs to the active page, never to a product.
const task = {};
let curtain,
  stageID = 0;
function stop() {
  stageID++;
  task.cancel?.();
  task.cancel = null;
  task.scene = null;
  curtain = null;
}

// One display copy per session. Every window shares the same room calibration.
function daylightScene(im, front, frames, key, w, h) {
  if (task.scene?.key === key) return task.scene;
  const scale = 160 / Math.max(w, h);
  const sw = Math.max(1, Math.round(w * scale));
  const sh = Math.max(1, Math.round(h * scale));
  const sample = canvas(sw, sh).getContext("2d", { willReadFrequently: true });
  sample.drawImage(im, 0, 0, sw, sh);
  sample.globalCompositeOperation = "destination-out";
  sample.drawImage(front, 0, 0, sw, sh);
  const room = sample.getImageData(0, 0, sw, sh);
  for (const [x, y, width, height] of frames) {
    sample.clearRect(x * sw, y * sh, width * sw, height * sh);
  }
  const profile = reference(sample.getImageData(0, 0, sw, sh));
  normalize(room, profile);
  const lights = frames.map((rect) => measureLight(room, rect));
  const view = canvas(w, h);
  view.className = "scene";
  view.id = "daylightRoom";
  view.setAttribute("aria-hidden", "true");
  const g = view.getContext("2d", { willReadFrequently: true });
  g.drawImage(im, 0, 0, w, h);
  const pixels = g.getImageData(0, 0, w, h);
  normalize(pixels, profile);
  finish(pixels);
  g.putImageData(pixels, 0, 0);
  task.scene = { key, lights, view };
  return task.scene;
}
async function prepare(session, render) {
  stop();
  session.processing = true;
  try {
    const im = await picture(session.room);
    if (studio.draft !== session) return;
    const data = await predict(im, task);
    if (studio.draft !== session) return;
    session.layers = decode(data);
  } catch {
    if (studio.draft === session) session.failed = true;
  } finally {
    if (studio.draft === session) {
      session.processing = false;
      if (studio.page === "studio") render();
    }
  }
}
const available = () => !!(studio.draft.layout || studio.draft.privateRoom);
const valid = () =>
  !!(studio.draft.layout || studio.draft.layers?.frames.length);
function info() {
  if (studio.draft.processing) return "正在本机识别窗户和前景…";
  if (studio.draft.failed) return "本机识别未完成，可重试或手动框选窗户。";
  if (!valid())
    return "没有识别到清晰的窗户。请手动框选窗户、换一张照片或选用样板间。";
  if (conflict()) return "全闭时无法挽起，请调整开合或改为垂放。";
  if (
    studio.draft.privateRoom &&
    !studio.draft.layers?.mask &&
    studio.draft.layerView !== 0
  )
    return "手动窗区 · 未识别前景，窗帘可能盖住家具。";
  if (studio.draft.layerView === 2)
    return "蓝色标出试挂区域，绿色标出会挡住窗帘的前景。";
  if (studio.draft.layerView === 0)
    return studio.draft.layout
      ? "当前为布置完成的场景。"
      : "原图仅供本次试装使用，结束接待后清除。";
  if (studio.draft.layerView === 3)
    return "正在单看纱帘，点「试挂」回到整套搭配。";
  const s = studio.draft.style;
  if (
    s.layers === 2 &&
    (s.open === 3 ||
      ((s.side || 1) === 1 &&
        s.tie !== 2 &&
        (s.sheerSide || 1) === 1 &&
        (s.sheer || 1) <= (s.open || 2)))
  )
    return "布帘挡住了纱帘，点「单看纱帘」查看配色和样式。";
  if (studio.draft.layers?.oldCurtain)
    return "原图可能有旧帘，试挂时会保留。建议换用窗帘拉开的照片。";
  if (s.panelBox) return "按框选的帘长等比试挂 · 右侧镜像，开合宽度为示意。";
  if (s.cutout) return "使用补充样图的透明帘片 · 右侧镜像，开合宽度为示意。";
  if (!studio.draft.product.sample && !studio.draft.product.detail)
    return "当前按左侧布帘估算，点「框选帘片」可对齐帘顶和下摆。";
  return "房间和窗帘已统一为自然光色调 · 颜色以实物为准。";
}
function tools() {
  const mode = studio.draft.layerView ?? 1,
    n = studio.draft.layers?.frames.length || 0;
  const views = ["原图", "试挂", "分层"];
  if (studio.draft.style.layers === 2) views.push("单看纱帘");
  return (
    '<div class="trybar">' +
    views
      .map((s, i) =>
        btn(
          "local:" + i,
          "",
          s,
          "",
          "",
          `aria-pressed="${(i === mode && valid()) || (i === 0 && !valid())}" ${i && !valid() ? "disabled" : ""}`,
        ),
      )
      .join("") +
    (n > 1
      ? btn(
          "nextWindow",
          "",
          "换窗 " + ((studio.draft.which || 0) + 1) + "/" + n,
          "text",
        )
      : "") +
    (studio.draft.privateRoom && !studio.draft.processing
      ? btn("calibrate", "", n ? "校准窗区" : "手动框选", "text")
      : "") +
    (studio.draft.failed ? btn("retryRoom", "", "重试", "text") : "") +
    "</div>" +
    (mode === 1 && valid() && !conflict()
      ? referenceControls(studio.draft.reference)
      : "") +
    '<div class="tryNote" role="status">' +
    esc(info()) +
    "</div>"
  );
}
function stage() {
  return `<img class="scene" src="${localImage(studio.draft.room)}" alt="房间原图"><canvas class="scene" id="localView" aria-label="本次试挂"></canvas><span class="tag">${studio.draft.privateRoom ? "实拍 · 仅本次使用" : "样板间"}${studio.draft.layerView === 3 ? " · 单看纱帘" : valid() && !conflict() && (studio.draft.layerView ?? 1) === 1 ? " · 试挂示意" : ""}</span>`;
}
async function paint() {
  const el = $("#localView"),
    session = studio.draft,
    id = ++stageID;
  if (!el || !valid() || studio.draft.layerView === 0 || conflict()) return;
  const p = studio.draft.product,
    overlay = studio.draft.layerView === 2;
  const active = () =>
    id === stageID && studio.draft === session && el.isConnected;
  try {
    const im = el.parentElement.querySelector("img.scene");
    await im.decode();
    if (!active()) return;
    const scale = Math.min(
      1,
      1500 / Math.max(im.naturalWidth, im.naturalHeight),
    );
    const w = (el.width = Math.round(im.naturalWidth * scale)),
      h = (el.height = Math.round(im.naturalHeight * scale));
    const c = el.getContext("2d", { willReadFrequently: true }),
      layout = session.layout;
    const frames = layout ? [frame(layout)] : session.layers.frames;
    const index = layout ? 0 : session.which || 0;
    const rect = frames[index];
    const frontLayer = layout
      ? foreground(layout)
      : (session.layers.mask ?? canvas(1, 1));
    if (overlay) {
      c.drawImage(frontLayer, 0, 0, w, h);
      c.globalCompositeOperation = "source-in";
      c.fillStyle = "#1fa76b9c";
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "destination-over";
      c.fillStyle = "#42a3e585";
      c.strokeStyle = "#1a73c7";
      c.lineWidth = Math.max(w / 500, 2);
      const box = rect.map((n, i) => n * (i % 2 ? h : w));
      c.fillRect(...box);
      c.strokeRect(...box);
    } else {
      const { x, y, width, height } = mount(rect, w, h, layout);
      const pair = await curtainLayer(
        p,
        { ...session.style, sheerOnly: session.layerView === 3 },
        width,
        height,
        curtain,
      );
      if (!active()) return;
      curtain = pair;
      const scene = daylightScene(
        im,
        frontLayer,
        frames,
        layout || session.layers,
        w,
        h,
      );
      const left = x - pair.margin,
        top = y - pair.margin;
      c.drawImage(pair.layer, left, top);
      const pixels = c.getImageData(
        left,
        top,
        pair.layer.width,
        pair.layer.height,
      );
      relight(
        pixels,
        scene.lights[index],
        [rect[0] * w - left, rect[1] * h - top, rect[2] * w, rect[3] * h],
        pair.margin,
      );
      finish(pixels);
      c.putImageData(pixels, left, top);
      c.globalCompositeOperation = "destination-out";
      c.drawImage(frontLayer, 0, 0, w, h);
      el.before(scene.view);
    }
    c.globalCompositeOperation = "source-over";
    el.dataset.done = "1";
    for (const button of el
      .closest(".viewer")
      .querySelectorAll("[data-needs-preview]"))
      button.disabled = false;
  } catch {
    if (active()) notify("这次未能显示试挂，请检查窗帘照片。");
  }
}
function full() {
  const layer = $("#localView");
  if (!layer?.dataset.done) return studio.draft.room;
  const composite = canvas(layer.width, layer.height),
    c = composite.getContext("2d");
  c.drawImage(layer.previousElementSibling, 0, 0, layer.width, layer.height);
  c.drawImage(layer, 0, 0);
  return composite.toDataURL("image/jpeg", 0.95);
}
const TryOn = {
  prepare,
  stop,
  available,
  valid,
  stage,
  tools,
  paint,
  full,
  colorRow,
  colorName: (i) => colors[i || 0][0],
  fittingRows,
  fittingSummary,
  sheerControls,
  sheerSummary,
};

export { TryOn };
