# AI 编码行为规范基线审查进度台账

- 状态：**进行中（用户已于 2026-11-29 要求恢复第一批源码审查）**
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
| 公司业务模块 | 待审查 | 前端模块、数据加载、业务规则、分析工作区。 |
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
