# 共同规范映射表（慢慢计划）

- 状态：**首批映射已建立；真实开发任务闭环待验证**
- 更新日期：2026-11-29（UTC+09:00）
- 实践项目：`ouyangxinwei/daily_weekly_planner`
- 规范权威仓库：`ouyangxinwei/oooo_Dev_Standard`
- 维护原则：本表只做导航和适用性说明；规范正文以共同规范库当前 `main` 对应文件为准。开始任务时仍须打开原文核对，不以本表摘要替代原文。

## 1. 使用规则

1. 开始需求分析、编码、修复、重构或代码审查前，先阅读 L0 核心规范。
2. 再按下表的任务类型选择专项规范，并打开链接核对当前正文。
3. 如果没有命中映射，不得直接认定规范不存在；应在共同规范库中按主题定向查找。
4. 发现映射缺失、规范不足或规范缺口时，记录到 `standards-feedback.md`。
5. 本表只维护已核实的映射；尚未核对的领域明确标为待补充。

## 2. 已核实的首批映射

| 任务类型 / 场景 | 规范编号与权威文档 | 适用方式 |
|---|---|---|
| 所有 AI 参与的需求分析、编码、修复、重构、代码审查 | [0920 — AI 编码行为七项基本规定](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md) | **L0 必读**；所有编码任务共同底线 |
| 对已有代码进行基线审查、分批审查、暂停后恢复 | [0930 — 既有代码 AI 基线审查与分批执行规范](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0930-LEGACY-CODE-BASELINE-AUDIT.md) | 按固定 Commit、分批记录；审查与业务代码修改分离 |
| 跨仓库未完成事项盘点、暂停记录、任务恢复与交接 | [0940 — 跨仓库未完成事项管理与 AI 任务恢复规范](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0940-CROSS-REPOSITORY-PENDING-WORK-AND-RESUMPTION.md) | 采用固定索引 + 专题文档；暂停/阶段完成时同步更新 |
| 慢慢计划与共同规范库之间的映射、反馈、权威规范同步 | [1650 — 跨仓库实践反馈试点](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1600-STANDARD-MAINTENANCE/1650-CROSS-REPOSITORY-PRACTICE-PILOT.md) | 本项目与规范库之间的试点协作规则；不代表自动同步 |

## 3. 项目侧配套入口

- [共同规范库关联试点说明](standards-integration-pilot.md)：职责、L0/L1/L2 边界和双向同步流程。
- [共同规范反馈记录](standards-feedback.md)：记录实践发现、证据、处理状态和结论。
- [共同核心编码规范同步台账](core-coding-standard-sync.md)：跟踪 L0 权威变更及项目侧同步情况。
- [未完成事项总表](../project-management/pending-work.md)：跟踪试点剩余工作。

## 4. 尚待补充的映射领域

以下领域目前没有在本轮逐项核对共同规范库的专项正文，因此不预设规范编号；遇到对应任务时应定向检索并补充：

- 前端 UI、无障碍、多语言与主题；
- 数据存储、备份、导入导出和数据迁移；
- API、Supabase、权限与安全边界；
- 自动化测试、E2E、GitHub Actions 与发布部署；
- 文档维护、版本声明和项目治理。

## 5. 维护记录

- 2026-11-29：建立首批映射。已核对 0920、0930、0940、1650 的当前 main 文档；专项领域映射留待实际任务触发时补充。
