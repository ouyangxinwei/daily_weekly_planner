# 慢慢计划 V2.1 R0 真实代码基线报告

- 核验日期：2026-12-23（JST）
- 状态：**只读审计报告已形成；R0 的 G0 门禁尚未通过**
- 仓库：`ouyangxinwei/daily_weekly_planner`
- 目标分支：`main`
- 审计起点 `main` HEAD（报告提交前）：[`b522656504768d85df9e48145f459fde13583640`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/b522656504768d85df9e48145f459fde13583640)
- 审计时业务代码基线：[`6df207190955c0f15856fb60bf0068bfdff796cd`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/6df207190955c0f15856fb60bf0068bfdff796cd)
- 本报告提交：`a2257ef4070c1953033c52b6f7068e04bdd6beb6`（随后追加索引/附录更新）。
- V2 设计依据：[V2.1 总体架构设计书](slowly-planner-v2-architecture.md) · [V2.1 重构实施任务书](../implementation/slowly-planner-v2-refactoring-taskbook.md)

> 本报告记录当前仓库代码和 Supabase 项目的只读核验结果，不修改业务代码、数据、认证、权限、数据库、Edge Function 或部署。报告中的数据库行数是核验时的元数据快照，不是长期不变的事实。V2.1 仍保持 Frozen；本报告不构成 R3～R7 或 B1/B2 的开发授权。

## 1. 核验范围与方法

本次核对了：

- GitHub `main` 当前提交、近期差异、分支名称和项目规范。
- `index.html`、模块注册表、工作区/认证上下文、10 个模块入口及模块 README。
- Planner Domain/Core、LocalStorage/IndexedDB、备份/恢复、事件和 Service Worker。
- `package.json`、Playwright 配置、关键静态校验脚本和学习会议冒烟工作流。
- Supabase 当前项目状态、public schema 表结构/行数/RLS、Migration 历史、Edge Function 部署状态、Storage bucket 和数据库安全检查结果。

**未执行：** 本地构建、Playwright、静态校验脚本、真实页面操作、GitHub Actions 新运行、生产数据写入、SQL 写入、Migration、Edge Function 部署和 Pages 部署。当前审计环境没有仓库本地工作区，因此本报告不声称测试或页面验收通过。

### 1.1 Git 基线

- `main` 当前 HEAD 为 `b522656`。
- 从业务代码基线 `6df2071` 比较到当前 HEAD，GitHub Compare 显示 2 个提交、4 个文件变化：`CLAUDE.md`、`README.md`、`docs/README.md`、新增 `docs/ai-collaboration-standard.md`。没有业务代码文件变化。
- 因此本次所见业务代码与 `6df2071` 的代码状态一致；后续重构必须以最新 `main` 重新核对，不能长期固定使用该 SHA。
- `VERSION` 与 `package.json` 均为 `10.73.35`。

当前可见分支：`main`、`Code_Refactoring_BK261209`、`Code_Refactoring_BK261210`、`Code_Refactoring_BK261216`、`claude/update-plan`、`development`、`feat/agent-plan-steps`。其中 BK261209/BK261210 与 `feat/agent-plan-steps` 已在分支规则中说明；BK261216 也实际存在，按既有用户决定保持原样，不在本次审计中触碰。分支清单是核验时快照。

## 2. 当前应用结构

项目当前仍是静态 HTML/CSS/JavaScript + GitHub Pages + PWA，没有前端打包器作为运行前提。入口 `index.html` 仍承载主页面 DOM、多个工作区和大量内嵌样式；模块注册表提供渐进式模块化接入，但这不代表所有模块已经独立于 Main。

### 2.1 当前 10 个注册模块

