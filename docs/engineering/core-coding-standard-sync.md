# L0 共同核心编码规范双向同步台账

- 状态：**机制已建立（文档层面）；核心规范基线审查进行中**
- 维护项目：`ouyangxinwei/daily_weekly_planner`
- 共同规范库：`ouyangxinwei/oooo_Dev_Standard`
- L0 权威正文：[0920-AI-CODING-BEHAVIOR-STANDARD.md](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md)
- 共同规范库协作记录：[1650-CROSS-REPOSITORY-PRACTICE-PILOT.md](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/1600-STANDARD-MAINTENANCE/1650-CROSS-REPOSITORY-PRACTICE-PILOT.md)
- 项目侧流程：[standards-integration-pilot.md](standards-integration-pilot.md)

## 1. 维护原则

1. 七项 AI 编码行为规定属于 L0，优先级高于普通规范映射。
2. 共同规范库 0920 是 L0 唯一权威正文；本项目的 `ai-coding-behavior-standard.md` 仅为执行摘要。
3. 本项目可以增加 L1 项目专属补充，但不得削弱、删除或绕过 L0。
4. 任一侧提出或实施相关变更，都必须检查另一侧并记录通知/同步结果。
5. 两个仓库独立提交；本台账是人工协作记录，不代表实时自动同步。

## 2. 变更处理规则

| 变更类型 | 处理方式 |
|---|---|
| 项目专属补充（L1） | 在本项目记录具体要求，确认不与 L0 冲突；必要时告知共同规范库，供其判断是否具有通用价值。 |
| 核心标准修改建议 | 记录建议、原因和影响，提交共同规范库评估；正式修改前继续遵守当前 0920。 |
| 共同规范库正式更新 L0 | 检查慢慢计划适用性；适用则更新本项目摘要和补充，不适用也记录评估结论。 |
| 映射/入口调整 | 更新对应链接或导航，并确认没有改变规则含义。 |

如果双方意见不一致，以共同规范库当前 0920 对 L0 的正式定义为准；项目侧差异只能作为明确标记的 L1 补充保留。

## 3. 当前同步基线

| 项目 | 当前记录 |
|---|---|
| 权威文件 | 共同规范库 `docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md` |
| 项目执行摘要 | `docs/ai-coding-behavior-standard.md` |
| 双方流程记录 | 共同规范库 `docs/1600-STANDARD-MAINTENANCE/1650-CROSS-REPOSITORY-PRACTICE-PILOT.md`；项目侧 `docs/engineering/standards-integration-pilot.md` |
| 本次建立日期 | 2026-11-29（UTC+09:00） |
| 本次结果 | 已建立权威来源、双向通知、项目补充、冲突处理和手动同步规则；本次未修改七项原则正文。 |
| 待同步事项 | 无具体规则变更；后续每次变更按本台账登记。 |

历史试点文档中提到的共同规范库版本 0.44.2 仅是当时的讨论基准，不作为当前同步版本号。后续同步以共同规范库 main 上 0920 的实际内容为准。

## 4. 变更记录

| 日期 | 来源 | 变更摘要 | 项目侧处理 | 共同规范库处理 | 状态 |
|---|---|---|---|---|---|
| 2026-11-29 | 双方协作机制建立 | 将七项规定确立为 L0；明确 L1 项目补充、双向检查通知、权威来源和冲突处理 | 建立本台账并更新项目执行摘要及试点说明 | 更新 1650 跨仓库试点记录 | 已记录；未涉及规则正文修改 |
| 2026-11-29 | 慢慢计划既有代码基线审查 | 以 main 提交 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a` 为固定代码基准，启动七项规范的务实自查；第一轮只检查和记录 | 新增 `docs/engineering/ai-coding-standard-baseline-audit.md` 和 `docs/engineering/ai-coding-standard-audit-progress.md`；不修改业务代码 | 新增通用方法 `0930-LEGACY-CODE-BASELINE-AUDIT.md`，并在 1650 试点记录中登记 | 进行中；结构盘点已完成，源码级分批审查待继续 |

## 5. 每次变更必须留下的信息

后续发生实际变更时，至少记录：

- 日期及发起仓库；
- 变更类型（L1 项目补充 / L0 修改建议 / L0 权威更新 / 映射入口调整）；
- 涉及规则及变更前后差异；
- 原因、影响范围和兼容性判断；
- 另一仓库是否已检查、是否已通知；
- 最终结论、两侧文件链接及完成状态。

未完成另一侧检查或同步时，状态必须保持“待同步”，不得报告为双向同步完成。
