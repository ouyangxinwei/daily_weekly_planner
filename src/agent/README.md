# Agent 模块（Agent 管理）

模块化框架第 9 批已把本模块接入模块注册表。接入约定见 [基线核对与最小接入契约方案](../../docs/modular-framework-baseline-and-contract-2026-12-10.md) 第 5 节。

| 项目 | 内容 |
|---|---|
| 模块 ID | `agent` |
| 负责人 | 待指定 |
| 职责 | 管理 Agent 任务：创建任务、创建 Run、分步执行（每次最多 5 个 Step）、暂停和恢复、查看执行步骤和汇总报告 |
| 文件 | `agent-workspace.js`（`defer` 加载）、`agent-workspace.css` |
| 入口 | `window.PlannerModules.register({ id: 'agent', mount: '#agent-workspace-dialog', init })`；没有注册表时直接调用 `init()` |
| 挂载点 | `index.html` 中的 `<dialog id="agent-workspace-dialog">`。入口按钮 `#open-agent-workspace` 在管理员工具里；管理员子工作区脚本会把该对话框移到管理面板中显示 |
| 使用的公共能力 | 不使用 i18n（界面文字固定为中文），也不使用 `ctx.auth`。Agent 有**自己的登录**：在对话框里输入 agent-api 的账号和密码，凭据只保存在本模块的内存中，关闭对话框后清除 |
| 数据归属 | 云端 Edge Function `agent-api`（`/agent/tasks`、`/agent/runs/...`），使用 Basic 认证；本地不保存数据 |

## 测试

- E2E：**没有**专用 E2E，只能靠页面验收。
- 后端冒烟测试：见 [scripts/README.md](../../scripts/README.md) 中的 Agent API 冒烟测试。
- 静态校验：`node scripts/validate-module-registry.mjs`

## 已知问题

- 没有前端 E2E。建议以后补一个用例：在模拟的 agent-api 上跑通“连接 → 任务列表 → 创建 Run → 执行”。
- 密码以 Basic 认证的方式发给 agent-api。与主系统 `getAuth()` 的明文密码问题同属系统级安全事项，见 [第三批设计方案](../../docs/modular-framework-batch3-design-2026-12-10.md) 第 2.2 节。