| 模块 ID | 当前入口/主要代码 | 当前数据归属 | 主要耦合或注意事项 |
|---|---|---|---|
| `planner` | `src/planner/planner-core.js`、`planner-domain.js` | 7 个 Planner LocalStorage 分区；Planner RPC 云端快照 | Core 仍负责存储、同步、备份、渲染、入口和模块协调；调用认证、日志、健康检查、i18n、学习会议关闭接口 |
| `weather` | `src/weather/weather-dashboard.js` | `planner:weather-dashboard:v2` 缓存 | 使用 ctx 的 root/i18n/reportError，但保留全局 i18n 回退；调用 Open-Meteo |
| `stock` | `src/stock/stock-dashboard.js` | `planner:stock-dashboard:v1` 缓存 | 使用 ctx 的 root/i18n/reportError；调用 `stock-market-api` |
| `diary` | `src/diary/diary.js` | Diary RPC/云端 `diary_entries` | 使用 `ctx.auth.getAuth()`；仍有全局兼容回退；RPC 使用用户名/密码参数 |
| `learning-meetings` | `src/learning-meetings/learning-meetings.js` | `planner:learning_meetings` 本地数据 | JSON/ICS 导入导出；Planner Core 直接调用 `PlannerLearningMeetings.closeWorkspace()`；客户端当前不使用云端路由 |
| `language-learning` | `src/language-learning/language-workspace.js` | 独立 LocalStorage，schema 2 | 独立工作区；使用 ctx workspace，保留旧启动/全局回退路径；不属于 Planner 七分区 |
| `ai-management` | `src/ai-management/ai-management-workspace.js` | `planner:ai-work-management:v1`，schema 2 | 本地 JSON 备份/恢复；监听 `storage` 事件；当前 Web 模块没有调用云端 API |
| `company` | `src/company/company-module.js` 统一启动 Website/Business/Records | Company API、数据库和私有 Storage | 一个业务域、三个子部分；内部仍使用 Company 全局对象及一个自定义事件；`company-business.js` 约 1356 行 |
| `repository-management` | `src/repository-management/repository-management.js` | `company-api /repositories`、独立云端表 | 复用主系统认证上下文；客户端使用 Basic 认证 |
| `agent` | `src/agent/agent-workspace.js` | `agent-api` 云端 Task/Run/Step | 独立登录和 Basic 认证；不使用主系统 `ctx.auth` |

**审计当时的模块 owner 尚未落实：** 在本报告最初审计快照中，10 个注册调用的 `owner` 字段均为空字符串；模块 README 也普遍标记“负责人：待指定”。该状态已于 2026-12-22 按项目所有者决定修正，当前统一登记为“项目所有者”，详见 §10 和 [责任归属登记表](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/architecture/ownership-register.md)。

### 2.2 主系统与启动顺序

`index.html` 当前脚本顺序为：

1. `i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js`
2. `module-registry.js`、`workspace-shell.js`、`auth-context.js`
3. Weather、Stock、credential-fields
4. Planner Domain、Planner Core
5. Diary、Repository Management、role-control、entry-flow
6. Learning Meetings、Agent、AI Management、Language Learning、Company

Planner 注册时使用 `startNow: true`，会在注册调用处同步启动，保持它原有的早期执行时机。模块注册表当前支持 `init`、`activate`、`deactivate`、mount 检查、错误隔离和 ctx 注入（root/i18n/logger/workspace/auth/reportError）。但 ctx 仍存在全局兼容回退，不能据此认定全局依赖已清除。

当前 `PlannerWorkspace` 只管理 `plan`、`language`、`company`、`ai` 四个工作区。个人/管理员入口由 role-control 调整界面显示；它不是服务端授权边界。

### 2.3 已核实的自定义事件

当前代码中可确认的 6 个唯一事件名：

| 事件 | 发布位置 | 当前接收/用途 |
|---|---|---|
| `planner-cloud-authenticated` | `auth-context.js` | `entry-flow.js`：登录完成后的入口状态处理 |
| `planner-auth-change` | `auth-context.js` | Entry、Company、Diary、Learning Meetings、Repository Management 等响应退出/认证状态变化 |
| `planner-language-change` | `i18n.js` | 多个模块刷新文案/页面 |
| `planner-workspace-change` | `workspace-shell.js` | Module Registry 管理 activate/deactivate；少数旧启动回退路径仍监听 |
| `planner-workspace-entry` | `entry-flow.js` | 当前代码未发现接收者 |
| `company-business-tab-change` | `src/company/company-business.js` | Company Records 子部分响应业务 Tab 切换 |

目前没有建设通用 Event Bus 的必要证据。后续若修改事件，必须保留事件时序、payload 和旧调用方兼容。

### 2.4 关键全局对象

