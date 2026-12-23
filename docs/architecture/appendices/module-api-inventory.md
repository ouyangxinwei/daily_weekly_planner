# 附件 C：模块 API、RPC、Edge Function 与事件清单

- 日期：2026-12-16
- 对应主文档：[V2 总体架构设计书](../slowly-planner-v2-architecture.md)
- 性质：静态仓库审查初稿；端点、参数、认证和部署状态须 R0 对照代码/生产只读核验。

## 1. 当前服务接口盘点

| 服务域 | 接口/资源 | 调用方 | 当前用途 | V2 归属建议 |
|---|---|---|---|---|
| Planner Auth/Data | `planner_login`, `planner_get_data`, `planner_put_data` RPC | Planner | 登录验证、云端分区读取/写入 | Planner API adapter + Auth platform |
| Diary | `planner_diary_create`, `planner_diary_update`, `planner_diary_delete`, `planner_diary_list_day`, `planner_diary_list_week`, `planner_diary_search` | Diary | 日记 CRUD、按日/周读取、搜索 | Diary public API |
| Company API | `/auth/verify`, `/repositories`, `/learning-meetings`, `/records`, `/files/*` 等（以当前路由源码为准） | Company、Repository、可能的 Learning Meetings | 公司记录、仓库资料、会议预留/相关数据、附件 | Company domain API；共享资源另立契约 |
| Agent API | Task/Run/Step 路由（实际端点需 R0 逐条列全） | Agent | Agent 任务和执行记录 | Agent domain API |
| AI Work Management API | 云端快照路由（当前是否仍被使用需复核） | AI Work Management | 历史/现行快照读写 | 模块私有 API 或移除遗留 |
| Stock Market API | Stock Edge Function | Stock | 行情查询 | Stock API adapter |
| Weather | Open-Meteo 公共 API | Weather | 天气/预报 | Weather external API adapter |

本表是服务域级别清单，不是完整 OpenAPI。R0 必须补充 method、path、request/response schema、认证、权限、错误码、分页、幂等、限流和部署版本。

## 2. 当前前端耦合与全局服务

| 全局/内部能力 | 当前用途/风险 | V2 处理 |
|---|---|---|
| `PlannerAuth` | 登录、配置和可能的密码字段传递 | 替换为不暴露密码的 session/auth capability；后端重新授权 |
| `PlannerI18n` | 多语言 | Platform i18n service |
| `PlannerWorkspace` | 工作区状态和切换 | App Shell / Platform navigation |
| `PlannerModules` | 模块注册与启动 | Module Host / Registry |
| `AppLogger` | 日志 | Platform structured logger |
| `PlannerHealthCheck` | 健康检查 | Platform diagnostics；业务模块可声明健康探针 |
| Company 全局对象 | Company 子组件间调用 | Company 域内显式 API/事件 |
| CustomEvent | 跨模块/组件通知 | 版本化事件契约 |

迁移期间可提供兼容 facade，但新模块不得继续新增对这些全局对象的直接依赖。全局对象实际定义和使用点须 R0 搜索确认。

## 3. 当前 6 个自定义事件

以下为 0002 评审时开发者静态检查得到的事件台账；R0 应按最新 main 复核，不建设 Event Bus。

| 事件 | 发布者 | 接收者 | Payload |
|---|---|---|---|
| `planner-cloud-authenticated` | `auth-context.js` | `entry-flow.js` | 无 |
| `planner-auth-change`（仅退出登录时） | `auth-context.js` | 入口、Company、Diary、学习会议、仓库管理 | 无 |
| `planner-language-change` | `i18n.js` | 多数模块 | `language`、`locale` |
| `planner-workspace-change` | `workspace-shell.js` | 模块注册表 | 无 |
| `planner-workspace-entry` | `entry-flow.js` | 未发现接收者 | `role` |
| `company-business-tab-change` | Company 内部 | Company 内部 | `tab` |

R0 仅需补齐触发时机、实际订阅点、同步/异步行为和错误处理；不得为了这 6 个事件引入通用事件总线。

## 4. V2 API 契约规范

