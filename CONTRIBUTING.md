# 参与帘境开发

## 工作区与依赖

在仓库根目录使用 Node.js 24 和 [npm workspaces](https://docs.npmjs.com/cli/using-npm/workspaces/)。首次安装执行 `npm ci --ignore-scripts`。工作区共用根目录的 `package-lock.json`。为单个应用安装依赖使用 `npm install <包名> -w @lianjing/api` 或 `-w @lianjing/web`，仓库级工具放在根目录的开发依赖。

前端按业务功能分组，服务端在商品模块内分开校验、业务逻辑和 SQL。遵循 [Node.js Best Practices 的模块化建议](https://github.com/goldbergyoni/nodebestpractices)。两端只通过 `@lianjing/shared/catalog` 共用商品字段和图片上限。共享代码不要依赖浏览器 DOM、Node.js 文件系统或环境变量。

## 提交与审查

按 [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow) 从最新的 `main` 创建短期分支。提交遵循 [Conventional Commits 1.0.0](https://www.conventionalcommits.org/zh-hans/v1.0.0/)，用类型、可选范围和简短描述说明变更。

```text
feat(catalog): 支持商品图片排序
fix(web): 修复移动端试装预览
refactor(api): 拆分商品校验和持久化
```

提交前执行 `npm run format` 与 `npm run verify`。同时提交前端构建更新的 `apps/web/public/app.js`。涉及发行流程时在 Windows x64 上执行 `npm run package` 和 `npm run test:package`。推送分支后创建 PR，说明影响范围、验证结果和升级步骤，检查 CI 和审查意见后合并。

[ESLint](https://eslint.org/docs/latest/use/configure/combine-configs) 使用 JavaScript 推荐规则。[Prettier](https://prettier.io/docs/options) 使用默认格式，编辑器读取 `.editorconfig`，Git 检出时由 `.gitattributes` 控制换行。第三方源码、识别组件、依赖锁文件和生成的浏览器包跳过自动格式化。

## 配置与数据

只提交根目录的 `.env.example`。连接串、密钥、本机数据库、顾客照片和浏览器截图均不得提交。测试用合成数据或随项目分发的样片，数据库测试只连接临时实例。

数据库变更在 `database/migrations/` 新增三位连续编号的 SQL 文件，例如 `002_add_category.sql`。服务启动或 `npm run db:migrate` 会按编号在一个事务中应用待执行的脚本。不要在脚本中手动提交事务或改写已应用文件。迁移历史表记录文件名、校验值和执行时间。升级前先备份商品库。测试种子位于 `database/seeds/`，正式启动不会加载。

## 发布

使用 [语义化版本](https://semver.org/lang/zh-CN/)。当前 0.x 为初始开发期。发布时同步更新根包、各工作区版本、共享包依赖和锁文件，验证后使用完整的 `vX.Y.Z` 标签。为兼容门店习惯，补丁号为 0 时发行文件名省略末尾的 .0。
