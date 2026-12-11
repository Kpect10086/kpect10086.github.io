# Kpect’s Story

[Kpect’s Story](https://kpect10086.github.io/) 是基于 Astro 的个人博客，使用 GitHub Pages 托管。

## 本地预览

使用 Node.js 24。运行 `npm ci` 安装依赖，运行 `npm run dev` 预览，运行 `npm run build` 生成静态页面。

## 发布文章

在 `src/content/posts/` 下新增 Markdown 文件。文件名决定文章网址。可参照 `first-page.md` 填写标题、日期、摘要和分类。提交并推送到 `main` 后，GitHub Actions 会自动构建和部署。
