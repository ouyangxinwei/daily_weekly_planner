# platform（重构版）

状态：代码完成，**未接入正式系统，未做页面测试**。原实现为仓库根目录同名 `.js`，仍是唯一生效版本。

| 文件 | 原实现 | 对外接口（保持不变） |
|---|---|---|
| `module-registry.js` | `module-registry.js` | `window.PlannerModules` |
| `workspace-shell.js` | `workspace-shell.js` | `window.PlannerWorkspace`、事件 `planner-workspace-change` |
| `auth-context.js` | `auth-context.js` | `window.PlannerAuth`、`window.PlannerCompanyContext` |
| `role-control.js` | `role-control.js` | `window.PlannerRole` |
| `credential-fields.js` | `credential-fields.js` | `window.PlannerCredentialFields` |
| `entry-flow.js` | `entry-flow.js` | 事件 `planner-workspace-entry` |
| `shared/` | 多个模块内的重复实现 | `escapeHtml`、`basicToken`、`PROJECT_URL`、`functionUrl`、`WORKSPACES` |

尚未重构：`i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js`。

## 加载顺序（制作重构版宿主页时必须遵守）

这些文件是 ES 模块，执行时间晚于普通脚本。宿主页须先加载平台模块，再加载业务模块；顺序为
`module-registry → workspace-shell → auth-context → credential-fields → role-control → entry-flow`。
不能再有普通脚本在加载阶段依赖这些全局对象（例如现有的 `planner-core.js`）。