### 4.1 HTTP API

- API 可能跨域；以各接口实际 origin、method 和认证方式为准，不笼统称为同源 API。
- 当前阶段先盘点真实 API/RPC，不要求统一生成 OpenAPI 客户端；只有 iOS/其他技术栈出现实际共享需求时，再定义所需契约。
- API 必须明确 method/path、请求/响应 schema、权限、错误码、分页、幂等和版本。
- 不向客户端返回内部堆栈、密码、service_role 或长期 Token。
- 写操作应具备明确的资源 owner 和权限校验。

### 4.2 事件 envelope

建议结构：

```json
{
  "type": "planner.plan.updated",
  "version": 1,
  "eventId": "uuid",
  "occurredAt": "2026-12-16T00:00:00Z",
  "producer": "planner",
  "payload": {}
}
```

此结构是设计建议，待 R1 结合真实事件确认字段。跨窗口/iframe 消息还必须验证 origin、schema 和 request correlation ID。

### 4.3 错误模型

建议统一字段：

```json
{
  "code": "RESOURCE_NOT_FOUND",
  "message": "Requested resource was not found.",
  "retryable": false,
  "details": {}
}
```

对外 message 不得包含敏感数据；内部日志使用 correlation ID 关联诊断信息。

## 5. 认证与授权风险

静态审查发现现有认证上下文可能向模块提供含密码的信息（例如通过 `PlannerAuth.getAuth()` 一类接口）。R0 应逐个确认调用方和字段读取情况。V2 目标：

- 项目当前按单账号个人使用场景处理；Personal/Management 是界面和功能分组，不代表多租户或独立安全域。
- Company 已确定归 Personal；客户端隐藏入口仍不能替代后端已有权限检查。
- 登录状态、认证上下文和登录协议本轮维持现状；认证改造暂缓，任何密码暴露面另行评估并取得授权后处理。
- 任何密钥、密码和签名 URL 不得进入日志、LocalStorage、URL 或 Git。

## 6. R0 需要补齐的精确台账

| 项目 | 必须记录字段 |
|---|---|
| REST / Edge Function | method、path、部署名、调用模块、请求/响应、认证、权限、错误码、部署状态 |
| RPC | 函数签名、参数、返回值、SECURITY DEFINER、search_path、授权角色、调用点 |
| DB | 表/列/约束/索引/RLS/策略/触发器/owner |
| Storage | bucket、公开性、对象路径、读写策略、签名 URL 生命周期 |
| 事件 | type/version、producer/consumer、payload、时序、失败行为 |
| 全局对象 | 定义文件、所有读写点、注入替代接口、兼容 facade 移除条件 |
| 生命周期 | register/mount/activate/deactivate 的调用顺序、错误处理、重复调用行为 |

## 7. 当前状态说明

本附件不声称当前所有 API 已部署，也不声称仓库源码与生产版本一致。API 源码存在、数据库对象存在、生产部署成功是三个不同事实；必须分别验证并记录证据。


## R0 线上 API 与 RPC 核验补充（2026-12-23）

本节线上状态以[真实代码基线报告](../architecture-baseline-2026-12-23.md)为准。仓库源码、数据库对象和线上 Edge Function 部署版本是不同证据，不能相互替代。

### Edge Function 部署状态

| Function | 线上状态/版本 | 当前调用说明 |
|---|---|---|
| `company-api` | ACTIVE / v10 / verify_jwt=false | Company 与 Repository Management 的 Basic 认证 API |
| `agent-api` | ACTIVE / v2 / verify_jwt=false | Agent 独立 Basic 认证 |
| `stock-market-api` | ACTIVE / v1 / verify_jwt=false | 公开行情查询 |
| `ai-work-management-api` | ACTIVE / v2 / verify_jwt=false | 当前 Web AI 工作管理模块未发现调用；外部/iOS 是否使用待确认 |

Agent、Stock、AI Work Management 三个线上入口文件与当前 main 对应文件内容一致。

### 已确认部署差异

