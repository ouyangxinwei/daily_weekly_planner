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
