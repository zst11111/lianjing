# 帘境 v0.5

帘境是面向窗帘门店的试装应用。可以用预设样板间或房间实拍预览布帘、纱帘与配件。门店版可在局域网内共享商品库，单文件版可离线使用。两种版本共用一份前端源码，顾客实拍和试装记录仅保留在当前页面。

[门店使用说明](docs/使用说明.md) · [单店需求与验收](brife.md) · [开发指南](docs/开发指南.md) · [贡献规范](CONTRIBUTING.md) · [离线识别](docs/离线识别说明.md) · [实拍素材来源](docs/实拍素材来源.md) · [示例素材](docs/示例素材.md)

## 快速启动

Windows x64 安装 Node.js 22 或更高版本。解压门店包后双击 **启动帘境.cmd**。从 GitHub 源码首次启动，先在根目录运行以下命令，然后打开 [本机工作台](http://127.0.0.1:4289/)。

```sh
npm ci --ignore-scripts
npm start
```

Windows x64 门店包附带 PostgreSQL 18 及运行依赖。首次启动会初始化本机数据库，可能需要几十秒。手机和平板通过电脑端生成的配对码连接。请在启动窗口按 Ctrl+C 停止服务。

单文件版可直接打开 `dist/帘境-v0.5-场景试装.html`。首次从源码生成该文件时，按下方开发步骤安装依赖并运行 `npm run build`。离线页刷新后会丢失当前内容。

## 本机配置

不创建 `.env` 也能启动。需要自定义端口或数据目录时，在根目录将 [.env.example](.env.example) 复制为 `.env`。已有配置请直接编辑，修改后重启服务。PowerShell 首次配置可用以下命令。

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

| 变量                                             | 默认值   | 用途                                                                |
| ------------------------------------------------ | -------- | ------------------------------------------------------------------- |
| `LIANJING_PORT`                                  | `4289`   | 门店服务端口，取值 1 到 65535                                       |
| `LIANJING_DATA`                                  | `./data` | 本机数据库、密钥和旧版导入目录，相对路径从项目根目录计算            |
| `DATABASE_URL`                                   | 空       | 留空自动启动本机 PostgreSQL，填写后使用指定的独立 PostgreSQL 数据库 |
| `DEEPSEEK_API_KEY`                               | 空       | 预留的服务端分析密钥                                                |
| `IMAGE_API_KEY`、`IMAGE_ENDPOINT`、`IMAGE_MODEL` | 空       | 预留的图像服务密钥、地址和模型                                      |

系统环境变量优先于 `.env`。当前版本在设备上完成识别，填写预留变量不会启用云端分析、上传照片或生成图片。Git 仅收录根目录的 `.env.example` 模板，密钥只放在本机 `.env` 或系统环境变量中。请勿把真实配置写入 `apps/`、`packages/` 或模板。

## PostgreSQL 商品库

数据库表见 [首个迁移脚本](database/migrations/001_catalog.sql)。启动时自动执行待应用的迁移，已有 v0.5 数据库会保留原商品和照片并建立迁移记录。商品信息与顺序记录在 `lianjing_products`，上传的商品图以二进制保存在 `lianjing_photos`，`lianjing_catalog` 维护并发编辑版本号。内置样片仍从 `apps/web/public/samples/` 读取。单文件离线版继续使用临时内存。

- **本机模式** 默认使用 `data/postgres/`，仅监听 127.0.0.1 的动态端口。随机生成的 `data/postgres.key` 用于本机认证。Windows x64 使用随依赖安装的 PostgreSQL 18。其他系统在本机模式和自动化测试中需要把 `initdb`、`pg_ctl` 放入 PATH，以普通用户运行。
- **独立数据库** 先准备专用空数据库，给应用账号建表和读写权限。在本机 `.env` 设置 `DATABASE_URL=postgresql://用户名:密码@主机:5432/数据库名`，特殊字符需要 URL 编码。服务会自动建表，连接失败会停止启动。切换连接串不会自动同步两套 PostgreSQL 数据。不要将真实连接串写入模板。
- **升级旧 JSON 库** 停止旧服务，备份旧版 `store.json` 和 `photos/`，将 `LIANJING_DATA` 指向包含它们的目录。首次正常启动空的本机库时自动导入。独立库需显式执行 `npm run db:import`，门店包可用 `node server.mjs --import`。导入会校验商品字段和图片，拒绝包含接待记录的旧库或已使用的目标库。原文件保留，之后只写 PostgreSQL。
- **检查与备份** 先停止本机服务，执行 `npm run db:check` 或 `node server.mjs --check-db` 可初始化表并查看数据库版本和商品数。备份本机库时，确认服务正常退出后完整备份数据目录及密钥，恢复时使用相同 PostgreSQL 主版本。独立库使用其自身备份机制。自定义数据目录建议放在仓库外。

## 目录结构

根目录通过 npm workspaces 管理三个私有包。启动命令、配置和门店数据目录均以仓库根目录为基准。

| 路径                              | 职责                                                      |
| --------------------------------- | --------------------------------------------------------- |
| `apps/web/src/`                   | 前端入口、功能模块、公共组件、服务、样式和压缩样片        |
| `apps/web/public/`                | 门店页面、配对页、房间与商品素材、识别程序及生成的 app.js |
| `apps/api/src/`                   | 服务入口、HTTP 请求、环境配置、商品与设备配对、数据库访问 |
| `packages/shared/`                | 前后端共用的字段定义及图片限制                            |
| `database/`                       | SQL 迁移与测试用种子                                      |
| `vendor/qr/`                      | 二维码组件及许可                                          |
| `scripts/`                        | 工作区构建、发行与文件路径                                |
| `tests/`                          | 单元、集成、浏览器及发行包测试                            |
| `docs/`                           | 使用说明、开发指南、素材来源及许可                        |
| `.github/workflows/`              | Windows 自动化检查                                        |
| `data/`、`test-results/`、`dist/` | 门店数据、测试结果和发行物，均由 Git 忽略                 |

## 开发与发布

开发建议使用 Node.js 24 或 22.13 以上的 22.x 版本。浏览器测试默认使用本机 Chrome，可用系统环境变量 `BROWSER_CHANNEL=msedge` 切换到 Edge。

```sh
npm ci --ignore-scripts
npm run verify
npm start
```

| 命令                                            | 用途                                                                               |
| ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| `npm run format`、`npm run check`               | 格式化源码，或执行 Prettier 与 ESLint 检查                                         |
| `npm test`                                      | 依次运行单元测试和 PostgreSQL 集成测试                                             |
| `npm run test:unit`、`npm run test:integration` | 单独运行单元或集成测试                                                             |
| `npm run db:migrate`                            | 应用待执行的数据库迁移，不导入旧商品库                                             |
| `npm run test:package`                          | 校验两个发行包，解压门店包并验证导入和重启                                         |
| `npm run build`                                 | 检查前端循环依赖，生成 `apps/web/public/app.js` 和 `dist/` 下的离线 HTML           |
| `npm run test:e2e`                              | 运行 [浏览器测试](tests/run.mjs)，截图写入 `test-results/`，数据库使用系统临时目录 |
| `npm run verify`                                | 依次执行静态检查、单元测试、集成测试、构建与浏览器测试                             |
| `npm run package`                               | 重新构建，生成门店版和源码版 ZIP，并解压逐文件校验                                 |

修改前端后执行 `npm run build`，将更新后的 `apps/web/public/app.js` 与源码一起提交。修改门店服务后重启。刷新页面前请先结束当前接待。

发布前运行 `npm run verify`，通过后运行 `npm run package` 和 `npm run test:package`。所有发行物统一写入项目内的 `dist/`。请在 Windows x64 上制作门店包。门店包仅附带锁文件列出的运行依赖，使用说明位于包内 `docs/使用说明.md`。开发源码包附带空白配置模板，排除 `node_modules/`。两个包均不收录本机 `.env`、门店数据或测试结果。
