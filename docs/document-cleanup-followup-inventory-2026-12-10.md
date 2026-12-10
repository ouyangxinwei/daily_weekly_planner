# 文档瘦身后续只读盘点：第五批收尾、第六批测试与第七批验收基线（2026-12-10）

- 仓库：`ouyangxinwei/daily_weekly_planner`，分支 `main`
- 盘点基准提交：`c8eb597`
- 依据：[后续工作交接](document-cleanup-handoff-2026-12-10.md) 第 4 节 A/B/C；[完整盘点](document-cleanup-inventory-2026-12-10.md)
- 性质：§1～§5 为只读盘点（盘点时未修改任何文件、未运行测试）；§6～§9 是用户逐批批准后的执行记录；**§10 为 P-012 最终验收报告**。
- 备份分支：`Code_Refactoring_BK261209` 仍指向 `15db8568865113c6a4d1167640c058dd8c578992`，与基线一致，未改动。

## 1. 结论摘要

1. **A 第五批收尾**：4 个未决条目已逐项给出单一建议，3 个保留、1 个已定无需动作。8 个"精简"条目已列出具体重复段落，可删行数合计约 90～120 行。另外发现 5 处事实错误或规则冲突，建议优先修正（见 2.3）。
2. **B 第六批测试**：63 个测试/校验文件、4 个 workflow 已逐个盘点。发现 2 处 workflow 路径错误、3 个 spec 使用已不存在的选择器、1 个校验缺少数据文件。**以上都需要修改代码或 workflow，必须另行授权。**
3. **C 第七批基线**：Markdown 共 99 份，相对链接 389 个，其中 6 个断链，全部在归档原文中。三语 CHANGELOG 的日期一致，但有 2 处事实不一致。仓库没有 Git Tag，也没有 GitHub Release。
4. **一次能否做完**：盘点已经一次完成；实施不能一次完成。A 的文档修改可以作为 1～2 个小批次；B 必须单独授权，改完还要运行测试；C 的最终验收要放在 A、B 之后。

## 2. A：第五批收尾

### 2.1 尚未定论的条目

| 文件 | 建议（单一决定） | 依据 |
|---|---|---|
| `docs/ai-agent-system.md`（459 行） | **原位保留**，不归档、不并入 `agent-workflow.md`。只把 `docs/README.md` 和 `README.md` 里的导航描述改为"暂停（2026-11-28），含已部署的 agent-api 和 3 张表" | §9.1–9.4 记录的生产资源仍然存在：`supabase/functions/agent-api`、`agent_core_tables` 迁移、`scripts/agent-api-smoke-test.ps1`。§10 是恢复入口。它和 `agent-workflow.md`（本地 `run-plan.ps1`）是两套机制。目前 pending-work 里没有 P 编号覆盖这个暂停事项，建议补登记 |
| `docs/development-diary.md`（30 行） | **保留** | 它有独立的数据模型（`diary_entries`）、`planner_diary_*` RPC、RLS，以及"已在生产执行，禁止重复执行"的迁移记录。功能说明里只有摘要，并链回本文件 |
| `testnisa-lab/wiki/WIKI-002-NOTES.md` | **保留，不动** | 它是 testNisa 迁入副本中的一个文件（提交 `6a05332`）。`testnisa-lab-preview.md` 要求保持源目录结构 |
| P-009 `version-and-technical-docs-review.md`、P-010 `doc-code-gap-list.md` | **已定，无需动作** | 第五批第一步已经写明两者职责。可选小修：`doc-code-gap-list.md` 开头仍写"V10.73.27～35 尚未完成全量复核"，与同文件 §I（2026-12-05 已复核）矛盾 |

### 2.2 "精简"条目的具体差异

没有脚本或 workflow 按固定路径读取这些文件。

