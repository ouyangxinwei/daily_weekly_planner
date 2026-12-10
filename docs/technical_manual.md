# 技术手册

本文档描述当前系统的技术边界和关键实现入口。历史版本实现细节及当时的验收状态见 [开发历史档案](development-history.md)；运行日志专项技术设计见 [运行日志设计](runtime-logging.md)。

## 1. 应用结构

- `index.html`：应用入口、主要页面结构及模块脚本加载。
- `i18n.js`：主应用中英日界面文案。
- 模块脚本与样式：按功能拆分为独立 JS/CSS 文件。
- `src/language-learning/language-workspace.js`、`src/language-learning/language-workspace.css`：独立外语学习工作区。
- `src/diary/diary.js`、`src/diary/diary.css`：开发日记模块。
- `src/learning-meetings/learning-meetings.js`、`src/learning-meetings/learning-meetings.css`：学习会议模块。
- `entry-flow.js`、`role-control.js`：最外层入口分流与个人/管理员界面模式。
- `src/stock/stock-dashboard.js`：美股七巨头行情看板。
- `src/agent/agent-workspace.js`：管理员工作台中的 Agent 管理工作区。
- `workspace-header.css`：个人/管理员工作区通用页头样式。
- AI 工作管理与 GitHub 仓库管理的脚本分别见本手册第 10、11 节。
- `sw.js`：Service Worker 与静态资源缓存策略。
- `manifest.webmanifest`、`icon.svg`：PWA 元数据与图标。
- `logger.js`、`runtime-logs.js`、`health-check.js`：运行日志、日志界面和健康检查。

项目采用原生 HTML、CSS、JavaScript，不依赖前端打包流程作为运行前提。

## 2. 计划模块数据

计划、工作、外语任务、整理、成绩、未来等模块使用独立数据分区。主要本地键如下：

| 模块 | LocalStorage key |
|---|---|
| 计划 | `personal-planner:v1` |
| 工作 | `personal-work:v1` |
| 外语任务 | `personal-language:v1` |
| 整理 | `personal-organizer:v1` |
| 成绩 | `personal-results:v1` |
| 未来 | `personal-future:v1` |
| 备忘 | `personal-memo:v1` |

`personal-planner:memo-migration:v1` 是备忘迁移完成标记，不是独立业务数据分区；迁移程序用它避免重复迁移。备忘本体仍保存在 `personal-memo:v1`。

计划、工作、外语任务、整理、成绩、未来和备忘共七个模块复用部分列表和编辑引擎，但数据、分类、归档、回收站、JSON 备份和云端分区按模块隔离。整体 JSON 备份遍历七个模块；不要因模块共用 UI 而合并存储键。

## 3. Supabase 账号与云端快照

- 计划系统沿用自定义数据库账号校验及 RPC。
- 主要 RPC：`planner_login`、`planner_get_data`、`planner_put_data`。
- 浏览器端只使用公开客户端配置，不得使用 `service_role`。
- 云端快照按模块分区；单模块同步必须保留其他模块分区。
- 上传/下载属于覆盖型同步，不是实时双向合并；执行前应阅读界面确认提示并保留 JSON 备份。
- planner 认证与同步对象的初始定义位于 `docs/supabase-setup.sql`；`planner_get_data` 的 V10.25 覆盖保护更新见 `docs/migration_V10.25_sync_overwrite_protection.sql`。
- 当前 `supabase/migrations/` 未包含上述 planner RPC 的初始创建迁移。2026-12-02 生产只读核查确认 `planner_credentials`、`planner_cloud_data` 及相关 RPC 对象存在；这不表示新环境仅执行 migrations 目录即可完整重建。新环境初始化前应核对并按目标环境适用版本评估上述 SQL，执行前确认目标项目；本记录不授权对生产执行 SQL。
- 其他历史数据库迁移 SQL 保持为独立脚本，不要把可执行 SQL 并入 Markdown 档案。

早期认证设计演进见[数据库认证历史档案](archive/historical-design/database_auth_design_document.md)（V1–V9）；当前实现以本节、`docs/supabase-setup.sql`、相关迁移脚本及 P-010 只读核查记录为准。

## 4. 外语学习工作区

- 独立于计划工作区内的外语任务列表。
- 使用独立 LocalStorage 数据键及独立 schemaVersion。
- 支持独立 JSON 导入/导出及兼容迁移。
- 不参与计划模块的 Supabase 云端快照与七模块整体备份。

三语说明：[中文](language-learning-workspace.md) · [English](language-learning-workspace.en.md) · [日本語](language-learning-workspace.ja.md)。

## 5. 个人公司网站

