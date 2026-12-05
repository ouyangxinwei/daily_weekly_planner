# 版本管理、技术文档整理与跨项目核查 — 阶段记录

- **初始记录日期：** 2026-12-01
- **本次更新：** 2026-12-05（第二批文档核对及本轮结束记录）
- **状态：** 本轮文档整理已结束；SemVer 后续发布执行、C5 干净环境验证、B6/D4 与 iOS 认证事项仍按既定决定保留
- **适用范围：** 慢慢计划 Web 仓库（daily_weekly_planner）；部分事项涉及独立 iOS 仓库
- **当前仓库版本：** 10.73.35（以根目录 `VERSION` 为准）
- **历史快照说明：** 本文第 1、2 节中 10.73.21 是 2026-12-01 的阶段 1 历史核对值，不是当前版本。
- **记录原则：** 保留当时决策与证据；当前状态以本节最新补记及对应专题记录为准，不回写历史事实。

## 1. 当前决定摘要

| 主题 | 用户决定 / 当前状态 | 边界 |
|---|---|---|
| 阶段 1 当时版本 | 10.73.21 | 仅作为 2026-12-01 历史快照保留；当前版本已演进至 10.73.35 |
| SemVer | 已同意作为后续版本规则 | 从下一次正式发布开始执行；当前尚未落地 |
| 版本不一致 | 已列为待修正问题；本轮已对齐 | 本轮核对发现运行时 `APP_VERSION` 落后于 10.73.35，已同步修正；版本元数据仍需后续发布时一致性核对 |
| 文档组织 | 第一批已实施 | 以 `docs/README.md` 作为唯一总导航；明确产品规范、功能说明、技术手册、历史档案和专项文档的职责；不删除历史资料 |
| Supabase Migration | 选择 verify | 先只读核查 Git SQL、远程 Migration Ledger、生产数据库对象三方差异；本阶段尚未执行 |
| iOS 认证 | 选择 defer | Web 自定义账号与 iOS 计划使用的 Supabase Auth 暂不统一，不修改认证体系 |
| 本轮总体安排 | 文档整理已恢复并完成第一批 | 本轮只做文档导航/职责收敛和版本元数据对齐；不执行数据库变更或 iOS 认证调整 |

## 2. 阶段 1 已核对的版本现状

截至 2026-12-01 阶段 1 核对时，以下位置记录的版本为 10.73.21（历史快照）：

- 根目录 `VERSION`
- `package.json`
- 三语 CHANGELOG
- `README.md`
- `sw.js` 的缓存标识

发现一处实际不一致：

- `index.html` 第 287 行附近的 `APP_VERSION` 仍为 `V10.73.18_module_navigation_action_rows`。
- 该值用于运行时版本显示及 JSON 备份元数据，因此不只是文档显示差异。

**已确认的处理决定：**

1. 不回改或重写 10.73.21 的历史记录。
2. 后续开始正式采用 SemVer：MAJOR.MINOR.PATCH。
3. 建议以根目录 `VERSION` 作为唯一人工维护的版本来源，其余版本标识在发布时同步。
4. `APP_VERSION` 的遗留差异暂时保留为未完成事项，待下一次版本实施时一并处理。
5. 版本一致性自动检查脚本尚未开发。
6. 不应把普通 Git Commit 等同于正式版本发布；文档修改是否需要升级版本，应按后续明确的发布规则判断。

以上是已确认的方向，不代表代码或发布流程已经完成调整。

## 3. 文档组织调整与第一批实施结果

阶段 1 发现部分项目文档存在版本、功能状态、分支规则和部署说明过时或相互冲突的问题。已提出以下整理方向：

- 保留一个清晰的文档导航入口。
- 在现有业务文档基础上，考虑拆分并维护版本管理、技术架构、数据架构、测试与验证等核心技术专题。
- 保留产品规范、功能说明、开发历史、部署排障及各业务模块专项文档。
- `technical_manual.md` 暂不删除；待内容迁移完成后，再决定保留为入口还是专项手册。
- Web 仓库只记录 iOS 项目的边界、关联和必要数据契约；iOS 技术细节继续放在独立 iOS 仓库。

