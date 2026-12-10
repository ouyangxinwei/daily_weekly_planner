# 仓库文档瘦身盘点与整理建议

> 盘点日期：2026-12-10  
> 仓库：`ouyangxinwei/daily_weekly_planner`  
> 盘点分支：`main`  
> 盘点基准提交：`a0de59f054ae12ff6b360a928cb08750a45da8b8`  
> 当前范围：仓库内全部 Markdown 文档（不含代码、配置、图片及其他非 Markdown 文件）  
> 状态：**已完成（2026-12-10，P-012 已关闭）。** 第一轮至第五批及后续 A-1、A-2、C-1、B-1 均已执行，最终验收见[后续盘点 §10](document-cleanup-followup-inventory-2026-12-10.md)；B-2（测试合并和退役）按用户决定跳过。第一轮逐项结果见第 14 节。

## 1. 盘点目的

本次整理的目标不是单纯减少文件数量，而是降低文档维护成本，明确每份文档的唯一职责，减少重复说明和过期入口。

重点关注：

1. 项目说明、产品规范、功能说明和技术手册之间的重复。
2. AI 协作、Agent、编码规范和 Git 工作流之间的重复或冲突。
3. Company Website 多阶段文档的拆分过细问题。
4. 工程规范审查文档之间的重复记录。
5. 已完成项目、旧交接、临时评估和历史记录的归档。
6. 三语版本记录的统一维护方式。
7. 后续测试文件盘点（本文件只记录测试文档，不代表已经完成测试代码盘点）。

## 2. 当前盘点统计

本次读取到的 `main` 基准提交为 `a0de59f054ae12ff6b360a928cb08750a45da8b8`，共发现 **87 份 Markdown 文件**。

| 位置 | 文件数 | 说明 |
|---|---:|---|
| 仓库根目录 | 7 | README、三语 CHANGELOG、Claude 指令、计划和审查规范 |
| `docs/` 根目录 | 35 | 项目、产品、技术、AI、历史和专项说明 |
| `docs/company-website/` | 31 | 公司业务各阶段文档 |
| `docs/engineering/` | 6 | 工程规范审查与治理记录 |
| `docs/project-management/` | 5 | 项目管理、待办和专项试点 |
| `scripts/` | 1 | 脚本使用说明 |
| `testnisa-lab/wiki/` | 1 | 实验区 Wiki 笔记 |
| **合计** | **87** | 仅统计 Markdown 文件 |

### 2.1 体积较大的文档

| 文件 | 当前大小 | 初步判断 |
|---|---:|---|
| `docs/development-history.md` | 231,609 bytes | 历史信息丰富，应保留为历史档案，不作为日常入口 |
| `CHANGELOG.md` | 101,677 bytes | 中文版本记录 |
| `CHANGELOG.en.md` | 95,864 bytes | 英文版本记录 |
| `CHANGELOG.ja.md` | 117,244 bytes | 日文版本记录 |
| `docs/project-management/doc-code-gap-list.md` | 41,524 bytes | 大型差异审计记录，适合阶段完成后归档 |
| `docs/product-specification.md` | 38,281 bytes | 产品业务规则主文档，需保留权威性 |
| `docs/engineering/ai-coding-standard-baseline-audit.md` | 29,484 bytes | 与工程规范进度记录有合并空间 |
| `docs/project-structure-assessment.md` | 28,887 bytes | 阶段性目录评估，可归档 |
| `docs/ai-agent-system.md` | 27,898 bytes | 多 Agent 设计规划，需区分已实现与未实施 |
| `docs/agent-workflow.md` | 27,747 bytes | 实际 Agent 工作流，需与设计规划区分 |

文件大小只能说明维护成本线索，不能单独作为删除依据。

## 3. 操作分类说明

- **保留**：长期有效，承担清晰且不可替代的职责。
- **精简**：保留文件，但删除重复背景、过时内容或不必要细节。
- **合并**：内容存在较大重叠，迁移并核对内容后收敛到一个主文件。
- **归档**：历史内容仍有参考价值，但不再作为当前开发入口。
- **待核实**：需先确认代码引用、自动化脚本、外部链接或实际使用状态。
- **暂不处理**：本次不属于文档瘦身范围，或不应在缺少证据时改动。

注意：合并前必须先迁移有价值的规则、字段定义、验收证据和未完成事项；确认迁移完整后，才考虑删除旧文件。归档不等于删除。

## 4. 根目录文档（7 份）

| 文件 | 当前用途/现状 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `README.md` | 项目主入口、功能和开发说明 | 与项目总览、功能说明有部分重叠 | **保留、精简** | 用户和开发者的第一入口，只提供概览与导航 |
| `CHANGELOG.md` | 中文版本历史 | 与英文、日文版内容对应 | **保留** | 中文版本记录主文件 |
| `CHANGELOG.en.md` | 英文版本历史 | 与中文、日文版重复翻译 | **保留** | 当前版本流程包含英文记录 |
| `CHANGELOG.ja.md` | 日文版本历史 | 与中文、英文版重复翻译 | **保留** | 当前版本流程包含日文记录 |
| `CLAUDE.md` | Claude Code 项目指令 | 与 AI 编码规范、Agent 工作流部分重叠；需检查旧规则 | **精简、更新** | 工具执行指令入口，必须保持当前有效 |
| `PLAN.md` | Agent 实验任务计划 | 与 CLAUDE.md、Agent 工作流有关；有自动化引用线索 | **待核实** | 在确认脚本和工作流引用前不能删除 |
| `REVIEW.md` | 代码审查和交付审查规范 | 与编码规范、Git 流程有部分交叉 | **保留、精简** | 审查标准与开发操作流程职责不同 |