| 文件（行数） | 可删或可压缩的重复（保留副本的位置） | 约可删行数 | 必须保留 |
|---|---|---:|---|
| `README.md`（91） | 编码规范入口重复；"当前开发状态"行重复；各模块长段落（→ `feature_and_system_guide.md`）；"数据与安全边界"（→ `project-overview.md`）；分支说明（→ `git-branching-workflow.md`）；仓库管理说明（→ `repository-management.md`） | 20–25 | "Playwright 快速测试"（P-008 入口）；`feat/agent-plan-steps` 保护警告 |
| `REVIEW.md`（406） | 跨仓库审查基线，基本不精简 | 0–5 | 报告模板。**需修正**：L240 仍写"日常在 `development` 开发"，L209 写"日常提交应触发 Actions"，两处都与 main-only 规则冲突 |
| `docs/project-overview.md`（83） | 文档职责列表（→ `docs/README.md`）；仓库管理段（→ `repository-management.md`）；L77–78 重复 L54–58 | 12–15 | — |
| `docs/technical_manual.md`（131） | 按版本罗列的历史长段和迁移逐条说明（→ `company-website/phase-*-history.md`）；AI 工作管理段、仓库管理段（→ 各自专题文档） | 12–15 | §3（C5 证据）和安全规则 |
| `docs/nightly-e2e-testing.md`（106） | 启用状态和调度说明重复 | 6–8 | 测试原则。**需更新**：文档说每天定时运行、覆盖 7 个模块；实际 YAML 只能手动触发，覆盖 9 个模块 |
| `docs/repository-management.md`（96） | 这是该模块的主文档，应删除的是其他文件里的重复 | 0–2 | 全文 |
| `scripts/README.md`（112） | 与 E2E 文档基本不重叠 | 0（建议不动） | 已知失败记录、lib 说明（Planner 过程记录引用的验收证据） |
| `docs/project-management/pending-work.md`（316） | 出现两个"## 6."（L76、L241）；P-009/P-011/P-012 放在 §7 之后；P-010 进度段与 `doc-code-gap-list.md` 重复；已完成事项可压成一张表 | 35–45 | 唯一的当前状态总表，只能移动或压缩，不能删除决策 |

### 2.3 建议优先修正的事实错误和规则冲突（纯文档，需批准）

1. `REVIEW.md:240` 写"日常在 `development` 开发……获得许可后合并 main"，与 `git-branching-workflow.md` 的 main-only 规则冲突。
2. `docs/technical_manual.md:126` 的缓存名写的是 `v10-73-35-credential-fields-2`，而 `sw.js` 当前是 `daily-weekly-planner-v10-73-43-planner-domain-batches-7-10`。
3. `docs/project-overview.md:60` 写"开发日记使用独立 company diary 数据表/API"，与 `development-diary.md` 的 `diary_entries` 和 `planner_diary_*` 不符。
4. `docs/nightly-e2e-testing.md` 的调度和覆盖范围与 `nightly-e2e.yml` 不一致（见 2.2）。
5. `docs/README.md` 第 2 节重复列出了 AI 编码规范。

### 2.4 归档分类核对

除下面一项外，`docs/archive/` 下各类目的分类都与文件状态一致；暂停项目没有被标成已完成。

- **状态不符**：`archive/historical-design/code-health-check-and-refactoring-plan-2026-12-07.md` 是**暂停中**的 P-011 唯一的专题文档，但归档说明写"只作历史参考"。建议在归档说明和 `docs/README.md` 中注明"P-011 暂停事项的恢复入口"。也可以移到 `archive/paused-projects/`，同时同步修改链接。

### 2.5 P-011 与 Planner Domain 重构的边界

| P-011 候选 | Planner Domain 第 1–10 批 | 结论 |
|---|---|---|
| R-001 核心依赖分析 | 没有正式产出调用图、状态归属或初始化时序 | 未完成 |
| R-002 Planner 核心重构设计 | 已抽取业务规则（Domain 纯函数）；存储、云端、备份、渲染、事件未拆 | 部分完成 |
| R-003～R-006 | 未涉及 | 未开始 |
| R-007 测试与质量体系 | 新增 34 项 Planner 测试；旧 validate 脚本已修复；新增 `scripts/lib/*` | 部分完成 |
| R-008 文档同步 | 只有 Planner 交接文档和过程记录 | 部分完成 |

问题：`pending-work.md` 中 P-011 仍写"R-001～R-008 均未实施"（最后核对日期 2026-12-07），而 Planner Domain 重构**没有 P 编号**，也不在总览表中。建议（需批准）：Planner Domain 重构单独登记一个 P 编号，同时给 P-011 补一句边界说明。

## 3. B：第六批测试文件与流程盘点

所有条目的"能否运行"均为**「未执行」**，判断只依据静态阅读、`git grep` 和 git log。

### 3.1 分类计数（63 个文件）

