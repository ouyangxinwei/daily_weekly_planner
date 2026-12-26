# Weather（重构版）

- 状态：重构实现，**未接入正式系统**。当前生效的仍是 [`src/weather/`](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/src/weather/README.md)。
- 来源：以提交 `20515e9` 的正式代码为基础；重构内容取自 `973abf1`（该提交对正式代码的改动已撤销）。
- 批次：R3。

## 与正式版的差异

- 页面内部结构由模块的 `buildShell()` 生成，宿主页面只需提供空的 `<section class="weather-dashboard" id="weather-dashboard">`。
- 页面里已有内部结构时直接沿用，因此也兼容现有 `index.html`。
- 缓存读写失败时上报错误，正式版不记录。
- CSS、天气请求、10 分钟缓存、多语言文案和存储 Key `planner:weather-dashboard:v2` 与正式版相同。

## 切换前

- 正式代码与本目录不会自动同步；2026-12-26 已核对，正式版到提交 `31f27dc` 为止的修改都已包含。切换前再核对之后有无变化。
- 切换正式入口、`index.html` 或 `sw.js` 须由项目所有者另行批准。
