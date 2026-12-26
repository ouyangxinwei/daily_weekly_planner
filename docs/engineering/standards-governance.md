# 工程规范治理、映射与反馈

- 状态：**机制已建立；最低限度映射已覆盖全部未完成事项；后续按真实任务增量维护**
- 实践项目：`ouyangxinwei/daily_weekly_planner`
- 规范维护仓库：`ouyangxinwei/oooo_Dev_Standard`
- 更新基准：首批机制建立于 2026-11-29；映射补充于 2026-12-05。
- L0 权威正文：[0920 — AI 编码行为七项基本规定](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)。
- 共同规范库试点记录：[1650 — 跨仓库实践反馈试点](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1600-STANDARD-MAINTENANCE/1650-CROSS-REPOSITORY-PRACTICE-PILOT.md)。
- 共同规范库待办总表：[1610 — 开放问题与验证待办](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1600-STANDARD-MAINTENANCE/1610-OPEN-QUESTIONS-AND-VALIDATION-BACKLOG.md)。

> 本文件合并原核心规范同步台账、关联试点说明、规范映射表和规范反馈记录。原始四份文件逐字归档，见 [Engineering 原始文档归档索引](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/archive/engineering/ARCHIVE-INDEX.md)。

## 1. 规范层级与权威边界

| 层级 | 名称 | 权威与约束 |
|---|---|---|
| **L0** | 共同核心编码规范 | 七项 AI 编码行为基本规定；共同规范库 0920 是唯一权威正文，优先于普通映射 |
| L1 | 慢慢计划专属补充 | 可按项目架构、业务、数据和用户约束增加更具体或更严格的要求，不得削弱、删除或绕过 L0 |
| L2 | 普通规范映射与实践反馈 | 将任务映射到共同规范库专项文件，并记录实践中的覆盖问题和证据 |

项目侧 [AI 编码行为七项基本规定](../ai-coding-behavior-standard.md)仅为执行摘要，不是 L0 第二权威来源。若双方意见不一致，以共同规范库当前 0920 对 L0 的正式定义为准；项目侧差异只能作为明确标记的 L1 补充保留。

## 2. 已核实的规范映射

本表只做导航和适用性说明，不复制共同规范正文。开始任务时仍须打开共同规范库原文核对当前内容；没有命中映射时不得直接认定规范不存在，应按主题定向检索。

| 任务类型 / 场景 | 规范编号与权威文档 | 适用方式 |
|---|---|---|
| 所有 AI 参与的需求分析、编码、修复、重构、代码审查 | [0920 — AI 编码行为七项基本规定](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md) | **L0 必读**；所有编码任务共同底线 |
| 对已有代码进行基线审查、分批审查、暂停后恢复 | [0930 — 既有代码 AI 基线审查与分批执行规范](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0930-LEGACY-CODE-BASELINE-AUDIT.md) | 固定 Commit、分批记录；审查与业务代码修改分离 |
| 跨仓库未完成事项盘点、暂停记录、任务恢复与交接 | [0940 — 跨仓库未完成事项管理与 AI 任务恢复规范](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0940-CROSS-REPOSITORY-PENDING-WORK-AND-RESUMPTION.md) | 固定索引 + 专题文档；暂停/阶段完成时同步更新 |
| 项目与共同规范库之间的映射、反馈、权威规范同步 | [1650 — 跨仓库实践反馈试点](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1600-STANDARD-MAINTENANCE/1650-CROSS-REPOSITORY-PRACTICE-PILOT.md) | 两仓库协作规则；不是实时自动同步 |
| 版本、文档维护与发布记录 | [0810 — 版本与变更记录](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0800-RELEASE-AND-VERSION/0810-VERSIONING-AND-CHANGELOG.md)、[1010 — 文档治理](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1000-DOCUMENTATION/1010-DOCUMENTATION-GOVERNANCE.md) | 版本整理、文档同步和文档治理任务 |
| 数据备份、JSON 导入导出与数据库迁移 | [0360 — 数据库与迁移](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0300-ARCHITECTURE/0360-DATABASE-AND-MIGRATION.md)、[0370 — 数据可移植性与 JSON](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0300-ARCHITECTURE/0370-DATA-PORTABILITY-JSON-AND-CLOUD-STORAGE.md) | 按数据持久化、备份、迁移或导入导出范围选读 |
| 自动化测试、E2E 与 CI/CD | [0710 — 风险分级测试](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0710-RISK-BASED-TESTING.md)、[0720 — CI/CD 基线](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0720-CI-CD-BASELINE.md) | 测试范围、风险等级、工作流和发布验证 |
| AI Agent 与 Git 协作 | [0910 — AI Agent 协作](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0910-AGENT-COLLABORATION.md)、[0620 — Git 工作流](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0600-DEVELOPMENT-PROCESS/0620-GIT-WORKFLOW.md) | Agent 执行、仓库授权和 Git 操作 |

