# 未完成事项总表

- 状态：**管理机制已建立；事项持续维护**
- 用途：作为慢慢计划仓库固定位置的未完成事项索引，也是跨仓库统一管理机制的首个试点入口。
- 适用原则：统一规范最终适用于所有仓库；当前先在慢慢计划试点，各仓库分别维护自己的索引，不把所有项目事项混入一份总表。
- 维护原则：本文件负责快速定位和摘要；每项工作的完整背景、技术方案、证据和阶段记录保存在索引明确链接的专题文档中。

## 1. 使用目的

用户可能同时有多项工作已经分析或规划完成，但暂时没有时间、条件或意愿立即实施。此类事项不能因为当前对话结束而遗失，也不应与普通已完成任务或当前正在进行的开发混在一起。

以后可以通过自然语言指令进行盘点，例如：

- “盘点慢慢计划所有未完成的事情。”
- “只看方案已确认、等待实施的事项。”
- “看看有哪些事情在等待条件满足。”
- “恢复 P-001。”
- “P-001 已完成，请更新状态。”

收到盘点或恢复请求时，先读取本文件，再按其中的明确路径直接打开相关专题文档；正常流程不需要全仓库搜索。只有索引缺失、链接失效、内容不完整或信息冲突时，才进行必要的定向核实。若用户要求“全部未完成事项”，不得只列出最近讨论的事项。

## 2. 文档职责与信息优先级

本项目管理资料按以下职责分工，避免在多份文件中重复维护同一份当前状态：

- **本文件（pending-work.md）是唯一当前状态总表**：负责事项状态、优先级、当前进度、未完成内容、恢复条件和下一步。发生状态冲突时，先以本文件为入口，再核对对应专题证据。
- **[设计文档与代码差异清单](./doc-code-gap-list.md)是 P-010 的审计专题档案**：保存原始差异基准、逐项代码/文档核对、生产只读证据和审计结论；不替代本文件维护当前任务状态。
- **[版本管理与技术文档整理记录](./version-and-technical-docs-review.md)是 P-009 的阶段/决策档案**：保存当时版本快照、用户决策、整理批次及跨项目边界；其中遗留事项的当前状态以本文件对应事项及 P-010 专题记录为准。
- 专题文档保留完整背景和证据；本文件只保留足以判断状态和恢复工作的摘要，不复制专题正文。
- 文档整理不因“阶段结束”自动将未完成事项标记为完成，也不因归档/历史化而删除恢复入口。

## 3. 状态定义

每个事项使用以下一种主要状态：

| 状态 | 含义 |
|---|---|
| 方案已确认，待实施 | 分析和方案已完成，尚未开始实际实施 |
| 待进一步研究 | 尚有关键问题需要调查或作出决定 |
| 实施中，未完成 | 已经开始执行，但尚未完成或验收 |
| 等待条件满足 | 需要时间、设备、授权、外部条件或其他前提 |
| 暂停，待重新决策 | 用户明确暂停，未来需要重新判断是否继续 |

完成的事项从未完成总表中移出或标记为已完成，并保留专题文档和必要的历史记录；不得删除有价值的决策与经验。

## 4. 每项事项的记录要求

总表每条记录至少包含：

- **编号**：稳定且唯一，例如 P-001。
- **事项名称**：简洁、可识别。
- **所属范围**：慢慢计划、跨仓库，或明确的相关项目。
- **状态**：使用本文件定义的状态。
- **当前进度**：已经完成到哪里。
- **未完成内容**：还需要做什么。
- **下一步**：恢复后最先执行的动作。
- **专题文档**：指向详细方案、技术说明或交接文档。
- **共同规范关联**：填写对应规范入口；暂未确认时标记“恢复时按任务主题核对”；项目专属或当前不适用时明确标记。
- **最后核对日期**：最近一次确认状态的日期。

本索引不重复专题文档的全部内容。若某事项跨多个仓库，应列明涉及的仓库及各仓库对应文档入口；需要更新时维护所有受影响的记录。

## 5. 事项登记与维护规则

1. 当用户明确表示“以后再做”“先记录下来”“方案完成但暂不实施”“有时间再继续”等，或明确要求保留未完成工作时，应检查是否已有对应事项。
2. 如果已有事项，更新原记录，不重复创建。
3. 如果是新事项，分配新编号，登记状态、进度、下一步和专题文档链接。
4. 若专题说明尚不存在，先创建足以恢复工作的专题记录，再将其链接到总表。
5. 用户要求盘点或恢复时，先读取本总表，再按索引直接读取相关专题文档；正常情况下不全库搜索，也不能仅依赖当前对话上下文。
6. 状态变更应由实际进展或用户决定支持，不得仅因讨论结束就标记完成。
7. 普通临时 Bug、已完成工作或无需后续跟踪的讨论，不自动登记为长期未完成事项。
8. 每次暂停、完成阶段或改变下一步时，必须同步更新专题文档和本索引中的状态、阶段、进度摘要、下一步及文档路径。
9. 定期盘点时可以提醒信息过期或缺少下一步，但不得擅自删除、合并或关闭事项。
10. **所有未完成事项均须有“共同规范关联”记录**：有明确规范时给出链接；暂时不明确时写明恢复任务时按主题查阅 [工程规范治理文档](../engineering/standards-governance.md)，未命中再定向查找共同规范库；纯项目专属或当前不适用时注明原因。只做最低限度关联，不要求为每项任务提前进行全面规范审查。

## 6. 当前已登记事项

> **当前最高优先级：P-010。** 其余事项的优先级不变。以下状态总览于 2026-12-10 核对（P-011 边界、P-013 登记）；“暂缓”不等于完成，也不代表自动恢复。

### 当前状态与恢复条件总览（2026-12-10 核对）

