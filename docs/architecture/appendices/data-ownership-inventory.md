# 附件 B：数据所有权与存储清单

- 日期：2026-12-16
- 对应主文档：[V2 总体架构设计书](../slowly-planner-v2-architecture.md)
- 性质：仓库静态代码审查 + 历史数据库快照；**不是生产数据库实时台账**。

## 1. 数据所有权原则

1. 业务数据由唯一模块拥有；其他模块只能经公开 API/事件访问。
2. 平台偏好、主题、日志和导航状态不属于业务数据。
3. 任何迁移都要保留旧 Key/schema，直到回滚窗口关闭。
4. 备份格式是对外契约，不能因内部重构随意改字段。
5. 不以清除 LocalStorage/IndexedDB 作为升级或修复方案。
6. 生产 DB 表、RPC、RLS、Storage 和 Edge Function 部署状态需实施前只读核验。

## 2. Planner 七分区

| 模块 | LocalStorage Key | 业务归属 | 当前关系 |
|---|---|---|---|
| Plan | `personal-planner:v1` | Planner | 计划数据 |
| Work | `personal-work:v1` | Planner | 工作事项 |
| Language Tasks | `personal-language:v1` | Planner | 计划内外语任务，不等于独立外语学习工作区 |
| Organize | `personal-organizer:v1` | Planner | 整理事项 |
| Results | `personal-results:v1` | Planner | 成绩/成果 |
| Future | `personal-future:v1` | Planner | 未来规划 |
| Memo | `personal-memo:v1` | Planner | 备忘 |

虽然 Key 分开，但当前 Planner Core 仍协调全局搜索、跨分区移动、备忘迁移、整体备份和云端同步。不能把“七个 Key”误判成“七个独立模块”。

### 2.1 备份格式基线（需 R0 逐行确认）

单模块备份审查到的字段轮廓：

- `schemaVersion`
- `categories`
- `plans`
- `completions`
- `trash`
- `moduleType`
- `appVersion`
- `exportedAt`

整体备份轮廓：

- `app: "manman-planner"`
- `backupType: "full"`
- `backupVersion: 1`
- `appVersion`
- `exportedAt`
- `modules`（七分区数据）

**项目所有者已决定不增加整体备份导入。** 整体备份仅作为导出/留存格式，不得作为回滚或恢复导入方案。单分区 JSON 备份仍按当前已有导入能力使用；具体字段和限制由 R0 核验。

## 3. 其他模块数据

| 模块 | 本地存储/缓存 | 云端/API | 数据格式与迁移 |
|---|---|---|---|
| 外语学习 | `personal-language-study-workspace:v1` | 不属于 Planner 七分区云快照 | schema 2；独立 JSON 导入/导出；V1→V2 迁移；导入上限及恢复行为需核验 |
| 学习会议 | `planner:learning_meetings`（审查发现） | 当前模块使用本地数据；Company API 中的相关路由属于预留/待核验，不据此认定模块使用云端数据 | 本地会议数组；JSON/ICS 导出/迁移 |
| AI 工作管理 | `planner:ai-work-management:v1` | 当前模块使用本地数据；历史云端资源如仍存在，需与当前调用区分 | schema 2；backup format `planner-ai-work-management-backup`，formatVersion 1 |
| 开发日记 | 无独立业务 LocalStorage | Diary RPC：create/update/delete/list_day/list_week/search | 服务端业务记录；API/RPC 契约 |
| Company | 无独立业务 LocalStorage | `company-api`、Company 业务表和私有 Storage | 业务记录与附件分离；文件 metadata 与对象存储 |
| 仓库管理 | 无业务 LocalStorage（审查发现） | Company API `/repositories`、独立云端数据表 | schema 形态 `oooo.repository-management` version 1 |
| Agent | 内存凭据/执行上下文（审查发现） | `agent-api` 任务/运行/步骤 | 需 R0 核对任务与运行数据 schema |
| Weather | `planner:weather-dashboard:v2` 缓存 | Open-Meteo | 缓存数据，不作为业务备份 |
| Stock | `planner:stock-dashboard:v1` 缓存 | Stock Edge Function | 行情缓存，不作为业务备份 |

## 4. 平台状态与日志