### 4.1 版本记录建议

目前已经有三个语言版本的集中式 CHANGELOG，不需要再为每个发布版本创建独立 Markdown 文件。

建议继续：

- 使用三个现有 CHANGELOG 文件维护中文、英文、日文版本说明。
- 正式版本继续使用 Git Tag 和 GitHub Release。
- 不删除 Git commit 历史、Tag 或 Release。
- 每次发布只追加对应版本区块，不复制出单独的版本说明文件。
- 三种语言应表达相同的版本事实；允许自然翻译，不应出现功能、日期或修复内容不一致。
- 若以后确实要改成单文件多语言格式，应单独评估阅读体验和现有发布流程，本轮不做。

## 5. docs 根目录文档（35 份）

### 5.1 项目、产品和技术核心文档

| 文件 | 当前用途/现状 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `docs/README.md` | 文档唯一总导航 | 与 README 导航有少量交叉 | **保留、更新** | 所有文档的统一入口 |
| `docs/project-overview.md` | 项目定位、工作区和数据边界概览 | 与 README、产品规范有交叉 | **保留、精简** | 提供项目全貌，不展开细节 |
| `docs/product-specification.md` | 产品目标、业务规则和数据生命周期 | 与功能说明有部分交叉 | **保留** | 产品业务规则的权威来源 |
| `docs/feature_and_system_guide.md` | 当前功能、模块入口和用户可见行为 | 与产品规范、技术手册交叉 | **保留** | 当前功能说明的主要入口 |
| `docs/technical_manual.md` | 技术结构、数据库、API、缓存等 | 与项目总览、部署说明交叉 | **保留、精简** | 当前技术实现的集中说明 |
| `docs/deployment_and_troubleshooting.md` | 部署和故障排查 | 与技术手册部分交叉 | **保留** | 部署操作和故障处理有独立职责 |
| `docs/git-branching-workflow.md` | 分支、提交、验证和发布规则 | 与 CLAUDE.md、REVIEW.md 有交叉 | **保留** | Git 工作流的唯一权威入口 |

建议核心文档各自回答不同问题：项目是什么、业务规则是什么、当前有哪些功能、技术如何实现、如何部署排障、如何维护 Git。不要把它们压成一份过长的总手册。

### 5.2 AI、Agent 与协作文档

| 文件 | 当前用途/现状 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `docs/ai-coding-behavior-standard.md` | 项目 AI 编码行为规定入口 | 与协作指南和 CLAUDE.md 交叉 | **保留、精简** | 编码前快速读取的项目规则 |
| `docs/ai_collaboration_guide.md` | AI 协作开发说明 | 与 CLAUDE.md、编码规定、Agent 工作流重复 | **合并** | 有价值的协作规则迁移至统一规范 |
| `docs/agent-workflow.md` | Agent 执行工作流和实践 | 与 PLAN.md、AI Agent 系统设计交叉 | **保留、更新** | 实际执行流程和工具约束有独立价值 |
| `docs/ai-agent-system.md` | 多 Agent 系统架构规划 | 与 Agent 工作流关联，但偏未来设计 | **归档或精简为规划章节** | 保留设计决策，明确哪些尚未实施 |
| `docs/ai-work-management.md` | AI 工作管理产品模块设计 | 与 Agent 自动化不是同一功能 | **保留** | 属于应用本身的业务模块 |

规则冲突需要优先处理：`CLAUDE.md`、`docs/agent-workflow.md` 和 Git 工作流文件必须采用同一套当前分支规则。不能让过时的分支说明继续指导自动化工具。

### 5.3 历史、重构和交接文档

| 文件 | 当前用途/现状 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `docs/code-health-check-and-refactoring-plan-2026-12-07.md` | 早期代码体检和重构候选 | 与深度重构评估部分重复 | **归档** | 保留早期检查依据 |
| `docs/deep-refactoring-assessment-2026-12-09.md` | 全面重构评估 | 与早期体检报告有背景重复 | **阶段结束后归档** | 当前重构过程仍可追溯 |
| `docs/planner-domain-refactoring-handoff-2026-12-10.md` | Planner Domain 专项交接 | 与重构评估有背景重复 | **当前保留，完成交接后归档** | 记录当前验收状态和后续步骤 |
| `docs/planner-domain-refactoring-log-2026-12-10.md` | Planner Domain 后续批次实施记录 | 与专项交接、开发历史有交叉 | **保留，完成后归档或并入总结** | 保存实施过程和验证证据 |
| `docs/current-handoff.md` | 早期当前工作交接快照 | 与新的专项交接和待办总表重复 | **核实后归档** | 可能保留旧事项，但不能继续冒充当前状态 |
| `docs/project-structure-assessment.md` | 项目目录结构评估 | 与代码体检报告部分重复 | **归档** | 保留结构调整的历史理由 |
| `docs/development-history.md` | 长期开发历史档案 | 与 CHANGELOG 和专题阶段文档存在摘要重复 | **保留，不作为日常入口** | 记录详细历史决策和验收事实 |
| `docs/development-diary.md` | 开发日记功能说明 | 与功能说明有少量交叉 | **待核实后保留或合并** | 若仍有独立数据模型和行为规则，应保留 |

历史资料的分工建议：CHANGELOG 记录版本摘要；专题文档记录具体功能和技术细节；development-history 保存历史决策、需求和验收过程。

### 5.4 其他功能和技术专题文档

