const { resolve, join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { version } = require("../package.json");

const root = resolve(__dirname, "..");
const dist = join(root, "dist");
const release = "v" + version.replace(/^(\d+\.\d+)\.0$/, "$1");
const outputPath = (name) => join(dist, "帘境-" + release + "-" + name);
const offlineFile = outputPath("场景试装.html");
const offlineURL = pathToFileURL(offlineFile).href;
const archiveRoot = "LianJing-" + release.replaceAll(".", "");

module.exports = {
  root,
  dist,
  outputPath,
  offlineFile,
  offlineURL,
  archiveRoot,
};