| 类别 | 数量 | 文件 |
|---|---:|---|
| 关键回归 | 25 | 20 个 e2e spec/helper、`test-run-plan.ps1`、2 个迁移测试、`scripts/lib/*` |
| 历史版本校验 | 28 | `validate-v10.14`～`v10.70`（不含 13、25、67） |
| 疑似重复 | 2 | `learning-meetings-smoke.spec.js`（对 `learning-meetings.spec.js`）、`validate-v10.25.mjs`（对 v10.26） |
| 疑似临时或一次性 | 2 | `entry-flow-diagnostics.spec.js`（来自 "temporary login entry diagnostics" 提交）、`agent-api-smoke-test.ps1`（会写入远程 Supabase，只能手动运行） |
| 疑似失效 | 4 | `entry-flow.spec.js`、`planner.spec.js`、`admin-workspace-navigation.spec.js`、`validate-v10.67.mjs` |
| 未被任何入口引用 | 1 | `validate-v10.13.mjs`（不在 CI 中，也没有 npm 命令） |
| 文档 | 1 | `scripts/README.md` |

### 3.2 已核实的问题（均需授权修改代码或 workflow）

1. `.github/workflows/validate-v10.13.yml:108` 调用 `node tests/test-one-star-memo-migration.mjs`，但该文件实际在 `scripts/` 下。
2. 同一 workflow 的 L74 执行 `node --check /tmp/planner-inline.js`，但没有任何步骤生成这个文件。按现状，这两步在 CI 上应会失败，与过程记录中"83 条命令全部通过"（本机运行）不一致，需要核实。
3. 3 个 spec 仍使用源码中已不存在的选择器：
   - `entry-flow.spec.js`：`#admin-dashboard`、`#admin-back-to-entry`
   - `planner.spec.js`：`#admin-dashboard`、`#admin-open-tests`
   - `admin-workspace-navigation.spec.js`：`#choose-test-screens`（已在 V10.73.35 改为 `.test-screen-shortcut`）
4. `validate-v10.67.mjs` 依赖 `data/repositories.seed.json`，该文件不存在（`scripts/README.md` 已列为已知失败）。
5. 合并候选：
   - v10.25 并入 v10.26
   - v10.34～38 合并为一个 language 校验。注意 v10.34 按路径读取三语文档。
   - `planner.spec.js` 用例 1～3 并入 `module-workspaces-smoke.spec.js`
   - v10.39（天气）移出 `test:validate:language`
6. `playwright.config.js` 的 webServer 使用 `python3`，Windows 本机上可能不存在。

### 3.3 Workflow 现状

| Workflow | 触发方式 | 说明 |
|---|---|---|
| `nightly-e2e.yml` | 只能手动（schedule 已停用） | 运行 `npm run test:e2e`（含 stability），产物保留 30 天 |
| `learning-meetings-smoke.yml` | push 到 main（命中 paths）或手动 | 唯一一条 push 触发的 workflow |
| `validate-v10.13.yml` | 只能手动（push/PR 已停用） | validate job 共 83 条 node 命令，另有一个 Playwright job |
| `open-code-review-pilot.yml` | 手动，需要输入 PR 编号 | 第三方 action 试点 |

逐文件明细见附录。实施第六批前，需按文件逐项再复核一次。

### 附录 3.4：逐文件建议（所有条目「可运行」均为「未执行」）

