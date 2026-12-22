# Stock 模块（美股七巨头）

模块化框架的第二个试点模块，也是模块独立性试点（方案 A）。接入契约见 [模块化框架基线核对与最小接入契约方案](../../docs/modular-framework-baseline-and-contract-2026-12-10.md) 第 5 节；试点方案见 [模块注册契约差异表与独立性试点方案](../../docs/modular-framework-contract-gap-and-pilot-2026-12-10.md) 第 5 节。

| 项目 | 内容 |
|---|---|
| 模块 ID | `stock` |
| 负责人 | 项目所有者 |
| 职责 | 显示 AAPL、MSFT、NVDA、AMZN、GOOGL、META、TSLA 最近一个交易周的行情；15 分钟缓存；请求失败时显示离线缓存 |
| 文件 | `stock-dashboard.js`、`stock-dashboard.css` |
| 入口 | `window.PlannerModules.register({ id: 'stock', mount: '#stock-dashboard', init })`。没有注册表时，回退到原来的 `DOMContentLoaded` 启动方式 |
| 挂载点 | 通过注册表启动时使用 `ctx.root`；只有没有注册表时才用 `getElementById` 查找。元素为 `index.html` 中的 `<section id="stock-dashboard">`，以及其中的 `data-stock-title`、`data-stock-status`、`data-stock-time`、`data-stock-refresh`、`data-stock-period`、`data-stock-grid`、`data-stock-note` |
| 使用的公共能力 | 模块注册表；多语言通过 `ctx.i18n.getLanguage()` 读取，没有 `ctx` 时回退到 `window.PlannerI18n`；监听 `planner-language-change` 事件后重新渲染。界面文案由模块内的 `COPY` 维护（zh/en/ja）；行情请求失败时调用 `ctx.reportError(error, 'refresh')` 写入 AppLogger（模块 `Module:stock`、函数名 `refresh`），界面仍照常显示离线缓存或失败提示<br>生命周期（L4，2026-12-10）：注册时声明 `workspace: 'plan'`，从其他工作区切回计划时调用 `refresh(false)`；15 分钟缓存有效时不发请求 |
| 对外输出 | 无全局导出；只读取 `window.PlannerI18n`（回退）、监听 `planner-language-change` 事件、调用 `window.PlannerModules.register` |
| 数据归属 | LocalStorage `planner:stock-dashboard:v1`，只由本模块读写 |
| 后端 | Supabase Edge Function `stock-market-api`（GET 请求，不需要登录） |
| 离线缓存 | `sw.js` 的 `APP_FILES` 已包含本模块的 JS 和 CSS |

## 测试

- E2E：`tests/e2e/stock-dashboard.spec.js`，共 3 个用例：通过注册表启动并渲染 7 张卡片；切换语言后文案跟着变；请求失败时回退到缓存。

```powershell
npx playwright test tests/e2e/stock-dashboard.spec.js
```

- 静态校验：`node scripts/validate-module-registry.mjs`。其中包含 Stock 独立性试点的检查：挂载点来自 `ctx.root`、请求失败经 `ctx.reportError` 上报、不读取其他全局对象，以及一个用假 DOM 运行模块的行为测试（通过注册表启动时不按 id 查找挂载点，请求失败只上报一次）。

## 已知问题

- 股票列表写死在代码里。
- 数据来自 Yahoo Finance 的非官方接口，可能延迟或暂时取不到。
