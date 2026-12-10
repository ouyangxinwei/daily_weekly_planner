# Weather 模块（东京 · 横滨天气）

模块化框架试点模块。接入契约见 [模块化框架基线核对与最小接入契约方案](../../docs/modular-framework-baseline-and-contract-2026-12-10.md) 第 5 节。

| 项目 | 内容 |
|---|---|
| 模块 ID | `weather` |
| 负责人 | 待指定 |
| 职责 | 显示东京、横滨未来 7 天天气和“适合外出”排序，10 分钟缓存，失败时回退到离线缓存 |
| 文件 | `weather-dashboard.js`、`weather-dashboard.css` |
| 入口 | `window.PlannerModules.register({ id: 'weather', mount: '#weather-dashboard', init })`；注册表不存在时回退为原来的 `DOMContentLoaded` 启动 |
| 挂载点 | `index.html` 中的 `<section id="weather-dashboard">`，以及内部的 `data-weather-status`、`data-weather-time`、`data-weather-refresh`、`data-weather-cities` |
| 使用的公共能力 | 只用模块注册表；不使用 i18n、认证或工作区事件（界面文字固定为中文） |
| 数据归属 | LocalStorage `planner:weather-dashboard:v2`（`{ fetchedAt, data }`），只由本模块读写 |
| 后端 | 公共 API `https://api.open-meteo.com/v1/forecast`，不需要认证 |
| 离线缓存 | `sw.js` 的 `APP_FILES` 包含本模块的 JS 和 CSS |

## 测试

- E2E：`tests/e2e/weather-dashboard.spec.js`（3 个用例：渲染、缓存复用和手动刷新、离线回退）

```powershell
npx playwright test tests/e2e/weather-dashboard.spec.js
```

- 静态校验：`node scripts/validate-v10.39.mjs`（天气功能）、`node scripts/validate-module-registry.mjs`（注册表接入）

## 已知问题

- 界面文字没有多语言支持。
- 城市列表写死在代码里。
