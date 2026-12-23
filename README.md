# 《汐光浮界 · Aetheris》

> 一个悬浮于双星引力潮汐中的活体微缩世界，由 **Antigravity Cloud Automation** 每隔 5 小时自动演化出全新纪元。

## ✨ 在线体验与本地运行

- **GitHub Pages 在线体验**：在仓库 `Settings → Pages` 中将 Source 设为 `Deploy from a branch`，分支选择 `main`（根目录 `/ (root)`），保存后即可通过 GitHub Pages 链接在任意浏览器或手机上实时观赏《汐光浮界》。
- **本地直接打开**：纯原生 HTML / CSS / JavaScript 零构建架构，直接双击 `index.html` 即可运行。

## 🌍 当前世界架构

| 文件 | 作用 |
| --- | --- |
| `index.html` / `style.css` | 全屏活体世界画布、玻璃拟态仪表盘与演化史抽屉 |
| `js/world-config.js` & `world-state.json` | 当前纪元版本、生效法则与演化历史元数据（保持双份同步） |
| `js/simulation.js` | 程序化浮空群岛、昼夜双星、四层自主生态与微民文明引擎 |
| `js/renderer.js` | HiDPI Canvas 渲染引擎（地形浮雕、极光、灵雨、星潮特效） |
| `js/audio.js` | 零依赖 Web Audio API 程序化五声灵籁与雨声合成器 |
| `js/main.js` | 创世神之手交互控制台、实时生态曲线与实体检视器 |
| `CHRONICLE.md` | 世界创世史诗与每一次 5 小时自动演化的纪元记录 |
| `EVOLUTION_BACKLOG.md` | 演化灵感池与云端自动演化的工程规范 |

## ☁️ 每 5 小时云端自动演化（Antigravity Remote Agents）

本仓库配套的云端定时排程为：

```text
CRON_TZ=Asia/Shanghai 0 */5 * * *
```

每次演化触发时，云端智能体会阅读 `world-state.json`、`CHRONICLE.md` 与 `EVOLUTION_BACKLOG.md`，按 **`nextEra % 3` 三轨依次轮换**（**可视化程度升级 → 交互性升级 → 世界原定进化方向**）构思并实现一个全新纪元的实质性进化，执行 `node --check` 与生态冒烟校验无误后自动提交推送，同步刷新线上页面。
