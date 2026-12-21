import { check } from "../../utils/check.mjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { imageKeys } from "@lianjing/shared/catalog";
import { photo } from "./media.mjs";

export async function importLegacy(home, catalog) {
  const current = await catalog.read();
  check(
    current.revision === 0 && !current.products.length,
    "目标数据库已有记录，禁止覆盖",
  );
  const state = JSON.parse(readFileSync(join(home, "store.json"), "utf8"));
  check(
    Array.isArray(state.plans) && !state.plans.length,
    "旧库包含接待资料或格式不符，已取消导入",
  );
  check(
    Array.isArray(state.products) &&
      Number.isSafeInteger(state.revision) &&
      state.revision >= 0,
    "旧库格式错误",
  );
  for (const product of state.products) {
    for (const key of imageKeys) {
      const path = product[key];
      if (!photo.test(path)) continue;
      const bin = readFileSync(join(home, path));
      const hash = createHash("sha256").update(bin).digest("hex");
      check(
        path.startsWith("/photos/" + hash + "."),
        "旧库商品图片内容与文件名不一致",
      );
      product[key] =
        "data:image/" +
        path.split(".").pop() +
        ";base64," +
        bin.toString("base64");
    }
  }
  return catalog.commit(
    { ...state, revision: 0 },
    { legacyRevision: Math.max(state.revision, 1) },
  );
}
