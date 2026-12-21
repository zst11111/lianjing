import test from "node:test";
import assert from "node:assert/strict";
import { parseData } from "../../apps/api/src/modules/catalog/media.mjs";
import { photoLimitBytes } from "@lianjing/shared/catalog";
test("门店端将图片上限按解码前的文件字节数计算，拒绝错误的 WebP 标头", () => {
  const jpeg = Buffer.alloc(photoLimitBytes + 1);
  jpeg.set([0xff, 0xd8, 0xff]);
  const prefix = "data:image/jpeg;base64,";
  assert.equal(
    parseData(prefix + jpeg.subarray(0, photoLimitBytes).toString("base64")).bin
      .length,
    photoLimitBytes,
  );
  assert.throws(() => parseData(prefix + jpeg.toString("base64")), /15 MB/);
  assert.throws(
    () =>
      parseData(
        "data:image/webp;base64," +
          Buffer.from("invalid!WEBP").toString("base64"),
      ),
    /有效/,
  );
});
