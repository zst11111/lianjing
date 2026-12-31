import { setSecurityHeaders } from "./middleware/security-headers.mjs";
import { check } from "./utils/check.mjs";
import { existsSync, readFileSync } from "node:fs";
import { join, extname } from "node:path";
import { photo, sample } from "./modules/catalog/media.mjs";
import { createSharing } from "./modules/sharing/lan.mjs";
const joinFiles = [
  "/styles/style.css",
  "/styles/mobile.css",
  "/mark.svg",
  "/join.js",
  "/join.html",
];
const publicFiles = [
  ...joinFiles,
  "/",
  "/app.js",
  "/segment-worker.js",
  "/styles/rooms.css",
  "/styles/studio.css",
  "/styles/journey.css",
];
const jpgType = "image/jpeg";
const types = {
  ".png": "image/png",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
};
types[".jpg"] = jpgType;

export function createHandler({ port, root, catalog }) {
  const host = "127.0.0.1:" + port;
  const sharing = createSharing(port, handleRequest);
  async function handleRequest(req, res, remote = false) {
    setSecurityHeaders(res);
    const json = (data, code = 200) => {
      res.writeHead(code, {
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(JSON.stringify(data));
    };
    try {
      const expected = remote ? sharing.host : host;
      check(
        expected &&
          req.headers.host === expected &&
          (!req.headers.origin || req.headers.origin === "http://" + expected),
        "请使用电脑显示的地址打开应用",
      );
      let path = new URL(req.url, "http://" + expected).pathname;
      const joining = remote && path === "/api/join";
      const isGuest = remote && !sharing.authorize(req);
      if (remote && path === "/api/sharing")
        return json({ error: "请在门店电脑上操作" }, 403);
      if (isGuest && !joining) {
        if (req.method === "GET" && path === "/") path = "/join.html";
        if (!joinFiles.includes(path))
          return json({ error: "请在电脑端重新获取配对码" }, 401);
      }
      if (req.method === "GET") {
        if (path === "/api/state")
          return json({ ...(await catalog.read()), remote });
        if (path === "/api/sharing") return json(sharing.status());
        if (photo.test(path)) {
          const bin = await catalog.readPhoto(path);
          if (!bin) return json({ error: "文件不存在" }, 404);
          res.setHeader("Content-Type", types[extname(path)]);
          return res.end(bin);
        }
        if (path === "/api/status") return json({ app: "lianjing" });
        if (
          publicFiles.includes(path) ||
          /^\/rooms\/(?:(?:cream|modern|orient|french|loft|nordic|outside)\.jpg|(?:seat|items)\.png)$/.test(
            path,
          ) ||
          sample.test(path)
        ) {
          const file = join(
            root,
            path.startsWith("/styles/") ? "src" : "public",
            path === "/" ? "index.html" : path,
          );
          if (!existsSync(file)) return json({ error: "文件不存在" }, 404);
          if (sample.test(path))
            res.setHeader("Cache-Control", "private, max-age=3600");
          if (path === "/segment-worker.js")
            res.setHeader(
              "Content-Security-Policy",
              "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src data:",
            );
          res.setHeader("Content-Type", types[extname(file)]);
          res.end(readFileSync(file));
          return;
        }
        return json({ error: "未找到" }, 404);
      }
      // This build accepts local catalog and device operations only.
      if (
        !joining &&
        !(remote && path === "/api/logout") &&
        path !== "/api/state" &&
        path !== "/api/sharing"
      )
        return json({ error: "未找到" }, 404);
      check(
        req.method === "POST" &&
          req.headers["content-type"] === "application/json" &&
          req.headers["x-studio"] === "1",
        "请求格式错误",
      );
      const chunks = [];
      let size = 0;
      for await (const c of req) {
        size += c.length;
        check(
          size < (joining ? 1024 : 150 * 1024 * 1024),
          "请求过大，请减少照片后重试",
        );
        chunks.push(c);
      }
      const data = JSON.parse(Buffer.concat(chunks).toString());
      if (joining) {
        sharing.join(data.pin, res);
        return json({ ok: true });
      }
      if (remote && !sharing.authorize(req))
        return json({ error: "设备连接已失效" }, 401);
      if (remote && path === "/api/logout") {
        sharing.logout(req, res);
        return json({ ok: true });
      }
      if (path === "/api/sharing") return json(await sharing.action(data));
      if (path === "/api/state") return json(await catalog.commit(data));
      json({ error: "未找到" }, 404);
    } catch (e) {
      json(
        {
          error: e.code
            ? "商品库或文件读取失败，请检查数据库连接和存储空间"
            : e instanceof SyntaxError
              ? "返回数据格式错误"
              : e.message,
        },
        400,
      );
    }
  }
  return handleRequest;
}