- 当前 main 的 `supabase/functions/company-api/index.ts` 与线上 company-api v10 的入口源码不一致。
- main 源码额外包含 `GET/PUT /learning-meetings` 路由；线上 v10 未包含这些路由。
- Learning Meetings Web 当前只使用 LocalStorage/JSON/ICS，数据库 `learning_meetings_data` 当前为 0 行；不应将仓库源码路由误报为已部署服务。
- AI Work Management 当前 Web 端本地存储，但线上 AI Work Management Function 和数据库表仍存在；需先确认外部调用方，不得擅自删除。

### 数据库权限观察

- Planner/Diary 当前有 9 个 SECURITY DEFINER RPC 可由 anon 和 authenticated 执行；函数要求用户名/密码参数，抽查定义会进行密码校验，但 Supabase Linter 对公开可执行 SECURITY DEFINER 函数发出 warning。
- Supabase Auth leaked password protection 当前关闭。
- 13 张 public 表 RLS enabled but no policy；需结合 Edge Function/service-role 和 SECURITY DEFINER 函数实际调用链评估，不得机械补 policy。
- 上述均为风险盘点，不构成本次权限修复授权。


## 8. 调用与契约台账（2026-12-23，第二轮核验）

- 核验 HEAD：`193075460e709df22dd52bb5d72a4bc2ea82fa62`。
- 证据分四类：**①源码定义**（仓库函数、SQL）、**②调用代码**（前端）、**③既有部署证据**（[基线报告](../architecture-baseline-2026-12-23.md) §4～§5 的历史快照）、**④线上现状**。本轮只核验了①②；④**全部待核验**。

### 8.1 Planner 与 Diary RPC

统一形式：`POST {url}/rest/v1/rpc/{名称}`，请求头 `apikey`，凭据以 `p_username`、`p_password` 放在请求体中，不带 `Authorization`。

| RPC | 其他参数 | 返回 | 调用位置 |
|---|---|---|---|
| `planner_login` | — | boolean | `planner-core.js:378,471` |
| `planner_get_data` | — | jsonb 快照或 null | `:52`；健康检查 `health-check.js:17` 经 `:511` |
| `planner_put_data` | `p_data` | true | `:38,53,67` |
| `planner_diary_create` | `p_date,p_title,p_content,p_category,p_tags,p_duration_min` | diary_entries 行 | `diary.js:30` |
| `planner_diary_update` | 同上 + `p_id` | diary_entries 行 | `:30` |
| `planner_diary_delete` | `p_id` | boolean | `:31` |
| `planner_diary_list_day` | `p_date` | 多行 | `:27` |
| `planner_diary_list_week` | `p_week_start,p_week_end`（跨度 ≤6 天） | 多行 | `:27` |
| `planner_diary_search` | `p_keyword,p_category` | 最多 50 行 | `:27` |

- 来源：Planner 见 `docs/supabase-setup.sql`、`docs/migration_V10.2_remove_login_lockout.sql`、`docs/migration_V10.25_sync_overwrite_protection.sql`；Diary 见 `20261121000357`。源码中均为 `SECURITY DEFINER`，授权 anon、authenticated，函数内校验密码。
- `planner_get_data` 会重建 `_syncMeta.modules`，但只含六个分区，**不含 memo**；客户端用 `_clientSyncMeta` 补足（`planner-core.js:47`）。
- `planner_put_data` 直接覆盖，没有期望版本参数。客户端写入前会重读比较，但检查与写入不是原子操作。
- 时长约束不一致：客户端限 0～1440，数据库只要求 ≥0。

### 8.2 company-api

Basic 认证；函数设 `verify_jwt=false`（`supabase/config.toml`），由代码验证。成功返回 `{data, request_id}`，创建返回 201；失败返回 `{error, request_id}`。限流 30 次 / 60 秒 / IP，先限流后认证（`company-api/index.ts:877-884`）。源码行号均指该文件。