- 前端入口和资源：`company-website.js`、`company-website.css`、`company-business.js`、`company-business.css`，以及 V10.56.0 的 `company-records-rules.js`（纯规则）和 `company-records-workspace.js`（交易/文档/附件界面）、V10.63.0 的 `company-decision-center.js`（经营分析纯规则）、V10.64.0 的 `company-contribution-analysis.js`（客户/项目收支归属分析纯规则）、V10.65.0 的 `company-customer-health.js`（客户关系健康度规则）；V10.66.0 的 `company-project-delivery-analysis.js`（计划进度与实际进度偏差分析规则）；`src/company/company-business.js` 增加统一经营决策台入口，整合客户、项目、任务、跟进、交易和近期活动。V10.58.0 新增 `company-record-loader.js`：公司业务记录的完整分页读取（total 一致、无空页/短页、最终数量等于 total，否则报错）和短时缓存（进入页面 15 秒、页面内筛选/翻页 60 秒、刷新重读、写入后清空），所有需要全量数据的地方都经由它读取。
- 后端：Supabase Edge Function `company-api`；当前源码路由包括：`POST /auth/verify`（验证当前登录凭据）、`GET/PUT /repositories`（GitHub 仓库清单）、`GET/PUT /learning-meetings`（学习会议快照）、`POST /files/abort`（中止未完成的附件上传），以及既有公司业务记录、附件和历史查询路由。源码包含路由不等于生产 Edge Function 已部署到相同版本；部署状态以实际部署记录为准。
- 业务表：`company_records`，通过 `record_type` 区分 customer、project、task、follow_up 等对象；任务通过 `parent_record_id` 关联项目，`due_date` 保存截止日期。V10.45.0 使用 `data.progress_mode`（manual/auto）、`data.manual_progress_percent`、`data.progress_percent` 及自动统计字段；数据库触发器在任务变化时更新自动进度。
- 前端复用当前登录会话，通过 HTTPS Basic Authorization 请求 API；不得把密码持久化到 LocalStorage，也不得暴露 service-role/secret key。
- V10.59.0：客户卡片及项目、任务、跟进列表通过 `window.CompanyRecords.openAttachments(record)` 复用统一附件管理窗口；上传/下载仍由 company-api v10 签发短时 URL，前端不得持久化签名 URL。
- 客户、项目、项目任务和跟进记录与计划模块 LocalStorage、云端快照隔离。
- 项目删除受下游关联保护，不应擅自改成级联删除。
- 交易（`transaction`）：`amount`/`currency` 原值、`record_date`、`data.direction`（income/expense）；文档（`document`）：`data.document_type`、`data.document_number`、`record_date`、`due_date`。两者的 `parent_record_id` 为关联项目或客户，与业务跟进相同。
- 附件（`file`）：元数据在 `company_records`（`parent_record_id` 指向所属记录，`data.file` 保存 bucket/path/fileName/mimeType/fileSize/uploadedAt），内容在私有 Bucket `company-documents`。只能通过 `company-api` 的 `/files` 端点管理：`POST /files/upload-url`、`POST /files`、`GET /files?parent_record_id=`、`GET /files/:id/download-url`、`DELETE /files/:id`；`/records` 不能创建、修改或删除 file 记录。
- 签名下载 URL 有效期 300 秒，属于短期凭据，不得写入日志、LocalStorage 或业务记录。
- `supabase/migrations/20261124223326` 至 `20261124224743`：Phase 3-B-D 业务活动审计。最终表 `company_record_activity_history` 记录客户/项目/任务/跟进的创建、普通字段变更（仅字段名）和删除；项目/任务/跟进状态沿用 `company_record_status_history`，客户状态变化记录为字段名；查询时合并。RLS 开启、客户端直接权限撤销；`company_list_activity_history` 由 company-api v10 认证后调用。活动不存储字段值，自动进度派生字段不产生活动噪声。
- `supabase/migrations/20261124120058_company_record_status_history_phase_3b_c.sql`：为 project/task/follow_up 创建状态历史审计表；数据库触发器记录初始状态和每次实际状态变化，时间由 PostgreSQL 生成。历史表启用 RLS 并撤销客户端角色直接权限；`company_list_status_history` RPC 仅授予 service_role，且在函数内验证现有账号密码与 owner。company-api 提供认证后的 `/status-history` 读取入口。V10.61.0 起业务趋势按真实进入 completed 状态的事件时间统计；此前历史不回填。
- `supabase/migrations/20261121090000_company_documents_storage_stage_3a.sql`：创建私有 Bucket（10 MB、MIME 允许列表），不创建 `storage.objects` 客户端策略。
- `supabase/migrations/20261120065100_company_project_progress_linkage_stage_1h.sql`：增加项目进度同步触发器；触发器使用 SECURITY DEFINER、空 search_path、按 owner/project 过滤并撤销普通角色直接执行权限。

专项设计、数据库和 API 说明见 [公司网站开发文档](company-website/README.md)。

## 6. 天气服务