R0 还需从当前代码补齐外语学习、排序偏好、连接配置、备忘迁移标记等实际使用的 LocalStorage Key。当前评审材料未提供这些 Key 的准确名称，因此不得在本附件中猜写；须记录 Key、读写文件和数据用途。

| 类别 | Key/存储 | 归属 | 说明 |
|---|---|---|---|
| 当前工作区 | `personal-planner:active-workspace:v1` | Platform | 导航状态 |
| 当前模块 | `personal-planner:active-module:v1` | Platform | 导航状态 |
| 角色展示 | `planner:user_role` | Platform/UI | 不可作为服务端授权依据 |
| 主题 | `personal-planner:theme:v1` | Platform | 用户偏好 |
| 同步元数据 | `personal-planner:sync-meta:v1` | Planner/Platform adapter 待明确 | 不应由无关模块写入 |
| 运行日志 | IndexedDB `manman-planner-runtime-logs` | Platform | 本地诊断数据，不上传业务云端 |
| 日志设置 | `personal-planner:runtime-log-settings:v1` | Platform | 日志配置 |

## 5. 数据库历史快照与 API 资源

历史盘点记录过 14 张业务表（2026-11-30 快照），其中部分使用 JSONB；该数字仅代表当时快照，不可视为当前生产 schema。R0 必须只读检查当前 Supabase 项目（如授权连接可用）并核对：

- 表、列、主外键、索引、RLS 和策略；
- RPC 函数签名、SECURITY DEFINER、search_path、执行权限；
- Edge Function 当前源码与已部署版本差异；
- Storage bucket、公开/私有属性、对象路径权限；
- 生产数据样本仅在必要时脱敏查看，不导出真实凭据或个人敏感信息。

初步识别的云端能力包括 Planner 的 `planner_login`、`planner_get_data`、`planner_put_data`；Diary 的 `planner_diary_*` RPC；Company API；Agent API；AI 工作管理 API（需复核当前调用状态）；Stock Edge Function。

## 6. V2 数据适配与迁移要求

- 每个模块定义 `DataOwner`、`SchemaVersion`、`RepositoryAdapter` 和 `BackupAdapter`。
- 业务层只依赖 Repository 接口；LocalStorage/IndexedDB/Supabase/REST 是 Adapter。
- 模块数据不能通过 Main 汇总写入；跨模块查询使用只读聚合 API。
- 导入时校验模块 ID、格式、版本、大小、必填字段、引用关系和冲突；不得据此扩展整体备份导入。
- 当前多个模块未监听 `storage` 事件，多标签页并行编辑可能整块覆盖；R0 应记录风险，存储层拆分前复核并确定最小安全处理方式。
- 迁移采用双读/单写或明确的 expand-migrate-verify-switch-contract；避免两个版本同时写入造成分叉。
- 迁移前做可恢复备份，迁移后比对记录数、关键字段、关联关系和业务行为。
- 对云端覆盖型同步明确“覆盖”与“合并”的语义，UI 必须显示影响范围并要求确认。
- 所有测试写操作先确认连接目标，避免误写生产数据。

## 7. R0 待核验项

- Planner 完整单模块/整体备份 schema、整体导入能力和真实样本。
- AI Work Management 当前是否调用云端 API，历史残留资源是否仍存在。
- Learning Meetings 云端路由是否被任何客户端使用。
- Diary/Company/Agent/Repository 的当前生产表和 RPC 状态。
- Planner Auth 是否仍将密码传给模块；哪些调用方实际读取该字段。
- 当前生产 DB 的表、策略、函数和 Storage 状态。
- 所有 schema 的实际版本、迁移入口和向后兼容窗口。

本附件中的任何历史状态均不能单独作为生产写操作授权。


## R0 最新数据核验补充（2026-12-23）

本节的实时数据库快照和当前代码事实以[真实代码基线报告](../architecture-baseline-2026-12-23.md)为准。

### 本地数据 Key 复核

除 Planner 七个业务分区外，当前代码还使用以下关键本地状态：