| 方法与路径 | 请求 | data | 源码 | 前端调用 |
|---|---|---|---|---|
| POST `/auth/verify` | `{}` | `{authenticated, username}` | 879 | `company-website.js:165` |
| GET `/customers` | limit、offset、q、business_type、status | `{items,total,limit,offset}` | 1002 | Website `:173`；Business `:274` |
| POST `/customers` | title、business_type、status、data、record_date | 记录 | 1009 | Website `:199` |
| GET / PATCH / DELETE `/customers/:id` | PATCH 为部分字段 | 记录；删除为 `{deleted}` | 1015、1022、1033 | Website `:229,198,206` |
| GET `/records` | record_type + 列表参数 | `{items,total,limit,offset}` | 1047 | Business `:266,1068`；Records `:115` |
| POST `/records` | 公共字段 + 按类型校验的 data | 记录 | 1057 | Business `:1334`；Records `:463` |
| GET `/records/:id` | — | 记录 | 1064 | 未发现直接调用 |
| PATCH / DELETE `/records/:id` | 不可改 record_type；file 类型被拒绝 | 记录 / `{deleted}` | 1068、1097 | Business `:1334,1339`；Records `:462,476` |
| GET `/projects/:id/tasks` | 列表参数 | `{items,total,limit,offset}` | 991 | 仅 Business `:1068`，但**该分支不可达**（任务在前面已返回） |
| GET `/status-history` | record_id 或 record_type，limit、offset | `{items,total,limit,offset}` | 930 | Business `:67` |
| GET `/activity-history` | record_id、limit、offset | 同上，合并状态与活动事件 | 910 | Business `:88,462` |
| POST `/files/upload-url` | parent_record_id、file_name、mime_type、file_size | `{path, upload_url, max_bytes}` | 955 | Records `:529` |
| POST `/files` | 上述 + path | file 记录 | 959 | Records `:542` |
| POST `/files/abort` | parent_record_id、path | `{removed, reason?}` | 963 | Records `:546` |
| GET `/files` | parent_record_id | `{items,total}` | 967 | Records `:499` |
| GET `/files/:id/download-url` | — | `{url, expires_in:300, file_name}` | 974 | Records `:558` |
| DELETE `/files/:id` | — | `{deleted}` | 980 | Records `:568` |
| GET / PUT `/repositories` | PUT `{repositories}` ≤1000 条、≤1 MB | `{repositories, updated_at}` 或 null / `{saved, updated_at}` | 890、894 | `repository-management.js:47-66` |
| GET / PUT `/learning-meetings` | PUT `{meetings}` ≤1000 条、≤2 MB | `{meetings, updated_at}` 或 null / `{saved, updated_at}` | 900、904 | **无**；③历史快照记录线上 v10 不含该路由 |

- 文件上传为三步：取签名地址 → 浏览器直接 `PUT` 到 Storage（`company-records-workspace.js:534`，带 `apikey`，不带 Basic）→ 登记元数据。服务端核对大小、类型和文件头。
- 主要错误码：AUTHENTICATION_FAILED 401、ORIGIN_NOT_ALLOWED 403、RECORD_NOT_FOUND / NOT_FOUND 404、METHOD_NOT_ALLOWED 405、RECORD_IN_USE_OR_INVALID_RELATION 409、REQUEST_TOO_LARGE / FILE_TOO_LARGE 413、UNSUPPORTED_MEDIA_TYPE 415、RATE_LIMITED 429、VALIDATION_ERROR 及各 INVALID_* 400、STORAGE_SIGN_FAILED 等 502、DATABASE_UNAVAILABLE / LIST_INCOMPLETE 503。
- **会议契约已漂移：** 服务端白名单不含 `feeType`（`:293-294`），而客户端记录总是带有该字段（`learning-meetings.js:220`）。按现有源码直接接通会返回 400。

### 8.3 agent-api

Basic 认证，凭据由 Agent 模块单独输入，不经过主系统认证（`agent-workspace.js:6,12`）；请求不带 `apikey`。

