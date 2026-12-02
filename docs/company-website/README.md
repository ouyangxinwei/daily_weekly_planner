# 个人公司网站开发文档

本目录维护「慢慢计划」内个人公司网站模块的需求、架构决定、实施记录、整体路线和验收结果。跨语言的客户、项目和跟进业务语义以[产品功能与业务规范](../product-specification.md)为总基线；本目录保留公司子系统的技术设计和阶段证据。

## 当前前端文件结构

公司业务前端的客户、项目、任务、跟进、收支、附件及分析模块整体位于 `src/company/`。入口为 `company-website.js`、`company-business.js`、`company-records-workspace.js`；规则、完整分页加载器和分析模块与入口同目录，原有相对导入关系保持不变。样式文件为 `company-website.css`、`company-business.css`。

## 当前状态

- **当前 main 应用版本：V10.73.34。** 当前 main 已包含 Phase 3-B-B 至 Phase 3-D-A 的前端功能代码；本文件中的阶段状态与各专项文档分别维护。
- **最新已完成功能阶段：Phase 3-D-A——项目计划进度与实际进度偏差分析（V10.66.0，PR #92 已合并；PR 验证 Run #505、main 验证 Run #511 成功）。** Pages 部署需按对应提交的部署记录核对；用户真实浏览器验收尚未确认。
- **Phase 3-C（A/B/C）已全部完成代码合并与专项自动化验证。** 3-C-A PR #81 / Run #467；3-C-B PR #83 / Run #474；3-C-C PR #85 / Run #478。各阶段无数据库/API 变更，Pages 部署及真实浏览器验收分别确认。
- **Phase 3-B-C 状态变更历史（V10.61.0）：** PR #76 已合并，数据库 migration 已应用，company-api v8 ACTIVE；真实浏览器验收和对应 Pages 记录需单独核实。
- **Phase 3-B-D 业务活动时间线（V10.62.0）：** PR #78 已合并，五个 migration 已应用，company-api v9 ACTIVE；真实浏览器验收和对应 Pages 记录需单独核实。
- **Phase 3-B-B 月度收支趋势（V10.60.0）：** PR #74 已合并，验证 Run #427 成功；Pages 部署与真实浏览器验收未在本次复核中确认。
- Phase 3-B-A 客户、项目、任务与跟进附件入口（V10.59.0，PR #72）已合并；用户实际浏览器验收暂缓，不阻断后续独立开发。
- Phase 3-A 交易收支、业务文档和私有附件（V10.56.0）已通过 2026-11-21 生产真实浏览器验收；V10.58.0 数据完整读取修复已合并并部署。
- Phase 2 的 2-A 至 2-D 已全部完成部署并通过用户真实浏览器验收；Phase 2 正式关闭。
- Phase 1 当前定义的 13 个核心工作项均已完成并通过阶段验收。
- 生产 company-api 最近记录为 v10 ACTIVE；具体路由和部署事实以部署记录为准。私有附件 Bucket company-documents 已部署，public=false，附件通过短时签名 URL 访问。

## 首要接续文档

- [个人公司网站整体进度与后续路线](./overall-progress-roadmap.md)：重新进入项目时先读这里，了解整体阶段、已完成步骤、下一步和剩余工作估算。

## 阶段文档

- [Phase 3-D：项目交付与资源规划](./phase-3d-delivery-planning.md)
- [Phase 3-D-A：项目计划进度与实际进度偏差分析](./phase-3d-a-project-delivery-analysis.md)

- [Phase 3-C-C：客户关系健康度与跟进机会](./phase-3c-c-customer-relationship-health.md)
- [Phase 3-C-B：客户与项目收支贡献分析](./phase-3c-b-customer-project-contributions.md)
- [Phase 3-C-A：统一经营决策台](./phase-3c-a-business-decision-center.md)
- [Phase 3-B-D：业务活动时间线](./phase-3b-d-business-activity.md)
- [Phase 3-B-C：业务状态变更历史](./phase-3b-c-status-history.md)
- [Phase 3-B-B：按币种的月度收支趋势](./phase-3b-b-monthly-cashflow.md)
- [Phase 2 路线与阶段规划](./phase-2-overview-workbench.md)
- [阶段 2-A：业务总览首页](./phase-2a-business-overview.md)
- [阶段 2-B：待办事项中心](./phase-2b-todo-center.md)

- [阶段 1-A：数据库、RPC 认证与私有文件存储设计](./phase-1a-design.md)
- [阶段 1-B：数据库最小实现](./phase-1b-database.md)
- [阶段 1-C：company-api Edge Function](./phase-1c-edge-api.md)
- [阶段 1-D：客户管理前端工作区](./phase-1d-customer-workspace.md)
- [阶段 1-E：项目管理与业务跟进](./phase-1e-project-follow-up.md)
- [阶段 1-F：项目详情与进度管理](./phase-1f-project-details-progress.md)
- [阶段 1-G：项目任务管理](./phase-1g-project-task-management.md)
- [阶段 1-H：项目任务与进度联动](./phase-1h-project-task-progress.md)
- [阶段 1-I-A：跨模块导航](./phase-1i-a-cross-module-navigation.md)
- [阶段 1-I-B：关联信息展示优化](./phase-1i-b-related-information.md)
- [阶段 1-I-C：关联筛选状态提示与快捷清除](./phase-1i-c-relationship-filter-context.md)
- [阶段 1-I-D：关联记录快捷打开与编辑](./phase-1i-d-related-record-shortcuts.md)
- [阶段 1-I-E：任务截止日期快速筛选](./phase-1i-e-task-due-date-filters.md)

- [Phase 2：业务总览与工作台](./phase-2-overview-workbench.md)
- [阶段 2-A：业务总览首页](./phase-2a-business-overview.md)
- [阶段 2-B：待办事项中心](./phase-2b-todo-center.md)
- [阶段 2-C：项目与客户业务概况](./phase-2c-project-customer-overview.md)
- [阶段 2-D：业务趋势与周期复盘](./phase-2d-business-trends.md)
- [阶段 3-A：交易收支、业务文档与私有附件](./phase-3a-transactions-documents-files.md)
- [阶段 3-B-A：客户、项目、任务与跟进附件管理](./phase-3b-a-entity-attachments.md)
- [阶段 3-B-B：按币种的月度收支趋势](./phase-3b-b-monthly-cashflow.md)
- [V10.58：业务记录完整读取与限流保护（修复）](./v10-58-complete-reads.md)

## 维护规则

1. 每个阶段的关键决定、实施步骤和验收结果以 Markdown 记录。
2. 整体路线、已完成步骤和下一步统一维护在 `overall-progress-roadmap.md`。
3. 重要架构调整记录原因、影响范围和迁移方式。
4. 只做与当前阶段相称的必要测试，但不能省略关键安全检查。
5. 仅文档变更不提升应用 `VERSION`；只有实际应用功能发布时才更新应用版本及对应变更记录。
6. 数据库迁移、Edge Function 和 Storage 变更必须记录 SQL、配置、部署状态及验证结果。
