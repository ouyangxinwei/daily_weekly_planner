# AI 编码行为规范基线审查进度台账

- 状态：**暂时暂停（2026-11-29 阶段性收尾；已完成范围与恢复入口见第 14 节）**
- 项目：`ouyangxinwei/daily_weekly_planner`
- 固定代码基准：[`0275fb361857c6d67ac0a271e657b7ef3dcfde1a`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/0275fb361857c6d67ac0a271e657b7ef3dcfde1a)
- 基准版本：`VERSION = 10.73.9`
- 基准日期：2026-11-29（UTC+09:00）
- 通用方法：[既有代码 AI 基线审查与分批执行规范](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0930-LEGACY-CODE-BASELINE-AUDIT.md)
- 审查报告：[ai-coding-standard-baseline-audit.md](ai-coding-standard-baseline-audit.md)

## 1. 执行规则

- 每次审查前先读取本台账和审查报告。
- 所有源码审查固定使用上述 commit SHA，不跟随 main 最新提交漂移。
- 按模块分批执行；每批结束更新本台账和审查报告。
- 未实际检查的范围保持“待审查”；结构盘点不等于源码审查。
- 第一轮只检查、分析和记录，不修改业务代码。
- 不重复已完成范围，除非有新证据、遗漏或必要的交叉验证。
- 不推断历史过程是否违规；证据不足标记“无法判断”。

## 2. 当前进度

> **恢复说明（2026-11-29）：** 用户已明确要求继续。固定基准保持不变；第一批已完成一个共享基础设施关联单元，主应用与共享基础模块整体仍在审查中。

| 范围 | 状态 | 说明 |
|---|---|---|
| 全仓库结构盘点 | 已完成 | 已记录仓库树 268 个条目及主要功能区域；仅为结构盘点。 |
| 主应用与共享基础模块 | 第一批已完成 | 两个关联单元均已完成静态检查；发现 A-001、A-004、A-005，保留 A-002、A-003、A-006～A-008。未做浏览器/真实云端运行验证。 |
| 公司业务模块 | 进行中 | 文件关系盘点完成；第一个关联单元（核心记录与关系链）静态审查完成，详见 A-009/A-010；其他单元待审查。 |
| 后端与数据 | 待审查 | Supabase Edge Functions、SQL migrations、数据边界和权限。 |
| 其他工作区 | 待审查 | 外语、学习会议、开发日记、AI 工作管理、仓库管理。 |
| 测试与自动化 | 待审查 | E2E、验证脚本、Agent 工作流、GitHub Actions。 |
| 文档与项目治理 | 待审查 | 架构说明、协作规则、需求与交付记录。 |

## 3. 已记录事项

- 2026-11-29 第一批第一个关联单元已检查：`index.html`（相关启动代码段）、`entry-flow.js`、`role-control.js`、`i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js`、`sw.js`、`manifest.webmanifest`。详见 A-001～A-003。
- 2026-11-29 第一批第二个关联单元已检查：`index.html` 的模块状态、数据校验/恢复、删除归档、JSON 备份、单模块/整体云端同步；并交叉检查 `docs/supabase-setup.sql`、`docs/migration_V10.25_sync_overwrite_protection.sql`。详见 A-004～A-008。
- 潜在风险 A-001：`logger.js` 的内存降级日志可能无法被读取。暂不修复。
- 潜在风险 A-004：整体云端下载将缺失的可选分区视为空数据，可能覆盖本机已有内容。
- 潜在风险 A-005：单模块上传在远端计划分区无效且本机计划数据损坏时，可能把空计划状态一并写回。
- A-006～A-008：本地异常数据 fail-closed、回收站保留完成记录、整体下载写入回滚保护，均列为符合/可保留。
- A-002 角色显示与授权边界清晰，符合/可保留；A-003 固定基准中的 Service Worker 预缓存 47 个路径均存在，静态清单检查通过。


- 初步发现：固定基准中根目录 `VERSION` 为 `10.73.9`，README 顶部为 `10.73.0`；已记录在审查报告，暂不修改。
- 体量较大的候选入口包括 `index.html`、`i18n.js`、`company-business.js`、`company-records-workspace.js`。体量本身不构成问题。

## 4. 下一步

第一批“主应用与共享基础模块”已完成静态源码审查。下一批建议进入“公司业务模块”，先整理公司业务前端、记录工作区、业务 API 与相关数据契约之间的关联文件，再分组审查。仍使用固定 SHA，不修改业务代码。

## 5. 每批结束更新模板

