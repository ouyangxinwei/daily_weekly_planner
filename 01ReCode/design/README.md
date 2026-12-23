# 01ReCode 设计文档索引
本目录是 V2.1 的下位实施设计资料，不是新的总体架构基线。

| 文档 | 主题 | 状态 |
|---|---|---|
| [01 总体实施架构](01-overall-architecture.md) | Main、Platform、Modules、dev/src 职责 | 草案 |
| [02 模块设计](02-module-design.md) | 模块边界、Owner、依赖和设计卡 | G0 后细化 |
| [03 数据架构](03-data-architecture.md) | 数据 owner、schema、备份、迁移 | 字段级待核验 |
| [04 接口契约](04-interface-contracts.md) | ctx、生命周期、事件、API/RPC | R0/R1 核验 |
| [05 迁移策略](05-migration-strategy.md) | 分批迁移、切换、验证、回滚 | 草案 |

权威来源：[V2.1 架构](../../docs/architecture/slowly-planner-v2-architecture.md)、[实施任务书](../../docs/implementation/slowly-planner-v2-refactoring-taskbook.md)、[R0 报告](../../docs/architecture/architecture-baseline-2026-12-23.md)、[G0 计划](../../docs/architecture/r0-g0-completion-plan-2026-12-23.md)、[依赖矩阵](../../docs/architecture/appendices/module-dependency-matrix.md)、[数据清单](../../docs/architecture/appendices/data-ownership-inventory.md)、[API/RPC 清单](../../docs/architecture/appendices/module-api-inventory.md)。

维护规则：设计写明做什么、边界和验收；状态使用草案/待确认/已批准/已实现/已废弃。只有项目所有者批准后才成为实施依据。改变 V2.1 基线须走正式决策与版本更新流程。