**第一批实施结果（2026-12-05）：** 已完成低风险的第一批收敛：`docs/README.md` 改为唯一总导航并按核心文档、工程管理、专项功能、历史资料分组；`project-overview.md` 不再重复完整文档清单；`feature_and_system_guide.md` 不再复制文档维护规则；各核心文档职责已在导航中明确。没有移动或删除文档，也没有把所有内容合并成单一大文件。

阶段 1 指出的待核对旧文档（本轮已优先核对核心文档，剩余专题按需处理）包括：

- `docs/project-overview.md`
- `docs/product-specification.md`
- `docs/feature_and_system_guide.md`
- `docs/technical_manual.md`
- `docs/deployment_and_troubleshooting.md`
- `REVIEW.md`
- `README.md`
- `docs/company-website/README.md`

## 4. Supabase Migration 核查 — 生产只读检查已完成，干净环境验证保留

阶段 1 发现以下需要解释的差异；2026-12-02 的 P-010 只读核查已补充生产侧证据，当前状态见下文：

1. 仓库中存在 `supabase/migrations/20261126100000_repository_management_cloud.sql`，而远程 Migration Ledger 对应记录为 `20261126004847 — repository_management_cloud`。
2. 仓库中存在 `supabase/migrations/20261127090000_learning_meetings_cloud.sql`，但 Ledger 未找到对应的 `20261127090000` 记录。
3. 生产数据库中确实存在 `learning_meetings_data` 表及相关数据库函数。

**后续只读核查已在 P-010 中完成部分验证（2026-12-02）：** 生产 `company-api` 为 ACTIVE、部署版本元数据 v10；生产源码缺少 main 已有的 `/learning-meetings` 路由；生产存在 planner 认证/快照表及相关 RPC，但 `supabase/migrations/` 缺少 planner RPC 初始创建迁移，初始定义位于 `docs/supabase-setup.sql`，覆盖保护更新位于独立 SQL 文件。详细证据及 B6/D4/C5 终态见[设计文档与代码差异清单](./doc-code-gap-list.md)。

**仍未完成的部分：** C5 干净 Supabase 环境的完整重建验证尚未执行。尚未创建测试项目、执行 SQL/Migration 或修改数据库对象。

用户选择的方向是 **verify**，即先核实，不自动修复。

后续若用户明确恢复 C5 干净环境验证，核查范围：

- 只读查看 Git 仓库中的 Migration SQL 文件及提交历史。
- 只读查看 Supabase 远程 Migration Ledger。
- 只读查看生产数据库实际表、函数及相关对象。
- 对照三方结果，记录可证实的差异和风险；无法确定来源的部分标记为未完成，不推测原因。

明确禁止在只读核查阶段执行 Migration、修改数据库对象、删除对象或自动修复 Ledger。

## 5. iOS 项目边界与认证问题 — 暂缓

- iOS 项目独立维护于 `daily_weekly_planner_IOS`。
- iOS 当前为 SwiftUI / SwiftData 本地 MVP 阶段；Supabase SDK、登录、远程访问、Realtime 和离线同步尚未实现。
- iOS 文档中的 Web 基准版本 10.73.20（Commit `95229d2ac576b78ac3a9e74e3d6858bf7eca963d`）属于历史基准，保留原记录，不自动覆盖。
- Web 当前使用自定义 planner 账号验证；iOS 规划使用 Supabase Auth，二者认证体系不同。

用户选择 **defer**：本轮只保留为跨项目待确认问题，不统一认证、不改 Web 登录、不改 iOS 实现。

## 6. 后续恢复顺序与边界

剩余工作按以下顺序处理；涉及外部环境或跨项目变更时仍须遵守原授权边界：

1. SemVer 已写入 `git-branching-workflow.md`，从下一次正式应用版本发布开始执行；不为本次 Markdown 整理升级应用版本。
2. C5：生产表/RPC 存在及 migrations 缺少初始 planner RPC 创建脚本的事实已在 P-010 只读核查中确认；干净 Supabase 环境重建验证仍未做。未来恢复时先确认目标环境、成本和授权，不在本轮创建环境或执行 SQL/Migration。
3. B6/D4：生产 company-api 与 main 路由差异已记录；当前学习会议前端不调用该路由，按既定决定继续暂缓，不部署 Edge Function。
4. iOS 认证：继续 defer，不修改 Web 或 iOS 认证体系。
5. 文档整理：第一批已完成；后续只针对确认的重复、过时或矛盾内容做小批次修正，保留历史档案。