| 文件 | 覆盖 | 类别 | 建议 |
|---|---|---|---|
| `tests/e2e/helpers.js`、`fixtures.js` | 模拟登录、云端隔离、统一 fixture | 关键回归 | 保留 |
| `planner-category-normalization.spec.js` | Planner Domain 34 项（2026-12-10 记录 34 passed，只针对此文件） | 关键回归 | 保留 |
| `local-storage-fail-closed`、`plan-user-journey`、`module-workspaces-smoke`、`learning-meetings`、`repository-management-navigation`、`repository-management-bulk-clear` | 数据安全、主流程、模块入口、仓库管理 | 关键回归，在 `validate-v10.13.yml` 的 e2e job 中 | 保留 |
| `language-workspace`、`toeic-workspace`、`ai-management-workspace`、`development-diary`、`weather-dashboard` | 各模块功能 | 关键回归，只通过 glob 运行 | 保留 |
| `company-navigation`、`company-business`、`company-records`、`company-task-due-date`、`company-website` | 公司模块（客户、项目、记录、截止日） | 关键回归，互不重复；与对应的 validate 互补 | 保留 |
| `stability.spec.js` | @stability，生成 nightly summary | 关键回归 | 保留 |
| `learning-meetings-smoke.spec.js` | 学习会议页面打开并截图 | 疑似重复 | 保留为 push 触发的轻量证据，或并入 `learning-meetings.spec.js`（需授权） |
| `entry-flow-diagnostics.spec.js` | 登录诊断日志 | 疑似临时 | 先确认诊断代码是否保留，再决定是否退役（需授权） |
| `entry-flow.spec.js`、`admin-workspace-navigation.spec.js` | 入口、管理员导航 | 部分用例失效 | 保留，修复旧选择器（需授权） |
| `planner.spec.js` | 7 个模块导航、自动化面板 | 失效且重复 | 用例 1～3 并入 module-workspaces-smoke，用例 4 修复或退役（需授权） |
| `tests/agent-workflow/test-run-plan.ps1` | `run-plan.ps1` 离线测试 | 关键回归 | 保留 |
| `scripts/lib/release-contract.mjs`、`planner-domain.mjs` | 版本号"不低于"断言；在 VM 中加载 Domain | 基础设施 | 保留 |
| `scripts/test-plan-migration.mjs`、`test-one-star-memo-migration.mjs` | 迁移逻辑 | 关键回归 | 保留；修正 workflow 中第二个文件的路径（需授权） |
| `scripts/agent-api-smoke-test.ps1` | 远程 Agent API 实际调用 | 只能手动运行 | 作为手动工具保留 |
| `validate-v10.13.mjs` | 整理模块隔离 | 未被引用 | 加入 workflow，或并入 v10.14（需授权） |
| `validate-v10.14`、`26`、`27`、`29`、`33` | Planner 同步、移动、Memo 边界 | 历史版本校验 | 保留；可考虑把 25～33 合并为一个 planner-sync 校验 |
| `validate-v10.25` | 同步覆盖保护（输出写 V10.26） | 疑似重复 | 并入 v10.26（需授权） |
| `validate-v10.34`～`38` | 外语工作区 | 历史版本校验 | 合并为一个 language 校验（v10.34 按路径读取三语文档，需注意） |
| `validate-v10.39` | 天气看板 | 历史版本校验 | 保留，移出 `test:validate:language` |
| `validate-v10.50`～`54`、`56`、`58`～`66` | 公司模块各功能 | 历史版本校验，一个脚本对应一个功能 | 保留 |
| `validate-v10.68`、`70` | 仓库云端 API、批量清除 | 历史版本校验 | 保留 |
| `validate-v10.67` | 仓库初始数据 | 失效（缺 `data/repositories.seed.json`） | 修复或退役（需授权） |

## 4. C：第七批验收基线

### 4.1 Markdown 链接

检查方法：用 Python 脚本扫描全部被 Git 跟踪的 Markdown（排除代码块），解析 `[]()` 和引用式链接中的相对路径，检查目标是否存在。正文里用代码格式写的路径文字另行统计，只作参考，不算链接。

- 99 份 Markdown，389 个相对链接，**6 个断链，全部在按原文保存的归档文件中**：
  - `archive/company-website/README.md:3` → `../product-specification.md`
  - `archive/engineering/standards-map.md:36` → `../project-management/pending-work.md`
  - `archive/feature-guides/ai_collaboration_guide.md:7` → `ai-coding-behavior-standard.md`
  - `archive/feature-guides/ai_collaboration_guide.md:111` → `agent-workflow.md`
  - `archive/feature-guides/ai_collaboration_guide.md:115` → `archive/completed-projects/claude-code-scheduled-task-trial.md`
  - `archive/feature-guides/learning-meetings.md:3` → `archive/old-handoffs/current-handoff.md`（`feature-guides/ARCHIVE-INDEX.md` 已有勘误）
- 建议：沿用第五批第二步的做法，不改写归档原文，在对应的 `ARCHIVE-INDEX.md` 中为其余 5 处补充勘误。
- 正文中用代码格式写的旧路径共 117 处，分布在 12 个文件。它们都是历史记录（CHANGELOG、development-history、审计清单、归档原文）中的当时路径，按"历史记录不回写"保留。

### 4.2 入口一致性

- `docs/` 下所有非归档文档都能从 `docs/README.md` 或子目录 README（`company-website/README.md`）找到入口。`github-repository-export-prompt.md` 的入口在 `repository-management.md` 和应用内链接。
- `docs/README.md` 只直接列出 feature-guides 的归档索引；company-website 和 engineering 的归档索引由各自的主文档链接。可以考虑在 `docs/README.md` 第 4 节补齐这两处（可选）。
- 代码中按固定路径引用的文档：`validate-v10.34.mjs` 读取三语外语学习文档；`validate-v10.70.mjs`、`index.html`、`sw.js` 读取 `github-repository-export-prompt.md`；`run-plan.ps1` 引用 `agent-workflow.md`。这些文件都存在。

