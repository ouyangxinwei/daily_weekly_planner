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