当前可见平台/模块全局包括：`PlannerModules`、`PlannerWorkspace`、`PlannerAuth`、兼容别名 `PlannerCompanyContext`、`PlannerI18n`、`AppLogger`、`PlannerHealthCheck`、`PlannerLearningMeetings`、`DevelopmentDiary`，以及 Company 域内的 `CompanyWebsite`、`CompanyBusiness`、`CompanyRecords`。

主要残留耦合：
- Planner Core 直接调用学习会议的关闭接口。
- Company 三个子部分通过内部全局对象互相调用，并依赖固定启动顺序。
- Diary、Company、Repository Management 通过认证上下文取得包含密码的认证信息。
- 多模块保留全局 i18n/workspace/auth fallback；ctx.root 尚未形成所有模块的强制 DOM 边界。
- Learning Meetings 仍直接绑定部分工作区按钮来关闭自己，Planner 也负责模块切换协调。

## 3. 当前数据所有权与本地存储

### 3.1 Planner 七分区

| 业务分区 | LocalStorage Key |
|---|---|
| Plan | `personal-planner:v1` |
| Work | `personal-work:v1` |
| Language Tasks | `personal-language:v1` |
| Organize | `personal-organizer:v1` |
| Results | `personal-results:v1` |
| Future | `personal-future:v1` |
| Memo | `personal-memo:v1` |

七个 Key 仍属于同一个 Planner 业务域，不是七个独立模块。当前 Domain `normalizeState` 要求 schemaVersion 1、plans 数组、completions 对象，允许 trash 数组；返回时会重建规范字段，Plan 记录也按字段白名单规范化。

Planner 单分区 JSON 备份包含当前状态、`moduleType`、`appVersion`、`exportedAt`。整体 JSON 备份包含 `app`、`backupType: full`、`backupVersion: 1`、`appVersion`、`exportedAt` 和七分区 `modules`。当前代码存在整体备份导出，没有整体备份导入；这是既定产品约束，不得在重构中新增整体导入。

### 3.2 其他本地数据与平台状态

| Key / 存储 | 归属与用途 |
|---|---|
| `personal-planner:memo-migration:v1` | Planner 备忘迁移标记 |
| `personal-planner:active-module:v1` | Planner 当前子模块 |
| `personal-planner:theme:v1` | 主题偏好 |
| `personal-planner:sync-meta:v1` | Planner 各分区同步时间 |
| `personal-planner:sort-mode:v1` | 排序偏好 |
| `personal-planner:supabase-config:v1` | Supabase URL/公开客户端 key 配置 |
| `personal-planner:supabase-session:v1` | 在 Planner Core 中声明了常量；本次未发现对应读写调用，需后续确认是否为遗留常量 |
| `personal-planner:language:v1` | 语言偏好 |
| `personal-planner:active-workspace:v1` | 当前工作区 |
| `planner:user_role` | 个人/管理员界面模式，不是权限 |
| `personal-planner:runtime-log-settings:v1` | 日志开关设置 |
| `personal-language-study-workspace:v1` | 独立外语学习区数据，schema 2 |
| `personal-language-study-workspace:v1:pre-v2-backup` | 外语学习 V1→V2 迁移前备份 |
| `planner:learning_meetings` | 学习会议本地数据 |
| `planner:ai-work-management:v1` | AI 工作管理数据，schema 2 |
| `planner:weather-dashboard:v2` | Weather 缓存 |
| `planner:stock-dashboard:v1` | Stock 缓存 |

运行日志使用 IndexedDB：数据库 `manman-planner-runtime-logs`、对象仓库 `entries`。本次在已检查的模块源码中，明确发现 AI 工作管理监听 `storage` 事件同步标签页；不能推断其他模块也具有同样的多标签页同步保护。

## 4. Supabase 生产只读核验

核验目标为项目 `kopvznygsqsheibsjjvv`，状态 `ACTIVE_HEALTHY`，Region `eu-west-2`，Postgres `17.11.0.003`。本次只读取元数据、表结构、Migration、函数权限摘要、Storage bucket 和平台安全检查，没有读取业务记录正文或执行写操作。

### 4.1 当前 public 表