| 文件 | 当前用途/现状 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `docs/database_auth_design_document.md` | 早期数据库认证设计 | 与当前产品规范、技术手册有交叉 | **归档** | 保留旧设计背景，避免误当作当前实现 |
| `docs/home-weather-dashboard.md` | 天气看板功能说明 | 与功能说明交叉 | **合并** | 内容较短，可归入功能说明 |
| `docs/stock-dashboard.md` | 股票行情看板说明 | 与功能说明交叉 | **合并** | 内容较短，可归入功能说明 |
| `docs/language-learning-workspace.md` | 外语学习工作区中文说明 | 与英文、日文版对应 | **合并或统一维护** | 保留多语言内容，避免三份重复维护 |
| `docs/language-learning-workspace.en.md` | 外语学习工作区英文说明 | 与中文、日文版对应 | **合并或统一维护** | 同上 |
| `docs/language-learning-workspace.ja.md` | 外语学习工作区日文说明 | 与中文、英文版对应 | **合并或统一维护** | 同上 |
| `docs/learning-meetings.md` | 学习会议模块说明 | 与功能说明交叉 | **合并** | 归入统一功能说明 |
| `docs/login-entry-diagnostics.md` | 登录入口诊断日志说明 | 与入口和认证说明有关 | **保留、复核代码引用** | 诊断日志可能仍在运行中使用 |
| `docs/nightly-e2e-testing.md` | 夜间 E2E 测试说明 | 与 scripts README 和测试流程交叉 | **保留、精简** | 自动化测试运行说明有独立价值 |
| `docs/phase2_plan_migration_validation.md` | 旧版计划迁移验收 | 与开发历史重复 | **归档** | 保留迁移验收证据 |
| `docs/github-repository-export-prompt.md` | GitHub 仓库导出提示词 | 与仓库管理功能关联 | **保留** | 是可复用的操作资料 |
| `docs/repository-management.md` | 仓库管理模块说明 | 与产品规范和技术手册交叉 | **保留、精简** | 有独立字段和管理行为 |
| `docs/runtime-logging.md` | 运行时日志系统设计 | 与技术手册交叉 | **保留** | 日志机制有足够复杂度和排障价值 |
| `docs/supabase-data-table-management-inventory.md` | 某一时点的数据库盘点 | 与技术手册、数据库设计交叉 | **归档** | 属于快照，不应冒充实时台账 |
| `docs/testnisa-lab-preview.md` | testNisa 实验区说明 | 与其他功能文档关联较弱 | **保留** | 独立实验区的边界和说明 |
| `docs/user-role-mode.md` | 用户角色和入口模式说明 | 与功能说明、产品规范交叉 | **合并** | 当前行为应进入统一功能说明 |

## 6. Company Website 专项文档（31 份）

该目录的文档数量较多，按阶段拆分过细。建议保留阶段级历史总结，而不是每个小功能长期维护一个独立说明文件。

### 6.1 入口和总体路线

| 文件 | 当前用途/现状 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `docs/company-website/README.md` | 公司业务文档导航 | 与 docs 总索引交叉 | **已精简** | 作为五份日常维护文档的入口 |
| `docs/company-website/overall-progress-roadmap.md` | 整体路线和阶段进度 | 与 Phase 总结交叉 | **已更新** | 集中维护当前状态和下一步 |

### 6.2 Phase 1：基础业务模块

| 文件 | 当前用途/主题 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `phase-1a-design.md` | 数据库、RPC、存储设计 | 与 1B、1C 关联 | **已合并至 phase-1-history.md；原文已归档** | 保留设计与实际实现差异 |
| `phase-1b-database.md` | 数据库实现 | 与 1A、1C 关联 | **已合并至 phase-1-history.md；原文已归档** | 保留 Migration 和验证证据 |
| `phase-1c-edge-api.md` | Edge API | 与数据库和工作区关联 | **已合并至 phase-1-history.md；原文已归档** | 保留接口、安全和部署细节 |
| `phase-1d-customer-workspace.md` | 客户工作区 | 与项目跟进关联 | **已合并至 phase-1-history.md；原文已归档** | 保留客户模块规则 |
| `phase-1e-project-follow-up.md` | 项目跟进 | 与客户工作区、项目详情关联 | **已合并至 phase-1-history.md；原文已归档** | 保留业务关系和字段 |
| `phase-1f-project-details-progress.md` | 项目详情和进度 | 与任务管理、任务进度关联 | **已合并至 phase-1-history.md；原文已归档** | 保留进度规则 |
| `phase-1g-project-task-management.md` | 项目任务管理 | 与 1H 关联 | **已合并至 phase-1-history.md；原文已归档** | 保留任务模型和操作 |
| `phase-1h-project-task-progress.md` | 任务与项目进度联动 | 与 1F、1G 关联 | **已合并至 phase-1-history.md；原文已归档** | 保留进度计算和联动规则 |
| `phase-1i-a-cross-module-navigation.md` | 跨模块导航 | 与 1I-B、1I-D 关联 | **已合并至 phase-1-history.md；原文已归档** | 保留模块跳转行为 |
| `phase-1i-b-related-information.md` | 关联信息展示 | 与 1I-A、1I-D 关联 | **已合并至 phase-1-history.md；原文已归档** | 保留关联记录展示 |
| `phase-1i-c-relationship-filter-context.md` | 关联筛选上下文 | 与 1I-A、1I-D 关联 | **已合并至 phase-1-history.md；原文已归档** | 保留筛选状态规则 |
| `phase-1i-d-related-record-shortcuts.md` | 关联记录快捷操作 | 与 1I-B 关联 | **已合并至 phase-1-history.md；原文已归档** | 保留快捷操作 |
| `phase-1i-e-task-due-date-filters.md` | 任务截止日期筛选 | 与任务列表和待办中心关联 | **已合并至 phase-1-history.md；原文已归档** | 保留日期筛选口径 |
| `v10-58-complete-reads.md` | 完整读取和分页修复记录 | 与数据读取实现有关 | **已合并至 phase-1-history.md；原文已归档** | 保留修复原因和验证证据 |

