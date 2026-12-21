import { api, sync } from "../../../services/catalog.js";
import { initial } from "../../domain/samples.js";
import { resetScreen } from "../actions.js";
import { leave, studio } from "../session.js";
import { render } from "../workspace.js";
import { deviceInfo, devices } from "../../../components/devices.js";
import {
  $,
  field,
  footer,
  modal,
  notify,
  popup,
  requireIt,
  val,
} from "../../../components/dom.js";

function handleEnd() {
  if (leave()) {
    studio.draft = initial();
    resetScreen();
    notify("接待已结束，已返回示例空间");
  }
}

function handleBackToStudio() {
  modal.close();
  studio.page = "studio";
  render();
  window.scrollTo(0, 0);
}

async function handleLibrary({ op }) {
  await sync();
  studio.page = op;
  studio.search = "";
  studio.filter = "全部";
  render();
  window.scrollTo(0, 0);
}

async function handleDevices() {
  if (studio.db.remote) deviceInfo();
  else devices(await api("sharing"));
}

async function handleInvite() {
  devices(
    await api("sharing", { command: "invite", address: $("#network")?.value }),
  );
}

async function handleStopSharing() {
  if (confirm("停止所有手机和平板连接？未保存的内容可能丢失。"))
    devices(await api("sharing", { command: "stop" }));
}

async function handleLogout() {
  if (leave()) {
    await api("logout", {});
    studio.dirty = false;
    studio.busy = false;
    location.replace("/");
  }
}

async function handleSync() {
  await sync();
  modal.close();
  render();
  notify("已更新门店数据");
}

function handleClose() {
  modal.close();
}

function handleRename() {
  popup(
    "修改方案名称",
    field("title", "方案名称", studio.draft.title, "", "text", 40),
    footer("setTitle", "确定"),
  );
}

function handleSetTitle() {
  requireIt(val("title"), "请输入方案名称");
  studio.draft.title = val("title");
  modal.close();
  studio.dirty = true;
  render();
}
export const navigationCommands = {
  end: handleEnd,
  backToStudio: handleBackToStudio,
  studio: handleLibrary,
  library: handleLibrary,
  devices: handleDevices,
  invite: handleInvite,
  stopSharing: handleStopSharing,
  logout: handleLogout,
  sync: handleSync,
  close: handleClose,
  rename: handleRename,
  setTitle: handleSetTitle,
};
