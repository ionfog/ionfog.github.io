# Ionfog · 项目模板与维护说明

[作品站](https://ionfog.github.io/) · [个人简历](https://ionfog.github.io/resume/) · [服务演练](https://ionfog.github.io/service/) · [UPS 回放](https://ionfog.github.io/ups/)

个人信息和技能集中在 `src/content/resume.md`。每个项目单独使用一份 `src/posts/*.md`，文件名决定案例网址和简历锚点。更新项目只需改这一份文件。两篇现有案例保留原网址。

## 本机填写

1. 直接打开 `output/Ionfog-项目填写器.htm`。选择简洁卡片、成果对照或步骤演示。先写标题与摘要，其他字段可以留空。填写器提供桌面、手机和源码预览，最终字形与折行以构建后的页面为准。
2. 用「保存草稿」下载 JSON。下次用「打开草稿」继续编辑。浏览器会尽可能自动保存当前一份草稿，清理浏览器数据或更换文件位置可能使缓存失效。未确认的文件放在本机 `drafts/`，该目录已加入 Git 忽略列表。
3. 选择展示位置，填写唯一的英文文件名。确认资料可以公开后勾选发布选项，点「导出项目」。填写器只下载文件，不会自动上传。重新打开草稿时发布选项会自动取消。
4. 将已确认的 Markdown 放入 `src/posts/`，本地预览并提交。向 `main` 推送会触发 GitHub Pages。仓库里的文件本身可能公开，`published: false` 只控制生成页面，私人草稿请留在本机。

## 直接使用 Markdown

复制 [空白模板](templates/project.md)，或运行下面的命令。新文件保存在本地草稿目录，同名文件会保留原样。

```powershell
npm.cmd run project -- log-review
```

最少只需填写标题、摘要和发布状态。文件名使用英文小写、数字和连字符。以下内容仅用于解释字段。

```yaml
---
published: false
title: "项目标题"
summary: "用一两句话写清问题、行动和结果。"
---
```

| 字段 | 作用 |
| --- | --- |
| `published` | 仅精确的布尔值 `true` 参与构建，缺省时隐藏 |
| `order` | 从小到大排列，缺省 100，同值按文件名排序 |
| `home`、`resume`、`page` | 分别控制首页、简历和单独案例页，默认均显示。至少启用一项 |
| `print` | 是否把本项目列入打印简历，默认跟随简历。内容多时可只保留重点项目 |
| `tag`、`label`、`date` | 分类、卡片标签、日期。日期用引号包住的 YYYY-MM-DD |
| `tools` | 技术或交付物数组，例如 `["Docker Compose", "验收清单"]` |
| `results` | 成果数组，每项包含 `label` 和 `text`，可放实测指标、文字结论或交付物 |
| `observations` | 步骤数组，每项包含 `label` 和 `text` |
| `demo` | 省略时两步起自动展示步骤面板。用 `none` 显示普通折叠记录，或用 `steps` 启用步骤面板。原有 `service` 与 `ups` 分别专用于两篇已有案例 |
| `detailLabel`、`scope` | 过程记录标题、验证范围或证据限制 |

```yaml
results:
  - label: "交付内容"
    text: "填写已确认的交付物"
observations:
  - label: "现象"
    text: "填写可以公开的观察记录"
  - label: "验收"
    text: "填写实际验收方法和结果"
```

如需补充长文，在第二个 `---` 后写 Markdown，正文显示在独立案例页。若关闭独立案例页，首页优先跳转到简历中的对应项目。两处都没有跳转目标时，卡片会显示为静态内容。链接到技能卡的项目使用相同文件名，例如 `project: service`。移动或关闭项目时，技能卡会自动避免指向不存在的锚点。

## 构建、预览与检查

使用 Node 24。在新副本里运行以下命令。

```powershell
npm.cmd ci
npm.cmd run export
npm.cmd run check
node scripts/preview-server.mjs
```

预览地址是 [本机简历](http://127.0.0.1:4321/resume/)。`npm.cmd run editor` 可单独生成填写器和空白模板。完整导出包含单文件离线简历、填写器和空白 Markdown，存放于 `output/`。只有 `dist/` 会被部署。构建使用 Astro、GitHub Actions 和 GitHub Pages，无需运行时后端。

首页与简历的粒子图形支持旋转、散开和三种形态。技能卡依次出现，项目演示可连续播放或拖动时间轴。系统开启减少动态效果后，页面保留手动操作。现有状态码为演练预期，UPS 时间轴为离线示意，仅在第 60 秒显示给定场景的判断。

浏览器交互检查使用 Playwright 和本机 Chrome 或 Edge。在已启动预览的情况下，另开终端执行以下命令。已有 Playwright 时可以跳过第一行。

```powershell
npm.cmd install --no-save --package-lock=false --ignore-scripts playwright@1.62.1
node scripts/check-experience.mjs http://127.0.0.1:4321 chrome
```

页面的字体与授权文件位于 `public/fonts/`。新增中文字符如未包含在字体子集中，会使用本机系统字体。打印按 A4 排版，现有简历为一页，添加较多内容后允许自然分页。
