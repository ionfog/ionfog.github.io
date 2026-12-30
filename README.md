# v4 — 115m 3D Z-Corridor Flythrough（三维纵深走廊穿梭版）

以 **真实沿 Z 轴推进的 115 米三维透视世界 + 同步 CSS 3D 空间平面** 为核心特色的实验性版本。

## 独有亮点

- **真实相机 Z 轴穿梭**：不再原地变形，而是构建了从 `z = +4m` 延伸到 `z = -114m` 的连续三维空间，相机随滚动沿着平滑 C² 样条向前飞入（`Z +002.0M → -086.0M`）。
- **三重空间纵深暗示**：底部/顶部透视收敛跑道网格 + `5,500` 颗近镜头景深虚化 Bokeh 尘埃 + 5 座纵深 `8–16m` 的独立建筑构型（隧道、刀片走廊、双层穹顶、16 米深波场、日冕门户）。
- **Beer-Lambert 大气雾化**：前景呈暖香槟星光，远景自动按指数衰减冷却为深邃钢蓝色。
- **统一建筑科技视觉系统**：`Space Grotesk` + `Noto Sans SC` + `JetBrains Mono`、`4px` 锐角玻璃、四角准星 `.tick` 刻度、`color-scheme: dark` 深色细滚动条。

## 关键调参位置（`scripts/ion-engine.js` & `scripts/app.js`）

| 常量 / 参数 | 当前值 | 作用 |
| :--- | :--- | :--- |
| `MONUMENT_PARTICLES` | `10000` | 每座站点构型的粒子数（共 5 座 = 50,000） |
| `CORRIDOR_DUST` | `5500` | 贯穿走廊的景深漂浮尘埃数 |
| `camZ` 轨道 | `2.0 - s * 22.0` | 相机起止深度（`+2m → -86m`） |
| `gl_PointSize` 上限 | `22.0` | 近镜头 Bokeh 最大尺寸（想更锐利可调低至 `7.5`） |
| `plane.style.filter`（`app.js`） | 过渡区动态 blur | 设为 `'none'` 可彻底消除中段卡片模糊 |

## 单独运行与校验

```powershell
node scripts/verify.mjs
node server.mjs   # 默认 http://127.0.0.1:4174
```