| 表 | 核验时行数 | RLS |
|---|---:|---|
| planner_sync | 1 | enabled |
| planner_credentials | 1 | enabled |
| planner_cloud_data | 1 | enabled |
| company_records | 0 | enabled |
| company_api_rate_limits | 35 | enabled |
| diary_entries | 1 | enabled |
| company_record_status_history | 0 | enabled |
| company_record_activity_history | 5 | enabled |
| repository_cloud_data | 1 | enabled |
| learning_meetings_data | 0 | enabled |
| agent_tasks | 0 | enabled |
| agent_task_runs | 0 | enabled |
| agent_run_steps | 0 | enabled |
| ai_work_management_data | 0 | enabled |

共 14 张 public 表，全部启用 RLS。当前只读查询发现 `planner_sync` 有 4 条 authenticated own-row policies；其余 13 张表没有直接 RLS policy。当前访问路径主要依赖 Edge Function/数据库受控函数，而不是浏览器直接 CRUD；任何后续权限调整必须结合函数权限和服务端认证一起评估，不能只看 RLS 标记。

### 4.2 Migration 与 Storage

- 当前项目返回 17 条已应用 Migration，最新为 `20261129130520_ai_work_management_rating_required_guard`。
- `company-documents` Storage bucket 当前为 private，单文件上限 10 MB，并配置允许的文档/图片 MIME 类型。
- 技术手册记录 Planner 初始认证表/RPC 的创建 SQL 位于 `docs/supabase-setup.sql` 等历史 SQL，而不完整包含在当前 `supabase/migrations/` 中。因此仅执行 migrations 目录未必能从零重建当前 Planner 数据库；新环境重建必须另行盘点，不得在本次重构中假设迁移目录完整。

### 4.3 数据库安全检查结果

Supabase 当前安全检查报告：
- 9 个 Planner/Diary `SECURITY DEFINER` RPC 同时可由 anon 和 authenticated 执行，包括 `planner_login`、`planner_get_data`、`planner_put_data` 和 6 个 Diary CRUD/list/search RPC。
- 这些函数使用用户名/密码参数；本次抽查的函数定义会调用密码校验。平台 Linter 仍对公开可执行的 SECURITY DEFINER 函数发出 warning。这是需要单独评审的权限面，不在 R0 中修改。
- Supabase Auth 的 leaked password protection 当前关闭。
- Performance 检查另报告 1 个未覆盖索引的外键和 4 个未使用索引；本次不据此删除或新增索引。
- RLS Enabled No Policy 检查覆盖上述 13 张表；应结合当前 Edge Function service-role 调用方式评估，不应机械地给每张表新增客户端 policy。

## 5. API、RPC 与 Edge Function 当前状态

| 服务 | 当前代码/调用情况 | Supabase 部署核验 |
|---|---|---|
| Planner | `planner_login`、`planner_get_data`、`planner_put_data` RPC；覆盖七分区快照 | 相关 RPC 存在；自定义用户名/密码校验 |
| Diary | 6 个 `planner_diary_*` RPC | RPC 存在；公开执行权限触发平台 warning |
| Company | Company API 负责业务记录、历史、附件、认证等 | `company-api` ACTIVE，version 10，`verify_jwt=false`，函数内部使用自定义 Basic 认证 |
| Repository Management | Company API `GET/PUT /repositories` | 由已部署 company-api v10 提供 |
| Agent | `agent-api` Task/Run/Step API，模块独立登录 | ACTIVE，version 2，`verify_jwt=false`，内部 Basic 认证 |
| Stock | `stock-market-api` 行情查询 | ACTIVE，version 1，`verify_jwt=false`；公开行情接口 |
| Weather | Open-Meteo 公共 API | 不使用 Supabase |
| AI Work Management | 当前 Web 模块使用 LocalStorage/JSON，没有发现前端云端 API 调用 | `ai-work-management-api` 仍 ACTIVE，version 2；数据库 `ai_work_management_data` 当前 0 行，需确认是否为外部/iOS 预留，不得擅自删除 |
| Learning Meetings | 当前 Web 模块只使用 LocalStorage/JSON/ICS | 数据库 `learning_meetings_data` 当前 0 行；本地 Company API 源码有相关路由，但线上部署版本不包含 |

### 5.1 已确认的线上/仓库源码差异