- Planner/平台：`personal-planner:memo-migration:v1`、`personal-planner:active-module:v1`、`personal-planner:theme:v1`、`personal-planner:sync-meta:v1`、`personal-planner:sort-mode:v1`、`personal-planner:supabase-config:v1`、`personal-planner:language:v1`、`personal-planner:active-workspace:v1`、`planner:user_role`、`personal-planner:runtime-log-settings:v1`。
- 外语学习：`personal-language-study-workspace:v1`、`personal-language-study-workspace:v1:pre-v2-backup`。
- 学习会议：`planner:learning_meetings`。
- AI 工作管理：`planner:ai-work-management:v1`（schema 2）。
- Weather/Stock：`planner:weather-dashboard:v2`、`planner:stock-dashboard:v1`。
- Planner Core 声明 `personal-planner:supabase-session:v1` 常量，但当前未发现对应读写调用，需确认是否为遗留常量。

运行日志使用 IndexedDB：`manman-planner-runtime-logs` / `entries`。当前代码中明确发现 AI 工作管理监听 `storage` 事件；不能推断所有模块都有跨标签页同步。

### 生产只读快照

- Supabase 项目 `kopvznygsqsheibsjjvv`：ACTIVE_HEALTHY，Postgres 17.11.0.003。
- public schema 当前 14 张表，均启用 RLS；仅 `planner_sync` 有 4 条 authenticated own-row policies，其余 13 张表当前没有直接 RLS policy。
- 当前已应用 Migration 17 条，最新 `20261129130520`。
- `company-documents` bucket 为 private，单文件限制 10 MB。
- 当前各表行数、Migration 名称、RLS/函数权限和待确认的遗留数据域，详见 R0 报告 §4。

### 备份格式保护

- Planner 单分区 JSON 含 `moduleType`、`appVersion`、`exportedAt`。
- Planner 整体 JSON 是七分区导出格式；当前没有整体导入。
- 外语学习、AI 工作管理、学习会议各自有独立 JSON/ICS 迁移方式，不属于 Planner 七分区。
- 学习会议、AI 工作管理的云端表/接口虽存在于仓库或 Supabase，但当前 Web 客户端使用本地数据；不得据此擅自启用云同步或清理遗留资源。


## 8. 字段级存储台账（2026-12-23，第二轮核验）

- 核验 HEAD：`193075460e709df22dd52bb5d72a4bc2ea82fa62`。依据为实际读写代码，未读取任何真实用户数据。
- 本节补齐 §3、§4、§7 中的字段级缺口；数据库结构来自**仓库 SQL**，不代表当前线上状态。

### 8.1 Planner 七分区

Owner：Planner。七个 Key 见 §2，定义于 `planner-core.js:4`，字段结构相同。

**分区状态**（`planner-domain.js:327-360`）

| 字段 | 类型 | 必填 / 默认 | 规则 |
|---|---|---|---|
| `schemaVersion` | number | 必填 | 必须为 1，否则整份拒绝 |
| `categories` | string[] | 默认为各分区预设 | 每项 ≤30 字，忽略大小写去重 |
| `plans` | object[] | 必填 | 任一记录无效则整份拒绝 |
| `completions` | object | 必填 | 值必须为 boolean；键：plan、organize 为 `id\|period\|periodKey`，其余为 `id\|分区`（`:33-40`） |
| `trash` | object[] | 可选 | `{plan, deletedAt, completions}`；保留 30 天（`:68,114`） |

**计划记录**（`planner-domain.js:270-290`）

| 字段 | 类型 | 必填 / 默认 | 约束 |
|---|---|---|---|
| `id` | string | 必填 | 导入时不允许重复 |
| `title` | string | 必填 | ≤100 |
| `note` | string | `''` | ≤500 |
| `referenceUrl` | string | `''` | ≤2048 |
| `period` | string | 必填 | daily、daily_random、weekly、weekly_random、monthly、monthly_random、yearly |
| `category` | string | 第一个分类 / 未分类 | 不在分类表内时回退 |
| `status` | string | 待处理 | 待处理、进行中、已完成 |
| `priority` | number | 1 | 整数 1～5 |
| `dueAt` | string | `''` | `YYYY-MM-DDTHH:mm` |
| `notifiedFor`、`archivedAt` | string | `''` | |
| `cycleId` | string | 仅随机周期 | |
| `createdAt`、`updatedAt` | string | 当前时间 | ISO |
| `memoSourceModule`、`memoSourcePeriod` | string | `''` | 备忘来源 |

