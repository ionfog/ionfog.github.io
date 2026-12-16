# Ionfog · 剡尧的作品站与个人简历

[作品站](https://ionfog.github.io/) · [个人简历](https://ionfog.github.io/resume/) · [容器依赖故障演练](https://ionfog.github.io/service/) · [UPS 遥测回放](https://ionfog.github.io/ups/)

记录从远程访问排障、容器依赖故障演练到 UPS 遥测离线回放的实践。网页和打印简历使用同一份 Markdown。

## 页面与内容

- 首页的导航和首屏均提供「个人简历」入口
- 个人简历位于 `/resume/`
- 原公开案例继续使用 `/service/`、`/ups/`
- 简历全部资料统一保存在 `src/content/resume.md`
- 网页与打印版均读取这份 Markdown。修改内容后重新构建
- 两个交互面板用于说明提供的项目材料。服务状态码属于演练预期，UPS 结论限定离线回放

## 后续添加项目

在 `src/content/resume.md` 的 `projects` 列表末尾追加一条带 `title` 和 `summary` 的记录，网页和打印版会自动列出该项目。需要稳定的锚点时，设置唯一的 `id`。可按需补充 `tools`、`observations`、`scope` 和已公开的 `href`，无需制作交互演示。没有标题的记录不会显示，但仓库中的 Markdown 本身会公开，请将未公开资料留在本地。

详情页使用单独的 `src/posts/` 文章，经确认可以公开后再加入 `src/projects.ts`。保持文章的键和简历项目的 `id` 一致，案例页的返回链接就会定位到对应的简历条目。

## 本地开发

使用 Node 24，安装锁定的依赖后启动开发服务器。

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1
```

中文姓名采用 Noto Serif SC，正文采用 Noto Sans SC 与 Manrope。本地字体随站点提供，授权文件位于 `public/fonts/`。正文中文字体按当前文案裁剪，新增字符可使用系统字体回退。所有视觉素材都在本地生成，无需调用第三方图片接口。

## 视觉与交互

- 四页共用白灰底色。鼠标、滚动、键盘焦点和触屏手势会带动全屏的黑白线条与粒子。停下阅读后，叠加效果淡出。逻辑位于 `src/scripts/flow.ts` 与 `src/scripts/effects.ts`
- 首页和简历的粒子图形支持拖动、散开和三种形态切换。图形由 `src/scripts/sculpture.ts` 生成。WebGL 暂时不可用时会切换到轻量画布，恢复后重建绘图资源。若同一页再次失去 WebGL，继续用轻量画布直到刷新。两种画布均不可用时显示备用矢量图
- 技能卡首次进入视口时依次显现，项目演示沿依赖检查路径和遥测时间轴展开。滚动与回看时按钮、链接和记录开关保持原位。技能卡片链接到对应项目。容器演练可切换三个阶段，UPS 时间轴可对比中间缺样和样本完整两种情况
- 页面跟随操作系统的「减少动态效果」设置，网页上没有动效开关。打印时隐藏动画与演示控件
- 四个页面的样式共用 `src/styles/site.css` 入口，打印排版位于 `src/styles/resume.css`

## 构建与验证

```powershell
npm.cmd run build
npm.cmd run check
npm.cmd run export
```

- `build` 生成 4 个静态页面到 `dist/`
- `check` 验证四个页面、链接、资源和发布范围，需要先完成构建
- `export` 重新构建并生成含内嵌字体、图标和交互脚本的单文件 HTML
- 单文件位于 `output/剡尧-Ionfog-个人简历.htm`，可双击打开。简历内容和演示可离线使用，点击作品站、公开案例或 GitHub 链接时需要联网
- 页面提供「打印 / 存为 PDF」，使用独立的一页 A4 打印样式。请在浏览器打印选项中关闭页眉和页脚
- `output/` 中的本地文件不参与版本管理，`export` 命令只更新单文件简历

## 本地预览

生产构建通过 Node 静态服务预览，监听 `127.0.0.1`，仅本机可访问。

```powershell
node scripts/preview-server.mjs
```

预览地址为 [个人简历](http://127.0.0.1:4321/resume/)。预览服务关闭后可用上面的命令重启。默认端口为 4321，设置环境变量 `PORT` 可使用其他端口。

## 浏览器交互检查

启动本地预览后，在另一个终端运行以下命令。第一条命令仅为这次交互检查安装 Playwright，已有该依赖时可跳过。第二条命令使用本机的 Chrome，改用 Edge 时将末尾的 chrome 换为 msedge。

~~~powershell
npm.cmd install --no-save --package-lock=false --ignore-scripts playwright@1.62.1
node scripts/check-experience.mjs http://127.0.0.1:4321 chrome
~~~

检查覆盖较矮窗口和手机的章节定位、项目跳转、切换 UPS 状态时的布局、键盘展开记录、拖动后松手及滚轮反向响应。

## 技术与部署

- Astro 7.5.1，Node 24，静态构建
- 推送到 `main` 后，GitHub Actions 使用锁定的 `package-lock.json` 安装依赖，构建站点并运行静态检查，再部署 GitHub Pages
- 框架与依赖更新用于解决构建依赖的安全通告。Astro 固定为 7.5.1，css-what 固定为 8.1.0，并由 `package-lock.json` 锁定完整依赖树
- 页面无需后端、账户、数据库或访问统计
- GitHub Pages 使用仓库免费域名 [https://ionfog.github.io/](https://ionfog.github.io/)，由 GitHub 提供 HTTPS
