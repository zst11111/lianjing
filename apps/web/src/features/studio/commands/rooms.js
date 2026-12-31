import { newJourney, selection } from "../journey.js";
import { roomForm } from "../../catalog/forms.js";
import { roomList } from "../../catalog/views.js";
import { initial, realProducts } from "../../domain/samples.js";
import { loadRoomAssets } from "../../rooms/assets.js";
import { showroomLayout } from "../../rooms/layout.js";
import { shot } from "../../rooms/scene.js";
import { RoomStudio } from "../../rooms/editor.js";
import { changeSpace, resetScreen } from "../actions.js";
import { canFitHere, leave, studio } from "../session.js";
import { render } from "../workspace.js";
import { TryOn } from "../../tryon/preview.js";
import { calibrateWindow } from "../../tryon/calibrate.js";
import { calibratedLayers } from "../../tryon/window-frame.js";
import { btn, modal, popup, requireIt, val } from "../../../components/dom.js";

function openFrame() {
  if (!studio.draft.privateRoom || studio.draft.processing) return;
  studio.temp = {};
  calibrateWindow(studio.draft, studio.temp);
}

function saveFrame() {
  const draft = studio.draft;
  if (!draft.privateRoom || !studio.temp.frame || draft.processing) return;
  draft.layers = calibratedLayers(
    draft.layers,
    draft.which || 0,
    studio.temp.frame,
  );
  draft.failed = false;
  delete draft.reference;
  draft.layerView = 1;
  studio.dirty = true;
  modal.close();
  render();
}

function handleApplyRoom() {
  requireIt(studio.temp.room, "请选择房间照片");
  if (!leave()) return;
  const previous = studio.draft;
  const fresh = studio.temp.fresh || !!studio.journey.sampleReturn;
  if (fresh) studio.journey = newJourney();
  studio.journey.home = null;
  studio.journey.step = 0;
  studio.draft = initial(
    studio.temp.room,
    (studio.temp.fresh && val("title")) || "房间试装",
    studio.temp.fresh
      ? studio.db.products[0] || realProducts[0]
      : studio.draft.product,
  );
  if (!fresh) Object.assign(studio.draft, selection(previous));
  studio.draft.privateRoom = true;
  resetScreen();
  studio.dirty = true;
  TryOn.prepare(studio.draft, render);
  render();
}

export async function fitHere() {
  const previous = studio.draft;
  if (!canFitHere()) return;
  await loadRoomAssets();
  if (
    previous !== studio.draft ||
    studio.page !== "studio" ||
    modal.open ||
    !canFitHere()
  )
    return;
  const layout = showroomLayout();
  studio.journey.sampleReturn = null;
  studio.journey.step = 1;
  studio.draft = {
    ...initial(shot(layout), previous.title, previous.product),
    layout,
    style: { ...previous.style },
    source: previous.source,
    note: previous.note,
    target: previous.target,
  };
  resetScreen();
  studio.dirty = true;
}

function handleNew() {
  popup(
    "开始新试装",
    "<p>有照片时，在本机识别窗户和前景，只用于这次接待。没带照片时，先选装修风格和布局，再调整家具和墙纸。</p>",
    btn("startFresh", "home", "从预设场景开始", "outline") +
      btn("freshRoom", "up", "上传房间实拍", "primary"),
  );
}

function handleRoom({ op }) {
  roomForm(op === "freshRoom");
}

function handleSpaces() {
  roomList();
}

async function handleEditLayout({ op, button }) {
  const b = button,
    txt = b.innerHTML;
  b.disabled = true;
  b.textContent = "加载中…";
  try {
    await RoomStudio.open(op === "editLayout");
  } finally {
    b.disabled = false;
    b.innerHTML = txt;
  }
}

function handleRs({ id }) {
  RoomStudio.act(id, () => {
    if (studio.journey.sampleReturn) studio.journey = newJourney();
    studio.journey.home = null;
    resetScreen();
  });
}

function handleChangeSpace({ id }) {
  changeSpace(id);
}
export const roomsCommands = {
  fitHere,
  calibrate: openFrame,
  resetFrame: () => studio.temp.resetFrame?.(),
  saveFrame,
  applyRoom: handleApplyRoom,
  new: handleNew,
  freshRoom: handleRoom,
  room: handleRoom,
  spaces: handleSpaces,
  roomGallery: handleEditLayout,
  editLayout: handleEditLayout,
  rs: handleRs,
  changeSpace: handleChangeSpace,
};
