# Repository Management 模块（仓库管理）

模块化框架第 7 批已把本模块接入模块注册表。接入约定见 [基线核对与最小接入契约方案](../../docs/modular-framework-baseline-and-contract-2026-12-10.md) 第 5 节。

| 项目 | 内容 |
|---|---|
| 模块 ID | `repository-management` |
| 负责人 | 项目所有者 |
| 职责 | 在个人云端资料库中维护 GitHub 仓库信息：新增、编辑、删除、搜索、筛选、导入导出 JSON、清空 |
| 文件 | `repository-management.js`（`defer`）、`repository-management.css` |
| 入口 | `window.PlannerModules.register({ id: 'repository-management', mount: '#repository-management-dialog', init })`；没有注册表时直接调用 `init()` |
| 挂载点 | `index.html` 中的 `<dialog id="repository-management-dialog">`；入口按钮是 `#open-repository-management`（管理员工具） |
| 使用的公共能力 | 多语言：`ctx.i18n.getLanguage()`，取不到时回退到 `window.PlannerI18n`；界面文字在模块内的 `dictionaries`（zh/en/ja）里维护<br>登录信息：`ctx.auth.getAuth()`，取不到时回退到 `window.PlannerCompanyContext`<br>事件：`planner-language-change`；收到 `planner-auth-change` 时清空内存中的数据 |
| 挂载点和错误上报（迁移 R2） | 通过注册表启动时把 `ctx.root` 作为弹窗元素。云端失败在 `cloudRequest()` 里统一上报一次（`cloud-get` / `cloud-put`）：网络失败、限流、其他服务错误；云端数据无法识别时上报 `load`。未登录、项目不匹配、`AUTHENTICATION_FAILED`、`VALIDATION_ERROR` 属于用户或账号状态，不上报。界面提示不变。见 [契约差异表与试点方案](../../docs/modular-framework-contract-gap-and-pilot-2026-12-10.md) §12 |
| 数据归属 | 云端：Edge Function `company-api` 的 `/repositories`（GET/PUT），只连接慢慢计划自己的 Supabase 项目；本地不保存仓库数据 |
| 后端认证 | 使用 `getAuth()` 中的用户名和密码做 Basic 认证（见下方“已知问题”） |

## 测试

- E2E：`tests/e2e/repository-management-navigation.spec.js`、`tests/e2e/repository-management-bulk-clear.spec.js`。两者都属于 `validate-v10.13.yml` 的 `repository-navigation-e2e` 任务；该工作流**只能手动触发**（`workflow_dispatch`），推送时不会自动运行。

```powershell
npx playwright test tests/e2e/repository-management-*.spec.js
```

- 静态校验：`scripts/validate-v10.67.mjs`、`validate-v10.68.mjs`、`validate-v10.70.mjs`、`validate-module-registry.mjs`

## 已知问题

- `getAuth()` 返回明文密码，模块用它拼 Basic 认证头。这是系统级的安全事项，见 [第三批设计方案](../../docs/modular-framework-batch3-design-2026-12-10.md) 第 2.2 节。
