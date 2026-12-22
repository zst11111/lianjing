import { uid } from "../../../utils/id.js";
import { saveProduct, sync } from "../../../services/catalog.js";
import { productForm, quick, refreshUpload } from "../../catalog/forms.js";
import { detail, drawCards, picker } from "../../catalog/views.js";
import { choose } from "../actions.js";
import { catalog, studio } from "../session.js";
import { render } from "../workspace.js";
import { modal, notify, requireIt, val } from "../../../components/dom.js";

function handleQuick() {
  quick();
}

function handleUseQuick() {
  requireIt(studio.temp.main, "请先选择整幅照");
  const key = uid();
  choose({
    ...studio.temp,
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

function handleUseTemp() {
  choose(studio.temp);
  window.scrollTo(0, 0);
}

function handleSelect({ product }) {
  choose(product);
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
  studio.temp[id] = "";
  refreshUpload(id);
}

async function handleStoreProduct() {
  requireIt(
    val("pname") && val("code") && studio.temp.main,
    "请填写名称、产品编号并上传整幅窗帘照片",
  );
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
    main: studio.temp.main,
    detail: studio.temp.detail || "",
    extra: studio.temp.extra || "",
  };
  requireIt(
    !studio.draft.privateRoom ||
      ![item.main, item.detail, item.extra].includes(studio.draft.room),
    "房间照片不能加入商品库",
  );
  await saveProduct(item.id, item);
  modal.close();
  studio.search = "";
  studio.filter = "全部";
  if (studio.page === "studio") choose(studio.db.products[0]);
  else {
    if (studio.draft.product.id === item.id) {
      if (studio.draft.product.main !== item.main)
        delete studio.draft.style.panelBox;
      if (studio.draft.product.extra !== item.extra)
        delete studio.draft.style.cutout;
      studio.draft.product = studio.db.products[0];
    }
    if (studio.draft.source.id === item.id)
      studio.draft.source = studio.db.products[0];
    render();
  }
  notify("已加入门店窗帘库");
}
export const catalogCommands = {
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
