# 文档中心

本文件是仓库文档的唯一总导航。新增、移动或归档文档时，先更新本目录；其他文档只链接到这里，不再复制完整文档清单。

## 1. 核心文档：按问题选择唯一主入口

| 想了解 / 维护什么 | 主文档 | 职责边界 |
|---|---|---|
| 项目定位、工作区组成、核心数据边界 | [项目总览](project-overview.md) | 全局概览 |
| 产品目标、业务规则、数据生命周期、跨语言契约 | [产品功能与业务规范](product-specification.md) | 产品与业务规则权威来源 |
| V2 目标架构、模块独立运行和跨技术栈接入 | [V2 总体架构设计书](architecture/slowly-planner-v2-architecture.md) | V2 目标架构；不代表当前实现状态 |
| V2 分阶段重构、交付物和验收门禁 | [V2 架构重构实施任务书](../implementation/slowly-planner-v2-refactoring-taskbook.md) | 阶段顺序和门禁；阶段实施需逐项授权 |
| 当前各模块入口、用户可见功能和状态 | [功能与系统说明](feature_and_system_guide.md) | 当前功能摘要 |
| 当前 JavaScript、数据分区、API/RPC 和关键实现 | [技术手册](technical_manual.md) | 当前实现说明 |
| Pages、PWA、Supabase 与服务部署排障 | [部署与故障排查](deployment_and_troubleshooting.md) | 操作和故障处理 |
| 历史需求、设计决策、验收与交付事实 | [开发历史档案](development-history.md) | 历史记录 |
| 当前进度、未完成事项和下一步交接 | [未完成事项索引](project-management/pending-work.md) | 当前状态入口 |

### V2 架构设计附件

- [附件 A：模块依赖与耦合矩阵](architecture/appendices/module-dependency-matrix.md)
- [附件 B：数据所有权与存储清单](architecture/appendices/data-ownership-inventory.md)
- [附件 C：模块 API、RPC、Edge Function 与事件清单](architecture/appendices/module-api-inventory.md)

## 2. 项目管理与工程规范

- [AI 编码行为七项基本规定](ai-coding-behavior-standard.md)：L0 项目执行摘要及项目数据安全、协作补充。
- [AI 通用协作与编码执行规范](ai-collaboration-standard.md)：项目级 L1 规范，统一任务分级、角色职责、授权边界、验证审核、中断恢复、Master/Worker 协作和交付报告。
- [Git 分支与日常开发规则](git-branching-workflow.md)：main-only、备份分支、测试、Actions、部署和版本规则。
- [Agent 工作流实施指南](agent-workflow.md)：PLAN 五步实验的唯一详细操作规范；仅在用户明确要求执行实验时启动。
- [工程规范治理与审查](engineering/standards-governance.md) · [AI 编码行为基线审查记录](engineering/ai-coding-standard-audit.md)：共同规范映射/同步/反馈与固定代码基准审查证据。
- [未完成事项索引](project-management/pending-work.md)：长期事项状态、当前进度和恢复入口。

## 3. 专项功能与子系统

专项文档按各模块和系统目录维护；其权威性以文档自身状态和本文件的导航关系为准。

## 4. 历史设计、数据库资料与归档

归档文档位于 docs/archive/，只作历史参考，不是当前开发入口；暂停项目不代表已完成，当前状态以未完成事项索引为准。

## 5. 文档维护约定

1. 一类信息只维护一个主文档；其他文档使用链接引用，不复制整段正文。
2. 产品规范维护稳定业务规则；功能说明维护当前用户可见行为；技术手册维护当前实现；历史档案记录当时事实。
3. 专项文档只保存确有独立复杂度的子系统细节、阶段记录或验收证据。
4. README 和项目总览只保留必要摘要与导航，不重复整份功能清单或技术说明。
5. 文档中的当前版本、缓存标识、部署状态等易变信息，修改时对照当前代码或实际记录；历史记录保留当时版本，不回写。
6. 不因文档整理而删除有价值的历史记录、迁移脚本、旧设计或用户已确认的未完成事项。
