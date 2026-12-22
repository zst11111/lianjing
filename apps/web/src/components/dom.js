const $ = (s) => document.querySelector(s);
const main = $("#app"),
  modal = $("#modal"),
  toast = $("#toast");
const paths = {
  desk: "M3 4H21V17H3ZM8 21H16M12 17V21M16 4V17",
  bookmark: "M6 3H18Q19 3 19 4V21L12 16 5 21V4Q5 3 6 3Z",
  sofa: "M5 11V7Q5 4 8 4H16Q19 4 19 7V11M7 14H17V12A2.5 2.5 0 0 1 22 12V17Q22 19 20 19H4Q2 19 2 17V12A2.5 2.5 0 0 1 7 12ZM5 19V21M19 19V21M12 4V14",
  chevron: "M6 9L12 15 18 9",
  list: "M8 4H5Q4 4 4 5V20Q4 21 5 21H19Q20 21 20 20V5Q20 4 19 4H16M8 3H16V6H8ZM8 11H16M8 15H14",
  curtain:
    "M2 3H22M4 3V21H9L7 14Q11 10 11 3M20 3V21H15L17 14Q13 10 13 3M4 14H7M20 14H17",
  phone: "M8 2H16Q18 2 18 4V20Q18 22 16 22H8Q6 22 6 20V4Q6 2 8 2ZM11 19H13",
  home: "M3 10 12 3 21 10V20H3Z M9 20V13H15V20",
  shelf: "M3 3H9V9H3ZM15 3H21V9H15ZM3 15H9V21H3ZM15 15H21V21H15Z",
  folder: "M2 6Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18Z",
  plus: "M12 4V20M4 12H20",
  x: "M5 5L19 19M5 19L19 5",
  check: "M4 12L9 17 20 6",
  next: "M9 5L16 12 9 19",
  pen: "M4 16L16 4Q17 3 18 4L20 6Q21 7 20 8L8 20 3 21ZM14 6L18 10",
  save: "M4 3H16L21 8V21H3V3ZM8 3V9H16V3M7 21V14H17V21",
  up: "M12 16V3M6 9L12 3 18 9M3 15V20H21V15",
  down: "M12 3V16M6 10L12 16 18 10M3 15V20H21V15",
  photo: "M3 4H21V20H3ZM3 17L9 11 13 15 16 12 21 17M16 8H16.2",
  full: "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15",
  compare: "M12 2V22M8 4H3V20H8M16 4H21V20H16M6 9L3 12 6 15M18 9L21 12 18 15",
  clock: "M3 11A9 9 0 1 1 5 18M3 5V11H8M12 7V12L16 14",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15L21 21",
  trash: "M3 6H21M9 6V3H15V6M5 6L6 21H18L19 6M10 10V17M14 10V17",
  share:
    "M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 11L15 6M8 13L15 18",
  open: "M2 4H22M3 4V20H7L6 15Q9 10 9 4M21 4V20H17L18 15Q15 10 15 4",
  half: "M2 4H22M3 4V20H9V4M21 4V20H15V4M6 4V20M18 4V20",
  closed: "M2 4H22M3 4V20H21V4M8 4V20M12 4V20M16 4V20",
  back: "M20 12H4M11 5L4 12 11 19",
};
const icon = (name, size = 18) =>
  name
    ? '<svg width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="' +
      paths[name] +
      '"/></svg>'
    : "";
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const btn = (act, i, label = "", cls = "", title = "", extra = "") =>
  `<button type="button" class="${cls}" data-do="${esc(act)}" ${title ? 'title="' + esc(title) + '" aria-label="' + esc(title) + '"' : ""} ${extra}>${icon(i)}${label}</button>`;

let timer;
const notify = (msg) => {
  toast.textContent = msg;
  toast.classList.add("visible");
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove("visible"), 3200);
};
function popup(title, body, foot = "", cls = "") {
  modal.scrollTop = 0;
  modal.className = cls;
  modal.innerHTML = `<div class="line dialogTitle"><h2>${esc(title)}</h2>${btn("close", "x", "", "round", "关闭")}</div><div class="inner">${body}</div><p id="error" role="alert"></p>${foot ? '<div class="foot">' + foot + "</div>" : ""}`;
  if (!modal.open) modal.showModal();
}
function footer(act, label) {
  return btn("close", "", "取消", "outline") + btn(act, "", label, "primary");
}
const field = (id, label, value = "", ph = "", type = "text", max = 50) =>
  `<label class="field">${label}<input id="${id}" type="${type}" autocomplete="off" maxlength="${max}" value="${esc(value)}" placeholder="${esc(ph)}"></label>`;
const val = (id) => $("#" + id).value.trim();
function requireIt(ok, msg) {
  if (!ok) throw Error(msg);
}

export {
  $,
  btn,
  esc,
  field,
  footer,
  icon,
  main,
  modal,
  notify,
  popup,
  requireIt,
  val,
};