### 4.3 三语 CHANGELOG

- 三份文件都有 108 个版本号，所有共有版本的日期一致；V10.71 在三份里都有"修订"和"正文"两个区块，属于正常情况。
- **不一致 1**：V10.73.19（开发日记导航滚动修正，2026-11-30）只在中文版中有，英文版和日文版缺少。
- **不一致 2**：V10.73.35 的中文版标题和前 5 条写的是"测试画面入口降级为辅助链接"，最后一条是退出/返回修复；英文版和日文版只写了退出/返回修复，缺少入口改为链接的内容。
- 以上属于版本事实修正，按规则需要用户批准后三语同步修改。

### 4.4 Tag 与 Release

- `git ls-remote --tags origin`：0 个 Tag。`gh api .../releases`：0 个 Release。
- 因此没有 Tag/Release 可与 CHANGELOG 对应，也不存在需要保护的既有 Tag/Release。`git-branching-workflow.md` 规定从下一次正式发布开始使用 SemVer。是否为历史版本补打 Tag，由用户另行决定。

## 5. 建议的后续批次（每批都需用户批准）

| 批次 | 内容 | 涉及范围 | 验证 |
|---|---|---|---|
| A-1 | 修正 2.3 的 5 处事实/规则错误；修正 2.4 的 P-011 归档说明；补 5 处归档链接勘误（4.1） | 纯文档 | 链接检查 |
| A-2 | 按 2.2 精简 README、project-overview、technical_manual、nightly-e2e-testing，调整 pending-work 结构；登记 Planner Domain 的 P 编号，补 P-011 边界说明 | 纯文档 | 链接检查和内容迁移核对 |
| C-1 | 三语 CHANGELOG 补齐 V10.73.19，修正 V10.73.35 | 版本记录 | 三语逐条对照 |
| B-1 | 修正 workflow 的两处路径错误；修复 3 个 spec 的旧选择器；处理 v10.67 的数据文件 | 代码和 workflow，**需另行授权** | 运行受影响的 validate 和 e2e，结果如实记录 |
| B-2 | 测试合并和退役候选（3.2 第 5 项、疑似临时文件） | 代码，**需另行授权** | 同上 |
| C-2 | 最终验收报告 | 文档 | 全量链接扫描和入口核对 |

## 6. 执行记录：A-1（2026-12-10，经用户批准）

只改文档，没有修改代码、测试、workflow 或配置；归档原文正文不改写。

| 项目 | 修改 |
|---|---|
| 2.3-1 `REVIEW.md` | 本仓库分支说明改为 main-only：不要求功能分支和 PR，`development` 暂停维护，Actions 不是日常提交的前置条件。§3.5.2 是跨仓库通用审查基线，未改 |
| 2.3-2 `docs/technical_manual.md` | 缓存名改为"以 `sw.js` 的 `CACHE_NAME` 为准"，并注明 2026-12-10 核对值 |
| 2.3-3 `docs/project-overview.md` | 开发日记改为 `diary_entries` 和 `planner_diary_*` RPC，并链接到 `development-diary.md` |
| 2.3-4 `docs/nightly-e2e-testing.md` | 改为"只能手动触发，YAML 中已无 schedule"；覆盖说明改为 9 个导航按钮、7 个数据分区，以及其他工作区的 spec |
| 2.3-5 `docs/README.md` | 删除重复的 AI 编码规范条目 |
| 2.4 P-011 | 在归档文件的归档说明下补"P-011 恢复入口"；`docs/README.md` 第 4 节对应条目也注明 |
| 4.1 归档断链 | 在 `archive/company-website/ARCHIVE-INDEX.md`、`archive/engineering/ARCHIVE-INDEX.md`、`archive/feature-guides/ARCHIVE-INDEX.md` 的"原文链接勘误"中，补齐其余 5 处的正确链接 |

链接检查（同一脚本）：100 份 Markdown、405 个相对链接。剩余 6 个断链全部在按原文保存的归档文件中，每一处都已在对应的 `ARCHIVE-INDEX.md` 勘误中给出正确目标；勘误中新增的 7 个链接全部有效。