### 6.3 Phase 2：业务总览与工作台

| 文件 | 当前用途/主题 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `phase-2-overview-workbench.md` | Phase 2 总体设计 | 与 2A–2D 关联 | **已合并至 phase-2-history.md；原文已归档** | 作为阶段背景和总览 |
| `phase-2a-business-overview.md` | 业务总览首页 | 与 2C、2D 关联 | **已合并至 phase-2-history.md；原文已归档** | 保留 KPI 和总览规则 |
| `phase-2b-todo-center.md` | 待办中心 | 与任务截止日期筛选关联 | **已合并至 phase-2-history.md；原文已归档** | 保留待办规则 |
| `phase-2c-project-customer-overview.md` | 项目和客户概况 | 与 2A、2D 关联 | **已合并至 phase-2-history.md；原文已归档** | 保留组合统计口径 |
| `phase-2d-business-trends.md` | 业务趋势 | 与 2A、2C 关联 | **已合并至 phase-2-history.md；原文已归档** | 保留趋势时间和统计口径 |

### 6.4 Phase 3：经营分析与交付管理

| 文件 | 当前用途/主题 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `phase-3a-transactions-documents-files.md` | 收支、文档和附件 | 与 3B-A、3B-B 关联 | **已合并至 phase-3-history.md；原文已归档** | 保留数据结构和存储规则 |
| `phase-3b-a-entity-attachments.md` | 实体附件 | 与 3A 关联 | **已合并至 phase-3-history.md；原文已归档** | 保留附件适用范围 |
| `phase-3b-b-monthly-cashflow.md` | 月度现金流 | 与 3C-B 关联 | **已合并至 phase-3-history.md；原文已归档** | 保留币种和统计口径 |
| `phase-3b-c-status-history.md` | 状态历史 | 与 3B-D 活动时间线关联 | **已合并至 phase-3-history.md；原文已归档** | 保留状态事件规则 |
| `phase-3b-d-business-activity.md` | 业务活动时间线 | 与 3B-C 关联 | **已合并至 phase-3-history.md；原文已归档** | 保留活动记录规则 |
| `phase-3c-a-business-decision-center.md` | 经营决策中心 | 与 3C-B、3C-C 关联 | **已合并至 phase-3-history.md；原文已归档** | 保留决策指标和规则 |
| `phase-3c-b-customer-project-contributions.md` | 客户和项目贡献分析 | 与 3B-B、3C-A 关联 | **已合并至 phase-3-history.md；原文已归档** | 保留贡献统计口径 |
| `phase-3c-c-customer-relationship-health.md` | 客户关系健康度 | 与 3C-A 关联 | **已合并至 phase-3-history.md；原文已归档** | 保留客户关系判断规则 |
| `phase-3d-a-project-delivery-analysis.md` | 项目交付分析 | 与 3D 规划关联 | **已合并至 phase-3-history.md；原文已归档** | 保留分析指标和计算口径 |
| `phase-3d-delivery-planning.md` | 交付规划 | 与 3D-A 关联 | **已合并至 phase-3-history.md；原文已归档** | 保留未实施规划和后续事项 |

**已实施：** Company Website 日常目录现保留五份文档：README、总体路线图、Phase 1/2/3 总结。原 31 份文件已复制到 `docs/archive/company-website/`，其中 29 份阶段/修复文档从日常目录移出；原 README 和 roadmap 也保留了整理前快照。数据库变更、API、安全约束、字段规则、部署和验收事实已迁入阶段总结。

## 7. Engineering 工程规范（6 份）

| 文件 | 当前用途/现状 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `docs/engineering/ai-coding-standard-audit-progress.md` | 编码规范审查进度 | 与基线审查重复 | **合并** | 保留审查进度和状态 |
| `docs/engineering/ai-coding-standard-baseline-audit.md` | 编码规范基线审查 | 与进度文档重复 | **合并** | 保留审查方法、发现和证据 |
| `docs/engineering/core-coding-standard-sync.md` | 共同规范同步规则 | 与试点和映射文档关联 | **合并** | 保留同步流程 |
| `docs/engineering/standards-feedback.md` | 规范反馈 | 与同步规则关联 | **合并** | 保留反馈闭环 |
| `docs/engineering/standards-integration-pilot.md` | 规范集成试点 | 与同步规则和映射表关联 | **合并** | 保留试点结果 |
| `docs/engineering/standards-map.md` | 规范映射表 | 与审查和同步文档关联 | **合并或作为独立索引** | 若映射规模较大则单独保留 |

目标建议收敛为两份：一份工程规范审查记录，一份规范治理文档（映射、同步和反馈）。是否确实能合并，需在实施前逐项核对条款和外部规范链接。

## 8. Project Management、脚本与实验区文档（7 份）

