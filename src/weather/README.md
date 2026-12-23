# Weather 模块（东京 · 横滨天气）

模块化框架试点模块。接入契约见 [模块化框架基线核对与最小接入契约方案](../../docs/modular-framework-baseline-and-contract-2026-12-10.md) 第 5 节；已按 Stock 独立性试点的做法接入 ctx，见 [契约差异表与试点方案](../../docs/modular-framework-contract-gap-and-pilot-2026-12-10.md) §9。

| 项目 | 内容 |
|---|---|
| 模块 ID | `weather` |
| 负责人 | 项目所有者 |
| 职责 | 显示东京、横滨未来 7 天天气和“适合外出”排序，10 分钟缓存，失败时回退到离线缓存 |
| 文件 | `weather-dashboard.js`、`weather-dashboard.css` |
| 入口 | `window.PlannerModules.register({ id: 'weather', mount: '#weather-dashboard', init })`；注册表不存在时回退为原来的 `DOMContentLoaded` 启动 |
| 挂载点 | 通过注册表启动时使用 `ctx.root`；只有没有注册表时才用 `getElementById` 查找。`index.html` 只提供空的 `<section id="weather-dashboard">`；标题、`data-weather-status`、`data-weather-time`、`data-weather-refresh`、`data-weather-cities` 由模块的 `buildShell()` 在 `init` 时生成（R3，2026-12-23）。如果页面里已有这些结构（例如旧的缓存页面），则直接沿用 |
| 使用的公共能力 | 多语言：语言来自 `ctx.i18n.getLanguage()`（没有 ctx 时回退到 `window.PlannerI18n`），界面文案由模块内的 `COPY` 维护（zh/en/ja），收到 `planner-language-change` 后按最后一次的数据和状态重新渲染（D5，2026-12-10）。模块注册表的 `ctx.root` 和 `ctx.reportError`：天气请求失败时调用 `ctx.reportError(error, 'refresh')` 写入 AppLogger（`Module:weather / refresh`），界面仍照常显示历史数据或失败提示。不使用认证或工作区事件<br>生命周期（L4，2026-12-10）：注册时声明 `workspace: 'plan'`，从其他工作区切回计划时调用 `refresh(false)`；10 分钟缓存有效时不发请求 |
| 对外输出 | 无全局导出；只调用 `window.PlannerModules.register` |
| 数据归属 | LocalStorage `planner:weather-dashboard:v2`（`{ fetchedAt, data }`），只由本模块读写 |
| 后端 | 公共 API `https://api.open-meteo.com/v1/forecast`，不需要认证 |
| 离线缓存 | `sw.js` 的 `APP_FILES` 包含本模块的 JS 和 CSS |

## 测试

- E2E：`tests/e2e/weather-dashboard.spec.js`（3 个用例：渲染、缓存复用和手动刷新、离线回退）

```powershell
npx playwright test tests/e2e/weather-dashboard.spec.js
```

- 静态校验：`node scripts/validate-v10.39.mjs`（天气功能）、`node scripts/validate-module-registry.mjs`（注册表接入；含 ctx 接入的静态检查和一个用假 DOM 运行模块的行为测试）

## 已知问题

- 城市列表写死在代码里。