未执行：页面验证、Playwright、静态校验（纯文档修改）。

A-1 后剩余批次：A-2、C-1、B-1、B-2、C-2（C-1 已于第 7 节完成）。

## 7. 执行记录：C-1（2026-12-10，经用户批准）

以中文版为事实基准，只补英文版和日文版缺失的事实；中文版未修改，不新增版本号，不改动 VERSION。

| 项目 | 修改 |
|---|---|
| V10.73.19 | 中文版已有"开发日记模块导航滚动修正"（提交 `5c6f8f1`），英文版、日文版缺失。已按中文版 5 条译出，插入到 V10.73.20 与 V10.73.18 之间。按钮名用 `i18n.js` 中的现有译文（"+ Add Entry"、"＋ 記録する"） |
| V10.73.35 | 该版本包含两项改动：测试画面入口改为辅助链接（提交 `aeecff7`）和工作区返回入口修复。英文版、日文版原来只写了后者。已补上前者的 5 条，标题改为同时涵盖两项；原有的修复说明保持不变 |

复核：三份 CHANGELOG 各有 108 个版本号，版本集合和日期全部一致，0 处差异。V10.73.35 中文 6 条、英日各 8 条，差别只在英日文对退出修复写得更细，事实一致。未执行：页面验证、测试（纯文档）。

## 8. 执行记录：A-2（2026-12-10，经用户批准）

只改文档，没有修改代码、测试、workflow 或配置。删除的段落都先核对过：对应事实已在保留位置（括号内）中存在。

| 文件 | 修改 |
|---|---|
| `README.md`（91 → 75 行） | 编码规范入口合并为一行提示；删除重复的"未完成事项总表"行；各模块长段落压缩为一行摘要（细节见功能说明、公司网站文档、AI 工作管理、开发日记、仓库管理说明）；"数据与安全边界"改为链接到项目总览，保留两条安全提醒；开发协作压缩为一段（→ `git-branching-workflow.md`）；放错位置的美股条目并入功能概览；"GitHub 仓库管理状态"并入仓库管理摘要。AI Agent 系统条目注明已暂停。**保留**：Playwright 快速测试（P-008 入口）、`feat/agent-plan-steps` 保护警告、`TEST_SCREENS` 追加说明 |
| `docs/project-overview.md` | 文档职责列表改为链接到文档中心；仓库管理和公司业务两节合并为两条摘要（→ `repository-management.md`、`company-website/README.md`），保留"删除条目不删除真实仓库"和"部署状态不得互相推定"；删除"重要边界"中与核心数据边界重复的两条 |
| `docs/technical_manual.md` | §5 四条迁移逐条说明改为一行摘要，链接到 Phase 1/3 历史总结（已核对迁移文件名、RLS、SECURITY DEFINER、空 search_path、10 MiB 限制都在其中）；§10 AI 工作管理压缩为两行（→ `ai-work-management.md`）；§11 删除与 `repository-management.md` 重复的三条（JSON 导入、首次为空、初始 16 条）。§3（C5 证据）、安全规则和实现入口未动 |
| `docs/nightly-e2e-testing.md` | 合并 A-1 后重复的"仅手动触发/原调度时间"说明 |
| `docs/project-management/pending-work.md` | 原第二个"## 6. 盘点输出建议"和"## 7. 本机制当前边界"移到文末，改为 §7、§8，使 P-009/P-011/P-012 回到 §6；总览注明 2026-12-10 核对；**新增 P-013 Planner Domain 专项重构**（总览行和事项节）；P-011 补充与 P-013 的边界说明，核对日期更新 |
| `docs/README.md` | AI Agent 系统设计条目注明已暂停及恢复入口 |

**未采纳（保留原样）**：`pending-work.md` 中 P-010 进度段的压缩，以及已完成事项（P-001/P-002/P-004）合并为表。原因：该文件是唯一当前状态总表，压缩决策记录的风险大于收益。`REVIEW.md`、`repository-management.md`、`scripts/README.md` 按第 2.2 节建议不动。

链接检查：100 份 Markdown、403 个相对链接（README 精简后链接减少），6 个断链，与 A-1 后相同，全部在归档原文中且已有勘误；无新增断链。

未执行：页面验证、Playwright、静态校验（纯文档）。剩余批次：B-1、B-2（需另行授权）和 C-2。

## 9. 执行记录：B-1（2026-12-10，经用户授权修改代码和 workflow）