- 日期：
- 固定 SHA：`0275fb361857c6d67ac0a271e657b7ef3dcfde1a`
- 本批检查范围：
- 检查结果/报告位置：
- 新增发现：
- 本批未覆盖或待补证据：
- 下一步建议：
- 基准是否保持不变：是 / 否（如否，说明原因；不得静默更换基准）



## 6. 第二批：公司业务模块（2026-11-29）

- 状态：**进行中（关联文件盘点完成；源码关联单元待逐批审查）**
- 固定审查 SHA：`0275fb361857c6d67ac0a271e657b7ef3dcfde1a`。
- 本次确认的主要文件关系：
  - 客户管理：`company-website.js` → `company-api` 的 `/customers` 路由 → `company_records` 的 customer 记录。
  - 项目/任务/跟进：`company-business.js` → `company-record-loader.js`、`company-task-date-filter.js` 和 `company-api` 的 `/records`、`/projects/:id/tasks` → `company_records`。
  - 客户与项目关系预览/快捷导航：`company-website.js` 调用 `CompanyBusiness.loadCustomerRelations()`；`company-business.js` 汇总项目、任务、跟进并提供关联记录跳转。
  - 业务总览/待办/趋势/经营决策/客户关系健康/项目交付/贡献分析：由 `company-business.js` 调用独立纯计算模块 `company-overview-metrics.js`、`company-todo-center.js`、`company-project-customer-overview.js`、`company-business-trends.js`、`company-decision-center.js`、`company-contribution-analysis.js`、`company-customer-health.js`、`company-project-delivery-analysis.js`。
  - 交易/业务文档/附件：`company-records-workspace.js` → `company-records-rules.js` → `company-api` 的 records/files 路由 → `company_records` 与私有 Storage bucket。
  - 服务端边界：`supabase/functions/company-api/index.ts`、`list-all.ts`、`validation.ts`；数据基础由 `20261120032536_company_records_stage_1b.sql`、限流迁移、文件 Storage 迁移及后续状态/活动历史迁移构成。
- 建议关联审查单元顺序：
  1. 客户/项目/任务/跟进 CRUD、父子/关联关系、跨模块导航与完整分页缓存（前端 + API + SQL）。
  2. 任务截止日期筛选、自动项目进度与相关状态历史。
  3. 业务分析纯计算模块及其输入数据完整性。
  4. 交易/文档/附件上传下载和文件生命周期。
  5. company-api 认证、限流、服务端校验、数据库授权/关系约束的整体交叉复核。
- 本次只完成关系盘点和部分代码定位，不将其计为任何关联单元审查完成；未修改业务代码，未执行 E2E 或连接真实 Supabase。
- 下一步：从单元 1 开始，核对客户/项目/任务/跟进的前端写入载荷、API 校验、SQL 关系约束及删除保护是否一致。


### 6.1 第一个关联单元：核心记录与关系链（2026-11-29）

- 状态：**已完成静态源码审查；未做真实 Supabase 集成验证**。
- 检查文件：`company-website.js`、`company-business.js`（客户关系汇总、项目/任务/跟进加载、编辑保存、删除与导航）、`company-record-loader.js`、`supabase/functions/company-api/index.ts`、`list-all.ts`、`validation.ts`、`20261120032536_company_records_stage_1b.sql`、`20261120065100_company_project_progress_linkage_stage_1h.sql`；参考 E2E：`company-website.spec.js`、`company-business.spec.js`、`company-navigation.spec.js`。
- 发现：
  - A-009（潜在风险，低/中）：项目/跟进记录的关联类型和关联一致性主要由前端表单保证；API/SQL 通用关系校验没有完整强制项目必须关联客户、跟进记录的 customer/project 对应一致。任务关联项目有额外服务端类型校验。详见审查报告第 12 节。
  - A-010（潜在风险，低/中）：多页读取按 `updated_at DESC` 排序但没有唯一次级排序；分页完整性检查只核对 total 和条数，不识别重复 ID。详见审查报告第 12 节。
- 可保留设计：任务创建/修改时 API 校验父记录为当前用户可访问的 project；数据库 owner 隔离和引用保护可防止跨用户引用及删除仍被引用的记录；前端写入后会失效缓存并刷新关系数据。
- 测试边界：E2E 测试通过 mock company-api 验证界面交互，不等同于真实 Edge Function/SQL 集成测试。本次没有连接 Supabase 或运行 E2E。
- 下一步：第二个关联单元“任务截止日期筛选、自动项目进度与状态/活动历史”。



