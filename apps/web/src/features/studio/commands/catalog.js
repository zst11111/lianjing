import {
  availableOpen,
  imageKeys,
  poses,
  readFrames,
} from "@lianjing/shared/catalog";
import { fitHere } from "./rooms.js";
import { calibratePair } from "../../tryon/calibrate.js";
import { photoBounds } from "../../tryon/cutout.js";
import { uid } from "../../../utils/id.js";
import { saveProduct, sync } from "../../../services/catalog.js";
import {
  productForm,
  quick,
  refreshUpload,
  setFrame,
} from "../../catalog/forms.js";
import { detail, drawCards, picker } from "../../catalog/views.js";
import { choose } from "../actions.js";
import { canFitHere, catalog, studio, isRoomPhoto } from "../session.js";
import { render } from "../workspace.js";
import { modal, notify, requireIt, val } from "../../../components/dom.js";

async function chooseProduct(p) {
  if (
    studio.page === "library" &&
    studio.journey.step > 0 &&
    !studio.journey.sampleReturn
  )
    studio.journey.step = 1;
  choose(p);
  if (!p.sample && studio.draft.product === p && canFitHere()) await fitHere();
}

function productImages() {
  const {
    opened = "",
    half = "",
    closed = "",
    framing = "",
    detail = "",
    extra = "",
  } = studio.temp;
  const main = half || opened || closed;
  requireIt(main, "请至少上传一种开合的整幅窗帘照片");
  return { opened, half, closed, main, framing, detail, extra };
}
async function editPhoto({ id }) {
  const form = studio.temp;
  const image = modal.querySelector('[data-drop="' + id + '"] img');
  if (!image) return;
  await image.decode();
  if (studio.temp !== form || !modal.open) return;
  const original = photoBounds(image, id);
  form.name = val("pname");
  form.code = val("code");
  studio.temp = {
    key: id,
    form,
    quick: !!modal.querySelector('[data-do="useQuick"]'),
    scroll: modal.scrollTop,
  };
  calibratePair(
    studio.temp,
    {
      ...poses.find((p) => p.key === id),
      src: form[id],
      bounds: readFrames(form)[id],
    },
    original,
    true,
  );
  modal.addEventListener("cancel", cancelPhoto);
  modal.addEventListener("close", stopEditing, { once: true });
}

function cancelPhoto(e) {
  e.preventDefault();
  backPhoto();
}

function stopEditing() {
  modal.removeEventListener("cancel", cancelPhoto);
  modal.removeEventListener("close", stopEditing);
}
function backPhoto() {
  stopEditing();
  const { form, quick: temporary, scroll } = studio.temp;
  if (temporary) quick(form);
  else productForm(form);
  modal.scrollTop = scroll;
}

function applyPhoto() {
  const { form, key, frame } = studio.temp;
  setFrame(form, key, frame);
  backPhoto();
}

function handleQuick() {
  quick();
}

function handleUseQuick() {
  const key = uid();
  return chooseProduct({
    ...productImages(),
    id: key,
    name: val("pname") || "现场面料",
    code: val("code") || "T-" + key.slice(-5),
  });
}

async function handleDeleteProduct({ id }) {
  requireIt(
    ![
      studio.draft.product,
      studio.draft.source,
      studio.draft.reference?.product,
      studio.draft.reference?.source,
      ...studio.draft.versions.flatMap((x) => [x.product, x.source]),
    ].some((x) => x?.id === id),
    "本次接待正在使用这款窗帘，请结束后再删除",
  );
  if (confirm("确定从门店库删除此款？")) {
    await saveProduct(id, null);
    render();
    // The picker is outside the main workspace, and retains its current filter.
    if (modal.open && modal.querySelector("#cards")) drawCards();
  }
}

async function handlePick() {
  await sync();
  picker();
}

function handleAdd() {
  productForm();
}

function handleProduct({ product }) {
  detail(product);
}

function handleDetail() {
  detail(studio.draft.product);
}

async function handleUseTemp() {
  await chooseProduct(studio.temp);
  window.scrollTo(0, 0);
}

async function handleSelect({ product }) {
  await chooseProduct(product);
  window.scrollTo(0, 0);
}

function handleFilter({ id }) {
  studio.filter = id;
  document
    .querySelectorAll('[data-do^="filter:"]')
    .forEach((b) => b.classList.toggle("on", b.dataset.do === "filter:" + id));
  drawCards();
}

function handleEdit({ id, product }) {
  requireIt(
    ![studio.draft.reference?.product, studio.draft.reference?.source].some(
      (x) => x?.id === id,
    ) &&
      !studio.draft.versions.some((v) =>
        [v.product.id, v.source.id].includes(id),
      ),
    "本次试装正在使用该款，请结束接待后编辑",
  );
  productForm(product);
}

function handleUnset({ id }) {
  setFrame(studio.temp, id, null);
  studio.temp[id] = "";
  refreshUpload(id);
}

async function handleStoreProduct() {
  requireIt(val("pname") && val("code"), "请填写名称和产品编号");
  requireIt(
    !catalog().some(
      (x) =>
        x.id !== studio.temp.id &&
        x.code.toLowerCase() === val("code").toLowerCase(),
    ),
    "该货号已存在",
  );
  const item = {
    id: studio.temp.id || uid(),
    name: val("pname"),
    code: val("code"),
    ...productImages(),
  };
  requireIt(
    !imageKeys.some((key) => isRoomPhoto(item[key])),
    "房间照片不能加入商品库",
  );
  await saveProduct(item.id, item);
  modal.close();
  studio.search = "";
  studio.filter = "全部";
  if (studio.page === "studio") await chooseProduct(studio.db.products[0]);
  else {
    if (studio.draft.product.id === item.id) {
      delete studio.draft.style.adjustments;
      studio.draft.product = studio.db.products[0];
      studio.draft.style.open = availableOpen(
        studio.draft.product,
        studio.draft.style.open,
      );
    }
    if (studio.draft.source.id === item.id)
      studio.draft.source = studio.db.products[0];
    render();
  }
  notify("已加入门店窗帘库");
}
export const catalogCommands = {
  editPhoto,
  backPhoto,
  applyPhoto,
  quick: handleQuick,
  useQuick: handleUseQuick,
  deleteProduct: handleDeleteProduct,
  pick: handlePick,
  mobileAdd: handleAdd,
  add: handleAdd,
  product: handleProduct,
  detail: handleDetail,
  useTemp: handleUseTemp,
  select: handleSelect,
  filter: handleFilter,
  edit: handleEdit,
  unset: handleUnset,
  storeProduct: handleStoreProduct,
};
