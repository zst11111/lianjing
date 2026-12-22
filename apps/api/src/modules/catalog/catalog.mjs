import { migrate } from "../../database/migrate.mjs";
import { catalogRepository } from "./repository.mjs";
import { check } from "../../utils/check.mjs";
import { createHash } from "node:crypto";
import { photo, sample, parseData } from "./media.mjs";
import {
  imageKeys,
  productKeys,
  readFrames,
  hasPoses,
  poses,
} from "@lianjing/shared/catalog";

const catalogKeys = new Set(["revision", "products", "plans"]);
function validate(body) {
  check(
    body &&
      Object.keys(body).every((key) => catalogKeys.has(key)) &&
      Array.isArray(body.plans) &&
      !body.plans.length &&
      Array.isArray(body.products),
    "本版本仅允许保存商品资料",
  );
  const ids = new Set(),
    codes = new Set();
  for (const item of body.products) {
    check(
      item &&
        Object.entries(item).every(
          ([key, value]) =>
            productKeys.includes(key) && typeof value === "string",
        ),
      "只能保存门店商品字段",
    );
    check(
      item.id && item.name?.trim() && item.code?.trim() && item.main,
      "请填写完整商品信息",
    );
    readFrames(item);
    if (hasPoses(item))
      check(
        poses.some(({ key }) => item[key] === item.main),
        "封面需选用本款整幅图",
      );
    check(/^[a-zA-Z0-9-]{1,64}$/.test(item.id), "记录编号无效");
    check(!ids.has(item.id), "商品记录编号重复");
    ids.add(item.id);
    check(
      item.name.length <= 24 && item.code.length <= 30,
      "请检查商品名称和货号",
    );
    const code = item.code.trim().toLowerCase();
    check(!codes.has(code), "该货号已经由其他店员添加");
    codes.add(code);
  }
}

export async function createCatalog(pool) {
  await migrate(pool);
  const { read, readPhoto, save } = catalogRepository(pool);
  async function commit(body, { legacyRevision } = {}) {
    validate(body);
    const uploads = new Map(),
      refs = new Set();
    const products = body.products.map((product) => {
      const row = { ...product };
      for (const key of imageKeys) {
        const value = row[key];
        if (!value || sample.test(value)) continue;
        if (value.startsWith("data:image/")) {
          const { bin, ext } = parseData(value);
          row[key] =
            "/photos/" +
            createHash("sha256").update(bin).digest("hex") +
            "." +
            ext;
          uploads.set(row[key], bin);
        }
        check(photo.test(row[key]), "图片已失效，请重新上传");
        refs.add(row[key]);
      }
      return row;
    });

    return save(
      { revision: body.revision, products, uploads, refs },
      legacyRevision,
    );
  }
  return { read, readPhoto, commit };
}
