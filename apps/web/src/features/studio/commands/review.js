import { changed, pickVersion } from "../actions.js";
import { render } from "../workspace.js";
import { TryOn } from "../../tryon/preview.js";
import { compareLooks, makeLook } from "../../tryon/compare.js";
import { audit } from "../audit.js";
import { studio } from "../session.js";
import { $, modal, notify, requireIt } from "../../../components/dom.js";
import {
  comparison,
  delivery,
  enlarge,
  exportImage,
  inspect,
  review,
} from "../../../components/review.js";

function handleReview() {
  review();
}

function currentLook() {
  requireIt(
    (studio.draft.layerView ?? 1) === 1 && $("#localView")?.dataset.done,
    "请等待整套试挂完成",
  );
  return makeLook(studio.draft, TryOn.full());
}

function pinLook() {
  studio.draft.reference = currentLook();
  render();
  notify("已固定 A，换款或换色后点「对比 A / B」");
}

function clearLook() {
  delete studio.draft.reference;
  render();
}

function restoreLook() {
  const draft = studio.draft;
  const a = draft.reference;
  if (!a) return;
  draft.product = a.product;
  draft.source = a.source;
  draft.style = { ...a.style };
  changed();
  modal.close();
  render();
}

function handleInspect({ id }) {
  inspect(+id);
}

function handleReject({ id, op }) {
  audit(+id, { more: "需补图", approve: "可展示", reject: "退回" }[op]);
}

function handleGuest({ op }) {
  comparison(op === "guest");
}

function handlePin({ id }) {
  comparison(studio.temp.guest, +id, studio.temp.left);
}

function handleRight({ id }) {
  comparison(studio.temp.guest, studio.temp.left, +id);
}

function handleUseVersion({ version }) {
  pickVersion(studio.draft.versions.indexOf(version));
  modal.close();
}

function handleEnlarge({ version }) {
  enlarge(version.src, "resume");
}

function handleResume() {
  comparison(studio.temp.guest, studio.temp.left, studio.temp.right);
}

function handleZoom({ id, button }) {
  enlarge(button.querySelector("img").src, "inspect:" + id);
}

function handleMagnify() {
  $(".magnify").classList.toggle("big");
}

function handleDeliver({ id }) {
  delivery(+id);
}

async function handleShare({ id, op }) {
  await exportImage(op === "share", +id);
}
export const reviewCommands = {
  pinLook,
  clearLook,
  restoreLook,
  compareLooks: () =>
    compareLooks(studio.draft.reference, currentLook(), $("#localView")),
  selection: handleReview,
  review: handleReview,
  inspect: handleInspect,
  more: handleReject,
  approve: handleReject,
  reject: handleReject,
  compare: handleGuest,
  guest: handleGuest,
  pin: handlePin,
  right: handleRight,
  useVersion: handleUseVersion,
  enlarge: handleEnlarge,
  resume: handleResume,
  zoom: handleZoom,
  magnify: handleMagnify,
  deliver: handleDeliver,
  download: handleShare,
  share: handleShare,
};
