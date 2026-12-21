import { roomForm } from "../../catalog/forms.js";
import { roomList } from "../../catalog/views.js";
import { initial, realProducts } from "../../domain/samples.js";
import { RoomStudio } from "../../rooms/editor.js";
import { changeSpace, resetScreen } from "../actions.js";
import { leave, studio } from "../session.js";
import { render } from "../workspace.js";
import { TryOn } from "../../tryon/preview.js";
import { btn, popup, requireIt, val } from "../../../components/dom.js";

function handleApplyRoom() {
  requireIt(studio.temp.room, "请选择房间照片");
  if (!leave()) return;
  studio.draft = initial(
    studio.temp.room,
    (studio.temp.fresh && val("title")) || "房间试装",
    studio.temp.fresh
      ? studio.db.products[0] || realProducts[0]
      : studio.draft.product,
  );
  studio.draft.privateRoom = true;
  resetScreen();
  studio.dirty = true;
  TryOn.prepare(studio.draft, render);
  render();
}

function handleNew() {
  popup(
    "开始新试装",
    "<p>有照片时，在本机识别窗户和前景，只用于这次接待。没带照片时，先选装修风格和布局，再调整家具和墙纸。</p>",
    btn("roomGallery", "home", "预设场景", "outline") +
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
  RoomStudio.act(id, resetScreen);
}

function handleChangeSpace({ id }) {
  changeSpace(id);
}
export const roomsCommands = {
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