### 尚待按任务补充的映射领域

以下领域尚未在首轮逐项核对共同规范库专项正文，不预设规范编号；遇到对应任务时再定向检索并补充：

- 前端 UI、无障碍、多语言与主题；
- API、Supabase、权限与安全边界；
- 数据存储、备份、导入导出和数据迁移的更细分场景；
- 自动化测试、E2E、GitHub Actions 与发布部署的专项实践；
- 文档维护、版本声明和项目治理的其他专项规则。

## 3. 双向同步与变更治理

共同规范库是 L0 正式规范维护端；慢慢计划是实践、项目专属补充和反馈端。两个仓库独立提交，当前采用文档台账 + 每次相关任务中人工检查另一仓库的方式，不是实时自动同步；本试点不建设 GitHub Actions、机器人、数据库或 API 自动同步系统。

### 变更类型与处理

| 变更类型 | 项目侧处理 | 共同规范库处理 |
|---|---|---|
| 项目专属补充（L1） | 记录具体要求并确认不与 L0 冲突 | 必要时告知，评估是否具有通用价值 |
| 核心标准修改建议 | 记录建议、原因和影响；正式修改前继续遵守当前 0920 | 评估建议，决定是否修改 L0 |
| 权威标准更新（L0） | 检查适用性；适用则更新项目摘要/补充，不适用也记录结论 | 更新 0920 权威正文及正式变更记录 |
| 映射/入口调整 | 更新导航并确认未改变规则含义 | 必要时核对共同规范库入口和编号 |

### 必须遵守的同步规则

1. 任一侧提出或实施相关变更，都要检查另一侧并记录通知/同步结果。
2. 共同规范库正式更新 L0 后，检查慢慢计划适用性和兼容影响；完成项目侧同步前标记“待同步”。
3. 慢慢计划不得自行修改、删除或弱化 L0；修改建议提交共同规范库评估。
4. 双方意见不一致时，以共同规范库当前 0920 为准；项目侧更具体的限制只能作为 L1 明确标记。
5. 两侧同步完成必须有两侧文件链接和状态证据；只完成一侧不得报告为双向同步完成。
6. 每次实际变更至少记录日期、发起仓库、变更类型、规则差异、原因、影响/兼容性、另一侧检查/通知状态、最终结论和双方链接。

### 当前同步基线与历史记录

