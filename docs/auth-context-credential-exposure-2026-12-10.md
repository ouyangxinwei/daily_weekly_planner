# 认证上下文中的密码暴露面分析（2026-12-10）

## 1. 目的与结论

本文记录对当前前端认证上下文的静态代码检查结果。它是一个需要单独跟踪的安全设计问题，不属于当前模块化重构或 E2E 测试修复批次。

**结论：** 当前 Planner 认证上下文在浏览器 JavaScript 运行时内保存普通字符串形式的用户名和密码，并通过公开的 `getAuth()` 返回给调用方。密码输入框的 UI 遮罩不等于内存加密；`Object.freeze()` 也不提供加密或保密能力。

这证明了密码在前端运行时中的可访问范围较广，**不等于已经证明密码被页面明文展示、上传给第三方或发生实际泄露**。

## 2. 代码位置与调用关系

### 2.1 核心实现

- 文件：[auth-context.js](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/auth-context.js)
- 关键行为：
  - `signIn(next)` 将 `username` 和 `password` 保存到会话对象。
  - `getAuth()` 返回配置以及会话中的 `username`、`password`。
  - 会话对象使用 `Object.freeze()`，但冻结对象不会加密其字段，也不会阻止有引用的代码读取字段。

### 2.2 模块访问路径

- 文件：[module-registry.js](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/module-registry.js)
- 注册表将认证上下文通过 `ctx.auth` 暴露给模块。
- 模块可通过 `ctx.auth.getAuth()` 取得认证信息。因此这不是仅限登录弹窗内部的变量，而是模块运行上下文提供的可访问能力。

### 2.3 登录和 RPC 路径

- 文件：[src/planner/planner-core.js](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/src/planner/planner-core.js)
- 初始登录流程读取登录表单中的用户名/密码，调用 `planner_login`，成功后调用 `PlannerAuth.signIn(...)`。
- 云端账号对话框也有独立登录路径。
- 部分云端 RPC 调用继续传递 `p_username` 和 `p_password`。因此不能只删除 `getAuth()` 中的密码字段就认为认证设计已完成修复；前后端认证契约需要一并评估。
- Agent 模块有独立的认证/密码处理路径，不应将其与 Planner Auth Context 混为一谈。

## 3. 三个概念必须区分

| 层次 | 当前观察 | 说明 |
|---|---|---|
| UI 展示 | 密码输入框使用密码类型遮罩 | 普通页面显示时不会直接显示输入字符 |
| 浏览器运行时存储 | 普通 JavaScript 字符串保存在会话对象中 | 不属于加密存储；同源可执行脚本在相应访问范围内可能读取 |
| 模块访问范围 | `ctx.auth.getAuth()` 返回用户名和密码 | 获得该上下文的模块代码可读取凭据 |

## 4. 风险边界

已确认：
- 密码以普通字符串形式保存在浏览器 JavaScript 运行时。
- `getAuth()` 会把密码作为返回对象字段提供。
- 模块注册上下文允许模块调用该方法。

尚未证明：
- 密码是否被某个模块显示在 UI。
- 密码是否被写入 LocalStorage、日志或其他持久化介质。
- 是否发生过第三方传输或实际泄露。
- 仅凭上述实现不能断言存在已发生的账号入侵。

浏览器 DevTools、浏览器扩展或同源脚本的访问能力取决于运行环境和权限；应把它视为前端凭据暴露面，而不是把尚未调查的泄露路径写成既成事实。

## 5. 建议的后续方向（未实施）

1. 评估由后端建立会话并签发短期、可撤销的访问凭据，前端只持有必要的会话 Token，而不是长期可复用密码。
2. 逐项盘点当前使用 `p_username` / `p_password` 的 RPC、数据库函数、RLS 与服务端认证逻辑。
3. 设计迁移兼容方案、会话过期/刷新、退出登录、权限校验和失败回退。
4. 删除或收窄 `getAuth()` 的敏感字段之前，必须先完成前后端契约设计和调用方盘点。
5. 安全修复应独立立项、分阶段实施并进行专门验证，不与 Planner Domain 或模块注册表重构混合提交。

## 6. 当前处理决定

- 当前不修改 `auth-context.js`、`module-registry.js`、`planner-core.js` 或数据库/RPC。
- 当前三项 E2E 修复只涉及测试脚本，与本安全事项分离。
- 将该问题登记为待进一步研究的安全技术债；恢复时先完成调用点和服务端认证契约盘点，再提出方案。

> 2026-12-10 用户决定：现有方式能用且不影响其他功能，暂时保持现状，以后优化。§7.4 的改造顺序保留作为以后的起点。

## 7. 调用点与服务端认证盘点（2026-12-10，只读）

本节回答 §4 中“尚未证明”的部分，并完成 §5 第 2 项的盘点。只读核对代码和仓库内的 SQL / Edge Function 源码，**没有改任何代码、数据库或 RPC**，也没有核对线上数据库实际部署的函数版本。

### 7.1 密码在前端的去向

