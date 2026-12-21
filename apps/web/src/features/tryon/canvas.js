import { localImage } from "../../services/assets.js";

const canvas = (w, h) =>
  Object.assign(document.createElement("canvas"), { width: w, height: h });
const picture = async (src) => {
  const im = new Image();
  im.src = localImage(src);
  await im.decode();
  return im;
};

export { canvas, picture };
