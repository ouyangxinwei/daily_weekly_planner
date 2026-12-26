# 03-02 登录与入口

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `eea5ffa`（2026-12-25）
- 代码：`auth-context.js`、`credential-fields.js`、`entry-flow.js`、`role-control.js`（两版同名），登录请求在 `planner-core.js`
- 本文只记录现有认证方式，不提出修改。改变认证或权限须另行批准

## 1. 分工

| 部分 | 职责 |
|---|---|
| Planner Core | 向 Supabase 验证账号；决定何时登录、登出 |
| `auth-context.js` | 在内存中保存登录状态，提供给其他模块 |
| `entry-flow.js` | 入口选择、登录页和工作区之间的切换 |
| `credential-fields.js` | 需要时才生成密码输入框，用完清除 |
| `role-control.js` | 保存和应用界面模式 |

登录请求留在 Planner 是历史原因。目标是移到平台层，但这涉及认证，须单独批准。

## 2. 登录状态

`window.PlannerAuth`：

| 方法 | 使用方 | 说明 |
|---|---|---|
| `signIn({ username, password })` | Planner | 保存到内存 |
| `signOut()` | Planner | 清除 |
| `getSession()`、`isSignedIn()` | Planner、`ctx.auth` | 读取状态 |
| `getAuth()` | 云端模块 | 返回连接配置、账号和**明文密码**；未登录时为 `null` |
| `setConfigProvider(fn)` | Planner | 提供 Supabase 连接配置 |
| `announceSignedIn()`、`announceSignedOut()` | Planner | 发出事件 |

- 登录状态只在内存中，刷新或离开页面后需要重新登录。
- `window.PlannerCompanyContext.getAuth()` 是兼容别名。`ctx.auth.getAuth()` 每次都通过它读取，因为 E2E 会替换它来注入测试账号，**不能冻结或删除**。
- Agent 模块不使用这里的状态，有自己的登录；重构版在主应用登出时同时断开 Agent。

| 事件 | 时机 | 接收方 |
|---|---|---|
| `planner-cloud-authenticated` | 在入口页登录成功 | 入口流程 |
| `planner-auth-change` | 登出 | 入口流程、Company、Diary、Learning Meetings、Repository Management、AI Management（关闭窗口）、Agent（只在重构版） |

在“账号与同步”窗口中登录时，只更新登录状态，不发出事件。其他模块不会收到通知，要等用户重新打开或刷新才会读取数据；对各模块的影响尚未逐一实测。

## 3. 入口流程

```text
入口选择 ──选个人/管理员──→ 登录页 ──验证成功──→ 工作区
   ↑                          │返回              │登出
   └──────────────────────────┴──────────────────┘
```

- 三个页面区域：`#entry-screen`、`#access-form`、`#app-shell`。
- 进入工作区后发出 `planner-workspace-entry`，`detail.role` 为界面模式。目前没有接收方。
- 管理员模式进入时会清除 `data-workspace`。
- 工作区里的两个退出按钮都转发到 `#sync-logout`，登出处理只有一处。

### 界面模式

`window.PlannerRole` 把 `personal` 或 `admin` 保存在 `planner:user_role`，并写入 `<html data-role>`。

**界面模式不是权限。** 任何能登录的人都可以选择管理员入口。真正的访问控制在 Supabase 的 RPC 和 Edge Function 中。

### 密码输入框

登录表单和同步密码框只在打开时生成，关闭或登录后删除，避免浏览器的密码管理器扫描未使用的表单。

## 4. 从 Project Hub 返回

2026-12-25 按所有者决定，Project Hub 在新标签页打开（链接带 `target="_blank" rel="opener"`），**待所有者验收**：

- 主应用不离开，登录状态和正在编辑的内容都保留。
- 在 Project Hub 点击返回时，切换到主应用并关闭本标签页。主应用已关闭，或直接打开 Project Hub 时，返回链接打开 `index.html`，照常要求登录。
- 原来的 `index.html?return=workspace` 和 `sessionStorage` 记录已删除：它只恢复显示，不恢复登录，使页面看起来像已登录。

重构版没有包含原来的返回逻辑，不需要移植；切换时保留链接的两个属性即可。

## 5. 重构版的其他差异

| 项目 | 差异 |
|---|---|
| 入口诊断日志 | 默认不输出，设置 `window.__PLANNER_ENTRY_DEBUG__ = true` 后才输出；正式版每次都输出 |
| `signIn()` | 参数不是对象时抛出明确错误 |
| 缺少页面元素时 | 跳过，不报错 |
| 文案 | 个人和管理员文字集中到一个表 |
| 验证中关闭登录表单或“账号与同步”窗口 | 之后到达的回应忽略，保持未登录。正式版仍会记下登录状态并报脚本错误 |
| 验证中重复提交 | 只发送一次请求 |
| 登录请求网络失败 | 用当前语言说明（其他 Supabase 请求同样），不再显示英文原文 |

网页端不计算失败次数，每次都由数据库函数判断。以上由[平台层页面测试](../../dev/tests/platform/platform.page.js)覆盖（模拟云端）。

## 6. 安全限制

- `getAuth()` 向模块提供明文密码，云端请求以 Basic 认证发送。改用令牌需要后端配合，见[专项分析](../../../docs/auth-context-credential-exposure-2026-12-10.md)。
- 密码不得写入存储、日志、URL 或备份。
- 登录页显示“连续输错 5 次暂停 10 分钟”，但仓库中的 SQL 已移除该限制，线上状态待核验，见[云端接口](../06-interfaces/01-cloud-apis.md)。
- `planner-core.js` 中的 `personal-planner:supabase-session:v1` 只有定义，没有读写，可在拆分 Planner 时清理。