| 文件 | 当前用途/现状 | 重复或关联关系 | 建议操作 | 保留理由 |
|---|---|---|---|---|
| `docs/project-management/claude-code-scheduled-task-trial.md` | Claude Code 定时任务试点 | 与 Agent 工作流有关 | **归档** | 保留试点结论和限制 |
| `docs/project-management/doc-code-gap-list.md` | 设计文档与代码差异审计 | 与版本技术文档审查有关 | **归档或合并摘要** | 保留差异审计证据 |
| `docs/project-management/family-collaboration-ai-plan.md` | 家庭协作 AI 计划 | 与当前应用开发关联较弱 | **归档** | 保留暂停事项和背景 |
| `docs/project-management/pending-work.md` | 未完成事项索引 | 与各专项交接有状态摘要重叠 | **保留、精简** | 长期事项恢复入口 |
| `docs/project-management/version-and-technical-docs-review.md` | 版本和技术文档整理记录 | 与 Git 工作流、差异审计交叉 | **合并摘要或归档** | 保留已确认的治理决策 |
| `scripts/README.md` | 开发辅助脚本说明 | 与 E2E 测试说明部分交叉 | **保留、精简** | 说明脚本用途和运行方式 |
| `testnisa-lab/wiki/WIKI-002-NOTES.md` | testNisa Wiki 原型笔记 | 与实验区说明有关 | **待核实后保留或并入实验区说明** | 体量小但可能有独立实验信息 |

## 9. 建议的精简后文档结构

以下结构已在第二批 Company Website 整理中实施；其他目录仍为后续批次规划。

```text
daily_weekly_planner/
├── README.md
├── CHANGELOG.md
├── CHANGELOG.en.md
├── CHANGELOG.ja.md
├── CLAUDE.md
├── PLAN.md                 # 确认自动化引用后保留
├── REVIEW.md
│
├── docs/
│   ├── README.md
│   ├── project-overview.md
│   ├── product-specification.md
│   ├── feature_and_system_guide.md
│   ├── technical_manual.md
│   ├── deployment_and_troubleshooting.md
│   ├── git-branching-workflow.md
│   ├── development-history.md
│   ├── project-management/
│   │   └── pending-work.md
│   ├── ai-coding-behavior-standard.md
│   ├── agent-workflow.md
│   ├── standards-governance.md
│   ├── engineering/
│   │   └── ai-coding-standard-audit.md
│   ├── company-website/
│   │   ├── README.md
│   │   ├── overall-progress-roadmap.md
│   │   ├── phase-1-history.md
│   │   ├── phase-2-history.md
│   │   └── phase-3-history.md
│   └── archive/
│       ├── historical-design/
│       ├── completed-projects/
│       ├── paused-projects/
│       └── old-handoffs/
│
├── scripts/
│   └── README.md
└── testnisa-lab/
    └── ...
```

说明：

- 不为没有内容的目录创建空目录。
- 不为了追求数量而强行合并职责不同的文档。
- 归档目录只收纳确认不再作为当前入口的历史资料。
- 具体功能、技术和安全规则不能因为合并而丢失。
- 测试代码、配置文件和自动化脚本需要另行盘点。

## 10. 测试与代码文件：下一阶段单独盘点

本次统计的 87 份文件均为 Markdown。用户提出的“多余测试”尚未在本文件中判定或删除。

下一阶段建议单独盘点：

1. `tests/` 下所有测试文件和测试用例。
2. 单元测试、集成测试、E2E 测试是否重复覆盖同一职责。
3. 临时调试脚本、一次性验证文件和已失效测试。
4. `package.json` 中测试命令与实际文件是否对应。
5. Playwright 配置、GitHub Actions 和夜间测试工作流是否仍在使用。
6. 测试数据、fixture、公共 helper 是否重复。

删除测试必须先确认其没有独立覆盖价值，并检查 CI、脚本和开发流程引用。

## 11. 分批实施建议

| 批次 | 范围 | 建议动作 | 风险 |
|---|---|---|---|
| 第一批 | 文档入口和规则冲突 | 更新索引、修正 CLAUDE/Agent/Git 规则冲突、标明旧交接状态 | 低 |
| 第二批 | Company Website 31 份 | 合并为 Phase 1/2/3 历史总结，保留关键技术和验收细节 | 中 |
| 第三批 | Engineering 6 份 | 收敛为规范审查和规范治理两份 | 低至中 |
| 第四批 | 功能类小文档 | 合并天气、股票、学习会议、角色入口等说明 | 低 |
| 第五批 | 历史和项目管理资料 | 归档旧评估、旧交接、已完成试点和快照 | 中 |
| 第六批 | 测试文件与测试流程 | 独立盘点重复、临时和失效测试 | 中 |
| 第七批 | 总体验收 | 检查链接、文档导航、脚本引用和发布说明 | 低 |

每批完成后都应检查链接和内容迁移情况，并单独报告修改、合并、归档和删除清单。

## 12. 仓库整理的保护边界

1. 日常修改继续直接提交 `main`。
2. 备份分支 `Code_Refactoring_BK261209` 保持只读、不修改。
3. 不删除 Git commit 历史、正式 Tag 或 GitHub Release。
4. 不改变应用业务功能、数据库结构和运行配置。
5. 不以文档整理为由进行代码架构重构。
6. 不删除仍被代码、脚本、CI 或其他文档引用的文件。
7. 合并时保留所有仍有价值的规则、决策、字段、验收和排障证据。
8. 先归档、验证引用和链接，再考虑永久删除；本次盘点本身不执行删除。

## 13. 盘点结论

当前最值得优先处理的内容：

