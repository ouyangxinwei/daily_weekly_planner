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
- 当前 10 个注册调用的 `owner` 字段统一为 `项目所有者`；10 个模块 README 的负责人也已统一登记为 `项目所有者`。平台公共能力的责任范围见[责任归属登记表](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/architecture/ownership-register.md)。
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


## 7. 逐调用台账（2026-12-23，第二轮核验）

- 核验 HEAD：`193075460e709df22dd52bb5d72a4bc2ea82fa62`；`1f98f54` 之后没有业务代码变化，只有文档和 `CLAUDE.md` 变化。
- 方法：逐文件阅读，并对全部受版本管理的 `*.js`、`*.html` 静态检索定义、调用、事件和存储。未运行页面。
- 本节取代 §6 中“初步扫描”的结论；§1～§5 为历史记录。发现与设计对照见[进度报告 02](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/01ReCode/reports/R0-G0-001-progress-02.md)。

### 7.1 全局对象：定义与实际使用方

“使用方”只列运行时代码，不含 `scripts/`、`tests/`。

| 全局对象 | 定义 | 运行时使用方 | 性质 |
|---|---|---|---|
| `PlannerModules` | `module-registry.js:134` | 10 个模块入口（7.2） | 主路径；各模块另有“无注册表”回退 |
| `PlannerWorkspace` | `workspace-shell.js:36` | `module-registry.js`（ctx、生命周期）；AI、Language 在 ctx 缺失时回退 | 主路径 + 回退 |
| `PlannerAuth` | `auth-context.js:59` | `module-registry.js:58-62`；`planner-core.js:26,381,384,399,471,477,479` | 主路径；只有 Planner 登录、退出 |
| `PlannerCompanyContext` | `auth-context.js:64` | `module-registry.js:60-61`（**ctx.auth 优先读此别名**）；`company-context.js`、`diary.js:17`、`repository-management.js:45` 回退 | 仍在主路径上，不能当作纯遗留别名删除；多个 E2E 也靠覆盖它注入测试凭据 |
| `PlannerRole` | `role-control.js:30` | `entry-flow.js:33,49` | 主路径；仅界面模式 |
| `PlannerCredentialFields` | `credential-fields.js:48` | `entry-flow.js:25,31,63`；`planner-core.js:477` | 主路径 |
| `PlannerI18n` | `i18n.js:211` | 注册表 ctx；Planner 直接使用；`health-check.js`；AI、Company、Diary、Meetings、Repository、Stock、Weather 回退 | 主路径 + 回退；对象未冻结 |
| `AppLogger` | `logger.js:262` | `module-registry.js`、`planner-core.js`、`runtime-logs.js`、`health-check.js`、`stock-dashboard.js` | 主路径；对象未冻结 |
| `PlannerHealthCheck` | `health-check.js:21` | `planner-core.js:511` | 由 Planner 启动，不自行启动 |
| `PlannerDomain` | `planner-domain.js:422` | `planner-core.js` | Planner 域内；另有脚本和测试使用 |
| `PlannerLearningMeetings` | `learning-meetings.js:663` | `planner-core.js:100`（`closeWorkspace()`） | 唯一的业务模块间直接函数调用 |
| `DevelopmentDiary` | `diary.js:39` | 无 | 仅 `validate-module-registry.mjs` 引用 |
| `LanguageWorkspace` | `language-workspace.js:916` | 无 | 仅脚本和 E2E 使用 |
| `CompanyWebsite` / `CompanyBusiness` / `CompanyRecords` | `company-website.js:239` / `company-business.js:1351` / `company-records-workspace.js:591` | Company 域内互相调用（7.5） | 域内主路径 |
| `window.confirm`（被替换） | `i18n.js:208` | 所有调用 `window.confirm` 的模块 | 全局行为覆盖：确认文案先经 `t()` 翻译 |
| `__plannerLoggerHandlersInstalled`、`__runtimeLogSearchTimer` | `logger.js:239`、`runtime-logs.js:128` | 各自文件 | 内部标记 |

注册表与模块并非单向依赖：`PlannerAuth.getAuth()` 会调用 Planner 注入的 `getCloudConfig`（`planner-core.js:36,399`）。它读取 DOM `#sync-url`、`#sync-key`，校验失败即抛错，成功时**每次都写入** `personal-planner:supabase-config:v1`。因此 Company、Diary、Repository Management 的认证读取都间接依赖 Planner 的 DOM 和存储。

### 7.2 注册、生命周期与 ctx 使用

