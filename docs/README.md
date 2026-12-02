# 文档中心

按用途查阅文档，当前产品规范、功能说明、技术实现与历史档案分开维护。

## 当前项目入口

- [项目总览](project-overview.md)：当前项目定位、模块组成和数据边界。
- [当前开发交接](current-handoff.md)：当前分支、版本、阶段状态、验证和下一步。
- [仓库管理说明](repository-management.md)：仓库字段、私有云端存储、账号认证和 JSON 导入导出规则。
- [产品功能与业务规范](product-specification.md)：跨语言的产品目标、业务规则、数据生命周期、功能状态和未来重建基线。
- [功能与系统说明](feature_and_system_guide.md)：当前应用各模块功能入口和行为摘要。
- [技术手册](technical_manual.md)：当前 JavaScript 实现、数据分区、API/RPC 和关键技术约束。
- [部署与故障排查](deployment_and_troubleshooting.md)：Pages、PWA、Supabase 和公司网站服务的部署与排查。
- [开发历史与历史交付档案](development-history.md)：旧版本需求、影响分析、验收和交付原文归档。

## 专项设计与维护

- [运行日志系统设计](runtime-logging.md)：日志基础设施、阶段技术设计和阶段验收。
- [数据库认证设计](database_auth_design_document.md)：计划系统账号校验和数据库权限设计。
- [天气看板](home-weather-dashboard.md)：天气数据来源和缓存规则。
- [美股七巨头行情看板](stock-dashboard.md)：股票数据来源、交易周规则和缓存设计。
- [外语学习工作区（中文）](language-learning-workspace.md) · [English](language-learning-workspace.en.md) · [日本語](language-learning-workspace.ja.md)。
- [公司网站开发文档](company-website/README.md)：客户、项目和业务跟进的设计、数据库、API 与阶段记录。
- [AI 协作开发指南](ai_collaboration_guide.md)：与 AI 协作开发的约定。
- [Agent 工作流实施指南](agent-workflow.md)：PowerShell 与 Claude Code 的当前单 Agent 自动化实践，以及 Master Agent / Worker Agent 多 Agent 架构规划。
- [AI Agent 系统设计](ai-agent-system.md)：慢慢计划独立 Agent 执行器、02:00 JST 调度、无 AI 文档审查、断点续查、报告、AI 账号与预算管理的架构基线。
- [AI 工作管理模块设计](ai-work-management.md)：AI 工具资料库、schema v2、本地数据与 JSON 备份/恢复规则；当前不实施云端同步。
- [Git 分支与日常开发规则](git-branching-workflow.md)：main 唯一日常开发分支、按需验证和正式部署确认规则。
- [未完成事项索引](project-management/pending-work.md)：P-010 等长期事项的状态、进度和恢复入口。
- [夜间 E2E 测试说明](nightly-e2e-testing.md)：现有自动化测试运行说明。
- [入口分流与界面模式](user-role-mode.md)：个人、管理员和测试画面的入口关系及权限边界。
- [登录入口诊断说明](login-entry-diagnostics.md)：当前仍保留的入口登录诊断日志及排查方式。
- [开发日记](development-diary.md)：开发日记的数据结构、认证和维护说明。
- [学习会议](learning-meetings.md)：学习会议本地数据、JSON、日历导出及保留的云端接口说明。
- [Supabase 数据表统一管理清单](supabase-data-table-management-inventory.md)：2026-11-30 对应 V10.73.17 的一次性数据库盘点快照，不是实时台账。
- [testNisa 演练区](testnisa-lab-preview.md)：部署副本的来源、迁移范围、安全边界和验收状态。

- [版本管理与技术文档整理暂停记录](project-management/version-and-technical-docs-review.md)：记录阶段 1 核对结论、已确认决定、暂停范围及恢复顺序。

## 数据库脚本

- [Supabase 初始化 SQL](supabase-setup.sql)
- 历史迁移脚本保留为独立文件，执行前确认目标数据库和适用版本。

## 文档维护约定

- 产品功能与业务规范维护跨语言稳定的产品行为、业务概念和数据边界。
- 功能与系统说明只描述当前实现的功能摘要；变化时同步更新状态。
- 技术手册只描述当前技术实现，不要求未来其他语言照搬当前内部结构。
- 开发历史档案保存历史需求、影响分析、验收和交付信息。
- 三语 CHANGELOG 保留简短版本摘要。
- 不为五种未来语言提前创建实现指南；待产品和目标语言确定后再逐一编写。
- 只有独立设计、子系统或专项技术记录确有需要时，才新增 Markdown 文件。
