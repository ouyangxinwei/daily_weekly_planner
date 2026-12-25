# 05-01 存储总表与数据规则

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `eea5ffa`（2026-12-25）
- 范围：浏览器存储、服务端表和文件存储各归谁。字段见 [Planner 数据与同步](02-planner-data-and-sync.md) 和[其他模块数据](03-module-data.md)

## 1. 规则

1. 每份业务数据只有一个归属模块，其他模块不得直接写入。
2. 重构版使用与正式版**相同的 Key、schema 和备份格式**。同一浏览器、同一来源下，两版读写的是同一份数据。
3. 改 Key、schema、备份格式或同步含义，须单独批准，并按第 6 节的步骤迁移。
4. 读到无法识别的数据时保留原文，不用空数据覆盖。
5. 密码、令牌和签名地址不得写入存储、备份或日志。
6. 不以清除浏览器数据作为升级或修复手段。

## 2. LocalStorage：业务数据

| Key | 归属 | 版本 |
|---|---|---|
| `personal-planner:v1` | Planner · 计划 | 1 |
| `personal-work:v1` | Planner · 工作 | 1 |
| `personal-language:v1` | Planner · 外语任务 | 1 |
| `personal-organizer:v1` | Planner · 整理 | 1 |
| `personal-results:v1` | Planner · 成绩 | 1 |
| `personal-future:v1` | Planner · 未来 | 1 |
| `personal-memo:v1` | Planner · 备忘 | 1 |
| `personal-language-study-workspace:v1` | 外语学习 | 2 |
| `personal-language-study-workspace:v1:pre-v2-backup` | 外语学习，迁移前原文 | 1 |
| `planner:ai-work-management:v1` | AI 管理 | 2 |
| `planner:learning_meetings` | 学习会议 | 无版本号 |
| `planner:project-hub:registry:v1` | Project Hub | 1.0.0 |

- Key 名中的 `v1` 不代表 schema 版本，以数据内的 `schemaVersion` 为准。
- Planner 的七个 Key 属于**同一个业务域**，不是七个模块。
- `personal-language:v1` 是计划里的外语任务，与外语学习工作区是两份数据。

## 3. LocalStorage：状态、偏好和缓存

| Key | 内容 | 归属 |
|---|---|---|
| `personal-planner:sync-meta:v1` | 七分区的本地更新时间 | Planner |
| `personal-planner:memo-migration:v1` | 备忘迁移标记 `'1'` | Planner |
| `personal-planner:active-module:v1` | 当前分区 | Planner |
| `personal-planner:sort-mode:v1` | 排序方式 | Planner |
| `personal-planner:theme:v1` | `light` / `dark` | 平台；Planner 和 Project Hub 读写 |
| `personal-planner:language:v1` | `zh` / `en` / `ja` | 平台 |
| `personal-planner:active-workspace:v1` | 当前工作区 | 平台 |
| `personal-planner:supabase-config:v1` | 项目地址和公开客户端 key | 平台；目前由 Planner 读写 |
| `personal-planner:runtime-log-settings:v1` | 是否记录 DEBUG | 平台 |
| `planner:user_role` | 界面模式，**不是权限** | 平台 |
| `planner:weather-dashboard:v2` | 天气缓存，10 分钟 | Weather |
| `planner:stock-dashboard:v1` | 行情缓存，15 分钟 | Stock |

`personal-planner:supabase-session:v1` 只有常量定义，没有读写。

## 4. 其他浏览器存储

| 介质 | 名称 | 内容 |
|---|---|---|
| sessionStorage | `planner.workspace.return.v1` | 从 Project Hub 返回用的 `{ role }`；仅正式版，见[登录与入口](../03-platform/02-auth-and-entry.md) |
| IndexedDB | `manman-planner-runtime-logs` | 运行日志，见[公共能力](../03-platform/03-shared-services.md) |
| Cache Storage | 由 `sw.js` 管理 | 页面资源；仅正式版 |

Diary、Company、Repository Management 和 Agent 不在浏览器中持久化业务数据。登录状态和 Agent 凭据只在内存中。

## 5. 服务端存储

依据是仓库中的 SQL，**不代表线上现状**；线上只有 [2026-12-23 的快照](../../../docs/architecture/architecture-baseline-2026-12-23.md)。

| 表 | 归属 | 访问方式 |
|---|---|---|
| `planner_credentials` | 平台登录 | 仅 RPC 内部 |
| `planner_cloud_data` | Planner | `planner_get_data`、`planner_put_data` |
| `diary_entries` | Diary | `planner_diary_*` |
| `company_records` | Company，按 `record_type` 分 7 类 | company-api |
| `company_record_status_history`、`company_record_activity_history` | Company，触发器写入 | company-api |
| `company_api_rate_limits` | Edge Function 限流 | 仅服务端 |
| `repository_cloud_data` | Repository Management | company-api |
| `agent_tasks`、`agent_task_runs`、`agent_run_steps` | Agent | agent-api |
| `learning_meetings_data` | 学习会议 | 网页不使用 |
| `ai_work_management_data` | AI 管理 | 网页不使用 |
| `planner_sync` | 不明 | 仓库没有建表 SQL，也没有代码引用 |

文件存储：私有 bucket `company-documents`，单文件 10 MB，归 Company。

Planner 的表和 RPC 只写在 `docs/*.sql`，不在 `supabase/migrations/`。因此**只执行迁移目录不能重建完整数据库**。

## 6. 数据迁移步骤

`expand → migrate → verify → switch → contract`

| 步骤 | 要求 |
|---|---|
| expand | 增加新结构，旧版仍能读写 |
| migrate | 先保存原文，再转换；失败时原数据不变 |
| verify | 比对记录数、关键字段和关联关系 |
| switch | 切换到新结构，同一时间只有一处写入 |
| contract | 回滚期结束并获批准后，才清理旧结构 |

当前重构**不包含**任何 schema 迁移。

## 7. 已知问题

| 问题 | 影响 |
|---|---|
| 多标签页整份覆盖 | 只有 AI 管理和 Project Hub 监听 `storage`。外语学习在每次操作前采用最新数据。Planner、学习会议在两个标签页同时编辑时，后保存的会覆盖先保存的 |
| 同时打开正式版和重构版 | 与上一条相同，因为两版共用数据。对比时只在一版中编辑，或使用不同来源 |
| 学习会议没有版本号 | 将来改结构时，只能靠内容判断新旧 |
| 整体备份不能导入 | 所有者已决定不增加该功能，因此不能把整体备份当作一键恢复手段 |
