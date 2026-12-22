import { availableOpen, posePhoto } from "@lianjing/shared/catalog";
import {
  initial,
  realRoom,
  roomSources,
  sampleRoom,
  sampleSets,
  sampleStyle,
} from "../domain/samples.js";
import { defaults, updateStyle } from "../domain/styles.js";
import {
  aligned,
  bindPicture,
  current,
  getSet,
  leave,
  number,
  same,
  studio,
  styleKey,
} from "./session.js";
import { render } from "./workspace.js";
import { TryOn } from "../tryon/preview.js";
import { modal, requireIt } from "../../components/dom.js";

function showStyle(key) {
  if (!getSet()?.[key] || studio.draft.intent === 1) return;
  studio.draft.style = sampleStyle(key);
  bindPicture(key);
  render();
}
const changed = (keepSheerView = false) => {
  if (TryOn.available() && !keepSheerView) studio.draft.layerView = 1;
  bindPicture(styleKey());
  if (!aligned() || !current()?.sample) studio.dirty = true;
};
function baseVersion(v) {
  studio.draft.product = v.product;
  studio.draft.source = v.source;
  studio.draft.sampleSwap = !!v.sampleSwap;
  studio.draft.style = { ...v.style };
  studio.draft.note = v.note;
  studio.draft.target = v.target;
}
function pickVersion(i) {
  studio.draft.index = i;
  studio.draft.intent = 0;
  studio.draft.anchor = null;
  baseVersion(current());
  studio.view = 1;
  render();
}
function changeSpace(id) {
  if (!leave()) return;
  const r = roomSources.find((x) => x.id === id);
  studio.draft =
    id === "showroom"
      ? initial()
      : id === "old"
        ? initial(sampleRoom, "示例客厅")
        : initial(r.main, r.name);
  resetScreen();
}
function resetScreen() {
  TryOn.stop();
  studio.temp = {};
  studio.dirty = false;
  studio.page = "studio";
  studio.view = current() ? 1 : 0;
  studio.search = "";
  studio.filter = "全部";
  modal.close();
  render();
  window.scrollTo(0, 0);
}
function choose(p) {
  requireIt(p, "请重新选取窗帘");
  if (studio.draft.intent === 2) {
    if (
      !same(studio.draft.product, p) &&
      !confirm("当前为只改挂法。改选面料将切回照样试装并沿用新款样式，继续吗？")
    )
      return;
    studio.draft.intent = 0;
    studio.draft.anchor = null;
  }
  const changing = !same(studio.draft.product, p);
  if (changing) {
    delete studio.draft.style.adjustments;
  }
  if (!studio.draft.intent && changing) {
    delete studio.draft.style.tint;
    const sampleRoomActive = studio.draft.room === realRoom && sampleSets[p.id];
    const keepStyle =
      TryOn.available() ||
      (sampleRoomActive && sampleSets[studio.draft.product.id]);
    studio.draft.source = p;
    studio.draft.sampleSwap = false;
    if (!keepStyle)
      studio.draft.style = sampleRoomActive ? sampleStyle("half") : defaults();
  }
  if (studio.draft.intent === 1)
    studio.draft.sampleSwap =
      !!current()?.sample &&
      !!sampleSets[studio.draft.source.id] &&
      !!sampleSets[p.id];
  if (!p.sample)
    studio.draft.style.open = availableOpen(p, studio.draft.style.open);
  studio.draft.product = p;
  studio.page = "studio";
  modal.close();
  changed();
  render();
}
function setIntent(i) {
  requireIt(!i || current(), "请先试装或选择一个已有版本");
  if (i === studio.draft.intent) return;
  if (
    i &&
    current() &&
    !aligned() &&
    !confirm(
      "将从方案 " + number(current()) + " 重新开始，放弃当前改动。继续吗？",
    )
  )
    return;
  if (current() && i) baseVersion(current());
  studio.draft.anchor = i ? current() : null;
  studio.draft.intent = i;
  studio.view = aligned() ? 1 : 0;
  render();
}
function setStyle(k, i) {
  if (studio.draft.intent === 1) return;
  if (
    k === "open" &&
    !studio.draft.product.sample &&
    !posePhoto(studio.draft.product, i)
  )
    return;
  const s = studio.draft.style;
  updateStyle(s, k, i, TryOn.available());
  changed(studio.draft.layerView === 3 && k.startsWith("sheer"));
  render();
}

export {
  changeSpace,
  changed,
  choose,
  pickVersion,
  resetScreen,
  setIntent,
  setStyle,
  showStyle,
};
