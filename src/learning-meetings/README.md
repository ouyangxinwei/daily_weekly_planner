# Learning Meetings 模块（学习会议）

已在模块化框架第 6 批接入模块注册表。接入约定见 [基线核对与最小接入契约方案](../../docs/modular-framework-baseline-and-contract-2026-12-10.md) 第 5 节。

| 项目 | 内容 |
|---|---|
| 模块 ID | `learning-meetings` |
| 负责人 | 待指定 |
| 职责 | 记录想参加的学习会议、讲座和展会，可以导出 .ics。支持 AI 辅助按月导入，以及按形式、费用、地区筛选 |
| 文件 | `learning-meetings.js`、`learning-meetings.css` |
| 入口 | `window.PlannerModules.register({ id: 'learning-meetings', mount: '#learning-meetings-workspace', init })`；页面没有注册表时直接调用 `init()` |
| 挂载点 | `index.html` 中的 `<section id="learning-meetings-workspace">`（默认 `hidden`），入口按钮 `#open-learning-meetings`；打开后给 `body` 加上 `learning-meetings-mode` |
| 使用的公共能力 | 多语言：`ctx.i18n.getLanguage()`，拿不到时回退到 `window.PlannerI18n`；界面文案在模块内的 `dictionaries`（zh/en/ja）里维护<br>事件：收到 `planner-language-change` 时重新渲染；收到 `planner-auth-change` 时关闭模块 |
| 数据归属 | LocalStorage `planner:learning_meetings`，只由本模块读写；靠 JSON 导出/导入在设备之间迁移。云端表 `learning_meetings_data` 和 company-api 的 `/learning-meetings` 路由仍保留在仓库中，但不使用 |
| 对外接口 | `window.PlannerLearningMeetings = { toIcs, normalize, parseImport, aiPrompt, closeWorkspace }`。它在脚本加载时就会定义，不等 `init`，因为 `planner-core.js` 切换模块时会调用 `closeWorkspace()` |

## 测试

- E2E：`tests/e2e/learning-meetings-smoke.spec.js` 在推送到 main 且本模块文件或 `index.html` 有变更时，由 `.github/workflows/learning-meetings-smoke.yml` 自动运行。`tests/e2e/learning-meetings.spec.js` 只在手动触发 `validate-v10.13.yml`（`workflow_dispatch`）时运行

```powershell
npx playwright test tests/e2e/learning-meetings.spec.js tests/e2e/learning-meetings-smoke.spec.js
```

- 静态校验：`node scripts/validate-module-registry.mjs`

## 已知问题和后续

- 模块仍然直接给主系统的工作区按钮（`[id^="workspace-"]`）绑定点击事件，用来关闭自己。以后可以改成监听 `planner-workspace-change` 事件，但关闭的时机会从“切换之前”变成“切换之后”，需要单独验收。
- 模块切换（`module-diary` 等）仍然由 Planner 管理，和本模块之间是直接调用。
