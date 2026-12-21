const offline = location.protocol === "file:";
const objectURLs = new Map();
let inlineFiles;
function localImage(src) {
  if (!offline || !src?.startsWith("/")) return src;
  if (!objectURLs.has(src)) {
    const manifest = document.querySelector("#inline-assets");
    if (!manifest) throw Error("请使用打包后的离线页面");
    if (!inlineFiles) {
      inlineFiles = JSON.parse(manifest.textContent);
      manifest.textContent = "";
    }
    const data = inlineFiles[src];
    if (!data) throw Error("离线素材不存在 " + src);
    const [header, body] = data.split(",");
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
    objectURLs.set(
      src,
      URL.createObjectURL(new Blob([bytes], { type: header.slice(5, -7) })),
    );
    delete inlineFiles[src];
  }
  return objectURLs.get(src);
}
let workerURL;
function workerSource() {
  if (!offline) return "/segment-worker.js";
  return (workerURL ??= URL.createObjectURL(
    new Blob([document.querySelector("#roomWorker").textContent], {
      type: "text/javascript",
    }),
  ));
}

export { localImage, offline, workerSource };