- 仓库当前 `supabase/functions/company-api/index.ts` 约 51,819 字符；线上 ACTIVE v10 的 `index.ts` 约 47,863 字符，内容不一致。
- 仓库源码额外包含 `GET/PUT /learning-meetings` 路由及数据校验；线上 v10 没有这些路由。
- 当前 Learning Meetings Web 客户端明确使用本地 LocalStorage，不调用该云端路由；数据库表行数为 0。
- `agent-api` v2、`stock-market-api` v1、`ai-work-management-api` v2 的线上入口文件与当前仓库对应入口文件内容一致。
- `verify_jwt=false` 本身不等于匿名业务访问已开放；各函数还包含自定义认证/CORS/路由逻辑。必须按真实 handler 和调用方评估，不能仅凭该标记判断安全性。

以上差异意味着：仓库源码、Migration 文件、线上数据库对象和 Edge Function 部署版本必须作为四种独立证据核对。源码存在某路由不代表生产已部署。

## 6. PWA、版本与测试基线

### 6.1 PWA

- `sw.js` 当前 Cache Name：`daily-weekly-planner-v10-73-71-a004-keep-local`。
- `APP_FILES` 当前 59 项；与 `index.html` 中脚本/CSS 资源按去掉 query 参数后的路径比较，没有发现缺失项。
- Language Learning 的 script URL 为 `language-workspace.js?v=2.1.3`，而 APP_FILES 预缓存项不带 query。Service Worker 的 cache match 默认按请求 URL 匹配；后续涉及该资源时应专门核验带 query 的离线缓存行为。
- Service Worker 当前采用同源 Network First，失败时回退缓存；跨域 Supabase 请求不由它拦截。
- `playwright.config.js` 设置 `serviceWorkers: 'block'`，现有 Playwright 默认配置不会验证真实 Service Worker 生命周期/离线行为。

### 6.2 版本标识

当前可见的三个标识：
- 根目录 `VERSION`：`10.73.35`
- `package.json`：`10.73.35`
- Planner Core `APP_VERSION`：`V10.73.35_documentation_alignment`
- Service Worker Cache Name：`v10-73-71-a004-keep-local`

它们可能承担不同用途，但目前不是同一字符串。重构若触及版本、备份元数据或 PWA 缓存，必须先明确各标识的职责和更新规则，不能机械地统一或随意递增。

### 6.3 测试与 CI

- `package.json` 有 Playwright E2E、smoke、stability、学习会议 smoke 和多组 `validate-v10.*.mjs` 命令；没有通用 `npm test` 或前端 build 脚本。
- `scripts/validate-module-registry.mjs` 是大型静态/模拟 DOM 校验，覆盖注册表、Weather、Stock、工作区、认证、AI Management、Language Learning、Diary、Learning Meetings、Company 等接入约束。
- 当前自动触发的学习会议 smoke 只覆盖页面加载、工作区显示和基本页面错误，不覆盖 CRUD、生产登录或云端同步；其他测试按项目工作流手动/定时运行。
- 历史文档记录过 Planner Domain 34 项 Playwright 测试通过，但那是历史批次证据，不是本次当前 HEAD 的重新执行结果。
- 本次未执行测试，也没有取得可对应当前 HEAD 的新 Actions 运行证据；因此当前测试状态标记为“未重新验证”。

## 7. 重构前必须保留的风险与门禁

### 7.1 B1 / B2 尚未解除

V2.1 任务书规定 B1、B2 必须作为独立缺陷修复批次完成并经项目所有者手动确认，之后才可开始 R5 Planner 存储层拆分。

本次源码复核仍看到相应风险：
- **B1：** 跨分区移动先读取目标分区，再经 `safeState/normalizeState` 规范化并写回。当前 `normalizeState` 返回规范字段集合，`normalizePlan` 也只保留已知字段。若目标分区存在合法主体结构之外的未知扩展字段，规范化可能丢弃这些字段；这与“不能覆盖无法识别原始数据”的保护目标不一致。
- **B2：** 移动时目标分区通过 `localStorage.setItem(targetKey, ...)` 直接写入，随后才从当前 Plan 分区删除源记录。该目标写入路径没有同步调用 `setLocalModuleSyncTime(targetModule, ...)`；当前普通 `save()` 更新的是 activeModule 的同步时间，不能证明目标模块时间戳已更新。