| 编号 | 当前状态 | 暂缓原因 / 未完成点 | 恢复条件 |
|---|---|---|---|
| P-010 | 实施中，未完成 | 静态复核已完成；C5 需干净 Supabase 环境与授权，B6/D4 仅在恢复云端同步时才相关；页面验收按用户要求暂缓 | 页面验收待用户方便时安排；C5 须另行确认环境、费用和授权；B6/D4 须先决定恢复云端同步 |
| P-007 | 实施中，未完成（验证暂缓） | Playwright 用例已补充但未运行；真实浏览器 JSON 验收未做 | 用户另行安排测试时间后，先运行现有用例，再做真实浏览器验收 |
| P-006 | 暂停，待用户明确恢复 | 家庭计划仅保留方案；未确认家庭成员当前意愿与时间 | 用户明确要求恢复后，先重新确认家庭成员意愿、时间和现有功能适配 |
| P-003 | 暂停，待用户决定 | 固定基线审查尚有后续模块和风险验证 | 用户明确要求恢复后，从专题台账指定的下一关联单元继续，保持固定基线 |
| P-005 | 暂停，待用户决定 | Claude Scheduled Task 的 GitHub token/仓库授权问题未解决 | 用户明确要求恢复后，先查明官方账号连接与 token 条件，再决定是否重建试点 |
| P-008 | 暂停，待用户决定 | 单场景冒烟试点已完成，是否扩展测试范围未决定 | 用户明确要求恢复后，先复核现有 smoke 流程，再决定是否扩展 |
| P-009 | 本阶段结束 | 两批低风险文档整理已完成；剩余事项受独立授权、功能决策或实际页面验收条件限制 | 只有出现明确重复/过时内容，或用户重新授权相关专项时才继续 |
| P-011 | 暂停，待用户明确恢复 | 第一轮只读静态体检已形成 R-001～R-008 候选清单；其中 R-002 的 Planner 业务规则抽取部分已由 P-013 实施，其余候选未开始 | 用户明确要求恢复后，先核对 P-013 已完成范围，再从 R-001 核心依赖关系分析开始 |
| P-012 | 已完成（2026-12-10；用户决定跳过 B-2） | 无。B-2 测试合并和退役候选按用户决定不实施，保留在[后续盘点](../document-cleanup-followup-inventory-2026-12-10.md) §3.4 供以后参考；浏览器 E2E 和修复后的 workflow 未在 Actions 上运行 | 不需要恢复；如以后要合并或退役测试，作为新事项登记 |
| P-013 | 本阶段完成（第 1～10 批已提交 main；第 6～10 批页面验收：用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果）） | 存储、云端、备份、渲染和事件层尚未拆分，是否继续由用户决定 | 用户决定是否继续拆分其他层；不决定则保持现状 |
| P-014 | 已完成（Run #219 两个 Job 均成功） | 无。browser regression：Company Navigation 2 passed、完整 smoke 105 passed；stability 1 passed（约 10.1 分钟）。模块化框架之后的提交尚未重新运行，见 P-016 | 关闭；如出现新失败另建事项或重新打开 |
| P-015 | 暂缓（2026-12-10 用户决定保持现状，以后优化；调用点盘点已完成） | 已定位 Planner Auth Context 将普通字符串密码经 getAuth() 暴露给模块上下文；尚未证明发生实际泄露，也未设计修复 | 恢复时先盘点前端调用点及服务端 RPC/RLS 契约，再提出前后端协调方案 |
| P-016 | 已完成（用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果）） | 无；清单见 P-016 详情 | 关闭；以后发现问题另建事项 |

当前执行边界：P-014 已按用户明确要求启动 Run #218 E2E 复测；除该项外，不自动启动其他测试或页面验收，不创建 Supabase 环境、不执行 SQL/Migration、不部署后端，也不自动恢复其他暂停事项。后续只在明确授权或用户安排下恢复对应事项的最小范围。

### P-010：设计文档与代码差异整理与修正

