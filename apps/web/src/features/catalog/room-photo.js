// All measurements use the decoded orientation. Neither pixels nor results leave the dialog.
export function photoAdvice(width, height, rgba) {
  let dark = 0,
    clipped = 0,
    count = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) continue;
    const y = 0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2];
    if (y < 48) dark++;
    if (y >= 245) clipped++;
    count++;
  }
  const tips = [];
  if (Math.min(width, height) < 600)
    tips.push("短边不足 600 像素，建议换清晰原图");
  if (!count) tips.push("画面透明，请确认选中的是房间照片");
  else if (dark / count >= 0.65)
    tips.push("画面偏暗，建议白天补拍或增加室内光线");
  else if (clipped / count >= 0.45)
    tips.push("大面积过亮，建议避开强逆光，拍清窗框");
  return { size: width + " × " + height + " 像素", tips };
}

export function showPhotoAdvice(box, image) {
  box.replaceChildren();
  box.hidden = !image;
  if (!image) return;
  const { naturalWidth: w, naturalHeight: h } = image;
  const sample = document.createElement("canvas");
  const scale = Math.min(1, 96 / Math.max(w, h));
  sample.width = Math.max(1, Math.round(w * scale));
  sample.height = Math.max(1, Math.round(h * scale));
  const g = sample.getContext("2d");
  g.drawImage(image, 0, 0, sample.width, sample.height);
  const { size, tips } = photoAdvice(
    w,
    h,
    g.getImageData(0, 0, sample.width, sample.height).data,
  );
  const title = document.createElement("strong");
  title.textContent =
    size + (tips.length ? " · 可继续试挂" : " · 可以开始识别");
  box.classList.toggle("caution", !!tips.length);
  box.append(title);
  for (const tip of tips) {
    const line = document.createElement("div");
    line.textContent = tip;
    box.append(line);
  }
}