因此 B1/B2 不能在本报告中标记为已修复。R0 没有改动它们；**R5 仍被阻塞**。必须先分别建立修复任务、测试和用户手动验收，不得与存储层拆分合并。

### 7.2 认证与权限风险

- `auth-context.js` 的 session 在浏览器 JavaScript 运行时保存普通字符串用户名/密码；`PlannerAuth.getAuth()` 将 password 返回给调用模块。
- Diary、Company、Repository Management 使用主系统认证上下文；Agent 使用独立 Basic 登录。
- 当前未在本次审计中发现密码写入 LocalStorage 或被写入日志的证据；这不代表浏览器运行时凭据暴露面已解决。
- P-015 记录的用户决定是暂时保持认证方式不变。R0 不改变此决定，不修改认证协议/RPC/RLS/Edge Function。

### 7.3 文档/跟踪差异

- V2.1 任务书列出 B1/B2 前置条件，但当前 `pending-work.md` 未将这两个移动缺陷作为清晰的独立开放事项登记；后续应补齐追踪，避免遗漏。
- 本报告审计时模块 owner 尚未指定；后续已按项目所有者决定统一登记，当前状态见 §10。
- 历史模块化交接、Planner Domain handoff 中存在 2026-12-10 的暂停点/验收快照；其状态不能替代本次 `main` 代码和当前测试证据。

## 8. R0 G0 门禁评估

| G0 条件 | 本次结论 | 说明 |
|---|---|---|
| 所有模块及平台能力有明确 owner | **已满足（2026-12-23 决策后登记）** | 10 个模块注册元数据、10 个模块 README 与平台公共能力责任表统一登记为“项目所有者”；详见 [责任归属登记表](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/architecture/ownership-register.md) |
| 关键 DOM、全局对象、事件和跨模块调用方向清楚 | **部分完成** | 主启动顺序、6 个事件和主要跨模块耦合已核实；还需逐模块补齐所有 DOM/全局调用点及行号 |
| 数据 Key、schema、备份格式、API 来源可定位 | **部分完成** | 主要 LocalStorage Key、Planner schema/备份、主要 RPC/Edge Function 已核实；仍需补齐所有模块完整字段级 schema、API 请求/响应契约和完整调用点 |
| 生产 DB 与仓库源码状态明确区分 | **通过** | 已单独只读核验生产表、RLS、Migration、Storage 和部署函数；明确记录 company-api 源码/部署差异 |
| 未确认项标记为待核验，不以猜测补齐 | **通过** | AI Work Management、Learning Meetings 云端遗留、planner_sync 使用情况等均保留为待确认 |

**结论：R0 真实代码基线报告已形成，但 G0 尚未通过。** 在责任人和剩余精确依赖/契约台账补齐前，不应把 R0 宣布为完整放行，也不应启动跨模块或 Planner 存储层大规模重构。

## 9. 建议的后续顺序

R0 剩余 G0 核验按[《R0 G0 剩余基线核验执行计划》](./r0-g0-completion-plan-2026-12-23.md)执行；开始前必须重新核对最新 main HEAD。

1. **已完成：** 项目所有者确认 10 个模块和平台公共能力统一登记为“项目所有者”，详见 [责任归属登记表](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/architecture/ownership-register.md)。
2. 补齐模块 DOM/global 调用点、数据 schema 和 API/RPC 字段级台账，完成 G0。
3. 将 B1、B2 单独登记、修复、验证和手动验收；完成前不进入 R5。
4. G0 通过且对应批次另行授权后，按 V2.1 顺序执行 R3 Weather 试点，再逐个评估 R4 低耦合模块。

本报告只提供重构前事实基线，不授权开始任何代码重构。


## 10. 项目所有者责任归属决策（2026-12-23）

项目所有者已明确决定：当前 10 个业务模块及平台公共能力统一登记为 **“项目所有者”**。该决定已同步至：

- 10 个模块注册调用的 `owner` 字段；
- 10 个模块各自的 `README.md` 负责人字段；
- [模块与平台公共能力责任归属登记表](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/architecture/ownership-register.md)；
- [模块依赖与耦合矩阵](appendices/module-dependency-matrix.md)。