| 方法与路径 | 请求 | data | 源码 `agent-api/index.ts` |
|---|---|---|---|
| GET `/agent/tasks` | limit、offset | `{items,total,limit,offset}` | 762 |
| POST `/agent/tasks` | title、description、task_type、target_repository、scope | 任务，201 | 758 |
| GET `/agent/tasks/:id` | — | 任务 + runs | 766 |
| POST `/agent/tasks/:id/runs` | `{reason:'manual'}` | 运行 + steps，201 | 770 |
| GET `/agent/runs/:id` | — | 运行 + steps | 778 |
| POST `/agent/runs/:id/execute` | `{}` | 执行一步的结果 | 782 |
| POST `/agent/runs/:id/pause`、`/resume` | `{}` | 运行；resume 为 202 | 789 |

前端只有一个请求封装（`agent-workspace.js:13`），地址写死为同一项目。服务端再调用 GitHub 公共 API 读取提交和目录树。

### 8.4 ai-work-management-api

| 方法与路径 | 请求 | data | 前端调用 |
|---|---|---|---|
| GET `/snapshot` | — | `{payload, updated_at}` 或 null | 无 |
| POST `/snapshot` | `{payload, expected_updated_at}` | `{saved, updated_at}`；版本不符为 409 | 无 |

- 这是仓库内唯一带乐观并发检查的快照接口。
- **源码契约不匹配：** `credentials()` 返回 `{username, password}`（`index.ts:67`），原样作为参数传给两个 RPC（`:175,188-189`），而 SQL 参数名为 `p_username`、`p_password`（`20261129110041`）。按 PostgREST 的命名参数规则应找不到函数并返回 `DATABASE_REQUEST_FAILED`。这是静态推断，**实际行为待核验**；当前 Web 端不调用，因此不影响现有页面。

### 8.5 限流共用

company-api、agent-api、ai-work-management-api 都以相同算法计算 IP 摘要，并调用同一 `company_consume_ip_rate_limit`（30 次 / 60 秒）。若三者使用同一服务密钥（通常如此，线上待核验），则**共用同一个计数**：使用 Agent 会消耗 Company 的额度。

### 8.6 其他请求

| 请求 | 认证 | 超时 / 失败行为 | 位置 |
|---|---|---|---|
| GET `…/functions/v1/stock-market-api` | 无 | 20 秒；回退缓存 | `stock-dashboard.js:3,167-177` |
| GET `api.open-meteo.com/v1/forecast` | 无 | 10 秒；回退缓存 | `weather-dashboard.js:21` |
| GET GitHub `commits/main`、`actions/runs` | 无 | 显示失败 | `planner-core.js:345` 与 `health-check.js:18`（重复） |
| GET GitHub nightly 工作流运行 | 无 | 显示失败 | `planner-core.js:350` |
| GET `./CHANGELOG*.md`、`./VERSION` | 同源 | 显示失败 | `planner-core.js:344,349` |
| 同源 GET | — | 网络优先，失败读缓存 | `sw.js:16` |

stock-market-api 响应：`{ok, source, fetchedAt, periodStart, periodEnd, partial, missingSymbols, stocks[], disclaimer}`；stock 含 symbol、name、currency、exchange、latestDate、latestClose、日 / 周涨跌、previousWeekClose、isProvisional、days[]。服务端只允许线上站点来源，内存缓存 10 分钟，上游为 Yahoo 图表接口。

### 8.7 重复封装与认证路径

| 现象 | 位置 |
|---|---|
| company-api 请求封装 4 份 | Website `:33`、Business `:42`、Records `:94`、Repository `:47` |
| RPC 请求封装 2 份 | `planner-core.js:37`、`diary.js:18` |
| Basic 编码 5 份 | 上述 4 处 + `agent-workspace.js:12` |
| 全量分页读取 4 份 | `company-record-loader.js:29`、Business `:59,82`、Records `:112` |

- **不经统一认证上下文的带凭据请求：** 只有 Agent。Planner 在登录前用输入框中的凭据调用 `planner_login`，属于登录本身。
- Company、Diary、Repository Management 通过 `ctx.auth.getAuth()` 取得**明文密码**后自行组装请求。
- Company 三处和 Repository 都要求项目地址等于写死的常量；Diary 与 Planner 使用用户配置的地址。
- 前端对 Supabase 的 Company、Diary、Repository、Agent、Planner 请求均未设超时，也不自动重试。