| 模块 | 注册位置 | mount | workspace / 生命周期 | 实际使用的 ctx 能力 |
|---|---|---|---|---|
| planner | `planner-core.js:514` | `#app-shell` | `startNow`；无工作区、无 activate | root、reportError；其余直接用全局 |
| weather | `weather-dashboard.js:23` | `#weather-dashboard` | plan；activate 刷新 | root、i18n、reportError |
| stock | `stock-dashboard.js:215` | `#stock-dashboard` | plan；activate 刷新 | root、i18n、reportError |
| diary | `diary.js:37` | `#development-diary` | 无 | root、i18n、auth、reportError |
| learning-meetings | `learning-meetings.js:665` | `#learning-meetings-workspace` | 无 | root、i18n、reportError |
| language-learning | `language-workspace.js:925` | `#language-workspace-root` | language；activate 重绘 | root、workspace、reportError（未用 i18n） |
| ai-management | `ai-management-workspace.js:66` | `#aiwm-app` | ai；activate 重绘 | root、i18n、workspace、reportError |
| company | `company-module.js:34` | `#company-workspace-root` | company；activate 刷新 Website 与 Business | root、i18n、workspace、auth、reportError |
| repository-management | `repository-management.js:201` | `#repository-management-dialog` | 无 | root、i18n、auth、reportError |
| agent | `agent-workspace.js:68` | `#agent-workspace-dialog` | 无 | 无；`ctx.auth` 只出现在注释中 |

- 没有任何模块提供 `deactivate`。注册表支持它（`module-registry.js:82-101`），但没有实际使用。
- 首次启动只调用 `init`，不补调 `activate`。
- `ctx.root` 只是传入的节点，注册表不限制模块查询 `document`。

### 7.3 事件：发布、订阅与 payload

全部为 `window` 上同步派发的 `CustomEvent`。

| 事件 | 发布 | 订阅（运行时） | payload |
|---|---|---|---|
| `planner-cloud-authenticated` | `auth-context.js:52` | `entry-flow.js:88` | 无 |
| `planner-auth-change` | `auth-context.js:56`（仅退出） | `entry-flow.js:92`；`company-website.js:223`；`company-business.js:1346`；`company-records-workspace.js:588`；`diary.js:36`；`learning-meetings.js:658`；`repository-management.js:198` | 无 |
| `planner-language-change` | `i18n.js:128,209` | `planner-core.js:24,484,511`；`health-check.js:20`；AI `:60`；Website `:224`；Business `:182`；Records `:587`；Diary `:36`；Meetings `:659`；Repository `:197`；Stock `:210`；Weather `:23` | `{language, locale}` |
| `planner-workspace-change` | `workspace-shell.js:26` | 主路径只有 `module-registry.js:103`；AI `:67`、Language `:923`、Company `company-module.js:30` 只在没有注册表时订阅 | 无 |
| `planner-workspace-entry` | `entry-flow.js:66` | **全仓（含测试、脚本）无订阅者** | `{role}` |
| `company-business-tab-change` | `company-business.js:198` | `company-records-workspace.js:586` | `{tab}` |

- 同步对话框登录（`planner-core.js:471`）只调用 `signIn`，不派发 `planner-cloud-authenticated`；入口登录才派发。登录成功因此没有统一通知。
- 另有合成 DOM 事件：管理员子页面关闭时对弹窗派发 `close`（`index.html:572`）。
- `storage` 事件只有 AI 工作管理订阅（`ai-management-workspace.js:61`）。

### 7.4 DOM 归属与跨模块操作

`index.html` 有 307 个静态 id。下表为脚本中以字面量查询的静态 id，按所在容器归类；动态拼接的选择器不在计数内。

| 文件 | 静态 id 数 | 容器范围 | 模块自建 DOM |
|---|---:|---|---|
| `planner-core.js` | 134 | `#app-shell`、`#access-gate`、`#sync-dialog`、`#plan-dialog`、`#trash-dialog`、`#archive-dialog`、两个 category 弹窗、`#release-dialog`、`#automation-dialog`、`#notice` | 列表项等 |
| `repository-management.js` | 33 | `#repository-management-dialog`；入口按钮在 `#top-secondary` | 列表项 |
| `runtime-logs.js` | 24 | 两个 runtime-log 弹窗；入口按钮在 `#top-secondary` | 列表项 |
| `agent-workspace.js` | 23 | `#agent-workspace-dialog`；入口按钮在 `#top-secondary` | 任务、步骤 |
| `entry-flow.js` | 9 | `#access-gate`、共享头部、`#app-shell` | 无 |
| `health-check.js` | 8 | `#health-check-dialog`；入口按钮在 `#top-secondary` | 结果行 |
| `learning-meetings.js` | 6 | `#learning-meetings-workspace`；`#top-secondary` 两个按钮；`#top-secondary` 所在 `#app-shell` | 整个工作区内容 |
| `diary.js` | 5 | `#development-diary`；`#diary-dialog`（根外）；`#top-secondary` 两个按钮 | 列表项 |
| Company 三部分 | 2 | `#company-workspace-root`；`#app-shell` 只用于缺少挂载点时插入 | 约 215 个自建 id，全部 `cw-` 前缀 |
| `language-workspace.js` | 1 | `#language-workspace-root`；`#app-shell .top` 为启动前提（`:892`） | 自建 |
| `ai-management`、`stock`、`weather` | 各 1 | 各自 root | 自建 |

