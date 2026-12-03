# Debate Bracket · Vercel 共享数据发布包

将**本文件夹内的内容**作为一个 GitHub 仓库根目录，或使用 Vercel CLI 部署。若把 `vercel-ready` 保留为现有仓库的子文件夹，请在 Vercel 项目设置中将 **Root Directory** 设为 `vercel-ready`。

## 部署步骤

1. 在 Vercel 导入仓库，Framework Preset 选择 **Other**。网页位于 `public/`，共享接口位于 `api/state.js`，无需设置构建命令。
2. 在 Vercel 项目的 **Storage / Marketplace** 中连接一个 **Neon Postgres** 数据库。确认项目环境变量中有 `DATABASE_URL`（接口也接受 `POSTGRES_URL`）。数据库表会在首次成功连接时自动创建。
3. 在 Vercel **Settings → Environment Variables** 添加 `BRACKET_ACCESS_KEY`，设置一个仅管理员知晓的较长随机口令，并选择需要使用的环境（至少 Production）。不要把口令或数据库连接串写进代码或提交到 GitHub。
4. 重新部署项目。打开网站后输入访问口令，即可共用同一份选手和对阵数据。多人同时编辑时，若版本已被其他窗口更新，网页会提示刷新，避免覆盖较新的数据。
5. 如果要迁移旧版浏览器数据，请先在旧网页点击“备份数据”，然后在 Vercel 网站登录后点击“恢复备份”。不同网址或设备的浏览器数据不会自动迁移。

部署前可在本文件夹运行 `npm test` 检查接口逻辑。Vercel 会根据 `package.json` 安装 Neon 驱动并使用 Node.js 24。

## 存储和访问方式

Vercel 函数把数据存入 Neon Postgres；重新部署网站不会清空数据库。所有知道同一访问口令的人都可以查看和修改同一份数据。当前工具没有个人账户或精细权限，请只将口令发给需要操作的人员。

直接把 `public/` 拖到静态网站托管服务只能得到浏览器本地版本；要实现共享，必须连同 `api/`、`lib/`、`package.json` 一起部署，并配置数据库和口令。
