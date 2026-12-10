# 个人公司网站开发文档

本目录是「慢慢计划」个人公司网站模块的日常文档入口。跨语言的客户、项目和跟进业务语义以[产品功能与业务规范](../product-specification.md)为总基线；本目录维护当前状态、阶段总结和技术接续信息。

## 当前技术结构

- 公司业务前端位于 `src/company/`。
- 主要入口：`company-website.js`、`company-business.js`、`company-records-workspace.js`。
- 规则模块、完整分页加载器和分析模块与入口同目录，原有相对导入关系保持不变。
- 样式文件：`company-website.css`、`company-business.css`。
- 数据主表：`public.company_records`；附件保存在私有 Storage Bucket `company-documents`。
- 生产 Edge Function：`company-api`；当前生产版本以 Supabase 实际状态为准。路线文档最近记录为 v10 ACTIVE。
- 公司业务数据与计划模块 LocalStorage、`planner_cloud_data` 快照分离。

## 当前状态（以 main 为准）

- 当前 main 应用版本：**V10.73.35**（根目录 `VERSION`）。
- Phase 1：当前定义的 13 个核心工作项已完成并通过阶段验收。
- Phase 2：2-A 至 2-D 已合并、部署并通过用户真实浏览器验收，阶段关闭。
- Phase 3-A：交易收支、业务文档和私有附件已部署并通过用户真实浏览器验收；V10.58 完整读取修复已合并并部署。
- Phase 3-B-A 至 3-D-A：代码合并和专项验证已按阶段记录；其中多个阶段的 Pages 部署和真实浏览器验收仍待确认/暂缓，不能因合并或自动化验证成功推定已部署/验收。
- Phase 3-D-A：PR #92 已合并，专项验证 Run #505、Pages Run #362 成功；真实浏览器验收待用户确认。
- Phase 3-D-B/C/D 尚未实施，范围见路线图与 Phase 3 总结。

## 从这里开始

重新进入项目时，按以下顺序阅读：

1. [整体进度与后续路线](./overall-progress-roadmap.md)：当前版本、阶段状态、下一步和接续规则。
2. [Phase 1 历史总结](./phase-1-history.md)：数据模型、数据库/RPC 安全、客户/项目/任务/跟进、进度和筛选规则。
3. [Phase 2 历史总结](./phase-2-history.md)：业务总览、待办、项目客户概况、趋势统计口径。
4. [Phase 3 历史总结](./phase-3-history.md)：交易、私有附件、审计历史、经营分析、交付分析和后续规划。
5. [原始文档归档索引](../archive/company-website/ARCHIVE-INDEX.md)：收敛前 31 份文档的原文快照。

## 文档职责

| 文件 | 唯一职责 |
|---|---|
| `README.md` | 文档入口、当前状态摘要、阅读顺序 |
| `overall-progress-roadmap.md` | 当前进度、阶段状态、下一步和重新接续规则 |
| `phase-1-history.md` | Phase 1 基础业务和技术历史 |
| `phase-2-history.md` | Phase 2 工作台功能与指标历史 |
| `phase-3-history.md` | Phase 3 交易、附件、分析和交付历史 |

不要在 README 重复详细字段、算法、Migration 或每个 PR 的全部证据；这些内容放在对应阶段总结。不要在阶段总结中维护“当前生产版本”这种易过期信息，当前状态集中在 roadmap。

## 原始资料与恢复

收敛前的 31 份原始 Markdown 已逐份复制到 `docs/archive/company-website/`，包括原 README、原 roadmap 和全部阶段/修复记录。归档保留原文件名和正文；归档快照用于追溯，不代表当前状态。发现总结遗漏时，补充新总结，不改写原始归档。

## 维护规则

1. 每个阶段的重要业务规则、数据口径、安全约束和验收事实更新到对应 Phase 总结。
2. 整体路线、当前阶段、部署状态和下一步只在 `overall-progress-roadmap.md` 维护。
3. Migration、Edge Function、Storage 的变更必须记录源文件、部署状态、权限边界和验证证据。
4. 代码合并、专项验证、数据库/API 部署、Pages 部署、用户真实浏览器验收分别记录；没有证据不得推定完成。
5. 纯文档变更不提升应用 `VERSION`；只有应用功能发布才更新版本和对应变更记录。
6. 仅文档变更不运行完整 Playwright；按实际风险执行必要检查。
