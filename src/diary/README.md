# Diary 模块（开发日记）

已接入模块注册表（模块化框架第 5 批）。接入约定见 [基线核对与最小接入契约方案](../../docs/modular-framework-baseline-and-contract-2026-12-10.md) 第 5 节。

| 项目 | 内容 |
|---|---|
| 模块 ID | `diary` |
| 负责人 | 项目所有者 |
| 职责 | 记录开发日记，提供周视图、日视图、关键词和分类搜索，支持新增、编辑、删除 |
| 文件 | `diary.js`、`diary.css` |
| 入口 | `window.PlannerModules.register({ id: 'diary', mount: '#development-diary', init })`；注册表不存在时，改在 `DOMContentLoaded` 后调用 `init()` |
| 挂载点 | `index.html` 中的 `<section id="development-diary">`，以及 `#diary-dialog` 和 `#diary-form`。入口按钮是计划工作区的 `#module-diary`，点击后给 `body` 加上 `diary-mode` |
| 使用的公共能力 | 多语言：`ctx.i18n.t()` 和 `getLanguage()`，取不到时回退到 `window.PlannerI18n`<br>登录信息：`ctx.auth.getAuth()`，取不到时回退到 `window.PlannerCompanyContext`<br>事件：`planner-language-change`、`planner-auth-change`（处于日记模式时会重新加载） |
| 挂载点和错误上报（迁移 R2） | 通过注册表启动时使用 `ctx.root`，按 id 查找只留给没有注册表的启动方式。云端失败在 `rpc()` 里统一上报一次：网络失败和服务返回错误时调用 `ctx.reportError(error, '<RPC 名>')`（如 `planner_diary_list_week`）；返回数据格式不对（`load`）、保存结果为空（`save`）也上报。“未登录”是用户状态，不上报。日志只记错误消息，不含账号、密码或日记内容。见 [契约差异表与试点方案](../../docs/modular-framework-contract-gap-and-pilot-2026-12-10.md) §12 |
| 数据归属 | 云端 RPC：`planner_diary_list_week`、`planner_diary_list_day`、`planner_diary_search`、`planner_diary_create`、`planner_diary_update`、`planner_diary_delete`；本地不保存日记数据 |
| 对外接口 | `window.DevelopmentDiary.refresh()` |

## 测试

- E2E：`tests/e2e/development-diary.spec.js`。用例在页面加载后覆盖 `window.PlannerCompanyContext` 来注入测试凭据；`ctx.auth.getAuth()` 每次调用都会读取这个别名，所以覆盖仍然有效。

```powershell
npx playwright test tests/e2e/development-diary.spec.js
```

- 静态校验：`node scripts/validate-module-registry.mjs`

## 已知问题

- `getAuth()` 返回的结果中包含明文密码，模块用它调用 RPC。这是系统级的安全事项，见 [第三批设计方案](../../docs/modular-framework-batch3-design-2026-12-10.md) 第 2.2 节，不在本模块内处理。