规范化会**丢弃所有未列出的字段**，这是 B1 的根源。

| 行为 | 代码 | 说明 |
|---|---|---|
| 读取 | `planner-core.js:76,77` | 坏数据保留原文，内存用空状态，并锁定该分区写入 |
| 写入 | `:103` | 先写同步时间再写数据，失败回滚同步时间 |
| 移动 | `:254-290` | 直接写目标 Key（`:276`），**不更新目标同步时间（B2）**；目标取自 `moduleCache` 或规范化结果（`:266-272`，B1） |
| 整体下载 | `:65` | 写七个 Key，失败时回滚全部 |
| 迁移 | `:82-99` | “工作”分类改为“未分类” |
| 过期清理 | `:104` | 随机周期到期后永久删除，不进回收站 |
| 未启用的迁移 | `:53,81` | 一星转备忘的本地与云端迁移函数没有调用方 |

**备份**

| 格式 | 结构 | 导出 / 导入 |
|---|---|---|
| 单分区 | 分区状态 + `moduleType`、`appVersion`、`exportedAt` | 导出 `:105`；导入 `:180-181`：≤2 MB、≤5000 计划、≤5000 回收项、≤100000 完成记录；校验 `moduleType`；整份替换。Plan 接受缺少 `moduleType` 的旧文件 |
| 整体 | `{app:'manman-planner', backupType:'full', backupVersion:1, appVersion, exportedAt, modules}` | 只有导出（`:106-107`）；任一分区无效即取消 |
| 云端快照 | Plan 状态在顶层；另有 `work`、`language`、`organizer`、`results`、`future`、`memo`、`_memoMigrationVersion`、`_syncMeta`、`_clientSyncMeta`（`:59`） | 上传、下载都要先确认，并在写入前重新读取比较（`:51`） |

注意：分区 `organize` 在云端快照中的字段名为 `organizer`。

### 8.2 Planner 与平台的偏好、状态

| Key | 结构 | 读写位置 | 归属 |
|---|---|---|---|
| `personal-planner:sync-meta:v1` | `{schemaVersion:1, modules:{七分区: ISO\|null}}` | `planner-core.js:43-46` | Planner |
| `personal-planner:memo-migration:v1` | `'1'` | 写：整体下载 `:65`；读：未被调用的 `:81` | Planner |
| `personal-planner:active-module:v1` | 分区名 | `:100,511` | Planner 导航 |
| `personal-planner:sort-mode:v1` | priority-desc、default、title、created-desc、created-asc | `:70,465` | Planner 偏好 |
| `personal-planner:theme:v1` | light、dark（默认 dark） | `:23-24` | 平台偏好，由 Planner 读写 |
| `personal-planner:supabase-config:v1` | `{url, key}`（公开客户端 key） | `:32-33`；写入由 `:36,471` 触发 | 平台连接配置，由 Planner 读写 |
| `personal-planner:supabase-session:v1` | — | 仅声明，**全仓无读写**；可判定为遗留常量 | — |
| `personal-planner:active-workspace:v1` | plan、language、company、ai | `workspace-shell.js:10,24`；`index.html:99` 首屏读取 | 平台导航 |
| `personal-planner:language:v1` | zh、en、ja | `i18n.js:3,126,203` | 平台偏好 |
| `planner:user_role` | personal、admin | `role-control.js:5-23`；`index.html:99` 首屏读取 | 平台界面模式，不是权限 |
| `personal-planner:runtime-log-settings:v1` | `{debugEnabled}` | `logger.js:156,234` | 平台日志 |

七个业务 Key 还会被健康检查只读访问（`health-check.js:14`），Key 名由 Planner 传入。

**运行日志**：IndexedDB `manman-planner-runtime-logs` v1，对象仓库 `entries`（keyPath `id`；索引 createdAt、level、module、executionId；`logger.js:4-6,56-66`）。字段：id、createdAt、timestamp、level、module、functionName、phase、result、executionId、spanId、parentSpanId、durationMs、appVersion、message、details（`:95-111`）。写入前脱敏（`:25-53`）；保留 30 天且最多 10000 条；不可用时改存内存 200 条。可导出 JSON / CSV，不提供导入。