1. **文档规则一致性**：CLAUDE.md、Agent 工作流和 Git 规则之间需要统一。
2. **Company Website 阶段文档**：31 份文档适合收敛为 3 份阶段总结和 2 份入口文档。
3. **Engineering 规范资料**：6 份文档可评估收敛为 2 份。
4. **历史文档**：development-history 应保留为档案，不再作为日常入口；旧交接和评估报告应归档。
5. **CHANGELOG**：现有三语集中式文件继续使用，不需要每个版本再建立单独文件。
6. **测试文件**：另行盘点，不凭文件名直接删除。

本次盘点是第一轮结构级检查。部分文件的内容重叠判断来自文件路径、标题、目录和内容摘要；真正合并前还需逐份检查全文、交叉链接、代码引用和自动化使用情况。

**当前状态（2026-12-10）：第一轮归档与入口整理、第二批 Company Website、第三批 Engineering、第四批功能与协作说明均已完成；第五批第一步项目管理文档整理、第二步历史交接/开发记录/归档分类整理已完成。第五批剩余边界复核、第六批测试文件与流程盘点、第七批总体验收仍待接手。原始资料按各批记录保留。**

## 14. 执行记录：第一轮（2026-12-10，仅归档）

> 执行分支：`main`；执行前基准提交：`fc6f691`。经用户确认，本轮只做「索引修正 + 归档移动 + 链接修复」，不删除、不合并、不改写正文；其余条目跳过或延后，原因如下。

### 14.1 已归档（保留原始正文；增加归档说明，并按需要修正内部链接）

| 原路径 | 新路径 | 说明 |
|---|---|---|
| `docs/database_auth_design_document.md` | `docs/archive/historical-design/database_auth_design_document.md` | 早期设计档案 |
| `docs/project-structure-assessment.md` | `docs/archive/historical-design/project-structure-assessment.md` | 阶段性结构评估 |
| `docs/code-health-check-and-refactoring-plan-2026-12-07.md` | `docs/archive/historical-design/code-health-check-and-refactoring-plan-2026-12-07.md` | 早期体检，已被深度重构评估接续 |
| `docs/current-handoff.md` | `docs/archive/old-handoffs/current-handoff.md` | 2026-12-02 暂停点快照，已不代表当前状态 |
| `docs/phase2_plan_migration_validation.md` | `docs/archive/completed-projects/phase2_plan_migration_validation.md` | 迁移验收证据 |
| `docs/supabase-data-table-management-inventory.md` | `docs/archive/reference-snapshots/supabase-data-table-management-inventory.md` | V10.73.17 一次性数据库盘点快照 |
| `docs/project-management/claude-code-scheduled-task-trial.md` | `docs/archive/paused-projects/claude-code-scheduled-task-trial.md` | P-005 仍为「暂停」，归入暂停项目；状态以 `pending-work.md` 为准 |
| `docs/project-management/family-collaboration-ai-plan.md` | `docs/archive/paused-projects/family-collaboration-ai-plan.md` | P-006 仍为「暂停」，归入暂停项目；状态以 `pending-work.md` 为准 |

### 14.2 同步修正的入口和链接

- `README.md`：「当前开发状态」改指 `pending-work.md` 与 Planner Domain 专项交接；结构评估与旧交接改为归档路径。
- `docs/README.md`：第 1 节「当前进度」入口改指 `pending-work.md` 与 Planner Domain 专项交接；第 4 节改为「历史设计、数据库资料与归档」并列出全部 8 份归档文档；本清单条目改为已执行第一轮。
- 链接路径修正：`docs/deployment_and_troubleshooting.md`、`docs/feature_and_system_guide.md`、`docs/technical_manual.md`、`docs/ai_collaboration_guide.md`、`docs/learning-meetings.md`、`docs/project-management/pending-work.md`，以及两份归档文档之间的互链。
- 第二批又更新 `docs/development-history.md`、`docs/engineering/ai-coding-standard-audit-progress.md`、`docs/engineering/ai-coding-standard-baseline-audit.md` 对 Company Website 阶段资料的引用。
- 代码、脚本、`sw.js`、`index.html` 中均无对这 8 份文档的引用（`git grep` 确认）。
- 历史正文中以代码格式书写的旧路径（如 `doc-code-gap-list.md` 中的 `` `docs/current-handoff.md` ``）属于当时的审计记录，按「历史记录不回写」保留原文，不是链接。

### 14.3 跳过或延后的条目

