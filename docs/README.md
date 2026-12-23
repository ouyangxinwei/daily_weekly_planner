# 文档中心

本文件是仓库文档的**唯一总导航**。新增、移动或归档文档时，先更新本目录；其他文档只链接到这里，不再复制完整文档清单。

## 1. 核心文档：按问题选择唯一主入口

| 想了解 / 维护什么 | 主文档 | 职责边界 |
|---|---|---|
| 项目定位、工作区组成、核心数据边界 | [项目总览](project-overview.md) | 只做全局概览，不展开完整功能规格 |
| 产品目标、业务规则、数据生命周期、跨语言契约 | [产品功能与业务规范](product-specification.md) | 产品与业务规则的权威来源，不写具体代码实现 |
| **V2 目标架构、模块独立运行和跨技术栈接入** | [V2 总体架构设计书](architecture/slowly-planner-v2-architecture.md) | V2 目标架构权威入口；不代表当前实现状态 |
| **V2 分阶段重构、交付物和验收门禁** | [V2 架构重构实施任务书](../implementation/slowly-planner-v2-refactoring-taskbook.md) | 实施顺序和门禁权威入口；阶段实施需逐项审阅 |
| 当前各模块入口、用户可见功能和状态 | [功能与系统说明](feature_and_system_guide.md) | 当前功能摘要，不重复完整业务规则或技术细节 |
| 当前 JavaScript、数据分区、API/RPC 和关键实现 | [技术手册](technical_manual.md) | 当前实现说明，不作为未来语言的强制架构 |
| Pages、PWA、Supabase 与服务部署排障 | [部署与故障排查](deployment_and_troubleshooting.md) | 操作和故障处理，不代替功能规格或部署证据 |
| 历史需求、设计决策、验收与交付事实 | [开发历史档案](development-history.md) | 历史记录；历史状态不自动代表当前状态 |
| 当前进度、未完成事项和下一步交接 | [未完成事项索引](project-management/pending-work.md) · [Planner Domain 重构专项交接](planner-domain-refactoring-handoff-2026-12-10.md) | 唯一当前状态入口；专题交接补充具体实施细节 |

- [仓库文档瘦身盘点与整理建议（2026-12-10）](document-cleanup-inventory-2026-12-10.md)：Markdown 文档现状、重复关系、建议操作、保留理由和分批整理记录。
- [仓库文档瘦身与整理后续工作交接（2026-12-10）](document-cleanup-handoff-2026-12-10.md)：已完成批次、保护约束、剩余第五批、第六批测试盘点及第七批总体验收的接手说明。
- [文档瘦身后续盘点、执行记录与最终验收（2026-12-10）](document-cleanup-followup-inventory-2026-12-10.md)：第五批收尾、第六批测试与 workflow 盘点、A-1/A-2/C-1/B-1 执行记录，以及 P-012 最终验收报告（§10）。P-012 已完成，B-2 按用户决定跳过。


### 01ReCode 重构工作区

- [01ReCode 工作区总览](../01ReCode/README.md)：重构目录职责、源码双轨边界、当前门禁和权威文档衔接。
- [设计文档索引](../01ReCode/design/README.md)：总体实施架构、模块、数据、接口和迁移设计。
- [工程规范索引](../01ReCode/standards/README.md)：软件开发、架构、测试、AI 协作与安全数据规范 v0.1。
- [任务登记](../01ReCode/tasks/README.md) · [报告与证据索引](../01ReCode/reports/README.md)。

### V2 架构设计附件

- [模块与平台公共能力责任归属登记表](architecture/ownership-register.md)：10 个模块和平台公共能力统一由“项目所有者”承担最终责任。

- [V2.1 R0 真实代码基线报告（2026-12-23）](architecture/architecture-baseline-2026-12-23.md)：以当前 main、线上 Supabase 元数据和 Edge Function 部署状态为证据的只读基线；记录 G0 未通过项与重构前置风险。
- [R0 G0 剩余基线核验执行计划](architecture/r0-g0-completion-plan-2026-12-23.md)：明确剩余 DOM/global、数据 schema、API/RPC 字段级核验范围、G0 门禁和只读执行边界。