| 问题 | 结论 | 依据 |
|---|---|---|
| 是否写入 LocalStorage | **否**。会话只在内存中；LocalStorage 只保存 Supabase `url` 和 `key`（`personal-planner:supabase-config:v1`） | `auth-context.js` 的 `session` 变量；`planner-core.js` `readCloudSettings` / `setItem(CONFIG_KEY, …)`；`SESSION_KEY` 已声明但没有读写 |
| 是否写入日志 | **否（按代码）**。`logger.js` 的 `sanitize` 按字段名屏蔽 password / token / authorization / session 等，字符串中的 `password=…` 也会被替换；模块上报只传错误消息 | `logger.js` 第 27、31～47 行；§10.1 上报规则 |
| 是否显示在界面 | 未发现。密码只出现在 `type="password"` 输入框 | `credential-fields.js` |
| 退出时是否清除 | Planner：`PlannerAuth.signOut()` 置空；Agent：对话框关闭时置空自己的 `auth` 并清空输入框 | `auth-context.js`、`agent-workspace.js` 第 37 行 |

### 7.2 前端调用点

| 模块 | 取得密码的方式 | 发送方式 | 服务端入口 |
|---|---|---|---|
| Planner | 登录表单；之后 `PlannerAuth.getSession()` | 请求体 `p_username` / `p_password` | RPC `planner_login`、`planner_get_data`、`planner_put_data` |
| Diary | `ctx.auth.getAuth()`（回退 `PlannerCompanyContext`） | 请求体 `p_username` / `p_password` | RPC `planner_diary_create/update/delete/list_day/list_week/search` |
| Company（website、business、records） | `ctx.auth.getAuth()` | `Authorization: Basic` | Edge Function `company-api` |
| Repository Management | `ctx.auth.getAuth()` | `Authorization: Basic` | `company-api` |
| Learning Meetings | `ctx.auth.getAuth()` | `Authorization: Basic` | `company-api`（资源 `learning_meetings_data`） |
| Agent | **自己的登录框**，不经过 `PlannerAuth` | `Authorization: Basic` | Edge Function `agent-api` |
| Stock | 不使用账号 | — | `stock-market-api` |
| Weather、AI 工作管理、外语学习 | 不使用云端账号（纯本地或公开 API） | — | — |

所以真正读取 `getAuth()` 密码的只有 4 个模块：Diary、Company、Repository Management、Learning Meetings；Planner 用 `getSession()`；Agent 独立。

### 7.3 服务端校验

| 入口 | 校验函数 | 限流 |
|---|---|---|
| `planner_login` / `planner_get_data` / `planner_put_data`（`docs/supabase-setup.sql`） | `planner_check_password`：`extensions.crypt`（bcrypt）比对 `planner_credentials.password_hash`；表开 RLS 并撤销 anon 权限，只开放这 3 个函数的执行权 | **没有**。登录锁定在 V10.2 移除（`migration_V10.2_remove_login_lockout.sql` 删除了 `planner_login_attempts`） |
| Diary RPC（`20261121000357_development_diary_v1.sql`） | 同上，`planner_check_password`；函数为 `security definer` | 没有 |
| `company-api` | 解析 Basic 头（用户名 ≤ 80、密码 ≤ 200 字符），调用 `company_verify_credentials`；检查来源白名单 `ALLOWED_ORIGINS` | 有：`company_consume_ip_rate_limit`（IP 经 HMAC 处理） |
| `agent-api` | 同样解析 Basic 头并调用 `company_verify_credentials` | 有：同一个限流函数 |
| `learning_meetings_*` / `ai_work_management_*` SQL 函数 | `company_verify_credentials` | 由调用它的 Edge Function 决定 |
| `ai-work-management-api` | 有 Basic 解析代码，但当前前端没有调用 | — |

### 7.4 盘点得出的结论

1. 密码**每次请求都发送**，服务端每次都用 bcrypt 重新校验，没有会话或令牌。因此只删掉 `getAuth()` 的 password 字段会让 Diary、Company、Repository Management、Learning Meetings 全部无法访问云端，必须先有替代凭据。
2. 已证明的暴露面限于“内存中 + 发往自己的 Supabase 项目”：没有持久化、没有写日志、没有显示。§4 的风险判断不变，但范围可以收窄。
3. **新发现**：Planner / Diary 的 RPC 直接对 anon 开放且没有限流，可被反复尝试密码；Edge Function 一侧有 IP 限流。这比 `getAuth()` 暴露更直接，建议作为 P-015 的第一项处理（需要改数据库，需用户批准）。
4. 存在两个校验函数：`planner_check_password` 和 `company_verify_credentials`。改成令牌时两套都要改，或者先统一。
5. 改动顺序建议：① 给 Planner / Diary RPC 加限流 → ② 服务端签发短期令牌（RPC 和 Edge Function 都接受）→ ③ 4 个模块改用令牌 → ④ 最后收窄 `getAuth()`。每一步都涉及数据库或 Edge Function，**都需要用户批准后才能做**。

## 8. 关联文档

- [模块化框架重构总方案与交接](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/modular-framework-refactoring-handoff-2026-12-10.md)
- [E2E Run #217 失败分析与后续验证记录](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/e2e-run-217-analysis-and-followup-2026-12-10.md)
- [未完成事项总表](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/project-management/pending-work.md)

---
最后更新：2026-12-10（新增 §7 盘点）