未发现 `sessionStorage` 或 Cookie 使用。Cache Storage 只由 `sw.js` 使用。

### 8.3 其他模块的本地数据

**外语学习** — `personal-language-study-workspace:v1`，schema 2（`language-workspace.js:6-17,62`）

| 部分 | 字段 |
|---|---|
| 顶层 | `schemaVersion`、`items[]`、`records[]`、`notes[]`、`settings{activeTab, toeic?{picks}}` |
| item（`:101-126`） | `id`（必填）、`title`（≤160，默认未命名内容）、`language`（≤30，其他）、`type`（vocabulary、grammar、reading、listening、question、other）、`category`（≤60，未分类）、`unit`（≤60）、`level`（≤30）、`prompt`、`answer`、`options[]`、`notes`、`status`（not_started、learning、completed、review、mastered）、`lastStudiedAt\|null`、`createdAt`、`updatedAt`、`exam?{set,test,part,number,groupStart?,groupEnd?}` |
| record（`:128`） | `id`、`itemId`、`title`、`language`、`type`、`action`、`status`、`at` |
| note（`:134`） | `id`、`itemId`、`text`（≤3000）、`createdAt`、`updatedAt` |

- item、record 保留未知字段。无效 note 会被静默过滤；无效 item 或 record 使整份拒绝。
- V1→V2（`:140-187`）：先把原文存入 `…:pre-v2-backup`，再写入；失败时进入只读并可导出原文。
- 导出 `:755`；导入 `:762`：≤5 MB，校验 `moduleType:'language-workspace'`，整份替换，写入失败回滚。

**AI 工作管理** — `planner:ai-work-management:v1`，schema 2（`ai-management-workspace.js:14-24`）

- 顶层：`schemaVersion`、`updatedAt`、`categories[]`、`tools[]`。
- tool：`id`、`shortName`、`fullName`、`url`、`primaryFunction`、`category`、`voiceSupport`（yes、no、pending）、`note`、`rating`（null 或 1～5 整数）、`visible`、`clickCount`、`lastClickedAt|null`、`createdAt`、`updatedAt`。
- Key 不存在时写入 10 条预设工具，页面加载即执行（`:20`）。坏数据进入只读。
- V1→V2 会移除 `accounts` 并直接覆盖原 Key，**没有迁移前备份**。
- 备份 `{format:'planner-ai-work-management-backup', formatVersion:1, exportedAt, data}`（`:22`）；导入 ≤5 MB，按 id 合并；数据不可读时可整份恢复（`:23-24`）。

**学习会议** — `planner:learning_meetings`（`learning-meetings.js:8,193-270`）

- 裸 JSON 数组，**没有 schemaVersion 和外层结构**。
- 字段：`id`、`title`（必填 ≤300）、`startDate`（必填）、`startTime`、`endDate`、`endTime`、`location`（≤500）、`cost`（≤200）、`feeType`（unknown、free、paid）、`description`（≤5000）、`url`（http/https ≤2000）、`region`（tokyo、yokohama、online、other）、`format`（offline、live、recorded、hybrid）、`reminderMinutes`（0～10080，默认 15）、`createdAt`、`updatedAt`。
- 坏数据不覆盖原文，只允许导入恢复。JSON 导出为裸数组（`:277`）；导入（`:393`）为追加，按 `title|startDate` 去重，任一记录无效即全部取消。ICS 仅导出（`:321-356`）。

**缓存**

| Key | 结构 | TTL |
|---|---|---|
| `planner:weather-dashboard:v2` | `{fetchedAt:number, data:[2 城市]}` | 10 分钟；请求失败时显示旧缓存（`weather-dashboard.js:3,11-12,22`） |
| `planner:stock-dashboard:v1` | 行情响应 + `fetchedAt`（毫秒） | 15 分钟（`stock-dashboard.js:4-5,41-51`） |

Diary、Company、Repository Management、Agent 没有本地持久化。Company 有内存缓存（15 秒 / 60 秒，`company-business.js:27-28`）；Agent 凭据只存内存。