此登记只明确维护责任，不改变数据 owner、服务端权限、认证协议或模块之间的访问边界。G0 中“明确 Owner”这一子项现已满足；**G0 整体仍未通过**，因为 DOM/global/跨模块调用台账和字段级数据/API 契约仍需补齐。B1/B2 未解决，R5 继续阻塞。本次仅更新 owner 元数据和文档，没有执行业务功能测试、生产写入或部署。


## 11. 最新 main 复核补充（2026-12-23）

本节记录 R0 原始审计之后的仓库变化，避免将旧审计起点误认为当前基线。

- 本轮复核确认的最新业务代码基线为 [`1f98f54`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/1f98f54cfbb1ec93989b8ee324e61ac4067a0e87)。其后的本轮提交只更新 R0 计划、报告、模块依赖矩阵和文档导航，没有新增业务代码变化；main 的文档提交继续按 GitHub 提交记录追踪。
- GitHub Compare 显示从原报告审计起点 `b522656` 到业务代码提交 `1f98f54` 共前进 34 个提交。期间包含 Owner 元数据登记、R0 报告/附件补充，以及 Company 输入转义修复；因此本轮 G0 不能只沿用原报告的代码基线。
- `1f98f54` 涉及 `src/company/company-business.js`、`scripts/validate-v10.56.mjs`、`scripts/validate-module-registry.mjs` 和 `sw.js`：Company select option 的 value/label 改为转义用户输入，增加针对恶意内容的 helper 校验，并更新 Service Worker 缓存名。该提交未显示数据 schema 或 API 契约变更。
- 当前 10 个模块注册元数据和各自 README 的 Owner 已统一为“项目所有者”；平台公共能力责任范围见 [责任归属登记表](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/architecture/ownership-register.md)。
- 对最新 main 的初步静态调用点扫描已补入[附件 A](appendices/module-dependency-matrix.md)。该扫描提供模块入口、DOM 查询、全局回退和事件的定位线索，**不是完整调用图**；还需逐项检查函数调用上下文、定义/读写点、运行时必要性和行号。
- 本次只读取 GitHub 文件和提交元数据；未运行构建、测试或页面操作，未写生产数据库，未修改业务代码或部署。

**当前结论不变：** Owner 子项已满足；DOM/global/跨模块调用和字段级数据/API 契约仍未完整，R0 G0 尚未通过。后续按 [R0 G0 剩余基线核验执行计划](r0-g0-completion-plan-2026-12-23.md)继续。


## 12. 第二轮源码核验（2026-12-23）

核验 HEAD 为 `193075460e709df22dd52bb5d72a4bc2ea82fa62`；自 `1f98f54` 起业务代码没有变化。本节与前文冲突时，以本节为准；§4、§5 的生产信息仍是当时的历史快照，本轮没有重新核验。

**已补齐（源码范围）：**

- 全局对象、DOM 归属、事件、Company 域内调用：[附件 A §7](appendices/module-dependency-matrix.md)
- 存储 Key、字段、迁移、备份和仓库 SQL 表结构：[附件 B §8](appendices/data-ownership-inventory.md)
- API / RPC 请求、响应、错误和调用方：[附件 C §8](appendices/module-api-inventory.md)

**更正：**

- §2.4 的全局对象还应包括 `PlannerDomain`、`PlannerRole`、`PlannerCredentialFields`、`LanguageWorkspace`；`i18n.js:208` 还替换了 `window.confirm`。
- §3.2 的 `personal-planner:supabase-session:v1` 已确认只有声明，没有读写。
- §6.1、§6.2 的 Service Worker 缓存名现为 `daily-weekly-planner-v10-73-72-company-select-escape`。

**主要新事实：** 平台认证读取依赖 Planner 的 DOM，并会写入连接配置；AI 工作管理接口的 RPC 参数名与 SQL 不一致（线上行为待核验）；会议云端路由不接受当前客户端的 `feeType` 字段。B1、B2 仍然存在。

**G0 更新：** §8 中两个“部分完成”的子项在源码范围内已满足。但线上函数、RPC、迁移历史和 `planner_sync` 的现状未核验，且会影响后续重构安全，因此 **G0 仍未通过**。缺口、所需权限和设计对照见[进度报告 02](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/01ReCode/reports/R0-G0-001-progress-02.md)。
