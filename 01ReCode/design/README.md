# 01ReCode 设计文档索引

本目录是 V2.1 的下位实施设计资料，不是新的总体架构基线。

| 文档 | 主题 | 状态 |
|---|---|---|
| [01 总体实施架构](01-overall-architecture.md) | Main、Platform、Modules、dev/src 职责 | 草案 |
| [02 模块设计](02-module-design.md) | 模块边界、Owner、依赖和设计卡 | G0 后细化 |
| [03 数据架构](03-data-architecture.md) | 数据 owner、schema、备份、迁移 | 字段级待核验 |
| [04 接口契约](04-interface-contracts.md) | ctx、生命周期、事件、API/RPC | R0/R1 核验 |
| [05 迁移策略](05-migration-strategy.md) | 分批迁移、切换、验证、回滚 | 草案 |
| [Project Hub 正式开发设计书 v1.0](project-hub/project-hub-design-v1.0.md) | 项目中心目标、模块边界、目录结构、页面、数据持久化、接口和验收标准 | 设计基线 |
| [Project Hub JSON Schema](project-hub/schemas/project-registry.schema.json) | 项目注册表 Draft 2020-12 数据契约 | v1.0.0 |
| [Project Hub 空注册表示例](project-hub/examples/project-registry.example.json) | 首次启动的空项目注册表 | 示例 |

## Project Hub

- [PH-01 项目任务卡](../tasks/PH-01-project-hub.md)：项目中心实施拆分、约束与验收入口。
- 编号固定为 `ooooApp01`、`ooooApp02`……以及 `ooooGame01`、`ooooGame02`……；两类独立递增。
- 支持独立 GitHub 仓库和共享仓库子目录；首期采用 LocalStorage + JSON 导入导出，不做云同步或自动建仓。
- 所有实现只进入 `01ReCode/dev/`；正式源码与正式运行入口保持只读。

## 内部审查记录

- [DOC-01｜五份设计文档内部完整性审查](../reports/DOC-01-design-document-review.md)：已完成文本交叉审查；总体方向基本自洽，但责任归属、证据状态、迁移门禁和验收判据仍有待完善。审查未读取目录外资料，不代表 R0/G0 通过或允许实施。

## 模板

- [模块设计卡模板（DOC-02）](templates/module-design-card-template.md)：统一模块身份、Owner 角色、证据状态、边界、依赖、数据/接口、生命周期、风险、验收及评审门槛。模板不代表模块事实已核验，也不构成设计批准或实施授权。

- [数据与接口契约模板（DOC-03）](templates/data-interface-contract-template.md)：统一数据实体/字段/读写责任、数据迁移阶段门禁、备份与回滚，以及 API/RPC/Context/Event 的 ID、版本、权限、失败语义、兼容和废弃规则。模板不代表具体对象已核验或获批实施。

## 联合检查记录

- [DOC-04｜DOC-02 与 DOC-03 模板联合一致性检查](../reports/DOC-04-template-consistency-review.md)：已完成；修正文档状态与接口生命周期的语义区分，并统一“不适用（N/A）”写法。未核验具体模块、数据或接口事实。

## 历史设计来源（仅作出处记录）

以下链接记录本设计资料形成时引用的仓库文档位置，属于历史来源标记：

- [V2.1 架构](../../docs/architecture/slowly-planner-v2-architecture.md)
- [实施任务书](../../docs/implementation/slowly-planner-v2-refactoring-taskbook.md)
- [R0 报告](../../docs/architecture/architecture-baseline-2026-12-23.md)
- [G0 计划](../../docs/architecture/r0-g0-completion-plan-2026-12-23.md)
- [依赖矩阵](../../docs/architecture/appendices/module-dependency-matrix.md)
- [数据清单](../../docs/architecture/appendices/data-ownership-inventory.md)
- [API/RPC 清单](../../docs/architecture/appendices/module-api-inventory.md)

**当前维护限制：** 上述路径位于 `01ReCode/` 之外。它们仅用于识别历史出处，不代表当前任务获准打开、读取、检查、修改或以其补充证据。当前工作默认只维护和查阅 `01ReCode/`；确需使用目录外资料时，必须先由项目所有者明确批准具体路径、操作和范围。

## 设计维护规则

设计写明做什么、边界和验收；状态使用草案/待确认/已批准/已实现/已废弃。只有项目所有者批准后才成为实施依据。改变 V2.1 基线须走正式决策与版本更新流程。
