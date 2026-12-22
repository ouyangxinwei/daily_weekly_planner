# Planner 模块（慢慢计划）

模块化框架第 11a 批已把本模块接入注册表；第 11b 批把原来分散在脚本顶层的启动语句整理成按顺序调用的命名函数。设计见 [Planner 接入设计方案](../../docs/modular-framework-planner-design-2026-12-10.md)。

| 项目 | 内容 |
|---|---|
| 模块 ID | `planner` |
| 负责人 | 项目所有者 |
| 职责 | 页面主体：计划、工作、学习记录、整理、成绩、未来、备忘 7 个子模块的数据和界面；本地存储、备份导入导出、撤销；入口登录、云端同步；主题、发布说明、自动化测试状态 |
| 文件 | `planner-core.js`（普通同步脚本，**不要**改为 `defer` 或 ES module）、`planner-domain.js`（纯规则，导出 `window.PlannerDomain`，由 Planner Domain 重构负责） |
| 入口 | `planner-core.js` 末尾：`PlannerModules.register({ id: 'planner', mount: '#app-shell', startNow: true, init: startPlanner })`；没有注册表时直接调用 `startPlanner()` |
| 启动步骤 | `startPlanner` 按原来的顺序依次调用：`bindEntryActions`（整体同步、入口登录）→ `bindModuleSwitchAndTheme` → `connectCloudConfig`（`PlannerAuth.setConfigProvider`）→ `bindCloudSyncButtons` → `restoreSortOrder` → `bindCategoryManagement` → `installActionTracing` → `bindPlanControls` → `bindCloudAccount`（含退出）→ `startReleaseAndVersionInfo` → `bindAutomationTests` → `boot`（日志初始化、读取云端设置、健康检查、读取当前子模块、`load()`、迁移、渲染、每分钟定时刷新、注册 SW）。**注意：** `installActionTracing` 会把一批操作函数替换为带 AppLogger 追踪的版本；在它之前绑定的（分类管理里的 `confirmDeleteCategory`）用的是未追踪版本，在它之后绑定的用追踪版本。调整步骤顺序会改变这一点 |
| 启动时机 | `startNow` 让注册表在 `register()` 内同步调用 `startPlanner`，所以启动时机和原来一样：HTML 解析到这个脚本时立即执行，早于 Diary、`role-control.js`、`entry-flow.js`、Learning Meetings、Language Learning 和 Company |
| 挂载点 | `index.html` 中的 `<main id="app-shell">`（在 `planner-core.js` 之前）。通过注册表启动时，`startPlanner` 先保存 `ctx.root`，退出登录隐藏主界面时用它；没有注册表时回退到按 id 查找 |
| 错误上报 | 通过 `ctx.reportError` 上报本地存储问题：读取失败和数据无法识别记为 `load`，写入失败记为 `save`（共 5 处）。云端失败不经过它：上传、下载已各自写入 `AppLogger.error('Cloud', …)`，避免重复。没有注册表时只在页面上提示，和原来一样（2026-12-10 实施，用户页面验收通过） |
| 向公共能力提供 | `PlannerAuth.setConfigProvider(getCloudConfig)`（其他模块通过 `PlannerAuth.getAuth()` 取得 Supabase 配置）；`PlannerHealthCheck.init(...)`；`AppLogger.init(...)` |
| 事件 | 登录时 `PlannerAuth.announceSignedIn()`（`planner-cloud-authenticated`），退出时 `announceSignedOut()`（`planner-auth-change`）；监听 `planner-language-change` |
| 数据 | LocalStorage：`personal-planner:v1`、`personal-work:v1`、`personal-language:v1`、`personal-organizer:v1`、`personal-results:v1`、`personal-future:v1`、`personal-memo:v1`，以及 `personal-planner:*` 下的设置类 key；云端 RPC `planner_login`、`planner_get_data` 等 |

## 测试

- E2E：`planner`、`plan-user-journey`、`entry-flow`、`entry-flow-diagnostics`、`local-storage-fail-closed`、`module-workspaces-smoke`、`admin-workspace-navigation` 等。
- 静态校验：大量 `validate-v10.*.mjs` 直接检查 `planner-core.js` 的内容；`validate-module-registry.mjs` 检查注册和启动块。

## 已知问题和后续

- 第 11c 批（可选，未决定）：`window.PlannerI18n`、`window.AppLogger` 改为优先用 `ctx`。
- Planner Domain 第 6～10 批的页面验收已由用户确认通过（2026-12-10），见 [Planner Domain 重构专项交接](../../docs/planner-domain-refactoring-handoff-2026-12-10.md)。
