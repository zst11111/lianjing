import { api } from "../services/catalog.js";
import { localImage } from "../services/assets.js";
import { studio } from "../features/studio/session.js";
import { $, btn, esc, footer, modal, popup } from "./dom.js";

function deviceInfo() {
  popup(
    "已连接门店电脑",
    `<h3>${esc(location.host)}</h3><p>门店设备共享商品库，顾客方案仅限当前页面。</p>
 <p>连接为门店内网 HTTP，12 小时后需重新配对。使用完毕可以退出此设备。</p>`,
    btn("logout", "", "退出此设备", "outline") +
      btn("sync", "", "更新门店数据", "primary"),
  );
}
let checking;
function devices(state) {
  clearTimeout(checking);
  const { addresses, host, invite, count } = state;
  const body = host
    ? `<div class="pair">
 <h3>已配对 ${count} 台设备</h3>
 ${
   invite
     ? `<img src="${localImage(invite.qr)}" alt="手机或平板扫码连接"><strong>用门店设备的相机扫码</strong>
 <p>也可在浏览器输入下方地址，再填写配对码</p>
 <b>http://${esc(host)}/</b><div class="pin">${invite.pin.slice(0, 4)} ${invite.pin.slice(4)}</div>
 <small>配对码仅限一台设备，${new Date(invite.until).toLocaleTimeString("zh-CN", { hour12: false })} 前有效</small>`
     : `<p>当前配对码已使用或失效。连接下一台设备时请生成新码。</p><b>http://${esc(host)}/</b>`
 }
 </div><p>设备需连接同一门店网络。保持电脑运行，关闭本弹窗不会中断连接。仅向店员展示配对码。</p>`
    : `<h3>让手机或平板连接门店电脑</h3><p>设备需在同一网络下。配对后店员可以查看和修改全部门店商品。</p>
 ${addresses.length ? `<label class="field">门店网络<select id="network">${addresses.map((a) => '<option value="' + esc(a.address) + '">' + esc(a.name) + " · " + esc(a.address) + "</option>").join("")}</select></label>` : "<p>找不到可用的内网地址，请先连接门店 Wi-Fi，再重新打开此窗口。</p>"}
 <p>仅限可信的店员专用网络。局域网使用 HTTP，传输未加密。不要在公共或顾客共用的 Wi-Fi 上开启。</p>`;
  popup(
    "手机 / 平板",
    body,
    host
      ? btn("stopSharing", "", "停止连接", "outline") +
          btn("invite", "", invite ? "换一个码" : "生成新码", "primary")
      : addresses.length
        ? footer("invite", "开启连接并显示二维码")
        : btn("close", "", "关闭", "outline"),
    "pairDialog",
  );
  if (host && invite) {
    const watch = async () => {
      if (!modal.open || !$(".pairDialog") || !$(".pin")) return;
      try {
        const updated = await api("sharing");
        if (!modal.open || !$(".pairDialog") || !$(".pin")) return;
        if (
          !studio.busy &&
          (!updated.invite ||
            updated.invite.pin !== invite.pin ||
            updated.count !== count)
        ) {
          devices(updated);
          return;
        }
      } catch {
        /* Retry the pairing status on the next poll. */
      }
      checking = setTimeout(watch, 2500);
    };
    checking = setTimeout(watch, 2500);
  }
}

export { deviceInfo, devices };
