# platform（重构版）

状态：代码完成，重构版页面已使用，**未接入正式系统**。原实现为仓库根目录同名 `.js`，仍是唯一生效版本。测试范围见[测试说明](../../tests/README.md)。下面按批次写的记录中，“未测试”是当时的状态。

| 文件 | 原实现 | 对外接口（保持不变） |
|---|---|---|
| `module-registry.js` | `module-registry.js` | `window.PlannerModules` |
| `workspace-shell.js` | `workspace-shell.js` | `window.PlannerWorkspace`、事件 `planner-workspace-change` |
| `auth-context.js` | `auth-context.js` | `window.PlannerAuth`、`window.PlannerCompanyContext` |
| `role-control.js` | `role-control.js` | `window.PlannerRole` |
| `credential-fields.js` | `credential-fields.js` | `window.PlannerCredentialFields` |
| `entry-flow.js` | `entry-flow.js` | 事件 `planner-workspace-entry` |
| `theme.js`、`release-info.js`、`automation-status.js`、`github.js` | `planner-core.js` 的一部分 | 无；由 `app-bootstrap.js` 启动 |
| `i18n.js` | `i18n.js` | `window.PlannerI18n`；增加 `addTexts()`，模块用它登记自己的翻译 |
| `shared/` | 多个模块内的重复实现 | `escapeHtml`、`basicToken`、`PROJECT_URL`、`functionUrl`、`WORKSPACES` |

本批已将 `i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js` 移入重构工作区，保留现有全局 API 与运行逻辑；由 `app-bootstrap.js` 按旧宿主页顺序加载。

## 加载顺序（制作重构版宿主页时必须遵守）

这些文件是 ES 模块，执行时间晚于普通脚本。宿主页须先加载平台模块，再加载业务模块；顺序为
`module-registry → workspace-shell → auth-context → credential-fields → role-control → entry-flow`。
不能再有普通脚本在加载阶段依赖这些全局对象（例如现有的 `planner-core.js`）。


## 本批迁移说明（WP-02b，2026-12-25）

- 新增：`i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js`、`bootstrap.js`（`bootstrap.js` 没有页面使用，2026-12-26 删除）。
- 四个既有脚本按当前仓库根目录源码复制到独立工作区，并添加来源说明；未修改词典、存储 Key、IndexedDB schema、日志字段、Supabase 检查、GitHub Actions 查询或公开全局 API。
- 当前仅供 Recode 宿主页后续接入；不得与根目录原脚本同时加载。正式入口、`index.html`、`sw.js` 和缓存清单均未修改。
- 状态：代码已写入，**未测试、未构建、未接入正式页面**。动态加载时序、页面 DOM 兼容性及 ES module 执行环境待后续统一验证。


## WP-04a｜宿主启动诊断

- `app-bootstrap.js` 保留既有模块导入顺序，增加逐步骤加载记录和顶层启动状态。
- 开发宿主诊断接口：`window.PlannerRecodeBootstrap.getStatus()`、`getSteps()`。
- 状态变化事件：`recode-bootstrap-state`；事件 detail 为冻结快照。
- 诊断仅用于 Recode 开发宿主，不改变业务模块 API 或初始化顺序。
- 未测试、未构建、未运行页面；不可据此认定启动流程已验证。


## WP-03d｜模块生命周期诊断

- `PlannerModules.list()` 保留原字段，并追加 `registeredAt`、`startedAt`、`failedAt`、`lastActionAt`、`lastLifecycleAction`、`lastError`。
- 初始化失败记录失败时间和错误摘要；activate/deactivate 错误作为最近错误记录，不改变 started 状态。
- 不暴露模块 ctx、认证信息或业务数据。未测试、未构建、未运行页面。


## WP-03e｜共享 DOM 构造

- 新增 `shared/dom.js`，提供 `createElement(tag, attrs, children)`：动态文本写入 `textContent`，事件属性注册为监听器，其余属性通过 `setAttribute` 设置。
- Learning Meetings 原有 `h()` 作为兼容导出保留，内部改为复用共享实现；Repository Management 的 option、统计项、标签和按钮构造也改为复用该实现。
- 两个模块的既有调用形式、标签结构、属性、事件名和子节点顺序保持不变；静态 HTML shell 不在本次改动范围。
- 本次只统一 DOM 节点构造，不触碰数据、存储、API、认证或模块生命周期。未测试、未构建、未运行页面。


## WP-04b｜业务模块整合映射

- 参见 [模块注册、挂载与生命周期映射](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/01ReCode/reports/module-integration-map.md)。
- 该清单基于当前 Recode 源码记录各模块 id、mount、workspace、hook、ctx 消费方式和 bootstrap 顺序。
- 特别标记 Weather 的 IIFE 双启动路径、Company 三部分固定初始化顺序，以及 Learning Meetings 的 Planner 兼容出口。
- 映射是静态源码事实，不代表浏览器运行、模块接入或生命周期测试已完成。


## WP-02c｜运行日志面板复用共享 DOM 工厂

- `runtime-logs.js` 的私有 `node(tag, className, value)` helper 改为复用 `shared/dom.js` 的 `createElement()` 创建节点；本地 wrapper 保留原文本赋值判断与 coercion。
- 日志面板原有节点、class、调用点、事件、筛选、详情、导出及 AppLogger 使用不变。
- 不改日志字段、IndexedDB、全局 API 或存储行为。仅开发副本修改；未测试、未构建、未运行页面。


## WP-02d｜健康检查面板复用共享 DOM 工厂

- `health-check.js` 的结果列表渲染改为通过本地 `node()` wrapper 复用 `shared/dom.js` 的 `createElement()`。
- 保留 className 判断、`value !== undefined` 文本赋值、链接属性设置、DOM 层级和追加顺序；仅替换节点创建方式。
- 不改检查顺序、Supabase 只读请求、IndexedDB probe、Service Worker、GitHub Actions 查询、业务数据或日志字段。未测试、未构建、未运行页面。
