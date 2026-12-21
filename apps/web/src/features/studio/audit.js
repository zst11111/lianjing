import { number, studio } from "./session.js";
import { render } from "./workspace.js";
import { modal, notify, requireIt, val } from "../../components/dom.js";

function audit(i, state) {
  const v = studio.draft.versions[i];
  requireIt(!v.sample, "样片仅供选款参考");
  const reason = state === "可展示" ? "" : val("reason");
  requireIt(state === "可展示" || reason, "请填写具体原因");
  Object.assign(v, { status: state, reason });
  Object.assign(v.log, { status: state, reason });
  modal.close();
  render();
  notify("方案 " + number(v) + " · " + state);
}

export { audit };
