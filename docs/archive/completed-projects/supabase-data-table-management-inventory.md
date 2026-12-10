# Supabase 数据表统一管理清单

> **已归档（2026-12-10）**：本文件按[文档瘦身盘点](../../document-cleanup-inventory-2026-12-10.md)移入 `docs/archive/`，只作历史参考，不是当前开发入口；当前状态见[文档中心](../../README.md)和[未完成事项索引](../../project-management/pending-work.md)。

> **文档性质：** 阶段性盘点 / 补充参考，不是最终数据库设计规范。  
> **盘点日期：** 2026-11-30  
> **对应应用版本：** `daily_weekly_planner V10.73.17`（以仓库根目录 `VERSION` 为准）  
> **Supabase 项目：** `ouyangxinwei's Project`  
> **Project ID：** `kopvznygsqsheibsjjvv`  
> **数据库：** PostgreSQL 17 · Region `eu-west-2`  
> **范围：** 当前连接项目的 `public` schema  
> **状态：** 只读盘点；未修改数据库、表结构、数据、RLS 或 API。

## 1. 本清单的使用边界

本文件记录的是 **2026-11-30 对应应用版本 V10.73.17 时的 Supabase 表结构快照**，用于了解现有数据分别采用 JSON、关系型字段或混合方式管理。

- 这是一次性补充资料，不是需要持续维护的数据库台账。
- 后续新增、删除或修改数据表时，**不要求同步更新本文件**，也不建立自动同步机制。
- 未来如确实需要重新盘点，应另行确认盘点日期和对应应用版本；不能把本文件当作实时数据库状态。
- 本文中的分类是根据当前字段结构作出的初步归类，不代表最终统一方案，也不表示需要立即迁移或合并表。
- JSONB 字段存在，不等于该表的全部数据都由 JSON 管理；混合型表应单独识别。
- 本次仅确认 RLS 已启用情况，没有逐条审计 RLS Policy 的角色覆盖和实际安全效果。

## 2. 总体盘点结果

| 项目 | 盘点结果 |
|---|---:|
| `public` schema 业务表 | 14 张 |
| 含 JSONB 字段的表 | 8 张 |
| 其中：整体 JSON 数据载体型 | 5 张 |
| 其中：结构化字段 + JSONB 混合型 | 3 张 |
| 不含 JSONB 的关系型表 | 6 张 |
| 当前数据行数合计 | 22 行 |
| RLS 已启用 | 14 / 14 张 |
| Edge Functions | 4 个 |
| Migration 记录 | 18 条 |

> 行数是本次盘点时的快照，不作为业务数据量指标。空表的 JSON 实际内容结构无法从现有数据中确认。

## 3. 数据表分类清单

### A. 整体 JSON 数据载体型（5 张）

这类表以一个 JSONB 字段保存一组模块数据或快照，其他列主要承担用户标识和更新时间等作用。

| 表名 | JSONB 字段 | 当前行数 | 本次观察到的内容 |
|---|---|---:|---|
| `planner_sync` | `data` | 1 | JSON object；包含 `completions`、`plans`、`schemaVersion` |
| `planner_cloud_data` | `data` | 1 | JSON object；包含多个工作区/模块键，如 `plans`、`work`、`language`、`organizer`、`results`、`future`、`memo`、`trash` 等 |
| `repository_cloud_data` | `repositories` | 1 | JSON array |
| `learning_meetings_data` | `meetings` | 0 | 当前无数据，实际 JSON 形状未确认 |
| `ai_work_management_data` | `payload` | 0 | 当前无数据，实际 JSON 形状未确认 |

### B. 结构化字段 + JSONB 混合型（3 张）

这类表同时使用普通列保存可检索、可关联或状态明确的字段，并用 JSONB 保存灵活内容。

| 表名 | JSONB 字段 | 主要结构化字段 | 当前行数 |
|---|---|---|---:|
| `company_records` | `data` | owner、record_type、business_type、title、status、parent_record_id、amount、currency、record_date、due_date、schema_version 等 | 0 |
| `agent_tasks` | `scope` | owner、title、description、task_type、target_repository、status、时间戳等 | 0 |
| `agent_run_steps` | `result`、`evidence` | run_id、step_order、step_key、title、instructions、status、错误信息、执行时间等 | 0 |

说明：
- `company_records` 当前为空，不能据此推断 `data` 的实际 JSON 内容结构。
- `agent_tasks` 和 `agent_run_steps` 当前为空，`scope`、`result`、`evidence` 的实际存储形状尚未从数据行验证。
- `company_records.schema_version` 是显式版本字段；不要将它与应用版本或本清单盘点版本混为一谈。

