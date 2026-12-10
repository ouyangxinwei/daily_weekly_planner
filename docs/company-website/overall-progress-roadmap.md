# 个人公司网站整体进度与后续路线

> 本文是重新进入项目时的首要状态说明。当前代码以 GitHub `main` 为准；当前应用版本以根目录 `VERSION` 为准；部署状态以对应 Actions/Supabase 实际记录为准。历史阶段细节分别见 Phase 1/2/3 总结。

## 1. 当前基线

- 仓库：`ouyangxinwei/daily_weekly_planner`
- 当前应用版本：**V10.73.35**（根目录 `VERSION`）。
- Pages：https://ouyangxinwei.github.io/daily_weekly_planner/
- Supabase 项目：`kopvznygsqsheibsjjvv`（勿与 TOEIC 项目混淆）。
- 公司业务主表：`public.company_records`。
- Edge Function：`company-api`；最近路线记录为 v10 ACTIVE，当前实际版本以 Supabase 查询为准。
- 公司业务数据与计划模块 LocalStorage、`planner_cloud_data` 快照分离。
- 前端模块位于 `src/company/`，详细文件职责见技术手册。

## 2. 阶段状态总览

| 阶段 | 内容 | 当前状态 |
|---|---|---|
| Phase 1（1-A～1-I-E） | 基础业务模型、数据库/API、客户/项目/任务/跟进、进度联动、导航与日期筛选 | **13 个核心工作项均已完成并通过阶段验收** |
| Phase 2（2-A～2-D） | 业务总览、待办、项目客户概况、周/月趋势 | **全部合并、部署并通过用户真实浏览器验收，正式关闭** |
| 3-A | 交易、业务文档、私有附件 | **已部署并通过 2026-11-21 用户真实浏览器验收** |
| 3-B-A | 客户/项目/任务/跟进附件入口 | PR #72 已合并，Run #423 success；Pages 对应部署证据未确认，真实浏览器验收暂缓 |
| 3-B-B | 按币种月度收支趋势 | PR #74 已合并，Run #427 success；Pages 部署未确认，真实浏览器验收暂缓 |
| 3-B-C | 业务状态变更历史 | PR #76 已合并，Migration 已应用，company-api v8 ACTIVE；Pages 部署和真实浏览器验收未确认/暂缓 |
| 3-B-D | 业务活动时间线 | PR #78 已合并，五个 Migration 已应用，company-api v9 ACTIVE，Run #460 success；Pages 部署和真实浏览器验收未确认/暂缓 |
| 3-C-A | 统一经营决策台 | PR #81 已合并，Run #467 success，无 DB/API 变更；Pages 部署和真实浏览器验收未确认 |
| 3-C-B | 客户/项目收支贡献分析 | PR #83 已合并，Run #474 success，无 DB/API 变更；Pages 部署和真实浏览器验收未确认 |
| 3-C-C | 客户关系健康度 | PR #85 已合并，Run #478 success，无 DB/API 变更；Pages 部署和真实浏览器验收未确认 |
| 3-D-A | 项目计划进度与实际进度偏差分析 | PR #92 已合并，Run #505 success；Pages Run #362 build/deploy success；真实浏览器验收待用户确认 |
| 3-D-B | 任务依赖与延期风险 | **未实施** |
| 3-D-C | 交付日期与客户承诺日期 | **未实施** |
| 3-D-D | 工作量与人员资源分配 | **未实施** |

### 状态口径

- “已合并”只代表代码进入 main。
- “验证成功”只代表对应自动化/专项验证通过。
- “已部署”必须有对应 Pages 或 Supabase 部署证据。
- “已验收”必须有用户真实浏览器确认。
- Playwright 未执行或未取得通过结果，不得写成通过。
- 历史文件中记录的 company-api v6/v8/v9 是各阶段版本，不代表当前生产版本。

## 3. 近期阶段的关键边界

### Phase 1
- 当前定义的 13 个核心工作项已完成并验收。
- 业务数据使用 `company_records`；业务差异字段使用 JSONB。
- 认证沿用现有自定义账号；浏览器不直接访问业务表，不持有 service-role Secret。
- 项目进度支持手动/自动模式；自动模式按已完成任务数 / 全部任务数计算，任务变化由数据库触发器在事务内重算。
- 任务日期筛选使用浏览器本地日期。1-I-E 的未来 7 天为今天至第 6 天（含今天）。

### Phase 2
- 2-A 的未来 7 天：今天至第 6 天（含今天）。
- 2-B 的未来 7 天：明天至今天 + 7 天（含第 7 天），与今日待办互斥。
- 2-C 项目平均进度排除 cancelled；逾期项目按预计完成日期早于本地今天且状态非 completed/cancelled。
- 2-D 原始 V10.54 完成趋势曾使用当前 completed + updated_at 代理；V10.61 起改用真实状态历史事件时间。V10.61 上线前没有的历史事件不回填、不伪造。

### Phase 3
- JPY/CNY/USD 始终分开统计；不换汇、不跨币种合计。
- 净现金流不等于会计利润；客户/项目贡献视图是独立归属分析，不可相加为总额，也不推断盈利能力。
- 私有附件位于 `company-documents`，通过短时签名 URL 访问；不开放 Storage 客户端直连策略。
- 状态历史记录状态变化；活动历史记录创建、字段名称变化、状态事件和删除。活动历史不保存字段旧值/新值。
- 3-D-A 的计划进度是基于起止日期的当前日历估算，不是历史基线或实际工作量；日期缺失/错误不得按 0% 伪装。

## 4. 下一步建议

当前 3-D-A 已合并并有 Pages 成功记录，但真实浏览器验收尚待用户确认。建议恢复工作时先确认是否方便对当前 Pages 做一次真实浏览器验收，再决定是否启动 3-D-B、3-D-C 或 3-D-D。

未获用户确认前：
- 不擅自启动 3-D-B/C/D。
- 不新增数据库字段、Migration、RLS、Edge Function 或 company-api 路由。
- 不修改生产业务数据。
- 不把尚未确认部署/验收的 3-B/3-C 阶段统一标为完成。

## 5. 重新接续规则

1. 先读本文件、[Company Website 文档中心](./README.md)及对应 Phase 总结。
2. 核对 GitHub `main` 最新提交、根目录 VERSION、相关 Actions/Pages 记录；不要依赖旧阶段文档推断当前部署。
3. 直接在 `main` 工作，遵循仓库当前分支规则；不把旧阶段 feature 分支/PR 流程当成强制要求。
4. 未经明确授权，不修改数据库结构、RLS、Edge Function、认证、company-api 或生产业务数据。
5. 只运行与本次改动相关的静态检查/专项验证，不默认运行完整 Nightly Playwright。
6. 代码合并、专项验证、DB/API 部署、Pages 部署和用户真实浏览器验收分别记录。

## 6. 文档导航

- [Phase 1 历史总结](./phase-1-history.md)
- [Phase 2 历史总结](./phase-2-history.md)
- [Phase 3 历史总结](./phase-3-history.md)
- [原始 31 份文档归档索引](../archive/company-website/ARCHIVE-INDEX.md)
- [产品功能与业务规范](../product-specification.md)
- [技术手册](../technical_manual.md)
- [部署与故障排查](../deployment_and_troubleshooting.md)