| 条目 | 处理 | 原因 |
|---|---|---|
| 第二批：Company Website 31 份合并为 5 份 | **已完成（2026-12-10）** | 新建 3 份 Phase 总结；31 份原始资料复制归档；29 份阶段/修复文档从日常目录移出；更新索引和外部引用 |
| 第三批：Engineering 6 份收敛为 2 份 | **已完成（2026-12-10）** | 6 份原始文件完整归档，2 份主文档承担审查与治理职责，入口和外部规范链接已按批次记录 |
| 第四批：天气、股票、学习会议、角色入口并入功能说明；`ai_collaboration_guide.md` 合并 | **已完成（2026-12-10）** | 4 份功能说明并入功能与系统说明，AI 协作规则并入编码行为规范；5 份原始文件完整归档 |
| 外语学习工作区三语文档 | 跳过 | `scripts/validate-v10.34.mjs` 按路径读取这三份文件，合并或移动会使校验失效；本轮不改代码 |
| `PLAN.md`、`docs/agent-workflow.md` | 保留 | 被 `run-plan.ps1` 及 `tests/agent-workflow/test-run-plan.ps1` 引用 |
| `docs/github-repository-export-prompt.md` | 保留 | 被 `index.html`、`sw.js`、`scripts/validate-v10.70.mjs` 引用 |
| 「或」型条目：`ai-agent-system`、`standards-map`、`doc-code-gap-list`、`version-and-technical-docs-review`、`development-diary`、`testnisa-lab/wiki/WIKI-002-NOTES.md` | 延后 | 需逐项做出单一决定 |
| 「精简」条目：`README.md`、`REVIEW.md`、`project-overview`、`technical_manual`、`nightly-e2e-testing`、`repository-management`、`scripts/README.md`、`pending-work`、`company-website/README.md` 等 | 跳过 | 清单未给出具体删减内容 |
| `CLAUDE.md`「精简、更新」 | 跳过 | 已与 `git-branching-workflow.md` 的 main-only 规则一致；属 AI 指令文件，本轮不改 |
| `deep-refactoring-assessment`、Planner Domain 交接与过程记录 | 保留 | 清单建议「阶段结束后归档」，当前阶段未结束；测试结果和验收清单未改动 |
| 第六批：测试文件与测试流程盘点 | **待接手（只读盘点）** | 与 Markdown 文档整理分开进行；先核对测试文件、脚本、workflow 的引用和覆盖，未经批准不删除或改写 |
| 统计数字 | 记录差异 | 清单写 `docs/` 根目录 35 份，按表格实际为 36 份；执行前仓库共 88 份 Markdown（含本清单） |

### 14.4 链接检查结果

- 检查方式：Python 脚本扫描全部 Markdown（排除代码块），解析 `[]()` 与引用式链接中的相对路径并检查目标是否存在。
- 执行前（移动后、修正前）：18 处断链，其中 17 处由本次移动产生。
- 执行后：88 份 Markdown、296 个相对链接，1 处断链，且为本轮之前即已存在的问题：`docs/development-history.md:2745` 链接 `docs/git-branching-workflow.md`（相对 `docs/` 目录应为 `git-branching-workflow.md`）。
- 后续修正（2026-12-10，经用户确认）：只把该链接目标改为 `git-branching-workflow.md`，显示文字和历史正文不变。复查结果：88 份 Markdown、296 个相对链接，**0 处断链**。
- 未执行：页面验证、Playwright、静态校验脚本（纯文档移动，无代码改动，代码侧无引用）。


## 15. 执行记录：第二批 Company Website 文档收敛（2026-12-10）

### 15.1 收敛结果

- 收敛前基准：`a4f544c9ffe0dfff945157cf85577e0a107264f5`。
- 收敛前 Company Website 目录：31 份 Markdown。
- 当前日常目录：5 份 Markdown：
  - `README.md`
  - `overall-progress-roadmap.md`
  - `phase-1-history.md`
  - `phase-2-history.md`
  - `phase-3-history.md`
- 新建 Phase 总结：3 份。
- 原始资料归档：31 份原始 Markdown 均保留在 `docs/archive/company-website/`；另有 `ARCHIVE-INDEX.md` 作为归档导航。
- 29 份阶段/修复文档已从日常目录移出；原 README 和 roadmap 的整理前快照也保留。

### 15.2 原文完整性

- 对 29 份阶段/修复文档，比较源文件与归档文件的 Git blob SHA：29/29 完全一致。
- 原 README 和 roadmap 快照使用收敛前基准内容（其归档 blob SHA 与执行前目录记录一致）。
- 未改写归档原文；新总结是结构化归纳，原文仍可逐份查阅。
- 不修改应用代码、VERSION、数据库、Storage、Edge Function 或生产业务数据。

### 15.3 索引和外部引用

- 更新 `docs/company-website/README.md` 和 `overall-progress-roadmap.md`，明确五份日常文档职责和阶段状态。
- 新增 `docs/archive/company-website/ARCHIVE-INDEX.md`。
- 更新 `docs/development-history.md`、`docs/engineering/ai-coding-standard-audit-progress.md`、`docs/engineering/ai-coding-standard-baseline-audit.md` 中指向旧阶段文档的引用，改为对应 Phase 总结。
- 对本批 10 份修改后的关键 Markdown（Company Website README/roadmap、三份 Phase 总结、归档索引、总盘点、开发历史及两份 Engineering 审查文档）执行了相对 Markdown 链接检查，结果 0 处断链；全仓库 94 份 Markdown 的完整链接扫描尚未执行。

### 15.4 验证边界

- 已核验原始 29 份阶段/修复文档归档副本与源文件 blob SHA 一致。
- 已核验 Company Website 日常目录目标为 5 份 Markdown，归档目录包含 31 份原始文档及归档索引。
- 本批关键文档相对链接检查：10 份文件、0 处断链；未执行全仓库链接扫描。
- 未运行代码测试、Playwright 或应用构建；本批仅修改 Markdown。


## 16. 执行记录：第三批 Engineering 规范文档收敛（2026-12-10）

### 16.1 收敛结果

- 收敛前基准：`9864f9af42ffe7939d95d53ebc41bff1f4046dbb`。
- 原始范围：`docs/engineering/` 下 6 份 Markdown：
  - `ai-coding-standard-baseline-audit.md`
  - `ai-coding-standard-audit-progress.md`
  - `core-coding-standard-sync.md`
  - `standards-feedback.md`
  - `standards-integration-pilot.md`
  - `standards-map.md`
- 日常维护目录收敛为 2 份：
  - `ai-coding-standard-audit.md`：审查目标/方法、固定基准、A-001～A-011 发现、证据、进度和恢复入口。
  - `standards-governance.md`：L0/L1/L2、外部规范映射、双向同步、试点结果、反馈规则与模板。
