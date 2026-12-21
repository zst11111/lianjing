import { $, btn, footer, popup } from "../../components/dom.js";
import { adjustFrame, originalFrame } from "./window-frame.js";

export function calibrateWindow(draft, temp) {
  const index = draft.which || 0;
  const original = originalFrame(draft.layers, index);
  const corners = { nw: "左上", ne: "右上", se: "右下", sw: "左下" };
  const handle = (part, label) =>
    '<button type="button" data-edge="' +
    part +
    '" aria-label="' +
    label +
    '"></button>';
  popup(
    "校准窗区",
    "<p>拖动框内移动，拖动四角对齐窗框。也可选中后按方向键微调。无需框入挂杆或落地长度。</p>" +
      '<div class="framePhoto"><img draggable="false" alt="待校准的房间"><div id="frameBox">' +
      handle("move", "移动窗区") +
      Object.entries(corners)
        .map(([part, label]) => handle(part, "调整" + label + "角"))
        .join("") +
      '</div></div><div class="line"><output id="frameSize"></output>' +
      btn("resetFrame", "", "恢复初始框", "text") +
      "</div>" +
      (draft.layers?.mask ? "" : "<p>本次没有前景遮罩，窗帘可能盖住家具。</p>"),
    footer("saveFrame", "应用并试挂"),
    "calibration",
  );
  const photo = $(".framePhoto");
  photo.querySelector("img").src = draft.room;
  const box = $("#frameBox");
  function display(rect) {
    temp.frame = rect;
    const [x, y, w, h] = rect.map((n) => n * 100 + "%");
    Object.assign(box.style, { left: x, top: y, width: w, height: h });
    const [left, top, width, height] = rect.map((n) => Math.round(n * 100));
    $("#frameSize").textContent =
      "左 " +
      left +
      "% · 上 " +
      top +
      "% · 宽 " +
      width +
      "% · 高 " +
      height +
      "%";
  }
  display(draft.layers?.frames[index] ?? original);
  temp.resetFrame = () => display(original);
  let drag;
  box.onpointerdown = (e) => {
    const part = e.target.dataset.edge;
    if (!part || drag || e.button !== 0) return;
    const { width, height } = photo.getBoundingClientRect();
    if (!width || !height) return;
    box.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      part,
      x: e.clientX,
      y: e.clientY,
      rect: temp.frame,
      width,
      height,
    };
  };
  box.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return;
    display(
      adjustFrame(
        drag.rect,
        drag.part,
        (e.clientX - drag.x) / drag.width,
        (e.clientY - drag.y) / drag.height,
      ),
    );
  };
  box.onlostpointercapture = (e) => {
    if (e.pointerId === drag?.id) drag = null;
  };
  box.onkeydown = (e) => {
    const delta = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!delta) return;
    e.preventDefault();
    const step = e.shiftKey ? 0.02 : 0.005;
    display(
      adjustFrame(
        temp.frame,
        e.target.dataset.edge,
        delta[0] * step,
        delta[1] * step,
      ),
    );
  };
}
