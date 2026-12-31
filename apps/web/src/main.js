import { sync } from "./services/catalog.js";
import { roomForm, uploadFile } from "./features/catalog/forms.js";
import { drawCards } from "./features/catalog/views.js";
import { RoomStudio } from "./features/rooms/editor.js";
import { resetScreen } from "./features/studio/actions.js";
import { dispatch } from "./features/studio/dispatch.js";
import { studio, resetVisit } from "./features/studio/session.js";
import { render } from "./features/studio/workspace.js";
import { TryOn } from "./features/tryon/preview.js";
import { $, modal, notify } from "./components/dom.js";

async function run(fn) {
  if (studio.busy) return;
  studio.busy = true;
  if (modal.open) $("#error").textContent = "";
  try {
    await fn();
  } catch (e) {
    const msg =
      e.message === "Failed to fetch"
        ? "无法连接门店电脑，请检查网络和帘境启动窗口"
        : e.message;
    if (modal.open) $("#error").textContent = msg;
    else notify(msg);
  } finally {
    studio.busy = false;
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b) run(() => dispatch(b.dataset.do, b));
});
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.classList.contains("slider"))
    el.closest(".stage").style.setProperty("--split", el.value + "%");
  if (el.id === "search") {
    studio.search = el.value;
    drawCards();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.upload)
    run(() => uploadFile(e.target.dataset.upload, e.target.files[0]));
});
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => {
  e.preventDefault();
  const area = e.target.closest("[data-drop]");
  if (area) run(() => uploadFile(area.dataset.drop, e.dataTransfer.files[0]));
  else if (e.target.closest("#stage") && !modal.open)
    run(async () => {
      roomForm();
      await uploadFile("room", e.dataTransfer.files[0]);
    });
});
modal.addEventListener("cancel", (e) => {
  if (studio.busy) e.preventDefault();
});
function clearDialog() {
  modal.replaceChildren();
  studio.temp = {};
  RoomStudio.abandon();
}
modal.addEventListener("close", () => {
  if (!modal.open) clearDialog();
});
window.addEventListener("pagehide", () => {
  // A cached page can be frozen before the asynchronous close event runs.
  // Clear even an unsubmitted upload, including the file input and thumbnail.
  modal.close();
  clearDialog();
  TryOn.stop();
  if (
    studio.journey.home ||
    studio.journey.sampleReturn ||
    studio.draft.privateRoom ||
    studio.draft.layout ||
    studio.dirty
  ) {
    resetVisit();
    resetScreen();
  }
});
window.addEventListener("beforeunload", (e) => {
  if (studio.dirty || studio.busy) {
    e.preventDefault();
    e.returnValue = true;
  }
});
run(async () => {
  if (location.hash.startsWith("#join="))
    window.history.replaceState(null, "", "/");
  await sync();
  render();
});
