# AI Management 模块（AI 工作管理）

已接入模块注册表（模块化框架第 4 批）。接入约定见 [基线核对与最小接入契约方案](../../docs/modular-framework-baseline-and-contract-2026-12-10.md) 第 5 节。

| 项目 | 内容 |
|---|---|
| 模块 ID | `ai-management` |
| 负责人 | 项目所有者 |
| 职责 | 管理 AI 工具清单：分类、1～5 星评分、显示或隐藏、搜索排序、JSON 导入导出 |
| 文件 | `ai-management-workspace.js`（带 `defer`）、`ai-management-workspace.css` |
| 入口 | `window.PlannerModules.register({ id: 'ai-management', mount: '#aiwm-app', init })`；页面上没有注册表时直接调用 `init()` |
| 挂载点 | `index.html` 中的 `<section id="ai-management-workspace-root">` 下的 `<div id="aiwm-app">`；`html[data-workspace="ai"]` 时显示 |
| 使用的公共能力 | 多语言：`ctx.i18n.t()`，取不到时回退到 `window.PlannerI18n`<br>工作区：`ctx.workspace.current()`，取不到时回退到 `window.PlannerWorkspace`<br>事件：`planner-language-change`<br>生命周期（L2 试点，2026-12-10）：注册时声明 `workspace: 'ai'` 和 `activate`，切回 AI 工作区时由注册表调用 `activate` 重新渲染；模块自己不再监听 `planner-workspace-change`（没有注册表的旧启动方式仍保留自己的监听） |
| 挂载点和错误上报（迁移 R1） | 通过注册表启动时把 `ctx.root` 作为根元素（与 `#aiwm-app` 是同一元素）。本地数据加载、保存、导出失败时调用 `ctx.reportError(error, 'load' / 'save' / 'export')` 写入 AppLogger；没有注册表时仍写 `console.error`。导入的文件不合格属于用户错误，只提示，不上报。见 [契约差异表与试点方案](../../docs/modular-framework-contract-gap-and-pilot-2026-12-10.md) §11 |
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
