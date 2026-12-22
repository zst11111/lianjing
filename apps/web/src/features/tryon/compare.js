import { btn, esc, icon, modal, popup } from "../../components/dom.js";
import { fittingSummary, sheerSummary } from "./controls.js";
import { colors, directions, openings, ties } from "./options.js";

export function referenceControls(reference) {
  const action = (op, label, cls) =>
    btn(
      op,
      cls === "text" ? "" : "compare",
      label,
      cls,
      "",
      "data-needs-preview disabled",
    );
  return (
    '<div class="referenceBar">' +
    (reference
      ? action("compareLooks", "对比 A / B", "primary") +
        action("pinLook", "替换 A", "text") +
        btn("clearLook", "", "清除 A", "text")
      : action("pinLook", "固定为 A", "outline") +
        "<small>再换一款，查看同窗对比</small>") +
    "</div>"
  );
}

export function makeLook(draft, src) {
  return {
    product: draft.product,
    source: draft.source,
    style: { ...draft.style },
    src,
  };
}

function caption(label, { product, style: s }) {
  const options = [
    s.cutout ? "透明帘片" : s.panelBox ? "框选帘片" : "",
    ties[s.tie || 1],
    openings[s.open || 2],
    directions[s.side || 1],
    fittingSummary(s) + sheerSummary(s),
  ].filter(Boolean);
  return (
    "<div><strong>" +
    label +
    " · " +
    esc(product.name) +
    " · " +
    esc(colors[s.tint || 0][0]) +
    "</strong><small>" +
    esc(product.code) +
    " · " +
    esc(options.join("，")) +
    "</small></div>"
  );
}

export function compareLooks(a, b, { width, height }) {
  const view = (value, label) =>
    '<button type="button" data-split="' + value + '">' + label + "</button>";
  popup(
    "同窗对比",
    '<div class="stage lookStage"><img class="scene" alt="B 当前搭配"><img class="scene split" alt="A 固定搭配">' +
      '<span class="lookLabel" aria-hidden="true">A</span><span class="lookLabel" aria-hidden="true">B</span>' +
      '<div class="handle">' +
      icon("compare") +
      "</div>" +
      '<input type="range" class="slider" min="0" max="100" value="50" aria-label="拖动分界线比较 A 和 B"></div>' +
      '<div class="lookModes">' +
      view(100, "只看 A") +
      view(50, "左右对比") +
      view(0, "只看 B") +
      "</div>" +
      '<div class="lookDetails">' +
      caption("A", a) +
      caption("B", b) +
      "</div>",
    btn("close", "", "保留 B", "outline") +
      btn("restoreLook", "", "恢复 A", "primary"),
    "lookComparison",
  );
  const stage = modal.querySelector(".lookStage");
  stage.style.aspectRatio = width + "/" + height;
  stage.style.maxWidth = (height ? (54 * width) / height : 100) + "dvh";
  const [after, before] = stage.querySelectorAll("img");
  after.src = b.src;
  before.src = a.src;
  const range = stage.querySelector("input");
  const [left, right] = stage.querySelectorAll(".lookLabel");
  const switches = modal.querySelectorAll("[data-split]");
  function update(value) {
    range.value = value;
    range.setAttribute(
      "aria-valuetext",
      "左侧 A " + value + "%，右侧 B " + (100 - Number(value)) + "%",
    );
    left.hidden = Number(value) < 15;
    right.hidden = Number(value) > 85;
    stage.style.setProperty("--split", value + "%");
    stage.querySelector(".handle").hidden = value === "0" || value === "100";
    for (const button of switches) {
      const selected =
        button.dataset.split === "50"
          ? value !== "0" && value !== "100"
          : button.dataset.split === value;
      button.setAttribute("aria-pressed", String(selected));
    }
  }
  range.oninput = () => update(range.value);
  switches.forEach(
    (button) => (button.onclick = () => update(button.dataset.split)),
  );
  update("50");
}
