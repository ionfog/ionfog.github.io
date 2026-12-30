# IONFOG / 交互设计案例库

[正式主页](https://ionfog.github.io/) · [V3 无限丝带](https://github.com/ionfog/ionfog.github.io/tree/alternative/infinity) · [V4 空间走廊](https://github.com/ionfog/ionfog.github.io/tree/alternative/corridor) · [V5 粒子雕塑](https://github.com/ionfog/ionfog.github.io/tree/alternative/kinetic)

下载本分支，在根目录运行 `python -m http.server 4176 --bind 127.0.0.1`，打开 http://127.0.0.1:4176/ 搜索、筛选或直接体验三个版本。正式版保留在 main。此分支是独立站点，切勿整支合并到 main。

## 收藏

每行六列。仅追加已验证的原始链接和原创评注，按网址与项目去重。日期为收录日，最后一栏是对个人站的改造建议。外部作品版权归原作者，复用代码前另查授权。

| 日期 | 方向 | 作品 | 对应版本 | 观察重点 | 可以怎么用 |
| --- | --- | --- | --- | --- | --- |
| 2026-12-30 | 作品集 | [IONFOG · 运维作品站](https://ionfog.github.io/) | Main | 粒子形态与可拖动演练时间轴 | 把服务恢复前后的状态码标在同一条时间轴上，保留手动回放。 |
| 2026-12-30 | 滚动叙事 | [IONFOG · 无限丝带](./v3/) | V3 | 48,000 个粒子与衬线排版 | 让丝带转折对应问题、定位、修复三个章节，正文区域留白。 |
| 2026-12-30 | 空间导航 | [IONFOG · 纵深走廊](./v4/) | V4 | 摄像机推进与文字平面同步 | 每个停靠点展示一个项目，给键盘用户保留章节跳转。 |
| 2026-12-30 | 粒子交互 | [IONFOG · 三维雕塑](./v5/) | V5 | 65,000 粒子的形态与冲击波 | 让故障回放触发一次脉冲，减少动态效果时换成静态状态标记。 |
| 2026-12-30 | 粒子交互 | [Three.js · Waves](https://threejs.org/examples/webgl_points_waves.html) | V5 | 点阵如何形成连续波面 | 用低密度波面做移动端备选，先对比首帧耗时和滚动流畅度。 |
| 2026-12-30 | 空间导航 | [Three.js · GPGPU Flocking](https://threejs.org/examples/webgl_gpgpu_birds.html) | V4 | 群体运动中的聚散与方向 | 试用少量引导点指向下一站，进入阅读区后停止运动。 |
| 2026-12-30 | 滚动叙事 | [GSAP · ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) | V3 | scrub 与 pin 的滚动同步示例 | 将演练时间映射到滚动进度，移动端取消固定并保留播放按钮。 |
