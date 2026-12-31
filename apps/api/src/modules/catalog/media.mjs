import { check } from "../../utils/check.mjs";
import { photoLimitBytes, photoLimitMB } from "@lianjing/shared/catalog";

export const photo = /^\/photos\/[a-f0-9]{64}\.(png|jpeg|webp)$/;
export const sample =
  /^\/samples\/(?:(?:room|(?:pair|sage)-(?:open|half|closed)|voile-closed|[0-5]|after|look[1-6])\.png|(?:showroom|(?:sand|stone|navy)(?:-(?:half|open|closed|sheer))?|cream|slate|mist|pearl|d[0-4])\.jpg)$/;
export function parseData(src) {
  const match = /^data:image\/(png|jpeg|webp);base64,/.exec(src);
  check(match, "无效的照片");
  const sizeError = `每张照片不能超过 ${photoLimitMB} MB`;
  check(
    src.length - match[0].length <= Math.ceil(photoLimitBytes / 3) * 4,
    sizeError,
  );
  const bin = Buffer.from(src.slice(match[0].length), "base64");
  check(bin.length <= photoLimitBytes, sizeError);
  const sig = bin.subarray(0, 12).toString("hex");
  check(
    (match[1] === "jpeg" && sig.startsWith("ffd8ff")) ||
      (match[1] === "png" && sig.startsWith("89504e470d0a1a0a")) ||
      (match[1] === "webp" &&
        sig.startsWith("52494646") &&
        sig.endsWith("57454250")),
    "请使用有效的 JPG、PNG 或 WebP 照片",
  );
  return { bin, ext: match[1] };
}