- **状态**：实施中，未完成（2026-12-05 已完成 V10.73.35 原始 28 项静态复核：25 项在文档/代码层面对齐；B6/D4 按用户决定暂缓，C5 保留待未来干净环境验证。页面测试按用户要求略过并记录为“稍后再做”；因此 P-010 不标记整体完成。）
- **优先级**：最高；排在所有未完成事项之前
- **所属范围**：慢慢计划 Web（daily_weekly_planner）
- **共同规范关联**：[0920 AI 编码行为](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)、[0710 风险分级测试](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0710-RISK-BASED-TESTING.md)、[1010 文档治理](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1000-DOCUMENTATION/1010-DOCUMENTATION-GOVERNANCE.md)；涉及数据库/数据边界时再查 0360/0370。
- **当前进度**：原始审计基准保持为 commit ae6fe5e（V10.73.25）；历史复核基准为 V10.73.26（commit 9c3c3db），不因后续文档修订而改写。第 1 批文档同步已提交至 main（commit d889e695）；第 2 批模块与公司业务阶段说明已完成；版本差异按用户选择统一到 V10.73.34，随后完成残余文档校正。当前 main 已更新至 V10.73.35（VERSION 与 package.json 一致）。第 3 批于 2026-12-02 完成 Supabase 生产只读核查，确认 company-api 部署元数据为 V10、生产学习会议路由落后于 main、学习会议数据库对象存在但迁移历史未见对应迁移，以及 planner 认证/同步对象存在但初始创建迁移不在 supabase/migrations。用户已确认 AI 工作管理仅 JSON、日常开发只使用 main、README V10.69 身份选择说明由 V10.73.33 入口分流取代。追加核查确认当前 learning-meetings.js 使用 LocalStorage + JSON，不调用生产缺失的 /learning-meetings 路由；用户决定 C5 与 B6/D4 暂时保留，不创建测试环境、不执行 SQL/迁移、不部署 Edge Function。2026-12-03 最新 main 提交 840859b8a2d093f9cb6e756a40dfabb065b1a41e 的 GitHub Pages 部署 run 47058333006 已成功；该结果只证明部署，不代替真实浏览器验收。2026-12-05 已按 V10.73.35 完成原始 28 项静态复核：25 项在文档/代码层面对齐，B6/D4 暂缓，C5 保留待验证；页面、自动化测试及生产环境验证均未执行。
- **已完成内容**：
  1. 第 1 批：更新产品规格、功能说明、项目总览、技术手册、历史数据库认证文档说明及文档索引。
  2. 第 2 批：补充开发日记、学习会议、美股行情看板、Agent 工作流、管理员工作台、独立测试画面及 Phase 3-B-B 至 3-D-A 业务阶段说明；版本信息统一至 V10.73.34。
  3. 第 3 批只读核查：确认生产 company-api ACTIVE / 部署版本 10；对比生产 Edge Function 与 main 源码，确认生产缺少 main 已有的 `/learning-meetings` 路由；确认生产学习会议表/RPC 存在但迁移历史未见 `20261127090000_learning_meetings_cloud.sql`；确认 planner 认证/同步表和 RPC 均存在，并定位初始化 SQL 与 V10.25 更新脚本。
  4. 第 3 批决策：AI 工作管理仅本地 LocalStorage + JSON；日常分支 main、测试按风险选择；README 使用 V10.73.33 启动入口分流说明取代 V10.69 旧流程。
  5. V10.73.34 残余结构复核：补齐技术手册脚本清单与当前缓存说明、功能说明章节编号、文档中心未完成事项索引入口（C2/C3/C9/C14）。
  6. 生产部署文档补充核对：补充 planner RPC 初始 SQL / V10.25 覆盖保护脚本与 migrations 缺口（C5）；区分 company-api v6 历史验收和生产 v10 部署元数据，并记录 `/learning-meetings` 路由差异（B6/D4）。
  7. 后续影响评估：确认当前学习会议前端仅使用 LocalStorage + JSON，未调用 `/learning-meetings`；因此 B6/D4 暂按历史/未启用接口差异保留，不作为当前功能故障，不安排生产部署。C5 暂保留干净环境迁移重建验证，不创建测试项目、不执行 SQL。
  8. 当前版本与部署核对（2026-12-05）：main 的 VERSION 与 package.json 均为 10.73.35；最新提交 840859b8a2d093f9cb6e756a40dfabb065b1a41e 对应 Pages run 47058333006 已成功。当时尚未完成真实浏览器验收及当前版本全量静态复核；本轮静态复核结果见下方第 9 项，页面验收仍待后续。
  9. V10.73.35 静态复核（2026-12-05）：原始 28 项 B/C/D 已逐项复核，25 项在文档/代码层面已对齐；B6/D4 仍按决定暂缓，C5 保留干净环境迁移验证。额外修正公司业务文档版本号、AI 工作管理云端历史描述、仓库管理历史部署状态表述、功能说明中的仓库管理入口位置及 CLAUDE 中过时测试规则引用。未修改业务代码。页面交互、Playwright、validate 脚本、构建、Supabase 和部署操作均未执行；详细结论见专题文档 I 节。
- **未完成内容**：
  1. C5：未来如恢复验证，需在经确认的干净 Supabase 环境中验证初始 SQL、V10.25 覆盖保护脚本及后续 migrations 的完整执行顺序，并核验表、函数、RLS、权限和 RPC；当前尚未创建环境或执行任何 SQL。
  2. B6/D4：当前学习会议前端不使用 `/learning-meetings` 云端接口，暂不部署；只有未来决定恢复学习会议云端同步时，才重新评估生产路由补齐。
  3. 页面测试：本次静态复核未打开页面、未进行点击/输入/人工验收；所有需要实际页面操作的项目统一标记为“稍后再做”。包括 AI 工作管理 JSON 导入/导出、入口与管理员页面交互、仓库管理登录/导入/刷新/CRUD，以及公司业务尚未验收阶段。
  4. 自动化与集成验证：本轮按“只做静态复核”要求，未运行 Playwright、`scripts/validate-*.mjs`、构建或公司业务集成测试；以后是否执行按用户另行安排。
- **用户决策**：
  1. **已决定：** AI 工作管理仅保留本地 LocalStorage + JSON 文件备份/恢复，不实施 Supabase 云端同步。
  2. **已决定：** `main` 是唯一日常开发分支；测试按风险和实际需要选择，未执行的测试如实标记。已同意同步修订 `CLAUDE.md`。
  3. **已决定：** README 中 V10.69 登录后身份选择说明由 V10.73.33 启动入口分流流程取代。
  4. **已决定并完成：** 若版本标识存在实际不一致，则统一升级到下一个版本；本次统一到 V10.73.34；随后应用版本正常演进至 V10.73.35。
  5. **已决定（2026-12-02）：** C5 与 B6/D4 暂时保留。C5 不立即创建新环境或验证；B6/D4 不部署 `/learning-meetings`，记录为当前前端未使用的历史接口差异。
- **下一步**：本轮 V10.73.35 静态复核已完成，逐项结果见专题文档 I 节；不再扩大静态整理范围。页面相关工作保持“稍后再做”，不自动启动测试。C5 只有在用户另行确认目标 Supabase 环境、费用和授权后才能进行；B6/D4 只有在未来决定恢复学习会议云端同步时才重新评估。
- **关联事项**：P-009（Migration 只读核查）；P-007（AI 工作管理数据策略，当前已裁定为仅 JSON，仍需完成本地 JSON 功能验收）。
- **专题文档**：[设计文档与代码差异清单](./doc-code-gap-list.md)
- **最后核对日期**：2026-12-05

### P-001：慢慢计划与共同规范库关联机制试点

- **状态**：已完成（最低限度映射已覆盖本索引全部未完成事项；后续按实际任务维护）
- **所属范围**：跨仓库（daily_weekly_planner + oooo_Dev_Standard）
- **共同规范关联**：[1650 跨仓库实践反馈试点](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1600-STANDARD-MAINTENANCE/1650-CROSS-REPOSITORY-PRACTICE-PILOT.md)、[0920 AI 编码行为](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)。
- **当前进度**：已建立统一的 `standards-governance.md`（包含规范映射与反馈机制）；已核对共同规范库 main 的 0920、0930、0940、1650，并为本索引全部未完成事项补充最低限度的规范关联或“不适用/恢复时核对”说明。
- **已完成内容**：映射入口、反馈分类/状态/模板及未核实领域标记已建立；本索引中 P-010、P-002、P-003、P-005、P-007、P-008、P-009 均已关联现有规范入口，P-006 标记为当前项目专属规划事项。
- **未完成内容**：暂无本项必须继续完成的工作。后续真实开发中如发现映射遗漏或规范缺口，按反馈记录流程增量维护；不要求为现有每项未完成任务开展深度审查。
- **下一步**：本项已完成；后续维护所有未完成事项时，按其“共同规范关联”字段查阅对应规范，未命中再定向核对。
- **专题文档**：
  - [慢慢计划：共同规范库关联试点](../engineering/standards-governance.md)
  - [规范映射表](../engineering/standards-governance.md)
  - [规范反馈记录](../engineering/standards-governance.md)
  - [共同规范库：跨仓库实践反馈试点](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1600-STANDARD-MAINTENANCE/1650-CROSS-REPOSITORY-PRACTICE-PILOT.md)
