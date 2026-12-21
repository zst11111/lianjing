import { offline } from "./assets.js";
import { studio } from "../features/studio/session.js";
import { mergeProduct } from "../features/catalog/merge.js";

// The offline file uses a transient catalog and never sends a request.
const demoDB = { products: [], plans: [], revision: 0, remote: false };
function offlineApi(route, body) {
  if (route !== "state") throw Error("请在门店版中使用此功能");
  if (body) Object.assign(demoDB, body);
  return structuredClone(demoDB);
}
async function api(route, body) {
  if (offline) return offlineApi(route, body);
  const res = await fetch(
    "/api/" + route,
    body
      ? {
          method: "POST",
          headers: { "content-type": "application/json", "x-studio": "1" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await res.json();
  if (res.status === 401) {
    if (!studio.dirty) location.replace("/");
    throw Error("设备配对已到期，请在同一浏览器的新标签中重新配对后重试");
  }
  if (!res.ok) throw Error(data.error || "操作失败，请重试");
  return data;
}
async function saveProduct(id, item) {
  const latest = await api("state");
  const products = mergeProduct(studio.db.products, latest.products, id, item);
  const saved = await api("state", {
    revision: latest.revision,
    products,
    plans: [],
  });
  studio.db = { ...saved, remote: latest.remote };
}
async function sync() {
  studio.db = await api("state");
}

export { api, saveProduct, sync };