- 6 份原始文件完整归档到 `docs/archive/engineering/`，附归档索引；归档副本复用原 Git Blob SHA，不改写原文。

### 16.2 内容保留

- 审查文档保留固定代码基准 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a`、基准版本 10.73.9、A-001～A-011 的分类/影响/建议，以及静态检查、mock E2E、真实 Supabase 和浏览器验证之间的边界。
- 治理文档保留 L0 权威唯一性、L1 项目补充边界、L2 映射/反馈机制、所有已核实外部规范链接、未核实领域、试点待验证事项和反馈状态模板。
- 未将“进行中/暂时暂停”改写为审查完成；没有把未执行测试表述为通过。

### 16.3 同步更新的入口

- `docs/README.md`：新增 Engineering 两份主文档入口。
- `README.md`：共同规范库关联入口改指统一治理文档。
- `docs/ai-coding-behavior-standard.md`：双向变更入口改指统一治理文档。
- `docs/project-management/pending-work.md`：P-001 规范治理和 P-003 基线审查链接改指两份新主文档。
- 本盘点文档：更新第三批执行状态与本节记录。

### 16.4 验证边界

- 原始 6 份文件归档使用收敛前 Git Blob SHA；归档索引记录逐份 SHA。
- 本批仅修改 Markdown，不运行代码测试、Playwright、构建或 Supabase 操作。
- 链接检查仅覆盖本批修改的关键 Markdown；不据此声称完成全仓库链接扫描。


## 17. 执行记录：第四批功能与协作文档收敛（2026-12-10）

### 17.1 收敛结果
- 天气、股票、学习会议、入口分流四份功能说明合并至 docs/feature_and_system_guide.md。
- AI 协作指南中仍有效的项目协作规则并入 docs/ai-coding-behavior-standard.md。
- 原始五份文件完整归档至 docs/archive/feature-guides/，附归档索引；归档正文与本批开始前一致，Git Blob SHA 保持一致。
- 日常维护入口由两份主文档承担：功能事实归功能说明；AI 编码和协作约定归编码行为规范。

### 17.2 内容保留边界
- 天气：Open-Meteo、东京/横滨固定坐标、七天预报、排序规则、10 分钟缓存、手动刷新、离线回退及与业务数据/Supabase 同步隔离。
- 股票：七只美股、OHLCV、交易周判断和涨跌基准、Edge Function 10 分钟与浏览器 15 分钟缓存、Yahoo Finance 非官方接口限制、非投资建议和未来替换行情源条件。
- 学习会议：本地存储键、完整字段定义、手动 CRUD、筛选、AI 辅助 JSON 导入、备份/恢复、ICS 日本时间/全天活动/提醒规则、云端 NOT_FOUND 暂停状态、恢复步骤、2026-11-30 冒烟测试范围及未执行测试清单。
- 入口模式：个人/管理员/测试画面关系、管理员五个模块及子工作区、planner:user_role 生命周期，以及“界面模式不等于服务端授权”的安全边界。
- AI 协作：需求模板、最小修改、数据兼容、JSON 导入安全、RLS/凭据保护、提醒、Service Worker、PDF 导出、风险分级验证和如实汇报。过时项目背景及已由当前规则取代的流程不作为现行规范。

### 17.3 入口更新
- 更新根目录 README：AI 协作、天气、股票、学习会议和入口模式改指两份主文档。
- 更新 docs README：移除五份已归档文档的日常入口，明确内容归属及归档索引。
- 更新三语 CHANGELOG 和 development-history。
- 保持 docs/login-entry-diagnostics.md 原位；保持三语外语学习工作区文档路径与内容不变，因为验证脚本按固定路径读取。

### 17.4 验证边界
- 原始五份文档归档副本与本批开始前 Git Blob SHA 一致。
- 仅执行文档链接和入口引用检查；不运行应用构建、Playwright、业务测试或 Supabase 操作。
- 未修改业务代码、版本号、数据库、Edge Function、PWA 缓存配置或生产环境。


## 18. 第五批第二步：历史交接、开发记录与归档分类（2026-12-10）

- `deep-refactoring-assessment-2026-12-09.md` 顶部补充历史基准说明；保留原始检查数据和结论，不把它当作当前代码状态。
- 将 `supabase-data-table-management-inventory.md` 从 `archive/completed-projects/` 调整至 `archive/reference-snapshots/`。该文件是 2026-11-30 / V10.73.17 的一次性数据库快照，不是已完成项目交付物，也不是实时台账；正文不变。
- 更新文档中心的归档分类说明和该文件链接。
- `archive/feature-guides/learning-meetings.md` 的原始归档正文保留不改；其旧交接链接相对路径有误，正确目标为 `../old-handoffs/current-handoff.md`，由归档索引补充勘误说明。
- 核对归档导航入口；不移动 Planner Domain 当前交接、过程记录或 `development-history.md`，不删除历史资料。


## 19. 后续工作交接（2026-12-10）

- 当前已完成：第一轮及第二、三、四批；第五批第一步和第二步。
- 尚待接手：第五批剩余文档条目决策；第六批测试文件/测试流程只读盘点；第七批全仓库链接、导航、脚本引用、三语 CHANGELOG 与 Tag/Release 总体验收。
- 新接手人执行约束、顺序和验收标准见[仓库文档瘦身与整理后续工作交接](document-cleanup-handoff-2026-12-10.md)。
- 任务已登记为项目未完成事项 P-012；当前状态以[未完成事项总表](project-management/pending-work.md)为准。
