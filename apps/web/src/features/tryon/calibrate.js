import { localImage } from "../../services/assets.js";
import { adjustBounds } from "./panel-geometry.js";
import { $, btn, footer, popup } from "../../components/dom.js";
import { adjustFrame, originalFrame } from "./window-frame.js";

export function calibrateWindow(draft, temp) {
  const index = draft.which || 0;
  const original = originalFrame(draft.layers, index);
  framePicker(temp, {
    src: draft.room,
    original,
    selected: draft.layers?.frames[index],
    warn: !draft.layers?.mask,
  });
}

export function calibratePair(
  temp,
  { src, label, bounds },
  original,
  editing = false,
) {
  framePicker(temp, {
    src: localImage(src),
    original,
    selected: bounds,
    cloth: true,
    label,
    editing,
  });
}

function adjust(rect, part, dx, dy) {
  if (part.startsWith("gap")) return adjustBounds(rect, part, dx);
  return [...adjustFrame(rect, part, dx, dy), ...rect.slice(4)];
}

function framePicker(
  temp,
  {
    src,
    original,
    selected,
    cloth = false,
    warn = false,
    label,
    editing = false,
  },
) {
  const gap = cloth && original.length === 6;
  const corners = { nw: "左上", ne: "右上", se: "右下", sw: "左下" };
  const handle = (part, label) =>
    '<button type="button" data-edge="' +
    part +
    '" aria-label="' +
    label +
    '"></button>';
  popup(
    cloth ? "校准整幅 · " + label : "校准窗区",
    (cloth
      ? "<p>拖动四角框住左右两片的外缘，从杆下到下摆。" +
        (gap
          ? "拖动两条内线，让阴影区只覆盖中间的窗景。"
          : "保留框中原有的透明区域。") +
        (editing ? "随商品或本次用图一起应用。" : "仅本次试挂有效。") +
        "</p>"
      : "<p>拖动框内移动，拖动四角对齐窗框。也可选中后按方向键微调。无需框入挂杆或落地长度。</p>") +
      '<div class="framePhoto"><img draggable="false" alt="' +
      (cloth ? "整幅窗帘" : "待校准的房间") +
      '"><div id="frameBox">' +
      handle("move", cloth ? "移动整幅边界" : "移动窗区") +
      Object.entries(corners)
        .map(([part, label]) => handle(part, "调整" + label + "角"))
        .join("") +
      (gap
        ? '<span class="pairGap"></span>' +
          handle("gapLeft", "左帘内缘") +
          handle("gapRight", "右帘内缘")
        : "") +
      '</div></div><div class="line"><output id="frameSize"></output>' +
      btn("resetFrame", "", "恢复初始框", "text") +
      "</div>" +
      (!warn ? "" : "<p>本次没有前景遮罩，窗帘可能盖住家具。</p>"),
    editing
      ? btn("backPhoto", "", "返回", "outline") +
          btn("applyPhoto", "", "应用边界", "primary")
      : footer(cloth ? "savePanel" : "saveFrame", "应用并试挂"),
    "calibration",
  );
  if (editing) $(".dialogTitle [data-do=close]").dataset.do = "backPhoto";
  const photo = $(".framePhoto");
  photo.querySelector("img").src = src;
  const box = $("#frameBox");
  function display(rect) {
    temp.frame = rect;
    const [x, y, w, h] = rect.map((n) => n * 100 + "%");
    Object.assign(box.style, { left: x, top: y, width: w, height: h });
    if (gap) {
      const l = rect[4] * 100 + "%",
        r = rect[5] * 100 + "%";
      Object.assign($(".pairGap").style, {
        left: l,
        width: (rect[5] - rect[4]) * 100 + "%",
      });
      $('[data-edge="gapLeft"]').style.left = l;
      $('[data-edge="gapRight"]').style.left = r;
    }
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
  display(selected ?? original);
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
      adjust(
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
      adjust(
        temp.frame,
        e.target.dataset.edge,
        delta[0] * step,
        delta[1] * step,
      ),
    );
  };
}