| 日期 | 事件 | 项目侧记录 | 共同规范库记录 | 状态 |
|---|---|---|---|---|
| 2026-11-29 | 建立七项规定为 L0、L1 项目补充、双向检查通知、权威来源和冲突处理 | 建立同步台账、更新项目执行摘要和试点说明 | 更新 1650 跨仓库试点记录 | 机制已建立；未修改七项原则正文 |
| 2026-11-29 | 启动固定代码基线审查 | 建立基线审查报告和进度记录；固定 SHA 为 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a`；第一轮只检查和记录 | 新增 0930 通用审查方法并在 1650 登记 | 审查进行中，非完成状态 |
| 2026-11-29 | 关联文件组审查方法沉淀 | 采用依赖关系盘点后按关联文件组联合审查 | 0930 已补充该方法；公共规范提交 `c13f02a112ded4af94c18461683c2a081cfc8d63` | 已记录 |

历史试点中提及的共同规范库版本 0.44.2 只是当时讨论基准，不是当前版本号。后续以共同规范库 main 上的实际内容为准。

## 4. 试点范围、职责与结果

试点仅涉及 `daily_weekly_planner` 与 `oooo_Dev_Standard`，不推广到其他项目，不建设自动化查询或同步系统。

**慢慢计划：实践与反馈端**
- 负责具体功能开发、修复、测试和实际验证。
- 编码前阅读项目侧七项规定摘要，并以共同规范库 0920 当前正文为准。
- 维护 L1 项目专属补充，不自行弱化 L0。
- 对规则修改建议、项目补充变化和权威更新维护同步记录。
- 对映射未命中主题继续检查共同规范库，区分映射遗漏与真实规范缺口。
- 记录实践问题、解决方案、测试证据和反馈状态。

**共同规范库：正式规范维护端**
- 维护 L0 正式正文、编号、版本和变更记录。
- 接收实践问题与核心规则修改建议。
- 判断经验是否跨项目通用，决定新增规范、修改规范、补导航或保留为项目专属经验。
- 对每次 L0 修改检查慢慢计划适用性并反馈结论。

试点已完成的内容：
- [x] 迁移原映射表内容：任务类型、关键词、规范编号、原文链接、适用程度和项目注意事项。
- [x] 建立反馈分类、状态、证据要求和条目模板。
- [x] 核对共同规范库 main 的 0920、0930、0940、1650，并建立第一批映射。
- [x] 为 `pending-work.md` 中全部未完成事项填写最低限度的规范入口或“不适用/恢复时核对”说明。
- [x] 采用固定索引 + 专题文档的任务恢复方式。
- [ ] 选择一个真实开发任务，验证普通规范映射闭环并记录结果。

当前无已确认、待提交共同规范库的规范缺口。真实开发任务的映射命中、规范执行与反馈闭环尚未完成端到端验证，不得提前宣称闭环通过。

## 5. 实践反馈规则

发现规范相关问题时，先区分：

1. **映射遗漏**：共同规范已有明确要求，只是项目映射没有入口——补充本文件第 2 节。
2. **规范不充分**：主题已覆盖，但规则不足以指导当前场景——记录具体缺口和证据。
3. **规范缺口**：共同规范库确实没有覆盖该类通用问题——提出是否新增规范。
4. **项目专属经验**：只适用于慢慢计划架构、业务或用户约束——留在项目侧，不强行通用化。

不因发现规范缺口而无故停止当前开发。反馈必须包含可核对场景、文件/行为证据、实际影响、已采取处理和相关测试；不得仅凭主观偏好提出规范。

### 反馈状态定义

- **待确认**：事实或分类尚需核实。
- **待提交**：已形成清晰建议，尚未交共同规范库评估。
- **评估中**：已提交，等待规范维护侧结论。
- **已纳入规范**：已被共同规范库正式吸收或处理，并记录权威链接。
- **项目专属**：确认只适用于本项目，保留项目侧。
- **仅补映射**：规范本身已足够，只需更新映射入口。

### 已有反馈记录

| 日期 | 类型 | 事项 | 证据 / 处理 | 状态 |
|---|---|---|---|---|
| 2026-11-29 | 映射建设 | 建立 0920、0930、0940、1650 任务入口 | 已核对共同规范库 main 对应文档并加入映射；属于导航建设，不是规范缺口 | 仅补映射 |
| 2026-11-29 | 待实际验证 | 真实开发任务的映射命中、规范执行与反馈闭环 | 尚未选择并完成端到端任务，不提前宣称通过 | 待确认 |

### 新反馈条目模板

#### [编号] 简短标题

- 日期：
- 任务 / 场景：
- 类型：映射遗漏 / 规范不充分 / 规范缺口 / 项目专属经验
- 相关共同规范编号及链接：
- 事实证据（文件、代码位置、行为或测试结果）：
- 实际影响 / 风险：
- 已采取的项目侧处理：
- 建议共同规范库采取的行动：
- 状态：
- 最终结论及权威链接：

## 6. 日常维护入口与边界

- 项目侧七项规定摘要：[AI 编码行为七项基本规定](../ai-coding-behavior-standard.md)。
- 历史记录（只读，不再更新）：[AI 编码行为规范基线审查与进度记录](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/engineering/ai-coding-standard-audit.md)。
- 历史记录（只读，不再更新）：[pending-work.md](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/docs/project-management/pending-work.md)。
- 共同规范库 L0：[0920 — AI 编码行为](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)。
- 共同规范库跨仓库试点：[1650 — 跨仓库实践反馈试点](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1600-STANDARD-MAINTENANCE/1650-CROSS-REPOSITORY-PRACTICE-PILOT.md)。
- 共同规范库待办：[1610 — 开放问题与验证待办](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1600-STANDARD-MAINTENANCE/1610-OPEN-QUESTIONS-AND-VALIDATION-BACKLOG.md)。

本文件只维护项目侧治理规则、导航、变更记录和反馈，不复制共同规范正文。共同规范库决定是否新增或修改通用规范；若只是映射缺失，优先补映射，不制造不必要的规范修改任务。