### 8.4 多标签页与共享存储

- 只有 AI 工作管理监听 `storage`。Planner、外语学习、学习会议均为整份覆盖写入，且不监听变化：两个标签页同时编辑时，后写者会覆盖先写者。
- 本地没有两个业务模块写同一个 Key 的情况。健康检查只读 Planner Key。
- 服务端 `company_records` 由 Website、Business、Records 三部分共用，以 `record_type` 区分。

### 8.5 服务端数据（仓库 SQL 定义）

| 表 | 定义 | 主要结构 | 访问方式 |
|---|---|---|---|
| `planner_credentials` | `docs/supabase-setup.sql` | username（限定单账号）、password_hash、created_at | 仅 RPC |
| `planner_cloud_data` | 同上 | username、data jsonb、updated_at | `planner_get_data` / `planner_put_data` |
| `diary_entries` | `20261121000357` | id、user_id、date、title（1～200）、content、category、tags[]、duration_min（≥0）、created_at、updated_at | 6 个 `planner_diary_*` |
| `company_records` | `20261120032536` | id、owner_username、record_type（7 种）、business_type、title（1～300）、status、parent_record_id、related_record_ids[]、amount numeric(20,6)、currency、record_date、due_date、data jsonb、schema_version、created_at、updated_at | `company_*` RPC，仅 service_role |
| `company_api_rate_limits` | `20261120032938` | ip_hash、window_started_at、request_count、updated_at | `company_consume_ip_rate_limit` |
| `company_record_status_history` | `20261124120058` | record_id、record_type、old_status、new_status、changed_at | 触发器写入，RPC 读取 |
| `company_record_activity_history` | `20261124223414` | record_id、record_type、record_title、action、changed_fields[]、occurred_at | 触发器写入，RPC 读取 |
| `repository_cloud_data` | `20261126100000` | username、repositories jsonb（≤1000）、updated_at | company-api |
| `learning_meetings_data` | `20261127090000` | username、meetings jsonb（≤1000）、updated_at | company-api；Web 端不调用 |
| `agent_tasks`、`agent_task_runs`、`agent_run_steps` | `20261128112330`、`20261128112419` | 任务、运行、步骤 | agent-api（service_role 直接读写表） |
| `ai_work_management_data` | `20261129110041` 及后两次迁移 | username、payload jsonb（≤5 MB）、updated_at | ai-work-management-api；Web 端不调用 |
| `planner_sync` | **仓库没有建表 SQL，也没有代码引用** | 历史文档记载为旧同步表 | 待核验 |

- 以上仓库 SQL 建表均启用 RLS 并收回客户端直接访问权限。
- Storage：`company-documents`，私有，10 MB，12 种 MIME（`20261121090000`）。对象路径为 `父记录 id/随机 UUID`。
- `company_records.data` 按类型：customer `{contact_name,email,phone,website,address,notes}`；project `{description,progress_mode,progress_percent,manual_progress_percent}`；task `{description}`；follow_up `{customer_id,project_id,project_title,method,outcome,next_follow_up_date,notes}`；transaction `{customer_id,project_id,project_title,direction,category,notes}`；document `{customer_id,project_id,project_title,document_type,document_number,notes}`；file `{file:{bucket,path,fileName,mimeType,fileSize,uploadedAt}}`。来源：`company-website.js:191`、`company-business.js:1321-1331`、`company-records-workspace.js:437-456`、`company-api/index.ts:746-755`。
- Planner 的表和 RPC 只存在于 `docs/*.sql`，不在 `supabase/migrations/`；两份 `agent_core_tables` 迁移重复建同一组表，第二份使用 `if not exists`。只执行迁移目录不能重建完整数据库。

### 8.6 同源独立页面的存储

| 页面 | 存储 |
|---|---|
| `88WordGame/visual-demo.html:38` | LocalStorage `pixelHero.techDemo.v02` |
| `testnisa-lab/js/indexeddb.js:1` | IndexedDB `testnisa-technical-lab` v2 |
| `testnisa-lab/js/wiki.js:3` | IndexedDB `testnisa-wiki-lab` v1 |
| `99aiweb/` | 未发现持久化 |

均不属于主应用业务数据。
