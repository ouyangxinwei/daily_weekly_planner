# platform（平台层）

公共能力和应用启动。`index.html` 用 `<script type="module">` 加载 `app-bootstrap.js`。设计见[平台设计](../../design/README.md)，测试范围见[测试说明](../../tests/README.md)。

| 文件 | 职责与对外接口 |
|---|---|
| `app-bootstrap.js`、`startup-steps.js` | 按顺序加载各模块，完成后注册 `sw.js`；某项功能加载失败时继续启动并提示 |
| `module-registry.js` | `window.PlannerModules` |
| `workspace-shell.js` | `window.PlannerWorkspace`、事件 `planner-workspace-change` |
| `auth-context.js` | `window.PlannerAuth`、`window.PlannerCompanyContext` |
| `role-control.js` | `window.PlannerRole` |
| `credential-fields.js` | `window.PlannerCredentialFields` |
| `entry-flow.js` | 事件 `planner-workspace-entry` |
| `theme.js`、`release-info.js`、`automation-status.js` | 主题、版本信息、自动化测试结果窗口，由 `app-bootstrap.js` 启动 |
| `github.js` | 访问 GitHub 接口的公共代码 |
| `i18n.js` | `window.PlannerI18n`；模块用 `addTexts()` 登记自己的翻译 |
| `logger.js`、`runtime-logs.js`、`health-check.js` | 运行日志和健康检查 |
| `shared/` | `createElement`、`escapeHtml`、`basicToken`、`PROJECT_URL`、`functionUrl`、`WORKSPACES` |

## 加载顺序

顺序写在 `app-bootstrap.js` 的 `STEPS` 中。这些文件是 ES 模块，执行时间晚于普通脚本，所以不能有普通脚本在加载阶段依赖这些全局对象。

## 诊断

- 启动状态：`window.PlannerRecodeBootstrap.getStatus()`、`getSteps()`，状态变化时发出事件 `recode-bootstrap-state`。
- 模块状态：`window.PlannerModules.list()`，含启动和失败时间、最近一次操作和错误摘要；不暴露模块 `ctx`、认证信息或业务数据。
