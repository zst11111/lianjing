import { selectPanel } from "../../tryon/calibrate.js";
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
import { cutoutSource } from "../../tryon/cutout.js";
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

function openPanel() {
  if (!canSelectPanel()) return;
  studio.temp = {};
  selectPanel(studio.draft, studio.temp);
}

function savePanel() {
  if (!canSelectPanel() || !studio.temp.frame) return;
  const box = studio.temp.frame.slice();
  modal.close();
  delete studio.draft.style.cutout;
  setStyle("panelBox", box);
}

async function handleCutout({ id }) {
  if (!canSelectPanel()) return;
  const draft = studio.draft,
    product = draft.product;
  if (id === "1") await cutoutSource(product);
  if (studio.draft !== draft || draft.product !== product || !canSelectPanel())
    return;
  delete draft.style.panelBox;
  setStyle("cutout", id === "1");
}

function handleValanceTint({ id }) {
  if (TryOn.available() && studio.draft.style.valance)
    setStyle("valanceTint", id === "follow" ? null : +id);
}

function handleFix() {
  setStyle("tie", 1);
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
    TryOn.available()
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
  panelBox: openPanel,
  savePanel,
  cutout: handleCutout,
  showStyle: handleShowStyle,
  intent: handleIntent,
  set: handleSet,
  tint: handleTint,
  valanceTint: handleValanceTint,
  fix: handleFix,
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
