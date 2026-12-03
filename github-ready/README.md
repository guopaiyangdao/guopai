# Debate Bracket · GitHub 发布包

本文件夹可直接作为一个 GitHub 仓库的根目录上传。网页文件与 Node 服务代码均已包含；GitHub Pages 工作流只发布静态网页文件。

## 发布到 GitHub Pages

1. 在 GitHub 新建仓库。将**本文件夹内的所有文件和文件夹**上传到仓库根目录，保留 `.github/workflows/pages.yml` 和 `.nojekyll`。
2. 在仓库的 **Settings → Pages → Build and deployment** 中，将 **Source** 设为 **GitHub Actions**。
3. 将文件提交到 `main` 或 `master` 分支。工作流会自动检查 JavaScript 并发布网站。也可以在 **Actions** 页面手动运行该工作流。
4. 发布完成后，在 **Settings → Pages** 查看网站地址。项目仓库通常使用 `https://用户名.github.io/仓库名/`。

网页使用相对路径加载脚本和样式，可部署到 GitHub Pages 的项目子路径。GitHub Pages 只托管静态文件，不能运行 `server.js`；该模式下选手与对阵数据保存在每位使用者的浏览器中，不会跨设备共享。请使用网页内的“备份数据”定期导出 JSON。不要将含选手信息的 `data/state.json` 上传到公开仓库。

## 需要共享数据库时

在支持 Node.js 18+ 的服务器上使用同一套文件运行 `npm start`，并将网站指向该服务器。此时数据保存在服务器的 `data/state.json`，适合多人共享；部署前应配置 HTTPS 和访问控制。GitHub Pages 地址不会自动连接该 Node 服务。

## 文件说明

- `index.html`、`app.js`、`style.css`、`xlsx-lite.js`、`vendor/`：网页及 Excel 功能。
- `.github/workflows/pages.yml`：GitHub Pages 自动发布配置。
- `server.js`、`package.json`：可供后续独立服务器部署。
