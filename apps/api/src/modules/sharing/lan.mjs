import http from "node:http";
import { networkInterfaces } from "node:os";
import { randomBytes, randomInt } from "node:crypto";
import QRCode from "../../../../../vendor/qr/index.js";
const privateIP = /^(?:192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/;
function candidates() {
  const entries = Object.entries(networkInterfaces()).flatMap(([name, items]) =>
    items
      .filter(
        (a) => a.family === "IPv4" && !a.internal && privateIP.test(a.address),
      )
      .map((a) => ({ name, address: a.address })),
  );
  const rank = (v) =>
    /wlan|wi-fi|无线/i.test(v.name)
      ? 0
      : /virtual|vpn|vethernet|虚拟/i.test(v.name)
        ? 2
        : 1;
  return entries.sort((a, b) => rank(a) - rank(b));
}
function qrData(value) {
  const qr = new QRCode(0, 0);
  qr.addData(value);
  qr.make();
  let path = "";
  const n = qr.getModuleCount();
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (qr.isDark(y, x)) path += "M" + x + " " + y + "h1v1h-1z";
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ' +
    (n + 8) +
    " " +
    (n + 8) +
    '" shape-rendering="crispEdges"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path d="' +
    path +
    '"/></svg>';
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}
export function createSharing(port, handler, interfaces = candidates) {
  let server,
    host = "",
    invite = null,
    starting = false;
  const sessions = new Map();
  function clean() {
    if (invite?.until <= Date.now()) invite = null;
    for (const [id, expires] of sessions)
      if (expires <= Date.now()) sessions.delete(id);
  }
  function status() {
    clean();
    return { addresses: interfaces(), host, count: sessions.size, invite };
  }
  function stop() {
    const prev = server;
    server = null;
    host = "";
    invite = null;
    sessions.clear();
    if (prev) {
      prev.close();
      prev.closeAllConnections();
    }
  }
  async function action({ command, address }) {
    if (starting) throw Error("连接正在开启，请稍候");
    if (command === "stop") {
      stop();
      return status();
    }
    if (command === "invite") {
      if (!server) {
        if (!interfaces().some((a) => a.address === address))
          throw Error("网络地址已变化，请重新选择门店网络");
        starting = true;
        try {
          const next = http.createServer((req, res) => handler(req, res, true));
          await new Promise((resolve, reject) => {
            next.once("error", () =>
              reject(Error("无法开启连接，请确认网络地址可用或重新启动应用")),
            );
            next.listen(port, address, resolve);
          });
          server = next;
          host = address + ":" + port;
        } finally {
          starting = false;
        }
      }
      const pin = String(randomInt(10000000, 100000000));
      invite = {
        pin,
        qr: qrData("http://" + host + "/#join=" + pin),
        until: Date.now() + 300000,
        tries: 5,
      };
    }
    return status();
  }
  const token = (req) =>
    (req.headers.cookie || "").match(
      /(?:^|;\s*)ljSession=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
  function authorize(req) {
    clean();
    return sessions.has(token(req));
  }
  function join(pin, res) {
    clean();
    if (!invite) throw Error("配对码已失效，请在电脑上重新生成");
    if (invite.pin !== pin) {
      if (--invite.tries <= 0) invite = null;
      throw Error(
        invite
          ? "配对码不正确，请核对电脑显示的数字"
          : "配对码已失效，请重新生成",
      );
    }
    invite = null;
    const id = randomBytes(32).toString("hex");
    sessions.set(id, Date.now() + 12 * 3600000);
    res.setHeader(
      "Set-Cookie",
      "ljSession=" + id + "; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200",
    );
  }
  function logout(req, res) {
    sessions.delete(token(req));
    res.setHeader(
      "Set-Cookie",
      "ljSession=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0",
    );
  }
  return {
    status,
    action,
    authorize,
    join,
    logout,
    get host() {
      return host;
    },
  };
}
