# Ionfog
[查看工作成果](https://ionfog.github.io) · Astro · Markdown

使用 Node 24，运行 npm install 和 npm run dev。

仅发布脱敏的工作项目成果。在 src/posts 下复制一篇 Markdown，以英文短名命名，修改标题、日期（保留引号）、标签和正文。审查后在 src/projects.ts 显式导入并登记，首页按登记顺序展示，文件名对应文章地址。

推送至 main 后由 GitHub Actions 自动构建并发布 dist。修改前可运行 npm run build 验证。
