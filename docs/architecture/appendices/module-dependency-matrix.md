# 附件 A：模块依赖与耦合矩阵

- 日期：2026-12-16
- 对应主文档：[V2 总体架构设计书](../slowly-planner-v2-architecture.md)
- 性质：静态代码审查基线；需 R0 按最新 main 复核。

## 1. 模块清单与依赖矩阵

| 模块/能力 | 主要入口 | 依赖或耦合点（当前发现） | 独立性判断 | 优先处理 |
|---|---|---|---|---|
| Planner | `src/planner/*` | Planner Core 同时负责七分区、搜索、跨分区移动、备份/同步；调用日志、认证配置、健康检查、学习会议关闭和凭据字段清理 | 低；业务核心与平台协调混合 | R5，先拆平台适配 |
| Language Learning | `src/language-learning/*` | 有独立 workspace/schema，但仍依赖平台 i18n、认证/导航等全局能力 | 中 | R4/R6 |
| Diary | `src/diary/*` | RPC 认证和账号会话依赖；数据在服务端 | 中；API 独立性较好 | R4 |
| Learning Meetings | `src/learning-meetings/*` | 本地会议数组；预留云端路由需复核；可能与 Planner Core 关闭/工作区切换联动 | 中 | R4 |
| AI Work Management | `src/ai-management/*` | 独立 LocalStorage/schema/JSON；平台入口和全局服务仍需适配 | 中高 | R4 |
| Repository Management | `src/repository-management/*` | 复用 Company API/认证上下文；独立云端数据域 | 中 | R4 |
| Agent | `src/agent/*` | Agent API、管理入口、凭据/执行上下文 | 中低；权限与执行环境敏感 | R4 后段 |
| Weather | `src/weather/*` | Open-Meteo、独立缓存；仍依赖当前页面容器/主题/i18n 等 | 高潜力 | R3 试点 |
| Stock | `src/stock/*` | 独立行情 Edge Function 和缓存；依赖平台入口 | 高潜力 | R4 前段 |
| Company | `src/company/*` | Website/Business/Records 通过全局对象、CustomEvent 和启动顺序协作；Company API/DB/Storage | 低至中；内部耦合较强 | Personal；先整理域内接口 |
| Platform/Main | `index.html`、registry、auth 等 | Main 拥有大量业务 DOM；全局对象和管理员节点搬移；权限展示与平台能力混杂 | 当前边界不足 | R1/R2 |

**模块 owner 说明：** 0002 评审发现，代码中十个模块的 owner 字段目前均为空。R0 应逐个核实并记录模块维护责任归属；本附件不自行推定具体负责人。

## 2. 已确认的关键跨模块耦合

### 2.1 Planner Core 对平台/模块的直接调用

静态审查发现 Planner Core 涉及以下外部能力调用（方法名以代码核验为准）：

- `PlannerLearningMeetings.closeWorkspace()`
- `PlannerCredentialFields.clearSyncPasswordField()`
- `PlannerHealthCheck.init()`
- `AppLogger`
- `PlannerAuth.setConfigProvider()`

这些调用说明 Core 不只是 Planner Domain，还承担应用级协调。R5 应将这些依赖移到 Platform Adapter 或应用层 use case，通过显式接口注入。

### 2.2 Company 内部耦合

- Website、Business、Records 之间通过 `window.CompanyWebsite`、`window.CompanyBusiness`、`window.CompanyRecords` 等全局对象协作。
- `company-business-tab-change` 等自定义事件承载页面切换/上下文。
- Records 使用 Business 的导航/事件；模块加载存在顺序依赖。
- 目标是先把 Company 当作一个业务域，定义内部子模块 API/事件，再考虑独立运行；不能仅移动脚本文件。

### 2.3 全局平台能力

多个模块可能回退使用以下全局对象：

- `PlannerI18n`
- `PlannerWorkspace`
- `PlannerAuth`
- `AppLogger`
- `PlannerModules`

这些对象需要在 R1 明确服务接口，并按模块逐个从 global fallback 迁移到依赖注入。兼容期可保留 facade，但新代码不得新增直接全局依赖。

### 2.4 DOM 与容器耦合

- 多模块使用全局 `document.getElementById/querySelector`，不严格限定在模块 root。
- `ctx.root` 已存在但未形成强制隔离边界。
- `index.html` 承载多个模块 DOM、弹窗和管理员页面。
- 管理员子工作区脚本会移动部分原页面弹窗节点到 `#admin-subworkspace-content`。
- Company 内部也有跨组件全局 DOM 查询。