- [附件 A：模块依赖与耦合矩阵](architecture/appendices/module-dependency-matrix.md)：模块清单、Planner/Company 耦合、全局对象、DOM 与事件边界。
- [附件 B：数据所有权与存储清单](architecture/appendices/data-ownership-inventory.md)：LocalStorage、IndexedDB、备份、API/数据库数据域及待核验项。
- [附件 C：模块 API、RPC、Edge Function 与事件清单](architecture/appendices/module-api-inventory.md)：当前服务域、全局接口、认证风险与契约化要求。

- [主系统与独立业务模块开发规范](module-development-standard.md)：按“一个模块一个负责人”组织开发；说明主系统职责、公共资源调用、模块独立实现、测试和交付流程。
- [现有业务模块盘点（2026-12-10）](module-inventory-2026-12-10.md)：§10 记录模块化框架完成后各模块的接入、生命周期、多语言和测试现状（2026-12-10 更新）；正文基于当时 main 代码盘点 10 个模块、主入口、公共能力、主要耦合点、测试覆盖和后续整理顺序。
- [新一轮模块化框架重构总方案与交接说明（2026-12-10）](modular-framework-refactoring-handoff-2026-12-10.md)：解释重构目标、最终状态、永久备份分支、接手步骤、试点流程、实施约束和验收标准，供其他开发者或 AI 接手。
- [模块化框架重构：阶段 0 基线核对与阶段 1 最小接入契约方案（2026-12-10）](modular-framework-baseline-and-contract-2026-12-10.md)：最新 main 与备份分支核对、与旧盘点的差异、现有主系统机制、最小模块接入契约草案和 Weather 试点第一批计划，待用户审阅。
- [模块化框架第三批设计方案（2026-12-10）](modular-framework-batch3-design-2026-12-10.md)：把工作区切换（D1）和登录状态（D2）从业务模块移回主系统，分 3a、3b 两批实施，接口和事件保持兼容；3a、3b 均已验收通过。
- [模块化框架：Company 模块接入设计方案（2026-12-10）](modular-framework-company-design-2026-12-10.md)：把 Company 的 3 个入口作为一个模块 `company` 接入注册表，新增统一入口并显式声明启动顺序，分 10a/10b 两批实施；10a、10b 均已验收。
- [模块化框架：Planner 模块接入设计方案（2026-12-10）](modular-framework-planner-design-2026-12-10.md)：Planner 是同步执行的页面主体，其他模块依赖它的执行时机；建议给注册表加 `startNow` 选项，先只把末尾的启动块交给注册表（11a），分散的绑定另行整理（11b）；11a 已验收，11b 已实施，待页面验收。

- [五个 Planner 参考仓库迁移评估与安全审查记录](repository-migration-and-security-review.md)：记录迁移暂缓原因、源仓库可见性、已发现的 iOS 设备标识风险、其他仓库待审查风险面及未来迁移门禁；不代表迁移或完整安全审计已完成。

## 2. 项目管理与工程规范

- [iOS 原生版完整开发路线图与交接计划（2026-12-10）](ios-development-roadmap-2026-12-10.md)：针对 `daily_weekly_planner_IOS` 的 14 阶段开发计划，记录当前代码基线、约 100～130 个子任务、只开发不测试的执行规则、跨仓库职责和下一批启动指令。

