import { readFileSync, readdirSync, statSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';
import { zipSync, unzipSync } from 'fflate';

const root = fileURLToPath(new URL('../', import.meta.url));
const runtime = [
  'server.mjs',
  'lan.mjs',
  'server',
  'shared',
  'qr',
  'public',
  '使用说明.md',
  '离线识别说明.md',
  'LICENSE-TensorFlow.txt',
  '启动帘境.cmd',
  '实拍素材来源.md',
  '示例素材.md',
];
const development = [
  'src',
  'scripts',
  'tests',
  'assets/offline',
  'package.json',
  'package-lock.json',
  'eslint.config.mjs',
  '.prettierrc.json',
  '.prettierignore',
  '.editorconfig',
  '.gitignore',
  'README.md',
];
function collect(name, files) {
  const file = join(root, name);
  const stat = statSync(file);
  if (stat.isDirectory()) {
    for (const entry of readdirSync(file, { withFileTypes: true })) {
      assert(!entry.isSymbolicLink(), '不能收录目录链接 ' + entry.name);
      collect(name + '/' + entry.name, files);
    }
    return;
  }
  assert(!/(^|\/)(data|test-results|node_modules|\.env[^/]*|store\.json)(\/|$)|\.tmp$/.test(name));
  const level = /\.(png|jpg|jpeg)$/.test(name) ? 0 : 6;
  files['LianJing-v05/' + name] = [readFileSync(file), { level }];
}
function archive(label, includes) {
  const files = {};
  for (const item of includes) collect(item, files);
  const zip = zipSync(files);
  const restored = unzipSync(zip);
  assert.equal(Object.keys(restored).length, Object.keys(files).length);
  for (const [name, [data]] of Object.entries(files)) assert(data.equals(restored[name]), name);
  const file = join(root, '../帘境-v0.5-' + label + '.zip');
  writeFileSync(file + '.tmp', zip);
  renameSync(file + '.tmp', file);
  console.log(label, Object.keys(files).length, 'files verified');
}
archive('门店内测版', runtime);
archive('开发源码', [...runtime, ...development]);