- **完成确认日期**：2026-12-05

### P-002：跨仓库未完成事项管理与 AI 任务快速恢复机制

- **状态**：已完成（最低限度任务记录与恢复流程已明确，并已在慢慢计划索引核对）
- **所属范围**：通用规范适用于所有仓库；首个试点为 daily_weekly_planner
- **共同规范关联**：[0940 跨仓库未完成事项管理与任务恢复](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0940-CROSS-REPOSITORY-PENDING-WORK-AND-RESUMPTION.md)。
- **当前进度**：已核对慢慢计划固定索引及全部登记事项；现有未完成事项均具备状态、范围、进度、剩余内容/暂停原因、下一步、专题文档入口及核对日期。公共规范 0940 已补充通用最低记录模板与暂停/恢复步骤。
- **已完成**：固定索引入口可用；专题文档路径可直接定位；按索引读取相关内容；明确最小任务记录字段；明确暂停/阶段结束时同步索引与专题文档、恢复时按索引定位并核实约束的流程；本次核对未进行全仓库搜索。
- **未完成内容**：暂无本项必须继续完成的工作。后续各仓库采用时按实际任务维护；若发现记录缺项或恢复信息不足，再按实际情况补充。
- **下一步**：后续每次未完成任务暂停、阶段结束或恢复时，按共同规范 0940 更新对应索引与专题文档；不要求额外安排专门测试任务。
- **专题文档**：[本仓库未完成事项总表](./pending-work.md)；[通用任务恢复规范 0940](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0940-CROSS-REPOSITORY-PENDING-WORK-AND-RESUMPTION.md)
- **共同规范**：[跨仓库未完成事项管理与 AI 任务恢复规范](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0940-CROSS-REPOSITORY-PENDING-WORK-AND-RESUMPTION.md)
- **完成确认日期**：2026-12-05

### P-003：旧代码 AI 编码规范基线审查