- [未完成事项索引](project-management/pending-work.md)：长期事项状态、当前进度和恢复入口；本次文档整理后续工作登记为 P-012。
- [项目整体未完成事项与重构遗留交接（2026-12-10）](project-management/project-overall-handoff-2026-12-10.md)：面向其他接手人，汇总模块化重构遗留、系统验收、技术债、测试体系和文档治理后续工作。
- [模块注册契约差异表与独立性试点方案（2026-12-10）](modular-framework-contract-gap-and-pilot-2026-12-10.md)：10 个模块对注册契约的实际使用差异、契约缺口（挂载点缺失静默、异步失败不可见、无销毁生命周期、认证面过宽、owner 为空），Stock 试点（方案 A、B）、Weather 推广和迁移 R1～R4 均已实施并通过页面验收（Agent 不纳入、Planner 暂不纳入）。
- [模块化框架阶段 5：系统集成验收场景与测试数据（2026-12-10，用户确认通过）](modular-framework-stage5-integration-acceptance-2026-12-10.md)：登录与权限、模块切换、数据隔离、持久化、备份恢复、升级兼容、错误可见性七类场景和测试数据规则；尚未执行，待用户确认测试账号和执行方式。
- [模块生命周期设计：重新进入与销毁（2026-12-10，L1～L4 已实施，已完成）](modular-framework-lifecycle-design-2026-12-10.md)：现在不加 destroy，新增可选的 activate / deactivate 钩子，由注册表统一响应工作区切换；含现状盘点、迁移步骤和待确认事项。
- [深度重构评估报告（2026-12-09）](deep-refactoring-assessment-2026-12-09.md)：第一阶段仓库全面检查、架构风险、测试现状和后续重构建议。
- [Planner Domain 重构专项交接（2026-12-10）](planner-domain-refactoring-handoff-2026-12-10.md)：Planner Domain 已完成批次、最新验收状态、兼容性约束及接手后的任务顺序。
- [Planner Domain 重构过程记录：第 7～10 批（2026-12-10）](planner-domain-refactoring-log-2026-12-10.md)：从接手交接文档到第 7～10 批完成的完整流程、统一测试结果（Playwright 34 passed、静态校验与基线一致）和页面验收清单。
- [设计文档与代码差异清单](project-management/doc-code-gap-list.md)：P-010 审计专题档案，保留原始差异、逐项复核和生产只读证据；当前状态以[未完成事项索引](project-management/pending-work.md)为准。
- [版本管理与技术文档整理记录](project-management/version-and-technical-docs-review.md)：P-009 阶段/决策档案，保留历史版本快照、用户决策和跨项目边界；遗留事项的当前状态以[未完成事项索引](project-management/pending-work.md)为准。
- [Git 分支与日常开发规则](git-branching-workflow.md)：main-only 日常开发、永久备份规则、按需验证和部署确认。
- [工程规范治理与审查](engineering/standards-governance.md) · [AI 编码行为基线审查记录](engineering/ai-coding-standard-audit.md)：共同规范映射/同步/反馈，以及固定代码基准审查证据。
- [AI 编码行为七项基本规定](ai-coding-behavior-standard.md)：L0 项目执行摘要及项目数据安全、协作补充。
- [AI 通用协作与编码执行规范](ai-collaboration-standard.md)：项目级 L1 规范，统一任务分级、角色职责、授权边界、验证审核、中断恢复、Master/Worker 协作和交付报告。
- [Agent 工作流实施指南](agent-workflow.md)：当前单 Agent 自动化实践及多 Agent 规划。
- [AI Agent 系统设计](ai-agent-system.md)：独立 Agent 执行器和调度架构；2026-11-28 起暂停，agent-api 与 3 张表已部署，恢复入口见该文 §10。
- [夜间 E2E 测试说明](nightly-e2e-testing.md)：现有自动化测试运行说明及最近运行记录。\n- [E2E Run #217 失败分析与后续验证记录](e2e-run-217-analysis-and-followup-2026-12-10.md)：记录本轮 E2E 失败归因、三项测试脚本修正和 Run #218 复测状态。\n- [认证上下文密码暴露面分析](auth-context-credential-exposure-2026-12-10.md)：独立安全技术债的代码位置、风险边界和后续评估方向。
- [登录入口诊断说明](login-entry-diagnostics.md)：入口登录诊断日志及排查方式。

## 3. 专项功能与子系统

天气、股票、学习会议及个人/管理员入口的详细说明已统一收录于[功能与系统说明](feature_and_system_guide.md)，本节不再单独建立入口。

- [仓库管理说明](repository-management.md)：仓库字段、私有云端存储、账号认证和 JSON 导入导出规则。
- [GitHub 仓库全量提取提示词](github-repository-export-prompt.md)：仓库管理页「GitHub 提取提示词」按钮打开的文件；被 `index.html`、`sw.js` 和 `scripts/validate-v10.70.mjs` 按固定路径引用，不能移动或改名。
- [AI 工作管理模块设计](ai-work-management.md)：AI 工具资料库、schema v2、本地数据与 JSON 备份/恢复。
- [99aiweb 项目 README](../99aiweb/README.md)：面向日本市场的 AI 工具与办公效率指南网站；日语静态 MVP 首页已建立，独立部署和正式内容仍待完成。
- [开发日记](development-diary.md)：开发日记的数据结构、认证和维护说明。
- [运行日志系统设计](runtime-logging.md)：日志基础设施、技术设计和阶段验收。
- [外语学习工作区（中文）](language-learning-workspace.md) · [English](language-learning-workspace.en.md) · [日本語](language-learning-workspace.ja.md)。
- [公司网站开发文档](company-website/README.md)：客户、项目、业务跟进、数据库、API 与阶段记录。
- [testNisa 演练区](testnisa-lab-preview.md)：部署副本来源、迁移范围、安全边界和验收状态。

## 4. 历史设计、数据库资料与归档

- [第四批功能与协作文档原始归档索引](archive/feature-guides/ARCHIVE-INDEX.md)：天气、股票、学习会议、入口模式及 AI 协作指南的原始版本。

归档文档位于 `docs/archive/`，只作历史参考，不是当前开发入口；按历史设计、已完成项目、参考快照、暂停项目和旧交接快照分类。暂停项目不代表已完成；当前状态以第 1 节核心文档和[未完成事项索引](project-management/pending-work.md)为准。

- [早期数据库认证设计（V1–V9 历史档案）](archive/historical-design/database_auth_design_document.md)：保留历史设计演进；不是当前产品或认证实现的权威说明。当前状态请以产品规范、技术手册及相关专项文档为准。
- [Supabase 数据表统一管理清单](archive/reference-snapshots/supabase-data-table-management-inventory.md)：2026-11-30 对应 V10.73.17 的一次性数据库盘点快照，不是实时台账。
- [项目目录结构调查与重构建议](archive/historical-design/project-structure-assessment.md)：2026-12-02 前的目录结构评估与模块归位理由（历史）。
- [慢慢计划代码体检与重构候选清单（2026-12-07）](archive/historical-design/code-health-check-and-refactoring-plan-2026-12-07.md)：早期代码体检依据，同时是**暂停中的 P-011 的恢复入口**（R-001～R-008 候选）；后续评估见深度重构评估报告。
- [项目目录整理阶段交接（2026-12-02 快照）](archive/old-handoffs/current-handoff.md)：旧交接快照，不代表当前状态。
- [旧版计划迁移验收（Phase 2）](archive/completed-projects/phase2_plan_migration_validation.md)：迁移验收证据。
- [Claude Code 云端定时任务试点记录](archive/paused-projects/claude-code-scheduled-task-trial.md)：P-005 试点记录（状态：暂停，见未完成事项索引）。
- [家庭协作与 AI 实践计划](archive/paused-projects/family-collaboration-ai-plan.md)：P-006 计划背景（状态：暂停，见未完成事项索引）。
- [Supabase 初始化 SQL](supabase-setup.sql)。
- 历史迁移脚本保留为独立文件；执行前必须确认目标数据库、适用版本和授权，不从文档目录索引直接推定可执行。

## 5. 文档维护约定

1. 一类信息只维护一个主文档；其他文档使用链接引用，不复制整段正文。
2. 产品规范维护稳定业务规则；功能说明维护当前用户可见行为；技术手册维护当前实现；历史档案记录当时事实。
3. 专项文档只保存确有独立复杂度的子系统细节、阶段记录或验收证据。
4. README 和项目总览只保留必要摘要与导航，不重复整份功能清单或技术说明。
5. 文档中的当前版本、缓存标识、部署状态等易变信息，修改时对照当前代码或实际记录；历史记录保留当时版本，不回写。
6. 不因文档整理而删除有价值的历史记录、迁移脚本、旧设计或用户已确认的未完成事项。
7. 纯 Markdown 整理不升级应用版本；版本发布按 [Git 分支与日常开发规则](git-branching-workflow.md)执行。
