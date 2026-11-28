# AI 编码行为规范基线审查进度台账

- 状态：**进行中；已完成结构盘点，源码级分批审查尚未开始**
- 项目：`ouyangxinwei/daily_weekly_planner`
- 固定代码基准：[`0275fb361857c6d67ac0a271e657b7ef3dcfde1a`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/0275fb361857c6d67ac0a271e657b7ef3dcfde1a)
- 基准版本：`VERSION = 10.73.9`
- 基准日期：2026-11-29（UTC+09:00）
- 通用方法：[既有代码 AI 基线审查与分批执行规范](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0930-LEGACY-CODE-BASELINE-AUDIT.md)
- 审查报告：[ai-coding-standard-baseline-audit.md](ai-coding-standard-baseline-audit.md)

## 1. 执行规则

- 每次审查前先读取本台账和审查报告。
- 所有源码审查固定使用上述 commit SHA，不跟随 main 最新提交漂移。
- 按模块分批执行；每批结束更新本台账和审查报告。
- 未实际检查的范围保持“待审查”；结构盘点不等于源码审查。
- 第一轮只检查、分析和记录，不修改业务代码。
- 不重复已完成范围，除非有新证据、遗漏或必要的交叉验证。
- 不推断历史过程是否违规；证据不足标记“无法判断”。

## 2. 当前进度

| 范围 | 状态 | 说明 |
|---|---|---|
| 全仓库结构盘点 | 已完成 | 已记录仓库树 268 个条目及主要功能区域；仅为结构盘点。 |
| 主应用与共享基础模块 | 待审查 | 页面入口、计划/工作区、存储、日志、国际化、PWA。 |
| 公司业务模块 | 待审查 | 前端模块、数据加载、业务规则、分析工作区。 |
| 后端与数据 | 待审查 | Supabase Edge Functions、SQL migrations、数据边界和权限。 |
| 其他工作区 | 待审查 | 外语、学习会议、开发日记、AI 工作管理、仓库管理。 |
| 测试与自动化 | 待审查 | E2E、验证脚本、Agent 工作流、GitHub Actions。 |
| 文档与项目治理 | 待审查 | 架构说明、协作规则、需求与交付记录。 |

## 3. 已记录事项

- 初步发现：固定基准中根目录 `VERSION` 为 `10.73.9`，README 顶部为 `10.73.0`；已记录在审查报告，暂不修改。
- 体量较大的候选入口包括 `index.html`、`i18n.js`、`company-business.js`、`company-records-workspace.js`。体量本身不构成问题。

## 4. 下一步建议

**下一批从“主应用与共享基础模块”开始做源码级审查。**

建议先检查入口与共享基础设施，再按实际调用关系扩展到计划/工作区、存储、日志、国际化和 PWA。每批只选一个清晰范围，完成证据记录后再推进下一范围。

## 5. 每批结束更新模板

- 日期：
- 固定 SHA：`0275fb361857c6d67ac0a271e657b7ef3dcfde1a`
- 本批检查范围：
- 检查结果/报告位置：
- 新增发现：
- 本批未覆盖或待补证据：
- 下一步建议：
- 基准是否保持不变：是 / 否（如否，说明原因；不得静默更换基准）

