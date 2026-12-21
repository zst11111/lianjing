import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

export function loadConfig(
  base = fileURLToPath(new URL("../../../../", import.meta.url)),
) {
  try {
    loadEnvFile(resolve(base, ".env"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const port = Number(process.env.LIANJING_PORT || 4289);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw Error("LIANJING_PORT 必须是 1 至 65535 之间的整数");
  }
  return {
    port,
    root: resolve(base, "apps/web"),
    home: resolve(base, process.env.LIANJING_DATA || "data"),
  };
}