| 问题 | 修改 |
|---|---|
| `validate-v10.13.yml` 执行 `node --check /tmp/planner-inline.js`，但没有步骤生成该文件 | 删除这一行。原因：提交 `5d6fca0` 把内联脚本提取到 `src/planner/planner-core.js` 时，替换了生成步骤，但遗留了检查步骤；上一行已经检查 `planner-core.js` |
| 同一 workflow 调用 `node tests/test-one-star-memo-migration.mjs`（文件实际在 `scripts/`） | 路径改为 `scripts/`。修正后暴露出该测试本身也失败：Domain 重构后，核心里的 `isCompleted`、`updateCompletion`、`removePlanCompletions` 来自 `PlannerDomain`，测试的 VM 上下文里没有这几个函数。已改为用 `scripts/lib/planner-domain.mjs` 注入真实的 Domain 实现 |
| `entry-flow.spec.js` 用例 2 使用已删除的 `#admin-dashboard`、`#admin-back-to-entry` | 改为当前流程：点击「管理员入口」后显示登录表单（标题"管理员入口"），用 `#personal-back` 返回 |
| `planner.spec.js` 用例 4 使用已删除的 `#admin-dashboard`、`#admin-open-tests` | 改为：以管理员身份登录，在"系统维护"模块点击 `#open-automation-tests` |
| `admin-workspace-navigation.spec.js` 使用已删除的 `#choose-test-screens` | 改用 `.test-screen-shortcut`；同时修正 `toHaveURL` 正则中多余的转义 |
| `validate-v10.67.mjs` 依赖不存在的 `data/repositories.seed.json` | 按设计，个人仓库清单不放进公开仓库。改为：本地有该文件时才校验结构；并始终断言 `index.html` 和仓库管理代码都不加载它 |

### 验证结果

- **已执行，通过**：`validate-v10.13.yml` validate job 的全部 84 条 node 命令（修复前 83 条，修复后多出的 memo 迁移测试也在其中）在本地逐条运行，84 通过、0 失败。另外运行 `validate-v10.13.mjs`、`validate-v10.67.mjs`，均通过；3 个修改过的 spec 均通过 `node --check`。
- **未执行**：Playwright 浏览器 E2E。本机没有安装 Playwright 1.56.1 对应的 Chromium，运行需要先下载。按用户决定，本地不运行浏览器 E2E，规则已写入 `git-branching-workflow.md` 第 3 节、`nightly-e2e-testing.md` 和 `scripts/README.md`。尝试过程中曾用系统 Chrome 临时运行一次，但没有拿到完整结果，其中 `admin-workspace-navigation` 的"switches modules"用例（本批未修改）留下了失败记录，原因未查。以上不作为测试结论；需要时请通过手动触发的 GitHub Actions 运行 e2e。
- **未执行**：GitHub Actions（未触发）、页面验证。

剩余批次：B-2（测试合并和退役候选，需授权）、C-2（最终验收）。

## 10. C-2：最终验收报告（2026-12-10）

验收基准：`main`（B-1 提交 `c00d799` 之后）。本节汇总 P-012 文档瘦身的全部结果。

### 10.1 各批次完成情况

| 批次 | 状态 | 记录位置 |
|---|---|---|
| 第一轮：8 份历史文档归档 | 完成 | [总盘点](document-cleanup-inventory-2026-12-10.md) §14 |
| 第二批：Company Website 31 → 5 | 完成（原文完整归档） | 总盘点、`archive/company-website/ARCHIVE-INDEX.md` |
| 第三批：Engineering 6 → 2 | 完成（原文完整归档） | `archive/engineering/ARCHIVE-INDEX.md` |
| 第四批：功能与协作说明收敛 | 完成（原文完整归档） | `archive/feature-guides/ARCHIVE-INDEX.md` |
| 第五批第一、二步 | 完成 | [交接文档](document-cleanup-handoff-2026-12-10.md) §2 |
| 后续只读盘点（A/B/C） | 完成 | 本文 §1～§5 |
| A-1：事实/规则错误修正、P-011 恢复入口、归档勘误 | 完成 | 本文 §6 |
| C-1：三语 CHANGELOG 补齐 | 完成 | 本文 §7 |
| A-2：精简、pending-work 结构、P-013 登记 | 完成 | 本文 §8 |
| B-1：workflow 路径、过期选择器、v10.67、memo 迁移测试 | 完成（node 校验 84/84；浏览器 E2E 未执行） | 本文 §9 |
| **B-2：测试合并和退役候选** | **未完成：待用户授权** | 本文 §3.2 第 5 项、§3.4 |
| C-2：最终验收 | 完成（本节） | 本节 |