### 6.2 第二个关联单元：任务截止日期、自动项目进度与历史（2026-11-29）

- 状态：**已完成静态源码审查；未运行测试或真实数据库验证**。
- 检查文件：
  - 日期筛选：`company-task-date-filter.js`、`company-business.js`、`tests/e2e/company-task-due-date.spec.js`、`docs/company-website/phase-1i-e-task-due-date-filters.md`。
  - 自动进度：`company-business.js`、`supabase/migrations/20261120065100_company_project_progress_linkage_stage_1h.sql`、`tests/e2e/company-business.spec.js`、`docs/company-website/phase-1h-project-task-progress.md`。
  - 状态/活动历史：`20261124120058_company_record_status_history_phase_3b_c.sql`、`20261124223326_company_record_activity_phase_3b_d.sql`、`20261124223414_company_business_activity_history_phase_3b_d.sql`、`20261124223517_company_activity_history_deduplicate_phase_3b_d.sql`、`20261124223644_company_activity_history_empty_records_phase_3b_d.sql`、`20261124224743_company_customer_status_activity_phase_3b_d.sql`、`company-business.js`、`company-api/index.ts`、`company-business-trends.js`。
- 发现：
  - A-011（潜在风险，低）：自动进度触发器更新项目的 `progress_percent`、`progress_task_total`、`progress_task_completed`；活动历史触发器只排除 `data.progress_percent`，未排除另外两个派生统计字段。因此每次任务增删或完成状态变化，项目活动历史可能额外出现一次包含 `data.progress_task_total` / `data.progress_task_completed` 的“修改”事件。详见审查报告第 13 节。
- 符合/可保留：
  - 截止日期筛选按浏览器本地日期计算；未来 7 天包含今天至第 6 天；逾期排除已完成任务；先对完整任务集组合搜索/状态/项目/日期筛选，再分页，符合阶段 1-I-E 约定。
  - 自动进度由数据库事务触发器重算，覆盖任务新增、删除、状态变化和项目改派；项目锁按 ID 顺序获取；手动模式进度不被任务状态覆盖；切换模式按既定规则恢复手动值。
  - 状态历史只在初始状态和真实状态变化时记录，时间由数据库生成；活动时间线合并普通字段活动和状态变化；客户状态单独作为 activity 字段记录；历史不回填符合“不可伪造旧历史”的约定。
- 测试边界：基准中有日期筛选和项目进度的 Playwright mock API 测试，以及 V10.61/V10.62 静态合同验证脚本；它们不是真实数据库触发器/历史时间线集成测试。本次没有运行这些测试，也没有连接 Supabase。
- 下一步：第三个关联单元“业务分析纯计算模块及其输入数据完整性”。


## 14. 阶段性收尾：关联文件组审查方法与当前暂停点（2026-11-29）

### 14.1 本阶段已完成

- 已明确旧代码审查采用“先梳理依赖关系、再按关联文件组联合审查”的主要方法；单文件审查保留为专项或简单模块的补充方式。
- 已将关联文件组审查方法补充到公共规范仓库 `ouyangxinwei/oooo_Dev_Standard` 的 `docs/0900-AI-AGENT-DEVELOPMENT/0930-LEGACY-CODE-BASELINE-AUDIT.md`，公共规范提交：`c13f02a112ded4af94c18461683c2a081cfc8d63`。
- 对 `company-task-date-filter.js` 与 `role-control.js` 做过单文件审查示例；未修改业务代码。单文件示例不能替代关联文件组审查，也未据此声称完成调用方或全系统安全审查。
- 既有源码审查进度保留：固定基准 SHA 不变；第一批主应用/共享基础模块两个关联单元已完成静态审查；公司业务模块前两个关联单元已完成静态审查，发现 A-009、A-010、A-011 等潜在风险，详见本报告对应章节。

### 14.2 当前状态与边界

- 本轮工作暂时告一段落，源码基线审查暂停，不代表整个 P-003 已完成。
- 不修改业务代码；不将静态推断写成已复现问题；未运行的 E2E、未连接的真实 Supabase 集成验证仍保持未验证状态。
- 固定代码基准继续为 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a`（VERSION 10.73.9），恢复时不得静默更换。

### 14.3 恢复入口

恢复时先读取本台账及 `ai-coding-standard-baseline-audit.md`，然后从公司业务模块第三个关联单元开始：业务总览、待办、趋势、经营决策、客户关系健康、项目交付、收支贡献等分析模块及其输入数据完整性。按公共规范 0930 的关联文件组方法执行。
