# AI Management 模块（AI 工作管理）

已接入模块注册表（模块化框架第 4 批）。接入约定见 [基线核对与最小接入契约方案](../../docs/modular-framework-baseline-and-contract-2026-12-10.md) 第 5 节。

| 项目 | 内容 |
|---|---|
| 模块 ID | `ai-management` |
| 负责人 | 待指定 |
| 职责 | 管理 AI 工具清单：分类、1～5 星评分、显示或隐藏、搜索排序、JSON 导入导出 |
| 文件 | `ai-management-workspace.js`（带 `defer`）、`ai-management-workspace.css` |
| 入口 | `window.PlannerModules.register({ id: 'ai-management', mount: '#aiwm-app', init })`；页面上没有注册表时直接调用 `init()` |
| 挂载点 | `index.html` 中的 `<section id="ai-management-workspace-root">` 下的 `<div id="aiwm-app">`；`html[data-workspace="ai"]` 时显示 |
| 使用的公共能力 | 多语言：`ctx.i18n.t()`，取不到时回退到 `window.PlannerI18n`<br>工作区：`ctx.workspace.current()`，取不到时回退到 `window.PlannerWorkspace`<br>事件：`planner-language-change`、`planner-workspace-change` |
| 数据归属 | LocalStorage `planner:ai-work-management:v1`（schema 2），只由本模块读写；通过 `storage` 事件同步其他标签页 |
| 后端 | 无 |

## 测试

- E2E：`tests/e2e/ai-management-workspace.spec.js`

```powershell
npx playwright test tests/e2e/ai-management-workspace.spec.js
```

- 静态校验：`node scripts/validate-module-registry.mjs`

## 说明

- 所有副作用（DOM 事件监听、`load()`、`render()`）都在 `init(ctx)` 中执行；顶层只定义函数和状态。
- 如果 `init` 抛出异常，注册表会捕获并记录日志，模块状态显示为 `failed`，不影响其他模块启动。