Main 的业务 DOM 随模块逐批归还，不设一次性瘦身阶段；不能在同一批次把所有选择器机械替换为 root 查询，需先确认真实页面容器和弹窗生命周期。

## 3. 当前 6 个自定义事件

以下为 0002 评审时开发者静态检查得到的事件台账；R0 仍须在最新 main 逐项复核发布与订阅代码，不得据此新增 Event Bus。

| 事件 | 发布者 | 接收者 | Payload |
|---|---|---|---|
| `planner-cloud-authenticated` | `auth-context.js` | `entry-flow.js` | 无 |
| `planner-auth-change`（仅退出登录时） | `auth-context.js` | 入口、Company、Diary、学习会议、仓库管理 | 无 |
| `planner-language-change` | `i18n.js` | 多数模块 | `language`、`locale` |
| `planner-workspace-change` | `workspace-shell.js` | 模块注册表 | 无 |
| `planner-workspace-entry` | `entry-flow.js` | 未发现接收者 | `role` |
| `company-business-tab-change` | Company 内部 | Company 内部 | `tab` |

R0 补充每个事件的实际触发时机、同步/异步行为和异常处理即可；不引入通用事件总线。

## 4. 模块边界判断规则

- 跨模块只允许通过公开 API、事件契约或只读投影交互。
- 禁止直接 import 对方私有文件、读取对方存储 Key、查询对方 DOM。
- 同一业务域内部可有多个子组件，但需要明确域内接口和启动顺序。
- 平台能力不等于业务模块；日志、认证、i18n、配置、模块注册和健康检查归 Platform。
- Personal/Management 是导航/功能分组，不直接决定服务端授权；Company 已由项目所有者确定归属 Personal。

## 5. R0 复核状态

本附件列出的是 2026-12-16 静态审查发现，不是最终全量依赖图。开发者必须在 R0 对照最新 main 搜索调用点，补充文件/行号、依赖方向、是否运行时必需、可替换方案和测试覆盖。若调用已删除或重构，更新矩阵并记录证据，不保留过时断言。


## R0 最新代码核验补充（2026-12-23）

本节的当前事实以[真实代码基线报告](../architecture-baseline-2026-12-23.md)为准；原矩阵属于 2026-12-16 设计前静态盘点，不能单独作为当前代码事实。

- 当前 main 仍注册 10 个模块：Planner、Weather、Stock、Diary、Learning Meetings、Language Learning、AI Management、Company、Repository Management、Agent。
- 当前 10 个注册调用的 `owner` 字段统一为 `项目所有者`；10 个模块 README 的负责人也已统一登记为 `项目所有者`。平台公共能力的责任范围见[责任归属登记表](../ownership-register.md)。
- 注册表当前提供 `init`、可选 `activate/deactivate`、mount 检查、错误隔离和 ctx（root/i18n/logger/workspace/auth/reportError）；部分模块仍保留 window 全局回退。
- 已复核 6 个唯一事件：`planner-cloud-authenticated`、`planner-auth-change`、`planner-language-change`、`planner-workspace-change`、`planner-workspace-entry`、`company-business-tab-change`。其中 `planner-workspace-entry` 当前未发现接收者。
- 当前主要直接耦合包括 Planner Core 调用 `PlannerLearningMeetings.closeWorkspace()`；Company 的 Website/Business/Records 通过内部全局对象和 `company-business-tab-change` 协作；Diary/Company/Repository Management 通过认证上下文读取用户名/密码。
- 当前页面入口仍将大量 DOM 和脚本加载顺序集中在 `index.html`；Planner 以 `startNow: true` 同步启动，不能任意移动脚本顺序。
- 实际分支列表中存在 `Code_Refactoring_BK261216`，但旧分支规则未列出；按既有用户决定保持原样，不在 R0 中修改。
- **未完成项：** 逐模块 DOM 查询、全局读写、跨模块调用方/被调用方仍需补齐完整文件与行号台账；本补充不将概览误称为完整依赖图。


## 6. R0 最新 main 调用点初步扫描（2026-12-23）

以下为对最新 main 逐文件读取后的第一轮静态定位结果。它用于确定下一轮逐调用审查的入口，**不是完整调用图，也不代表所有调用都已确认运行时必需**。

### 6.1 十个业务模块

