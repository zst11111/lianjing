import { sageLinen } from "../domain/layered-samples.js";
import { defaultRoom, newJourney } from "./journey.js";
import { productKeys } from "@lianjing/shared/catalog";
import {
  previews,
  realProducts,
  realRoom,
  sampleRoom,
  sampleSets,
  sampleStyle,
  samples,
} from "../domain/samples.js";

// Reception data lives only in this page. Only the catalog may be persisted.
const studio = {
  draft: defaultRoom(),
  journey: newJourney(),
  db: null,
  view: 1,
  page: "studio",
  dirty: false,
  busy: false,
  temp: {},
  search: "",
  filter: "全部",
};
const current = () => studio.draft.versions[studio.draft.index];
const catalog = () => [
  ...studio.db.products,
  ...(studio.draft.layout || studio.draft.privateRoom ? [sageLinen] : []),
  ...(studio.draft.room === sampleRoom
    ? [...samples, ...realProducts]
    : [...realProducts, ...samples]),
];
const same = (a, b) => a && b && productKeys.every((key) => a[key] === b[key]);
const number = (v) => String(v.num).padStart(2, "0");
const match = (a, b) =>
  !!b &&
  same(a.product, b.product) &&
  same(a.source, b.source) &&
  a.note === b.note &&
  a.target === b.target &&
  JSON.stringify(a.style) === JSON.stringify(b.style);
const aligned = () => match(studio.draft, current()) || canUseSample();
const approved = () =>
  studio.draft.versions.filter((v) => v.status === "可展示" && !v.sample);
const demoOnly = () =>
  studio.draft.versions.length > 0 &&
  studio.draft.versions.every((v) => v.sample);
const canFitHere = () =>
  studio.draft.room === realRoom && !studio.draft.intent && demoOnly();
function getSet() {
  if (studio.draft.layout) return null;
  if (
    studio.draft.room !== realRoom ||
    !studio.draft.product.sample ||
    studio.draft.note.trim() ||
    studio.draft.target !== "主要窗户"
  )
    return null;
  if (
    !same(studio.draft.product, studio.draft.source) &&
    !(studio.draft.sampleSwap && sampleSets[studio.draft.source.id])
  )
    return null;
  return sampleSets[studio.draft.product.id] || null;
}
function styleKey() {
  const s = studio.draft.style;
  if (s.side > 1 || s.layers === 1 || s.sheer === 2) return;
  const open = s.open || 2;
  return Object.keys(previews).find((k) => {
    const a = previews[k];
    return a.open === open && a.sheer === (s.sheer || 1);
  });
}
function bindPicture(key) {
  const found = studio.draft.versions.findIndex(
    (v) => match(studio.draft, v) && !v.sample && v.status !== "退回",
  );
  if (found >= 0) {
    studio.draft.index = found;
    studio.view = 1;
    return;
  }
  const name = getSet()?.[key];
  if (!name) {
    const existing = studio.draft.versions.findIndex(
      (v) => match(studio.draft, v) && v.sample,
    );
    if (existing >= 0) {
      studio.draft.index = existing;
      studio.view = 1;
    } else studio.view = 0;
    return;
  }
  const src = "/samples/" + name + ".jpg";
  // Equivalent labels (e.g. “照原样” and “对开”) can use the same photo.
  let i = studio.draft.versions.findIndex(
    (v) => v.sample && v.src === src && same(v.source, studio.draft.source),
  );
  if (i < 0) {
    i = studio.draft.versions.length;
    studio.draft.versions.push({
      num: studio.draft.next++,
      product: studio.draft.product,
      source: studio.draft.source,
      target: studio.draft.target,
      note: "",
      src,
      sample: true,
      status: "预制示例",
      style: sampleStyle(key),
      preview: key,
      sampleSwap: !!studio.draft.sampleSwap,
    });
  }
  studio.draft.index = i;
  studio.view = 1;
}
function canUseSample() {
  const v = current();
  return !!(
    v?.sample &&
    v.preview &&
    v.preview === styleKey() &&
    same(v.product, studio.draft.product) &&
    same(v.source, studio.draft.source) &&
    getSet()?.[v.preview]
  );
}
export function resetVisit() {
  studio.journey = newJourney();
  studio.draft = defaultRoom();
}
export function isRoomPhoto(src) {
  return (
    !!src &&
    [studio.draft, studio.journey.home].some(
      (d) => d?.privateRoom && d.room === src,
    )
  );
}
function leave() {
  return (
    !studio.dirty ||
    confirm(
      "继续会清空本次接待的照片和选款信息。已另存的图片不受影响。确定继续？",
    )
  );
}

export {
  aligned,
  approved,
  bindPicture,
  canFitHere,
  catalog,
  current,
  demoOnly,
  getSet,
  leave,
  number,
  same,
  studio,
  styleKey,
};
