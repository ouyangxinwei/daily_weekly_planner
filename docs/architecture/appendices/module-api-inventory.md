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

## 3. 事件清单要求

现阶段不在本附件猜测所有事件名称和 payload。R0 需通过代码搜索收集 `new CustomEvent`、`dispatchEvent`、`addEventListener` 和注册表生命周期回调，生成逐事件台账：

- event type / version；
- producer / consumer；
- payload JSON Schema；
- 触发条件与时序；
- 是否同步、是否允许重复；
- 权限和数据敏感级别；
- 失败隔离、重试和兼容策略；
- 旧事件弃用时间。

事件名称中含有模块名称并不自动代表事件只在该模块内部使用；必须追踪实际订阅者。

## 4. V2 API 契约规范

### 4.1 HTTP API

- 默认同源 HTTPS JSON API。
- OpenAPI 作为接口定义来源，客户端可由不同语言生成。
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

- 模块获取 session identity、权限查询结果和必要的短期凭据，不获取原始用户密码。
- 后端对每次敏感 API/RPC 操作验证身份和资源权限。
- 客户端 Personal/Management 入口、隐藏菜单和 role localStorage 不作为授权依据。
- 迁移期间不擅自更换现有登录方式；先设计兼容 adapter 和后端验证，再逐步消除密码暴露面。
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
