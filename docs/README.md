# 文档中心

本文件是仓库文档的**唯一总导航**。新增、移动或归档文档时，先更新本目录；其他文档只链接到这里，不再复制完整文档清单。

## 1. 核心文档：按问题选择唯一主入口

| 想了解 / 维护什么 | 主文档 | 职责边界 |
|---|---|---|
| 项目定位、工作区组成、核心数据边界 | [项目总览](project-overview.md) | 只做全局概览，不展开完整功能规格 |
| 产品目标、业务规则、数据生命周期、跨语言契约 | [产品功能与业务规范](product-specification.md) | 产品与业务规则的权威来源，不写具体代码实现 |
| **V2 目标架构、模块独立运行和跨技术栈接入** | [V2 总体架构设计书](architecture/slowly-planner-v2-architecture.md) | V2 目标架构权威入口；不代表当前实现状态 |
| **V2 分阶段重构、交付物和验收门禁** | [V2 架构重构实施任务书](implementation/slowly-planner-v2-refactoring-taskbook.md) | 实施顺序和门禁权威入口；阶段实施需逐项审阅 |
| 当前各模块入口、用户可见功能和状态 | [功能与系统说明](feature_and_system_guide.md) | 当前功能摘要，不重复完整业务规则或技术细节 |
| 当前 JavaScript、数据分区、API/RPC 和关键实现 | [技术手册](technical_manual.md) | 当前实现说明，不作为未来语言的强制架构 |
| Pages、PWA、Supabase 与服务部署排障 | [部署与故障排查](deployment_and_troubleshooting.md) | 操作和故障处理，不代替功能规格或部署证据 |
| 历史需求、设计决策、验收与交付事实 | [开发历史档案](development-history.md) | 历史记录；历史状态不自动代表当前状态 |
| 当前进度、未完成事项和下一步交接 | [未完成事项索引](project-management/pending-work.md) · [Planner Domain 重构专项交接](planner-domain-refactoring-handoff-2026-12-10.md) | 当前状态入口；专题交接补充既有实施细节 |

### V2 架构设计附件

- [附件 A：模块依赖与耦合矩阵](architecture/appendices/module-dependency-matrix.md)：模块清单、Planner/Company 耦合、全局对象、DOM 与事件边界。
- [附件 B：数据所有权与存储清单](architecture/appendices/data-ownership-inventory.md)：LocalStorage、IndexedDB、备份、API/数据库数据域及待核验项。
- [附件 C：模块 API、RPC、Edge Function 与事件清单](architecture/appendices/module-api-inventory.md)：当前服务域、全局接口、认证风险与契约化要求。

- [仓库文档瘦身盘点与整理建议（2026-12-10）](document-cleanup-inventory-2026-12-10.md)：Markdown 文档现状、重复关系、建议操作、保留理由和分批整理记录。
- [仓库文档瘦身与整理后续工作交接（2026-12-10）](document-cleanup-handoff-2026-12-10.md)：已完成批次、保护约束、剩余第五批、第六批测试盘点及第七批总体验收的接手说明。
- [文档瘦身后续盘点、执行记录与最终验收（2026-12-10）](document-cleanup-followup-inventory-2026-12-10.md)：第五批收尾、第六批测试与 workflow 盘点、A-1/A-2/C-1/B-1 执行记录，以及 P-012 最终验收报告（§10）。P-012 已完成，B-2 按用户决定跳过。

- [主系统与独立业务模块开发规范](module-development-standard.md)：按“一个模块一个负责人”组织开发；说明主系统职责、公共资源调用、模块独立实现、测试和交付流程。
- [现有业务模块盘点（2026-12-10）](module-inventory-2026-12-10.md)：§10 记录模块化框架完成后各模块的接入、生命周期、多语言和测试现状（2026-12-10 更新）；正文基于当时 main 代码盘点 10 个模块、主入口、公共能力、主要耦合点、测试覆盖和后续整理顺序。
- [新一轮模块化框架重构总方案与交接说明（2026-12-10）](modular-framework-refactoring-handoff-2026-12-10.md)：记录既有模块化框架的实施批次、交接和验收证据；与 V2 目标不一致处以 V2 总体架构为目标，本文保留历史事实。
- [模块化框架重构：阶段 0 基线核对与阶段 1 最小接入契约方案（2026-12-10）](modular-framework-baseline-and-contract-2026-12-10.md)：既有模块化框架的基线与契约方案，历史实施状态需结合代码核验。
- [模块化框架第三批设计方案（2026-12-10）](modular-framework-batch3-design-2026-12-10.md)：工作区切换与登录状态的既有实施记录。
- [模块化框架：Company 模块接入设计方案（2026-12-10）](modular-framework-company-design-2026-12-10.md)：Company 既有注册表接入记录。
- [模块化框架：Planner 模块接入设计方案（2026-12-10）](modular-framework-planner-design-2026-12-10.md)：Planner 既有注册表接入记录。

## 2. 项目管理与工程规范

