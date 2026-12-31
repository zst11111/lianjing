import { calibratePair } from "../../tryon/calibrate.js";
import { detail } from "../../catalog/views.js";
import { localImage } from "../../../services/assets.js";
import {
  changed,
  pickVersion,
  setIntent,
  setStyle,
  showStyle,
} from "../actions.js";
import { catalog, current, studio } from "../session.js";
import { render } from "../workspace.js";
import { TryOn } from "../../tryon/preview.js";
import { picture } from "../../tryon/canvas.js";
import { selectedPose, photoBounds } from "../../tryon/cutout.js";
import { $, btn, esc, modal, popup, val } from "../../../components/dom.js";
import { enlarge, notes } from "../../../components/review.js";

function handleShowStyle({ id }) {
  showStyle(id);
}

function handleIntent({ id }) {
  setIntent(+id);
}

function handleSet({ id }) {
  setStyle(id.slice(0, -1), +id.slice(-1));
}

function handleTint({ id }) {
  if (TryOn.available()) setStyle("tint", +id);
}

function canSelectPanel() {
  return (
    TryOn.available() &&
    !studio.draft.product.sample &&
    studio.draft.intent !== 1
  );
}

async function openPanel() {
  if (!canSelectPanel()) return;
  const { product, style } = studio.draft;
  const pose = selectedPose(product, style);
  const image = await picture(pose.src);
  if (
    studio.draft.product !== product ||
    style.open !== studio.draft.style.open ||
    !canSelectPanel()
  )
    return;
  studio.temp = { key: pose.key };
  calibratePair(studio.temp, pose, photoBounds(image, pose.key));
}

function savePanel() {
  if (!canSelectPanel() || !studio.temp.frame) return;
  const { key, frame } = studio.temp;
  modal.close();
  setStyle("adjustments", {
    ...studio.draft.style.adjustments,
    [key]: frame.slice(),
  });
}

function handleValanceTint({ id }) {
  if (TryOn.available() && studio.draft.style.valance)
    setStyle("valanceTint", id === "follow" ? null : +id);
}

function handleSource() {
  detail(studio.draft.source);
  $(".foot").innerHTML =
    btn("close", "", "返回", "outline") +
    (!studio.draft.intent
      ? btn("pickSource", "shelf", "换挂法参考", "primary")
      : "");
}

function handlePickSource() {
  popup(
    "只取这张的制作与挂法",
    '<div class="cards">' +
      catalog()
        .map(
          (x) =>
            '<article class="panel"><button class="cover" data-do="setSource:' +
            x.id +
            '"><img src="' +
            localImage(x.main) +
            '" alt=""><strong>' +
            esc(x.name) +
            "</strong><small>" +
            esc(x.code) +
            "</small></button></article>",
        )
        .join("") +
      "</div>",
    btn("close", "", "返回", "outline"),
    "wide",
  );
}

function handleSetSource({ product }) {
  studio.draft.sampleSwap = false;
  studio.draft.source = product;
  changed();
  modal.close();
  render();
}

function handleNotes() {
  notes();
}

function handleApplyNotes() {
  studio.draft.target = val("target") || "主要窗户";
  studio.draft.note = val("remark");
  changed();
  modal.close();
  render();
}

function handleLocal({ id }) {
  studio.draft.layerView = +id;
  render();
}

function handleNextWindow() {
  delete studio.draft.reference;
  studio.draft.which =
    ((studio.draft.which || 0) + 1) % studio.draft.layers.frames.length;
  studio.draft.target = "窗户 " + (studio.draft.which + 1);
  render();
}

function handleRetryRoom() {
  delete studio.draft.reference;
  studio.draft.failed = false;
  TryOn.prepare(studio.draft, render);
  render();
}

function handleFull() {
  enlarge(
    TryOn.available() && studio.journey.step > 0
      ? TryOn.full()
      : studio.view && current()
        ? current().src
        : studio.draft.room,
    "close",
  );
}

function handleView({ id }) {
  studio.view = +id;
  render();
}

function handleVersion({ id }) {
  pickVersion(+id);
}
export const stylingCommands = {
  alignCloth: openPanel,
  savePanel,
  showStyle: handleShowStyle,
  intent: handleIntent,
  set: handleSet,
  tint: handleTint,
  valanceTint: handleValanceTint,
  source: handleSource,
  pickSource: handlePickSource,
  setSource: handleSetSource,
  notes: handleNotes,
  applyNotes: handleApplyNotes,
  local: handleLocal,
  nextWindow: handleNextWindow,
  retryRoom: handleRetryRoom,
  full: handleFull,
  view: handleView,
  version: handleVersion,
};