### 10.2 验收检查结果

| 检查项 | 结果 |
|---|---|
| Markdown 相对链接 | 100 份 Markdown，410 个相对链接，6 个断链。全部在按原文保存的归档文件中，每一处都已在对应 `ARCHIVE-INDEX.md` 的勘误中给出正确目标。**当前文档中的断链：0** |
| 正文中的路径文字 | 117 处旧路径文字分布在 12 个文件（CHANGELOG、development-history、审计清单、归档原文），属于当时的历史记录，按"不回写"保留；它们不是链接 |
| 文档入口 | `docs/` 下所有非归档文档都能从 `docs/README.md` 或 `company-website/README.md` 找到（本批补上了 `github-repository-export-prompt.md` 的索引条目）；3 个归档索引都有现行文档链接 |
| 代码和 workflow 中写死的路径 | `*.yml`、`*.mjs`、`*.js`、`*.ps1`、`*.html`、`package.json` 中引用的 docs/scripts/tests/src 路径全部存在，只有一个例外：`testnisa-lab/security/input-validation.html` 链接到源仓库的 `docs/03-ARCHITECTURE/SECURITY_BASELINE.md`。这是 testNisa 原样复制的页面，按"保持源目录结构"不修改，记为已知项 |
| 三语 CHANGELOG | 三份各 108 个版本号，版本集合和日期完全一致（C-1 修复后） |
| 版本声明 | `VERSION` 与 `package.json` 均为 `10.73.35`。`sw.js` 的缓存名是 `v10-73-43-planner-domain-batches-7-10`，它是缓存标识，不是应用版本号；P-012 没有改动版本 |
| Tag / Release | 0 个 Tag，0 个 Release；没有可与 CHANGELOG 对应的对象，也没有需要保护的既有 Tag/Release |
| 保护分支 | `Code_Refactoring_BK261209` 仍为 `15db856…`；`feat/agent-plan-steps` 仍为 `54c058c…`。均未改动 |
| 固定路径文档 | 外语学习三语文档（`validate-v10.34.mjs`）、`github-repository-export-prompt.md`、`agent-workflow.md`（`run-plan.ps1`）都留在原位 |

### 10.3 保留、跳过和风险

- **保留不动**：`docs/development-history.md`（完整历史时间线）；Planner Domain 交接和过程记录（含测试结果和验收清单）；`REVIEW.md` 跨仓库基线（只修正了本仓库分支说明）；`repository-management.md`、`scripts/README.md` 正文；所有归档原文。
- **未采纳**：压缩 `pending-work.md` 中 P-010 的进度段，以及把已完成事项合并成表（风险大于收益）。
- **风险和待确认**：
  1. 浏览器 E2E 未执行。B-1 修改过的 3 个 spec 只确认了语法；本地用系统 Chrome 的一次不完整尝试留下了 `admin-workspace-navigation` "switches modules" 用例的失败记录（该用例本批未改，原因未查）。需要时请手动触发 GitHub Actions 的 e2e 确认。
  2. `validate-v10.13.yml` 修复后尚未在 GitHub Actions 上运行过；本地逐条运行 84/84 通过。
  3. P-013 第 6～10 批的真实页面验收仍待用户完成。

### 10.4 结论

P-012 中纯文档部分（第一轮至第五批、A-1、A-2、C-1）和 B-1 已完成并通过上述检查。**P-012 仍记为"实施中，未完成"**，因为 B-2（测试合并和退役）需要用户另行授权。如果用户决定不做 B-2，可以把 P-012 改为完成，B-2 候选保留在本文 §3.4 供以后参考。

未执行：页面验证、浏览器 E2E、GitHub Actions、GitHub Pages 部署确认。

### 10.5 关闭记录（2026-12-10）

用户决定**跳过 B-2**，并**关闭 P-012**。B-2 的候选（v10.25 并入 v10.26、v10.34～38 合并、`planner.spec.js` 用例 1～3 并入 module-workspaces-smoke、`learning-meetings-smoke` 去留、`entry-flow-diagnostics` 退役、v10.39 移出 language 命令）不实施，保留在 §3.2 和 §3.4 供以后参考；如需执行，作为新事项登记。§10.3 列出的风险和待确认项仍然有效，但不阻塞 P-012 关闭。