- [iOS 原生版完整开发路线图与交接计划（2026-12-10）](ios-development-roadmap-2026-12-10.md)：针对 `daily_weekly_planner_IOS` 的 14 阶段开发计划。
- [未完成事项索引](project-management/pending-work.md)：长期事项状态、当前进度和恢复入口。
- [项目整体未完成事项与重构遗留交接（2026-12-10）](project-management/project-overall-handoff-2026-12-10.md)：既有模块化重构遗留、系统验收、技术债和测试体系交接。
- [模块注册契约差异表与独立性试点方案（2026-12-10）](modular-framework-contract-gap-and-pilot-2026-12-10.md)：现有注册契约差异和既有试点记录。
- [模块化框架阶段 5：系统集成验收场景与测试数据（2026-12-10）](modular-framework-stage5-integration-acceptance-2026-12-10.md)：系统集成验收场景与测试数据规则。
- [模块生命周期设计：重新进入与销毁（2026-12-10）](modular-framework-lifecycle-design-2026-12-10.md)：现有 activate/deactivate 生命周期记录。
- [深度重构评估报告（2026-12-09）](deep-refactoring-assessment-2026-12-09.md)：早期仓库架构风险与重构候选。
- [Planner Domain 重构专项交接（2026-12-10）](planner-domain-refactoring-handoff-2026-12-10.md)：Planner Domain 已完成批次和兼容约束。
- [Planner Domain 重构过程记录：第 7～10 批（2026-12-10）](planner-domain-refactoring-log-2026-12-10.md)：既有实施过程和测试证据。
- [设计文档与代码差异清单](project-management/doc-code-gap-list.md)：P-010 审计专题档案；当前状态以未完成事项索引为准。
- [版本管理与技术文档整理记录](project-management/version-and-technical-docs-review.md)：P-009 阶段/决策档案。
- [Git 分支与日常开发规则](git-branching-workflow.md)：main-only 日常开发、永久备份规则、按需验证和部署确认。
- [工程规范治理与审查](engineering/standards-governance.md) · [AI 编码行为基线审查记录](engineering/ai-coding-standard-audit.md)：共同规范映射/同步/反馈和基准审查证据。
- [AI 编码行为七项基本规定](ai-coding-behavior-standard.md)：编码前必读，包含项目协作、数据安全和交付验证约定。
- [Agent 工作流实施指南](agent-workflow.md)：当前单 Agent 自动化实践及多 Agent 规划。
- [AI Agent 系统设计](ai-agent-system.md)：独立 Agent 执行器和调度架构；当前暂停状态以该文和未完成事项索引为准。
- [夜间 E2E 测试说明](nightly-e2e-testing.md)：现有自动化测试运行说明及最近运行记录。
- [认证上下文密码暴露面分析](auth-context-credential-exposure-2026-12-10.md)：独立安全技术债的代码位置、风险边界和后续评估方向。
- [登录入口诊断说明](login-entry-diagnostics.md)：入口登录诊断日志及排查方式。

## 3. 专项功能与子系统

天气、股票、学习会议及个人/管理员入口的详细说明已统一收录于[功能与系统说明](feature_and_system_guide.md)，本节不再单独建立入口。

- [仓库管理说明](repository-management.md)：仓库字段、私有云端存储、账号认证和 JSON 导入导出规则。
- [GitHub 仓库全量提取提示词](github-repository-export-prompt.md)：仓库管理页按钮使用的固定路径文件。
- [AI 工作管理模块设计](ai-work-management.md)：AI 工具资料库、schema、数据与 JSON 备份/恢复。
- [开发日记](development-diary.md)：开发日记的数据结构、认证和维护说明。
- [运行日志系统设计](runtime-logging.md)：日志基础设施、技术设计和阶段验收。
- [外语学习工作区（中文）](language-learning-workspace.md) · [English](language-learning-workspace.en.md) · [日本語](language-learning-workspace.ja.md)。
- [公司网站开发文档](company-website/README.md)：客户、项目、业务跟进、数据库、API 与阶段记录。
- [testNisa 演练区](testnisa-lab-preview.md)：部署副本来源、迁移范围、安全边界和验收状态。

## 4. 历史设计、数据库资料与归档

归档文档位于 `docs/archive/`，只作历史参考，不是当前开发入口；暂停项目不代表已完成，当前状态以核心文档和未完成事项索引为准。

- [早期数据库认证设计（V1–V9 历史档案）](archive/historical-design/database_auth_design_document.md)：保留历史设计演进，不是当前认证实现的权威说明。
- [Supabase 数据表统一管理清单](archive/reference-snapshots/supabase-data-table-management-inventory.md)：2026-11-30 一次性数据库盘点快照，不是实时台账。
- [项目目录结构调查与重构建议](archive/historical-design/project-structure-assessment.md)：2026-12-02 前的目录结构评估（历史）。
- [慢慢计划代码体检与重构候选清单（2026-12-07）](archive/historical-design/code-health-check-and-refactoring-plan-2026-12-07.md)：暂停中的 P-011 恢复入口。
- [项目目录整理阶段交接（2026-12-02 快照）](archive/old-handoffs/current-handoff.md)：旧交接快照。
- [旧版计划迁移验收（Phase 2）](archive/completed-projects/phase2_plan_migration_validation.md)：迁移验收证据。
- [Claude Code 云端定时任务试点记录](archive/paused-projects/claude-code-scheduled-task-trial.md)：P-005 试点记录。
- [家庭协作与 AI 实践计划](archive/paused-projects/family-collaboration-ai-plan.md)：P-006 计划背景。
- [Supabase 初始化 SQL](supabase-setup.sql)：执行前必须确认目标环境、版本和授权。

## 5. 文档维护约定

1. 一类信息只维护一个主文档；其他文档使用链接引用，不复制整段正文。
2. 产品规范维护稳定业务规则；功能说明维护当前用户可见行为；技术手册维护当前实现；历史档案记录当时事实。
3. 专项文档只保存确有独立复杂度的子系统细节、阶段记录或验收证据。
4. README 和项目总览只保留必要摘要与导航，不重复整份功能清单或技术说明。
5. 易变信息修改时对照当前代码或实际记录；历史记录保留当时事实。
6. 不因文档整理删除有价值的历史记录、迁移脚本或用户已确认的未完成事项。
7. 纯 Markdown 整理不升级应用版本；版本发布按 [Git 分支与日常开发规则](git-branching-workflow.md)执行。