首页天气使用 Open-Meteo。天气缓存独立于业务模块数据，不参与 Supabase 计划快照。城市、预报字段、缓存和排序规则见 [功能与系统说明：天气看板](feature_and_system_guide.md#天气看板详细说明)。

## 7. 运行日志与健康检查

- 日志存储在独立 IndexedDB，不上传云端。
- 日志记录必须脱敏，不得包含密码、Token、密钥、完整请求体或完整业务数据。
- 日志不可用不得阻断主要业务操作。
- 健康检查应区分检查失败与因网络/未登录导致的无法检查。
- 完整设计与阶段验收见 [runtime-logging.md](runtime-logging.md)。

## 8. 多语言、主题和缓存

- 主应用中英日界面通过 i18n 文案维护；用户输入内容保持原样。
- 主题偏好与业务数据分离。
- 任何被 Service Worker 缓存的静态资源变更，都要检查 `sw.js` 的资源列表和 cache name。
- 不要通过清除整个站点数据来解决版本更新问题，以免删除未备份的本地数据。

## 9. 版本与发布

版本声明位于根目录 `VERSION`、`package.json` 和应用版本标记等位置。正式应用版本变更时，按发布流程同步更新 CHANGELOG（三语）和 Service Worker 缓存。

文档整合不属于应用版本发布，不应为了修改 Markdown 而变更应用版本号。


## 10. AI 工作管理模块

- 前端入口与实现：`src/ai-management/ai-management-workspace.js` 及 `src/ai-management/ai-management-workspace.css`。
- 数据键：`planner:ai-work-management:v1`；当前 `schemaVersion: 2`，顶层为 `schemaVersion`、`updatedAt`、`categories`、`tools`，不再包含 `accounts`。
- 工具记录包括名称缩写、完整名称、官网 URL、主要功能、分类、语音支持、备注、综合评分、显示状态、点击次数和最近点击时间。
- 综合评分为 1～5 星，未评价为 `null`；支持评分筛选、排序和统计。
- 支持 JSON 导入/导出；旧 schema v1 本地数据可迁移至 v2，旧账号资料在迁移和导入时不保留。
- 账号管理、账号类型、模型账号关联、限流状态和恢复时间不属于当前前端实现。当前数据策略已明确为独立 LocalStorage + JSON 导入/导出，不提供 Supabase 云端同步；历史表、RPC、Edge Function 与旧兼容代码仅作为遗留资源保留，不属于当前功能路径。详见 [AI 工作管理专项说明](ai-work-management.md)。

## 11. GitHub 仓库管理模块

- 页面入口：`index.html` 中的 `#open-repository-management`；管理界面由 `#repository-management-dialog` 承载。
- 实现文件：`src/repository-management/repository-management.js`、`src/repository-management/repository-management.css`；初始 16 条数据由用户本地 JSON 文件导入；私有仓库清单不得提交到公开应用仓库。
- 云端持久化：`public.repository_cloud_data`，由 `company-api` 的 `/repositories` GET/PUT 路由读写；前端通过 `PlannerCompanyContext` 复用现有 `oooo` 登录。schema 为 `{ type: 'oooo.repository-management', version: 1, repositories: [...] }`；每条记录包含 `id`、`name`、`url`、`defaultBranch`、`category`、`techStack[]`、`status`、`priority`、`tags[]`、`notes`、`createdAt`、`updatedAt`。
- 此模块不复用计划模块 `MODULE_KEYS`、`CLOUD_PARTITIONS`，不参与计划备份、七模块整体备份或 `planner_cloud_data` 快照。独立表启用 RLS，撤销 `public`/`anon`/`authenticated` 直接访问；RPC 仅授予 `service_role`，且在数据库函数内再次验证现有账号密码。
- JSON 导入严格校验类型、版本、数组和 GitHub URL，检查导入文件内部重复 ID/URL；先计算新增/更新/跳过预览，只有用户确认后才写入。导入采用合并而非全量替换，文件未包含的云端条目保留。
- 页面输出用户文本使用 DOM `textContent`，不把仓库备注或标签作为 HTML 注入。删除按钮仅删除云端仓库资料条目，不调用 GitHub 删除 API。
- Service Worker 使用带版本号的缓存名并预缓存所需静态资源；当前缓存名以 `sw.js` 中的 `CACHE_NAME` 为准（2026-12-10 核对为 `daily-weekly-planner-v10-73-43-planner-domain-batches-7-10`）。私有仓库清单不作为公开静态资源缓存。
- 云端首次为空时由用户导入 JSON；写入成功后才更新前端内存。旧版浏览器 LocalStorage 记录不自动迁移。
- 迁移文件 `supabase/migrations/20261126100000_repository_management_cloud.sql` 创建独立表和认证 RPC。当前 main 包含该 migration 和对应 API 源码；生产 migration、Edge Function 与 Pages 的当前部署状态需以部署记录分别核实。真实浏览器登录与 JSON 导入/刷新验收仍待完成。
- 初始 16 条记录只确认仓库名称、GitHub URL 和默认分支；用途分类为暂定整理标签，技术栈不猜测，状态统一为「待整理」，并标记「待核实」。

详细 schema 和操作边界见 [仓库管理说明](repository-management.md)。
