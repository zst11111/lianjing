import { photoBounds } from "../tryon/cutout.js";
import {
  poses,
  hasPoses,
  readFrames,
  photoLimitBytes,
  photoLimitMB,
} from "@lianjing/shared/catalog";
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
  const calibrate =
    src && poses.some((p) => p.key === key)
      ? btn(
          "editPhoto:" + key,
          "",
          readFrames(studio.temp)[key] ? "调整边界" : "校准整幅",
          "text editPhoto",
        )
      : "";
  return `<div class="uploadBox"><label class="upload" data-drop="${key}"><input type="file" accept="image/jpeg,image/png,image/webp" data-upload="${key}">${src ? '<img src="' + localImage(src) + '" alt="">' : icon("up", 23)}<span>${label}</span></label>${src ? btn("unset:" + key, "x", "", "remove", "移除图片") : ""}${calibrate}</div>`;
}
function productPhotos(p) {
  return (
    "<p>同一款至少传一种开合。请在同一机位正面拍全帘顶、左右两片和下摆，避开挂杆、帘头和家具。</p>" +
    '<div class="uploads poseUploads">' +
    poses
      .map(({ key, label }) => upload(key, label + " · 整幅", p[key]))
      .join("") +
    "</div><p>普通照片请逐张校准外缘和中间窗景。透明底整幅 PNG 或 WebP 可直接试挂。</p>" +
    "<details " +
    (p.detail || p.extra ? "open" : "") +
    '><summary>参考照片（选填，仅供查看）</summary><div class="uploads">' +
    upload("detail", "布料特写", p.detail) +
    upload("extra", "补充样图", p.extra) +
    "</div></details>"
  );
}
function productForm(p = {}) {
  studio.temp = { ...p };
  const legacy = p.main && !hasPoses(p);
  if (legacy) studio.temp.half = p.main;
  popup(
    p.id ? "编辑窗帘" : "添加窗帘",
    field("pname", "款式名称", p.name, "例如 燕麦色雪尼尔", "text", 24) +
      field("code", "产品编号", p.code, "输入门店货号", "text", 30) +
      (legacy ? "<p>旧款整幅照暂列半拉，请核对开合后保存。</p>" : "") +
      productPhotos(studio.temp) +
      `<p>只保存门店商品，勿选顾客照片。每张不超过 ${photoLimitMB} MB。</p>`,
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
  const pose = poses.find((p) => p.key === key);
  const box = $('[data-drop="' + key + '"]').parentElement;
  box.outerHTML = upload(
    key,
    pose
      ? pose.label + " · 整幅"
      : {
          detail: "布料特写",
          extra: "补充样图",
          room: "更换照片",
        }[key],
    studio.temp[key],
  );
}
function quick(p = {}) {
  studio.temp = { ...p };
  popup(
    "现场选布 · 仅本次使用",
    field("pname", "款名", p.name, "可留空", "text", 24) +
      field("code", "货号 / 色号", p.code, "选填", "text", 30) +
      productPhotos(p) +
      `<p>仅本次试装使用，不写入门店库。每张不超过 ${photoLimitMB} MB。</p>`,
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
  if (poses.some((p) => p.key === key)) {
    photoBounds(image, key);
    if (form[key] !== result) setFrame(form, key, null);
  }
  form[key] = result;
  refreshUpload(key, image);
}

export function setFrame(form, key, rect) {
  const frames = readFrames(form);
  if (rect) frames[key] = rect;
  else delete frames[key];
  form.framing = Object.keys(frames).length ? JSON.stringify(frames) : "";
}

export { productForm, quick, refreshUpload, roomForm, uploadFile };