**被多个文件操作的静态 id（9 个）：**

| id | 使用方 |
|---|---|
| `access-form` | `credential-fields.js`（注入内容）、`entry-flow.js`、`planner-core.js:368` |
| `access-gate` | `entry-flow.js:5`、`planner-core.js:342` |
| `app-shell` | `entry-flow.js:6`、`planner-core.js:342`、`company-website.js:84`、`language-workspace.js:892` |
| `sync-url`、`sync-key` | `credential-fields.js:19-20`、`planner-core.js:32,35,36,377` |
| `sync-dialog` | `credential-fields.js:46`、`planner-core.js:469-473` |
| `sync-logout` | `role-control.js:28`、`planner-core.js:475`；`entry-flow.js:70-86` 以程序点击触发 |
| `module-diary` | `diary.js:36`、`learning-meetings.js:624,639` |
| `open-learning-meetings` | `learning-meetings.js:628,641,656`、`planner-core.js:194` |

**跨模块 DOM 行为：**

1. Diary 绑定所有 `[id^="module-"]`、`[id^="workspace-"]` 按钮（`diary.js:36`），其中包括 `workspace-logout`。Learning Meetings 也绑定全部 `[id^="workspace-"]`（`learning-meetings.js:657`）。
2. `body` 上的 `diary-mode`、`learning-meetings-mode` 是共享状态：Meetings 会清除 `diary-mode`（`:638`），Planner 会读取 `learning-meetings-mode`（`planner-core.js:194`）。
3. 管理员页面脚本把 10 个弹窗移入 `#admin-subworkspace-content`（`index.html:599`），替换其实例方法 `showModal`、`close`（`:601-602`），并把日志详情弹窗移入日志弹窗（`:606`）。受影响的包括 Repository Management、Agent、运行日志、健康检查，以及 Planner 的分类、回收站、归档、同步、自动化和版本弹窗。
4. `i18n.js:206` 用 `MutationObserver` 监听整个 `document.body`，会翻译所有模块动态生成的文本和属性。
5. `planner-core.js:134-175`（未被调用的 `exportPdf` 模板内）含有一份误入的 Agent 弹窗 DOM。

### 7.5 Company 域内调用方向

启动顺序固定为 Website → Business → Records（`company-module.js:14-19`）；Records 依赖 Business 先建立 `#cw-business-nav`（`company-records-workspace.js:146-147`）。

| 调用方 → 被调用方 | 方法与位置 |
|---|---|
| Website → Business | `openRelatedRecord` `:132`；`showCustomerProjects` `:144`；`showCustomerFollowups` `:145`；`openActivityHistory` `:147`；`loadCustomerRelations` `:174,233`；`invalidateRelations` `:200,206,211` |
| Website → Records | `openAttachments` `:146` |
| Business → Website | `refresh` `:113,874`；`showAllCustomers` `:308`；`focusCustomer` `:1083` |
| Business → Records | `reload` `:378`；`openAttachments` `:1141`；事件 `company-business-tab-change` `:198` |
| Records → Business | `loadRecords` `:130`；`switchTab` `:149`；`openCustomer` `:349`；`openProject` `:350`；`invalidateRelations` `:465,477` |

三部分互相依赖，均用可选链调用；对方缺失时静默跳过，不报错。`CompanyBusiness` 导出的 `refresh`、`showProjectFollowups`、`showProjectTasks` 在运行时代码中没有外部调用方。

### 7.6 Planner 对外依赖

| 对象 | 位置 | 用途 |
|---|---|---|
| Learning Meetings | `planner-core.js:100,194` | 切换分区时关闭会议区；同步按钮状态 |
| 健康检查 | `:511` | 传入七个 Key、标签、登录状态和云端检查函数 |
| 凭据字段 | `:477` | 退出时清空密码框 |
| 认证 | `:26,381,384,399,471,477,479` | 提供配置来源，执行登录和退出 |
| 日志 | `:510` 等 | 初始化日志并记录操作 |

### 7.7 独立页面

`99aiweb/`、`88WordGame/`、`testnisa-lab/` 是独立页面，不加载主应用脚本；主页面只以链接打开（`index.html:211,226,227`）。它们与主应用同源，因此共享 LocalStorage / IndexedDB 配额，但未发现读写主应用 Key。其自有存储见[附件 B §8.6](data-ownership-inventory.md)。
