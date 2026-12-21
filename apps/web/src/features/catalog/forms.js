import { photoLimitBytes, photoLimitMB } from "@lianjing/shared/catalog";
import { localImage } from "../../services/assets.js";
import { studio } from "../studio/session.js";
import { showPhotoAdvice } from "./room-photo.js";
import {
  $,
  btn,
  field,
  footer,
  icon,
  modal,
  popup,
  requireIt,
} from "../../components/dom.js";

function upload(key, label, src) {
  return `<div class="uploadBox"><label class="upload" data-drop="${key}"><input type="file" accept="image/jpeg,image/png,image/webp" data-upload="${key}">${src ? '<img src="' + localImage(src) + '" alt="">' : icon("up", 23)}<span>${label}</span></label>${src ? btn("unset:" + key, "x", "", "remove", "移除图片") : ""}</div>`;
}
function productForm(p = {}) {
  studio.temp = { ...p };
  popup(
    p.id ? "编辑窗帘" : "添加窗帘",
    field("pname", "款式名称", p.name, "例如 燕麦色雪尼尔", "text", 24) +
      field("code", "产品编号", p.code, "输入门店货号", "text", 30) +
      '<div class="uploads">' +
      upload("main", "整幅实拍 *", p.main) +
      upload("detail", "布料特写", p.detail) +
      upload("extra", "补充样图", p.extra) +
      `</div><p>只保存门店商品，勿选顾客照片。首张请选整幅帘，另建议补一张铺满画面的面料特写，每张不超过 ${photoLimitMB} MB。</p>`,
    footer("storeProduct", "保存窗帘"),
  );
}
async function photoFile(file) {
  requireIt(
    file && ["image/jpeg", "image/png", "image/webp"].includes(file.type),
    "请选择 JPG、PNG 或 WebP 照片",
  );
  requireIt(
    file.size <= photoLimitBytes,
    `每张照片不能超过 ${photoLimitMB} MB`,
  );
  const src = await new Promise((ok, no) => {
    const reader = new FileReader();
    reader.onload = () => ok(reader.result);
    reader.onerror = () => no(Error("照片读取失败"));
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    throw Error("无法读取这张照片，请重新选择");
  }
  return image;
}
function roomForm(fresh = false) {
  studio.temp = { fresh, room: null };
  popup(
    fresh ? "新建方案" : "更换房间照片",
    (fresh ? field("title", "方案名称", "", "例如 主卧", "text", 40) : "") +
      '<div class="roomUpload">' +
      upload("room", "选择或拖入房间照片", null) +
      '</div><div id="photoAdvice" role="status" hidden>' +
      `</div><p>支持 JPG、PNG、WebP，每张不超过 ${photoLimitMB} MB。请正对窗户，尽量拉开旧帘，拍全窗框和地面。试挂会保留照片里的旧帘。照片和分层结果仅在本机当前页面使用，不进入门店素材库。结束接待后清除。` +
      (fresh ? "" : "更换会清空本次试装。") +
      "</p>",
    footer("applyRoom", "本机识别并试挂"),
  );
}
function refreshUpload(key, image) {
  if (key === "room") showPhotoAdvice($("#photoAdvice"), image);
  const box = $('[data-drop="' + key + '"]').parentElement;
  box.outerHTML = upload(
    key,
    {
      main: "整幅实拍 *",
      detail: "布料特写",
      extra: "补充样图",
      room: "更换照片",
    }[key],
    studio.temp[key],
  );
}
function quick() {
  const p = !studio.draft.product.sample ? studio.draft.product : {};
  studio.temp = { ...p };
  popup(
    "现场选布 · 仅本次使用",
    field("pname", "款名", p.name, "可留空", "text", 24) +
      field("code", "货号 / 色号", p.code, "选填", "text", 30) +
      '<div class="uploads">' +
      upload("main", "整幅实拍 *", p.main) +
      upload("detail", "布料特写", p.detail) +
      upload("extra", "补充样图", p.extra) +
      `</div><p>本机试挂优先取布料特写。建议补一张只有面料的近照，避免带入背景。换一套布请更新或移除全部旧款参考。每张不超过 ${photoLimitMB} MB。</p>`,
    footer("useQuick", "用于试装"),
  );
}
async function uploadFile(key, file) {
  if (!file) return;
  const form = studio.temp;
  let image;
  try {
    image = await photoFile(file);
  } catch (error) {
    if (!modal.open || studio.temp !== form) return;
    if (key === "room") {
      form.room = null;
      refreshUpload(key);
    }
    throw error;
  }
  if (!modal.open || studio.temp !== form) return;
  const result = image.src;
  if (
    key !== "room" &&
    studio.draft.privateRoom &&
    result === studio.draft.room
  )
    throw Error("当前房间照片仅供本次试装，请选择窗帘商品图。");
  if (key === "main" && studio.temp.main && studio.temp.main !== result) {
    studio.temp.detail = studio.temp.extra = "";
    refreshUpload("detail");
    refreshUpload("extra");
    if ($('[data-do="useQuick"]')) {
      $("#pname").value = "";
      $("#code").value = "";
    }
  }
  studio.temp[key] = result;
  refreshUpload(key, image);
}

export { productForm, quick, refreshUpload, roomForm, uploadFile };