| 模块 | 当前 DOM 查询/容器证据 | 平台全局/跨模块依赖线索 |
|---|---|---|
| Planner | `src/planner/planner-core.js:6,215,443` 使用全局 document 查询；主模块大量使用 ID 绑定 | `PlannerI18n`、`PlannerAuth`、`AppLogger`、`PlannerLearningMeetings`、`PlannerCredentialFields`、`PlannerHealthCheck`、`PlannerModules` |
| Weather | `src/weather/weather-dashboard.js:3` 定义 mount root 回退查询 | `PlannerI18n` 作为 ctx 缺失时的回退；`PlannerModules` 注册 |
| Stock | `src/stock/stock-dashboard.js:22` mount root 回退到 document 查询 | `PlannerI18n` 回退；`PlannerModules` 注册；监听语言变更 |
| Diary | `src/diary/diary.js:7,28,34,36` 同时使用 root 内查询和 document 全局查询 | `PlannerI18n`、`PlannerCompanyContext` 认证回退、`PlannerModules`、`DevelopmentDiary` |
| Learning Meetings | `src/learning-meetings/learning-meetings.js:11,625-657` 查询全局按钮和工作区节点 | `PlannerI18n`、公开对象 `PlannerLearningMeetings`；监听认证/语言事件 |
| Language Learning | `src/language-learning/language-workspace.js:54` 通过 document ID 查询 | `PlannerWorkspace` 回退、`LanguageWorkspace` 公开对象、`PlannerModules`；监听工作区事件 |
| AI Management | `src/ai-management/ai-management-workspace.js:3` 在模块初始化时获取全局 root | `PlannerI18n`、`PlannerWorkspace` 回退、`PlannerModules`；监听语言及 storage 事件 |
| Company | `src/company/company-context.js:4` root 在 ctx.root 缺失时回退到 document 查询 | `CompanyWebsite` 等域内对象；`PlannerModules`；监听工作区事件 |
| Repository Management | `src/repository-management/repository-management.js:5` 使用 document ID 查询 | `PlannerI18n`、`PlannerCompanyContext` 认证回退、`PlannerModules`；监听语言/认证事件 |
| Agent | `src/agent/agent-workspace.js:4` 使用 document ID 查询对话框 | `PlannerModules` 注册；使用独立 Agent API/认证上下文，非主系统 ctx.auth |

### 6.2 平台公共能力

| 平台文件 | 当前定位证据 |
|---|---|
| `index.html` | 行 409、544-547、590、604-609 存在全局 DOM 查询/管理员子工作区节点操作；行 1-617 为主页面与内嵌脚本宿主 |
| `module-registry.js` | 行 43、125 查询 mount；行 103 监听 `planner-workspace-change` |
| `workspace-shell.js` | 行 12 使用 document ID 查询；行 26 发布 `planner-workspace-change` |
| `auth-context.js` | 行 52 发布 `planner-cloud-authenticated`；行 56 发布 `planner-auth-change` |
| `i18n.js` | 行 121、204 查询/绑定语言选择器；行 128、209 发布 `planner-language-change` |
| `runtime-logs.js` | 行 3 使用 document ID 查询运行日志 UI |
| `health-check.js` | 行 9 使用 document ID 查询；行 20 绑定健康检查入口 |
| `credential-fields.js` | 行 5 使用 document ID 查询凭据字段 |
| `role-control.js` | 行 28 通过 document ID 绑定退出登录按钮 |
| `entry-flow.js` | 行 4 使用 document ID 查询；行 66 发布 `planner-workspace-entry`；行 88、92 监听登录/认证事件 |

### 6.3 初步观察与限制

- 多个模块虽然通过注册表接收 `ctx.root`，仍保留 document 全局查询或 window 全局回退；不能仅凭注册成功就认定 DOM/服务依赖已隔离。
- Planner Core 仍直接调用学习会议关闭接口，并承担跨分区存储/备份/同步；其外部依赖需结合具体调用点逐项核对。
- Company 是一个注册模块，内部 Website/Business/Records 子部分仍需单独检查其域内调用方向和启动顺序。
- Agent 的独立 API/认证与主系统 ctx 不同，不能将其误记为复用主系统认证。
- 以上行号基于本轮读取的 main 文件版本；后续代码变更后需重新定位。

### 6.4 下一轮逐项核验

1. 对每个全局对象定位定义点、全部读写/调用点，区分兼容回退和实际主路径。
2. 对所有 document 查询确认对应 DOM 所属模块、是否可通过 ctx.root 限定，以及管理员 DOM 搬移的生命周期影响。
3. 补齐 Company 子模块之间的完整调用关系、事件 payload 和启动依赖。
4. 将本节的初步定位扩展为可审查的逐调用台账后，再评估 G0 的 DOM/global 子项。