### C. 关系型 / 非 JSONB 表（6 张）

这些表没有 JSONB 字段，主要通过明确的列、主键和关系保存数据。

| 表名 | 主要用途（按字段初步判断） | 当前行数 |
|---|---|---:|
| `planner_credentials` | 登录账号及密码摘要 | 1 |
| `company_api_rate_limits` | API 请求频率限制计数 | 12 |
| `diary_entries` | 开发日记记录，包含日期、标题、正文、分类、标签和时长 | 1 |
| `company_record_status_history` | 公司业务记录状态变更历史 | 0 |
| `company_record_activity_history` | 公司业务记录活动/操作历史 | 5 |
| `agent_task_runs` | Agent 任务运行记录、状态、提交 SHA、错误和运行时间 | 0 |

注意：关系型表也可能使用数组类型（例如 `_text`、`_uuid`）；数组字段不等于 JSONB。

## 4. JSON 与非 JSON 管理方式的初步理解

| 管理方式 | 当前适用的数据特征 | 当前表举例 | 需要留意 |
|---|---|---|---|
| 整体 JSONB | 模块快照、配置集合、结构经常随功能演进的数据 | `planner_cloud_data`、`repository_cloud_data`、`ai_work_management_data` | 需要应用层定义 JSON 格式、版本、校验、导入导出和兼容策略 |
| 关系型字段 | 需要独立筛选、排序、统计、约束、关联或保留历史的数据 | `diary_entries`、`agent_task_runs`、历史表 | 应明确主键、外键/关联规则、索引、约束及数据访问边界 |
| 混合型 | 核心业务属性相对稳定，同时存在灵活扩展字段 | `company_records`、`agent_tasks`、`agent_run_steps` | 明确哪些字段属于稳定业务契约，哪些内容放入 JSONB；避免同一属性重复存放 |

**初步判断：** 不宜简单要求所有表都改成 JSON，也不宜要求所有数据都拆成关系型列。更合理的讨论起点是按数据用途选择整体 JSONB、关系型或混合型，并保持模块边界清晰。

## 5. 数据备份与同步能力：本次尚未统一确认

数据库中存在 JSONB 字段，只能说明数据库保存了 JSON 结构，不能据此认定应用已经提供统一的 JSON 导入、导出、备份、恢复或云端同步能力。

后续若讨论统一管理，应分别确认：

1. **数据格式：** 每个模块是否有明确 JSON schema / `schemaVersion`，以及旧版本兼容方式。
2. **导入导出：** 是否支持完整导出、预览、校验、冲突处理和恢复。
3. **云端同步：** 是整份快照覆盖、按记录合并，还是增量同步；冲突解决规则是什么。
4. **关系型数据：** 是否需要单独导出，以及如何保留主键、关联、历史记录和时间戳。
5. **安全边界：** 账号凭据、密码摘要、访问密钥等敏感信息不能混入普通业务 JSON 备份。

本文件不对以上能力作统一支持/不支持的最终结论，也不提出当前立即迁移的要求。

## 6. 本次盘点的其他观察

- 本次列出的 14 张表均已启用 RLS；**RLS 已启用不代表 Policy 配置已完整或安全审计已通过**。
- 项目记录到 18 条 migration。Migration 名称可用于追溯开发阶段，但不应仅凭 migration 名称判断表是否仍在使用或是否可以删除。
- 当前项目有 4 个 Edge Functions：`agent-api`、`company-api`、`stock-market-api`、`ai-work-management-api`。
- 本文不包含密码摘要、密钥、Token 或任何凭据值。

## 7. 本文版本标识

| 项目 | 值 |
|---|---|
| 清单版本 | V0.1（初次盘点稿） |
| 盘点日期 | 2026-11-30 |
| 对应应用版本 | V10.73.17 |
| 对应 Supabase Project ID | `kopvznygsqsheibsjjvv` |
| Schema 范围 | `public` |
| 维护方式 | 一次性补充文档；不随数据库表变更自动或例行同步 |
| 最终性 | 非最终设计，供后续讨论参考 |

---

**结论：** 当前盘点到 14 张表，其中 5 张属于整体 JSON 数据载体型，3 张属于结构化字段与 JSONB 混合型，6 张属于关系型/非 JSONB。该分类仅反映 V10.73.17 对应的 2026-11-30 快照，不构成未来必须保持一致的强制规范。
