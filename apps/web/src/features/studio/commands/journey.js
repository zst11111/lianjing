import { initial } from "../../domain/samples.js";
import { loadRoomAssets } from "../../rooms/assets.js";
import { themes } from "../../rooms/layout.js";
import { TryOn } from "../../tryon/preview.js";
import { requireIt } from "../../../components/dom.js";
import { resetScreen } from "../actions.js";
import { leave, resetVisit, studio } from "../session.js";
import { render } from "../workspace.js";
import { changeStep, display, inRoom, selection } from "../journey.js";

function redraw() {
  render();
  window.scrollTo(0, 0);
}
function original() {
  if (!studio.journey.home) return;
  TryOn.stop();
  studio.draft = { ...studio.journey.home, ...selection(studio.draft) };
  studio.journey.home = null;
}
async function go(to) {
  const { journey, draft } = studio;
  if (to > 0) {
    requireIt(!draft.processing, "正在识别窗户，请稍候");
    requireIt(TryOn.valid(), "请先框选窗户或选择样板间");
    if (draft.layout) await loadRoomAssets();
    if (draft !== studio.draft) return;
  }
  if (!changeStep(journey, to)) return;
  if (to === 0) original();
  studio.draft.layerView = 1;
  redraw();
}
async function chooseRoom({ id }) {
  const { draft, journey } = studio;
  if (!themes.some(([key]) => key === id) || draft.presetKey === id) return;
  if (
    draft.privateRoom &&
    !confirm("改用样板间会清除这张房间照片，保留已选窗帘。确定更换？")
  )
    return;
  if (
    draft.layout &&
    !draft.presetKey &&
    !confirm("更换风格会替换当前的家具布局，保留已选窗帘。确定更换？")
  )
    return;
  await loadRoomAssets();
  if (studio.draft !== draft) return;
  TryOn.stop();
  journey.home = null;
  studio.draft = inRoom(draft, id);
  studio.dirty = true;
  render();
}

async function showRoom({ id }) {
  const { journey, draft } = studio;
  if (journey.step !== display) return;
  if (id === "home" || id === journey.home?.presetKey) {
    original();
  } else {
    if (draft.presetKey === id || !themes.some(([key]) => key === id)) return;
    await loadRoomAssets();
    if (studio.draft !== draft) return;
    const next = inRoom(draft, id);
    TryOn.stop();
    journey.home ??= draft;
    studio.draft = next;
  }
  render();
}

function cycleRoom({ id }) {
  const { draft, journey } = studio;
  const rooms = themes.map(([key]) => key);
  if (!(journey.home || draft).presetKey) rooms.unshift("home");
  const index = rooms.indexOf(draft.presetKey || "home");
  const offset = id === "prev" ? -1 : 1;
  return showRoom({
    id: rooms[(index + offset + rooms.length) % rooms.length],
  });
}
function samples() {
  const { journey } = studio;
  if (journey.step !== display || journey.sampleReturn) return;
  original();
  if (studio.draft.privateRoom) return;
  journey.sampleReturn = { draft: studio.draft, dirty: studio.dirty };
  studio.draft = initial();
  resetScreen();
}
function exitSamples() {
  const { sampleReturn } = studio.journey;
  if (!sampleReturn) return;
  studio.journey.sampleReturn = null;
  studio.draft = sampleReturn.draft;
  resetScreen();
  studio.dirty = sampleReturn.dirty;
}
function startFresh() {
  if (!leave()) return;
  resetVisit();
  resetScreen();
}
export const journeyCommands = {
  step: ({ id }) => go(Number(id)),
  advance: () => go(studio.journey.step + 1),
  present: () => go(display),
  chooseRoom,
  showRoom,
  cycleRoom,
  samples,
  exitSamples,
  startFresh,
};