## 7. GitHub 修改与交付约定

- 日常修改直接提交到 `main`；不要求常规创建开发分支或 PR。
- 修改完成后，明确列出实际修改的文件、修改内容和 Commit 链接。
- 代码修改时同步维护相关文档。
- 如未运行测试、未完成人工验收或未确认 Pages 部署，必须明确说明，不得将其描述为已通过或已部署。
- 暂停事项保留在未完成事项总表，不因讨论结束而自动关闭。

## 8. 当前结论

P-009 本轮文档整理已结束：完成总导航与核心文档职责收敛、版本元数据对齐，以及第二批过时描述和范围冲突修正。没有移动/删除历史文档，没有创建新数据库环境，没有执行 SQL/Migration，没有部署 Edge Function，也没有修改 iOS 认证。

本轮结束不代表所有关联事项均已完成。C5 干净环境迁移重建验证保留；B6/D4 路由差异按用户决定暂缓；iOS 认证继续 defer；SemVer 在下一次正式应用版本发布时执行。


## 9. 本轮执行记录（2026-12-05）

- 当前版本核对：根目录 `VERSION`、`package.json` 均为 10.73.35；`index.html` 运行时版本显示 V10.73.35；Service Worker 缓存名为 `daily-weekly-planner-v10-73-35-credential-fields-2`。
- 修正 `src/planner/planner-core.js` 的备份/日志元数据版本，从 `V10.73.34_documentation_alignment` 对齐为 `V10.73.35_documentation_alignment`。
- 文档收敛修改：`docs/README.md` 成为唯一总导航；`project-overview.md` 链接回总导航；`feature_and_system_guide.md` 仅保留功能说明职责；`technical_manual.md` 缓存标识与当前 `sw.js` 对齐。
- 只读生产核查证据及 C5/B6/D4 结论见 [P-010 差异清单](./doc-code-gap-list.md)；本轮不重复访问或修改 Supabase。
- 验证：完成文档与源码静态核对；未执行 Playwright、真实浏览器验收、构建或 Pages 部署。

## 10. 第二批小范围文档核对（2026-12-05）

- `feature_and_system_guide.md`：移除最外层入口和管理员工作台标题中的旧版本号，避免标题长期滞后于当前实现。
- `product-specification.md`：删除 AI 工作管理早期阶段计划，明确账号、限流、任务推荐、使用记录和 Work 整合均不属于当前已确认范围，避免与当前本地 JSON 方案冲突。
- `technical_manual.md`：将数据库认证设计文档明确标记为 V1–V9 历史档案，当前实现以技术手册、初始化 SQL、迁移脚本及 P-010 核查记录为准。
- 本轮只修改上述文档职责/过时描述，不移动或删除文档，不修改代码、数据库、Edge Function 或 iOS 项目。
- P-009 仍未整体完成：C5 干净环境验证、B6/D4 路由问题、iOS 认证差异及下一次正式发布采用 SemVer 均按既定边界保留。


## 11. 本轮结束与稍后处理（2026-12-05）

- 用户决定：先结束 P-009 本轮文档整理，不继续扩大整理范围。
- 如后续工作需要实际打开页面、点击操作、填写数据或人工确认，统一记录为“稍后再做”，本轮不执行，也不以文档静态核对代替页面验收。
- P-007 的 JSON 导入/导出与刷新持久化页面验收，继续记录在 `pending-work.md` 的 P-007；P-010 的真实浏览器业务验收继续记录在 P-010。待用户有时间和条件时再恢复。
- C5 干净环境验证、B6/D4 路由差异及 iOS 认证差异继续按原决定暂缓；SemVer 从下一次正式应用版本发布开始执行。
- 本轮文档整理阶段性结束，不代表上述保留事项已完成或获准实施。