- **状态**：暂时暂停，待用户决定恢复
- **所属范围**：慢慢计划（固定历史 Commit 基线）
- **共同规范关联**：[0930 既有代码 AI 基线审查](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0930-LEGACY-CODE-BASELINE-AUDIT.md)、[0920 AI 编码行为](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)。
- **当前进度**：已完成全仓库结构盘点；第一批主应用/共享基础模块的两个关联单元已完成静态审查；公司业务模块前两个关联单元已完成静态审查。固定基准 Commit 为 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a`，基准版本 `10.73.9`。
- **本轮阶段性完成内容**：已将“先梳理依赖关系、按关联文件组联合审查”的方法补充到公共规范库 0930；完成 `company-task-date-filter.js`、`role-control.js` 单文件审查示例；未修改业务代码。详细过程见进度台账第 14 节及各关联单元记录。
- **未完成内容**：公司业务模块第三个关联单元（分析计算模块及输入数据完整性）及后续模块审查；既有潜在风险仍待决策/验证；E2E 与真实 Supabase 集成验证未完成。
- **下一步**：保持暂停。用户明确要求恢复时，先读取进度台账和审查报告，从公司业务模块第三个关联单元开始；继续使用上述固定 Commit，不得自行更新基准。
- **专题文档**：
  - [基线审查进度台账](../engineering/ai-coding-standard-audit.md)
  - [基线审查报告](../engineering/ai-coding-standard-audit.md)
- **最后核对日期**：2026-11-29

### P-004：AI 工作管理 Phase 1 浏览器验收

- **状态**：已完成
- **所属范围**：慢慢计划 AI 工作管理模块
- **共同规范关联**：[0370 数据可移植性与 JSON](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0300-ARCHITECTURE/0370-DATA-PORTABILITY-JSON-AND-CLOUD-STORAGE.md)、[0710 风险分级测试](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0710-RISK-BASED-TESTING.md)。
- **完成情况**：用户已确认真实浏览器验收结束且结果 OK；工具/账号管理、刷新持久化、官网跳转、限流提示、搜索筛选及桌面/移动端基本使用均已验收。
- **后续处理**：不再作为未完成事项；后续如发现具体问题，按普通缺陷单独处理。
- **专题文档**：[AI 工作管理模块设计](../ai-work-management.md)
- **完成确认日期**：2026-11-29

### P-005：Claude Code 云端定时任务与 GitHub 仓库访问试点

- **状态**：暂停，待重新决策
- **所属范围**：外部工具试点（Claude / GitHub）；试点仓库为 `ouyangxinwei/daily_weekly_planner`
- **共同规范关联**：[0910 AI Agent 协作](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0910-AGENT-COLLABORATION.md)、[0620 Git 工作流](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0600-DEVELOPMENT-PROCESS/0620-GIT-WORKFLOW.md)；账号授权问题按外部服务实际规则处理。
- **当前进度**：截至 2026-12-01，尚未实现可成功运行并推送代码的 Claude Code 云端 Scheduled Task。旧「修改注释」Routine 的授权仓库集合为空；一次运行虽 Clone、修改和生成 Commit `2a0512b` 成功，但 Git proxy 因仓库不在授权集合内拒绝 Push（403），Commit 未到达 GitHub。创建替代 Routine 时又因 `github_token_missing` 返回 401，任务未能保存。
- **已完成内容**：确认旧任务的直接 403 原因；确认创建替代任务时缺少 GitHub token；区分了 Routine 仓库授权、Git proxy 凭据与 GitHub MCP 插件三种不同机制；检查了 Claude Customize 与 Code 设置，尚未找到可确认的解决入口。
- **未完成内容**：查明 Claude Team 账号如何为 Scheduled Task 提供 GitHub token；确认账号/组织连接条件；创建替代 Routine 并验证目标仓库授权、单文件注释修改、Diff 检查和推送 main 的完整流程。
- **下一步**：保持暂停。用户明确要求恢复时，先通过 Anthropic 官方支持或可确认的账号连接界面查明 `github_token_missing` 的解决方法；确认后再创建新 Routine，并在创建时附加所有必需仓库。测试成功前，不宣称定时任务已实现，也不要删除旧 Routine。
- **专题文档**：[Claude Code 云端定时任务试点记录](../archive/paused-projects/claude-code-scheduled-task-trial.md)
- **最后核对日期**：2026-12-01


### P-006：家庭协作与 AI 实践计划

- **状态**：暂停，待用户明确恢复
- **优先级**：低；非当前开发重点
- **所属范围**：慢慢计划 / 家庭协作与 AI 学习
- **共同规范关联**：当前为家庭规划与项目专属事项，不要求提前套用编码规范；若恢复为应用开发，再按任务主题查阅 [工程规范治理文档](../engineering/standards-governance.md) 及适用的安全规范。
- **当前进度**：已确认四人家庭协作方向：项目定位为家庭管理与 AI 教育实践相结合；妻子兼顾家庭运营和 AI 应用；女儿（14岁）与儿子（11岁）按年龄和兴趣逐步参与创作、体验、测试及适龄编程学习。已整理家庭角色、业务领域、协作流程、AI 能力培养路线、未来 90 天试行构想、个人/家庭空间边界和安全原则。
- **未完成内容**：尚未启动家庭试行；家庭协作中心及相关应用功能均未开发。
- **下一步**：保持暂停；不主动启动开发、90 天试行或安排家庭成员任务。仅在用户明确要求恢复时，先重新确认家庭成员意愿、时间安排和现有功能适配情况，再确定最小实施范围。
- **专题文档**：[家庭协作与 AI 实践计划](../archive/paused-projects/family-collaboration-ai-plan.md)
- **最后核对日期**：2026-11-29

### P-007：AI 工作管理数据安全与 JSON 备份/恢复

- **状态**：实施中，未完成（JSON 功能及对应 Playwright 用例已存在；自动化用例尚未运行；真实浏览器验收待执行）
- **优先级**：高；当前仅剩自动化回归执行与真实浏览器 JSON 导入/导出、刷新持久化验收
- **所属范围**：慢慢计划 AI 工作管理模块
- **共同规范关联**：[0370 数据可移植性与 JSON](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0300-ARCHITECTURE/0370-DATA-PORTABILITY-JSON-AND-CLOUD-STORAGE.md)、[0710 风险分级测试](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0710-RISK-BASED-TESTING.md)。
- **当前进度**：V10.73.11 JSON 导入/导出已进入 main。用户于 2026-12-02 明确决定不实施 Supabase 云端同步，当前数据源为浏览器 LocalStorage，跨设备迁移通过 JSON 文件完成。2026-12-05 核对确认 main 已包含 `tests/e2e/ai-management-workspace.spec.js`，覆盖工具维护/评分、schema v1 迁移、JSON 导出、旧 JSON 导入、非法评分拒绝及导入失败时保持原 LocalStorage。本轮进一步补充“导入后刷新仍保留数据”的自动化断言，已提交至 main（`0bb4597`）；测试尚未运行。
- **已完成内容**：
  1. JSON 导出、按 ID 合并导入、格式校验与本地损坏恢复入口已实现。
  2. 当前前端不显示云端上传/下载入口，也不调用 `ai-work-management-api`。
  3. 历史 Supabase 表 `ai_work_management_data` 与 Edge Function `ai-work-management-api` 保留为历史资源；本次不删除、不修改、不部署。
  4. 对应 Playwright 回归用例已存在；本轮补充导入后刷新持久化断言。当前只完成源码检查与用例编写，尚未运行，不能视为测试已通过。
- **未完成内容**：运行 `tests/e2e/ai-management-workspace.spec.js`；真实浏览器验收 JSON 导出、导入、刷新后数据仍存在、异常 JSON 拒绝及本地数据保护。现有 E2E 用例尚不能替代用户实际浏览器验收。
- **明确不做**：Supabase 云端同步、自动实时同步、AI 工作任务/能力匹配、自动推荐、使用统计及 Work 模块深度整合。
- **下一步**：按用户 2026-12-05 的决定暂时跳过测试，保持待验收状态，不自动运行 `tests/e2e/ai-management-workspace.spec.js`，也不进行真实页面验收。用户另行安排时间后，再依次执行自动化回归与真实浏览器 JSON 导入/导出、刷新持久化和异常 JSON 验收；验证完成后才可标记 P-007 完成。不得为此恢复云端同步入口或执行后端变更。
- **专题文档**：[AI 工作管理模块设计](../ai-work-management.md)
- **最后核对日期**：2026-12-05

### P-008：Playwright 学习会议最小冒烟测试试点后续完善

- **状态**：暂停，待重新决策
- **所属范围**：慢慢计划（daily_weekly_planner）
- **共同规范关联**：[0710 风险分级测试](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0710-RISK-BASED-TESTING.md)、[0720 CI/CD 基线](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0720-CI-CD-BASELINE.md)。
- **当前进度**：已完成学习会议单场景 Playwright 冒烟测试试点；GitHub Actions 中真实运行 Chromium，1 passed / 0 failed / 0 skipped；生成 HTML 报告、JSON 结果和两张真实浏览器截图，并上传为 Actions Artifact。
- **已完成内容**：建立独立 smoke spec 和工作流；修正 Mock 登录辅助函数的同步配置；修正旧学习会议测试中的 Popup 选择器；README、当前交接及学习会议说明已记录执行命令、测试范围、报告获取方式和验证边界。
- **未完成内容**：尚未将快速测试模式推广到其他模块；尚未评估是否需要统一通用测试框架；尚未补充会议 CRUD、真实账号认证、云端同步及生产 Pages 验收。
- **下一步**：保持暂停。用户明确要求恢复时，先复核现有 smoke 测试和报告流程，再决定是否扩展场景或推广到其他模块；不要自动扩大测试范围。
- **专题文档**：
  - [旧交接快照（已归档）](../archive/old-handoffs/current-handoff.md)（顶部“Playwright 学习会议快速试点”）
  - [学习会议说明](../archive/feature-guides/learning-meetings.md)（“本次快速冒烟测试结果”）
  - [README 测试使用说明](../../README.md)（“Playwright 快速测试”）
- **最后核对日期**：2026-11-30


### P-009：版本管理、技术文档整理与跨项目核查

- **状态**：阶段性结束；历史决策与剩余边界继续保留（2026-12-10 项目管理文档整理后，本文仍作为 P-009 的历史决策/阶段记录，不作为当前状态总表）
- **所属范围**：慢慢计划 Web；部分事项涉及独立 iOS 仓库
- **共同规范关联**：[0810 版本与变更记录](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0800-RELEASE-AND-VERSION/0810-VERSIONING-AND-CHANGELOG.md)、[1010 文档治理](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1000-DOCUMENTATION/1010-DOCUMENTATION-GOVERNANCE.md)；如恢复 Migration 核查，再查 0360。
- **当前进度**：阶段 1 的 10.73.21 是 2026-12-01 历史快照；当前 main 为 10.73.35。已同意从下一次正式应用版本发布开始采用 SemVer。2026-12-05 已完成总导航与核心文档职责收敛，并修正运行时 `APP_VERSION`；第二批小范围核对修正了过时版本标题、AI 工作管理早期阶段计划及数据库认证历史文档的权威性表述。P-010 已完成生产 Supabase 只读核查，C5 干净环境重建验证仍保留；B6/D4 与 iOS 认证按用户决定暂缓。
- **已完成内容**：阶段 1 现状报告；版本/技术/数据边界及跨项目问题初步盘点；文档总导航和核心文档职责收敛；当前版本元数据与缓存标识静态核对；运行时 APP_VERSION 对齐修正；第二批核心文档过时描述修正。
- **未完成内容**：
  1. SemVer 已写入 Git 工作流规则，需从下一次正式应用版本发布开始按 MAJOR.MINOR.PATCH 执行。
  2. C5：干净 Supabase 环境的 planner RPC 初始化与迁移顺序验证仍未执行；不得擅自创建环境或执行 SQL/Migration。
  3. B6/D4：生产 company-api 路由差异已记录，当前学习会议不调用该接口，继续暂缓部署。
  4. iOS 与 Web 认证体系差异继续 defer，不修改认证体系。
  5. 后续如发现明确的文档重复或过时内容，再按需小批次处理；当前没有必要开展大规模搬迁、合并或删除。
- **下一步**：P-009 原阶段工作不自动恢复。SemVer 按既定规则从下一次正式应用版本发布开始执行；iOS 与 Web 认证差异继续 defer。C5、B6/D4 的当前状态与恢复条件以 P-010 及其专题差异清单为准；页面验收分别保留在 P-007/P-010，不因本次文档整理而启动。若出现新的明确重复/过时内容，再按需小批次处理。
- **专题文档**：[版本管理与技术文档整理记录](./version-and-technical-docs-review.md)
- **最后核对日期**：2026-12-05


### P-011：慢慢计划代码体检与重构候选清单

- **状态**：暂停，待用户明确恢复（2026-12-07 已完成第一轮只读静态体检并记录分析结果；用户决定先暂停）
- **所属范围**：慢慢计划 Web（daily_weekly_planner）
- **共同规范关联**：[0920 AI 编码行为](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)、[0710 风险分级测试](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0710-RISK-BASED-TESTING.md)、[1010 文档治理](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1000-DOCUMENTATION/1010-DOCUMENTATION-GOVERNANCE.md)；未来涉及数据结构或云端边界时再按主题核对 0360/0370。
- **当前进度**：已检查当前 main 的目录结构、Planner 核心、Company 业务、多语言、页面入口、公共基础设施、部分测试/工作流及 PWA 相关代码，形成第一轮静态体检和 R-001～R-008 候选任务。检查不是全仓库逐函数审计，也未形成完整依赖图。
- **已完成内容**：记录主要模块的规模与职责集中问题；列出 Planner 核心依赖分析、核心重构设计、Company 整理、入口与样式、多语言、公共基础设施、测试质量体系、文档同步等候选任务；记录重构保护条件和未检查边界。未修改业务代码、未运行测试、未执行构建、未操作 Supabase 或部署。
- **与 P-013 的边界（2026-12-10 补充）**：P-013 Planner Domain 专项重构已实施 R-002 中"业务规则抽取为 Domain 纯函数"的部分，并部分推进 R-007（新增规划器测试、修复旧静态校验）；R-001 依赖分析未正式产出，R-003～R-006 未开始，存储/云端/备份/渲染层未拆分。恢复 P-011 时先核对 P-013 的完成范围，避免重复。
- **未完成内容**：除上述 P-013 已实施部分外，R-001～R-008 均未实施；完整函数调用关系、共享状态、DOM 依赖和初始化时序尚未分析；未形成最终目标架构或迁移设计。
- **下一步**：保持暂停。用户明确要求恢复后，先重新核对当前 main 与专题文档，再从 R-001“核心代码依赖关系分析”开始；未经分析和确认不得直接拆分 Planner 核心文件。
- **专题文档**：[慢慢计划代码体检与重构候选清单（2026-12-07）](../archive/historical-design/code-health-check-and-refactoring-plan-2026-12-07.md)
- **最后核对日期**：2026-12-10（补充与 P-013 的边界；其余内容为 2026-12-07 记录）



### P-012：仓库文档瘦身、历史归档与测试流程盘点

- **状态**：已完成（2026-12-10）。第一轮至第五批、后续 A-1/A-2/C-1/B-1 及最终验收 C-2 均已完成，见[最终验收报告](../document-cleanup-followup-inventory-2026-12-10.md)第 10 节；B-2 按用户决定跳过。
- **优先级**：中；以小批次、低风险推进，不影响业务开发。
- **所属范围**：慢慢计划 Web（`ouyangxinwei/daily_weekly_planner`）。
- **共同规范关联**：[1010 文档治理](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1000-DOCUMENTATION/1010-DOCUMENTATION-GOVERNANCE.md)、[0920 AI 编码行为](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)、[0710 风险分级测试](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0710-RISK-BASED-TESTING.md)。
- **当前进度**：
  1. 已完成文档总盘点和第一轮历史归档/入口整理。
  2. 第二批 Company Website 31 份资料收敛为 5 份日常文档，原始资料完整归档。
  3. 第三批 Engineering 6 份资料收敛为 2 份主文档，原始资料完整归档。
  4. 第四批功能与协作说明收敛到功能说明及 AI 编码行为规范，原始文件完整归档。
  5. 第五批第一步完成项目管理文档职责与导航整理。
  6. 第五批第二步完成历史评估标注、Supabase 快照分类调整、归档链接勘误和导航核对。
  7. 已新增[后续工作交接文档](../document-cleanup-handoff-2026-12-10.md)，供其他接手人继续工作。
  8. 2026-12-10 完成第五批收尾、第六批测试与流程、第七批验收基线的只读盘点，见[后续只读盘点](../document-cleanup-followup-inventory-2026-12-10.md)。未修改任何被盘点文件，未运行测试。
- **后续批次结果**（原"未完成内容"，2026-12-10 全部关闭）：
  1. 第五批收尾：A-1（事实/规则错误修正、P-011 归档说明、归档链接勘误）已于 2026-12-10 完成；A-2（精简、pending-work 结构调整、Planner Domain 登记为 P-013）也已于 2026-12-10 完成。
  2. 三语 CHANGELOG（C-1）：已于 2026-12-10 完成，补齐 V10.73.19 英日文，补全 V10.73.35 英日文。
  3. 第六批：B-1（workflow 路径、3 个 spec 旧选择器、v10.67、memo 迁移测试）已于 2026-12-10 完成，node 校验 84/84 通过，浏览器 E2E 未执行；B-2（测试合并和退役候选）按用户决定跳过，候选清单保留在后续盘点 §3.4。
  4. 第七批：最终验收报告（C-2）已于 2026-12-10 完成，见后续盘点第 10 节。
- **明确保护条件**：不删除有价值历史资料、Git 历史、Tag 或 Release；归档优先于删除；外语学习三语文档因固定路径校验脚本不得未经评估移动；Planner Domain 当前交接、过程记录和完整 development-history 保持原位；不擅自修改业务代码、数据库、Supabase 或部署配置。
- **分支约束**：日常工作按既定规则在 `main`；永久备份分支 `Code_Refactoring_BK261209` 必须保持不动。
- **下一步**：无。如以后需要合并或退役测试，参考后续盘点 §3.4，作为新事项登记；本地不运行浏览器 E2E（见 git-branching-workflow 第 3 节）。
- **专题文档**：[仓库文档瘦身与整理后续工作交接](../document-cleanup-handoff-2026-12-10.md)；[完整文档盘点与整理记录](../document-cleanup-inventory-2026-12-10.md)；[后续只读盘点（第五批收尾、第六批、第七批基线）](../document-cleanup-followup-inventory-2026-12-10.md)。
- **最后核对日期**：2026-12-10

### P-013：Planner Domain 专项重构

- **状态**：本阶段完成（第 1～10 批已提交 `main`；第 6～10 批页面验收：用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果））。
- **优先级**：中；不影响其他事项，按小批次推进。
- **所属范围**：慢慢计划 Web（`src/planner/planner-domain.js`、`src/planner/planner-core.js` 及规划器测试）。
- **共同规范关联**：[0920 AI 编码行为](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)、[0710 风险分级测试](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0700-TESTING-AND-CI/0710-RISK-BASED-TESTING.md)。
- **当前进度**：业务规则已分 10 批抽取为 Domain 纯函数；前五批已由用户确认测试 OK。规划器 Playwright 测试文件 34 项通过（只针对 `planner-category-normalization.spec.js`）；静态校验按过程记录与重构前基线一致。
- **未完成内容**：第 6～10 批真实页面验收；存储、云端、备份、渲染和事件层尚未拆分。另据[文档瘦身后续盘点](../document-cleanup-followup-inventory-2026-12-10.md)第 3.2 节，`validate-v10.13.yml` 中两处路径有误；已在 B-1（第 9 节）中修复，修复后 validate job 的 84 条命令在本地全部通过。
- **与 P-011 的边界**：本事项实施了 P-011 中 R-002 的业务规则抽取部分；P-011 其余候选仍处于暂停状态。
- **下一步**：页面验收已由用户确认（2026-12-10）。是否继续拆分存储、云端、备份、渲染和事件层，由用户另行决定。
- **专题文档**：[Planner Domain 重构专项交接](../planner-domain-refactoring-handoff-2026-12-10.md)；[Planner Domain 重构过程记录：第 7～10 批](../planner-domain-refactoring-log-2026-12-10.md)。
- **最后核对日期**：2026-12-10

### P-014：完整 E2E 回归失败分析与定向修复

- **状态**：已完成（Run #219 的 browser regression 与 stability 两个独立 Job 均成功）。
- **优先级**：高；本轮修复和自动化验收已结束，后续如出现新失败应另建事项或重新打开。
- **所属范围**：慢慢计划 Web（GitHub Actions、`tests/e2e/`、Agent 工作区页面）。
- **完成情况**：
  1. 测试代码修正提交 `657afc5`；Agent HTML 补齐提交 `015b246`；E2E/稳定性工作流拆分提交 `be76d94`。
  2. Run #219：[GitHub Actions](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/48511276768)，Commit `210dd66f91f7094f23ff2755ec8fafd446b2b726`。
  3. `browser-regression`：Company Navigation 2 passed；完整 smoke 回归 105 passed。
  4. `stability`：10 分钟配置，1 passed，实际约 10.1 分钟。
  5. 两个 Job 均成功，分别上传报告和诊断制品。
- **验收边界**：通过的是本次 GitHub Actions 环境下配置的浏览器自动化场景；不代表生产 Supabase/RLS、真实云端账号/数据或所有系统集成场景均已验收。
- **后续**：P-014 关闭。其他模块化重构、系统集成、安全技术债及文档治理工作由用户另行安排维护者接手，不由本事项自动启动。
- **专题文档**：[E2E Run #217～#219 分析与验收记录](../e2e-run-217-analysis-and-followup-2026-12-10.md)；[夜间 E2E 测试说明](../nightly-e2e-testing.md)。
- **最后核对日期**：2026-12-10

### P-015：Planner 认证上下文密码暴露面评估

- **状态**：暂缓（2026-12-10 用户决定保持现状，以后优化）；静态问题定位和调用点盘点已完成，未实施修复。
- **优先级**：中高；独立安全技术债，不阻塞当前测试脚本修复。
- **所属范围**：慢慢计划 Web（`auth-context.js`、`module-registry.js`、`src/planner/planner-core.js` 及服务端 RPC 契约）。
- **共同规范关联**：[0920 AI 编码行为](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)；恢复时按主题核对身份认证、凭据管理和服务端权限规范。
- **当前进度**：已确认 `PlannerAuth.getAuth()` 返回保存在浏览器 JavaScript 运行时中的普通字符串用户名/密码，模块注册上下文通过 `ctx.auth` 暴露此方法；部分 RPC 仍使用 `p_username` / `p_password`。
- **风险边界**：确认的是前端运行时凭据暴露面；尚未证明密码在 UI 明文展示、写入持久化存储、传给第三方或发生实际泄露。
- **未完成内容**：完整调用点盘点、服务端认证/RPC 契约评估、短期 Token/会话方案、迁移兼容和专门安全验证。
- **下一步**：用户明确恢复后，先只读盘点所有调用点及相关服务端函数/RLS，再提出前后端协调方案；未经批准不修改认证代码或数据库。
- **用户决定（2026-12-10）**：现有认证方式能正常使用，也不影响其他功能，**暂时保持现状**，不实施限流、令牌和收窄 `getAuth()`；盘点结论留在专题文档，以后优化时从专题文档 §7.4 的顺序开始。
- **盘点进展（2026-12-10，用户要求恢复）**：调用点和服务端认证的只读盘点已完成，见专题文档 §7。结论：密码没有持久化、没有写日志；只有 Diary、Company、Repository Management、Learning Meetings 读取 `getAuth()` 的密码；Planner / Diary RPC 没有限流（Edge Function 有）。建议顺序：RPC 限流 → 服务端短期令牌 → 模块改用令牌 → 收窄 `getAuth()`，每一步都涉及数据库或 Edge Function，需用户批准。
- **专题文档**：[认证上下文密码暴露面分析](../auth-context-credential-exposure-2026-12-10.md)。
- **最后核对日期**：2026-12-10

### P-016：模块化框架待手动验收清单

- **状态**：已完成。用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果）。
- **记录**：用户于 2026-12-10 先决定暂缓手动测试、继续开发；随后决定把下列各项全部标记为已完成，E2E 也视为没有问题。文档中各批次实施记录里的“E2E 未执行”是当时的事实，保留不改。
- **优先级**：中；不阻塞后续开发，但在宣布模块化框架整体完成前必须完成。
- **所属范围**：慢慢计划 Web（模块注册表、各业务模块、Planner）。
- **待手动验收项**：
  1. **Planner 11b 页面验收**：见 [Planner 模块接入设计](../modular-framework-planner-design-2026-12-10.md) §6 及 §10（8 项）。
  2. **Planner Domain 第 6～10 批页面验收**：见 P-013。
  3. **Weather 多语言（D5）和外语学习样式静态引入（D4）页面验收**：见[契约差异表与试点方案](../modular-framework-contract-gap-and-pilot-2026-12-10.md) §16、§17。
  3a. **生命周期 L1 + L2（注册表钩子、AI 工作管理试点）、L3（外语学习、公司）和 L4（Weather / Stock 切回计划时自动刷新）页面验收**：见[模块生命周期设计](../modular-framework-lifecycle-design-2026-12-10.md) §9。
  4. **阶段 5 系统集成验收**：35 个场景，见[阶段 5 验收场景](../modular-framework-stage5-integration-acceptance-2026-12-10.md)；执行前必须先确定专门的测试账号（该文 §6 第 1 项），其余问题可按默认处理。
  5. **手动 E2E 运行**：Stock 试点、Weather、迁移 R1～R4、D5 提交后尚未在 GitHub Actions 手动工作流（Manual Playwright regression and stability）上运行；其中 R4（公司）没有假 DOM 行为测试，最依赖 5 个 Company E2E spec。新增的 `agent-workspace.spec.js`（2026-12-10）也随这次运行第一次执行。
- **已完成（供对照）**：Stock 方案 A、B，Weather ctx 推广，迁移 R1～R4 均已通过用户页面验收（2026-12-10）。
- **下一步**：关闭。以后实际运行 E2E 或页面使用中发现问题，另建事项处理。
- **最后核对日期**：2026-12-10

## 7. 盘点输出建议

用户要求盘点时，优先按状态分组，并对每项简要展示：

1. 编号和事项名称。
2. 当前状态。
3. 已完成到哪里。
4. 还差什么。
5. 恢复后下一步。
6. 专题文档入口。
7. 共同规范关联（有链接、待恢复时核对或明确不适用）。

如果事项较多，先给出各状态数量，再列出全部事项；不要只展示部分事项而称为完整盘点。

## 8. 本机制当前边界

- 本文件先服务于慢慢计划及明确关联到慢慢计划的跨仓库事项。
- 暂不建设独立数据库、任务管理 API 或自动化调度系统。
- 先以 Markdown 作为可读、可维护的记录方式。
- 未来若确有需要，再单独评估是否与应用内任务管理功能整合。
