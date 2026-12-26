# 01ReCode 设计文档索引

本目录是 V2.1 的下位实施设计资料，不是新的总体架构基线。

## 阅读顺序

| 目录 | 内容 | 状态 |
|---|---|---|
| [01-overview](01-overview/README.md) | 系统范围、两套代码、现状与目标、术语、写法约定 | 草案，待确认 |
| 02-architecture | [分层与依赖](02-architecture/01-layers-and-dependencies.md) · [启动与导航](02-architecture/02-startup-and-navigation.md) | 草案，待确认 |
| 03-platform | [模块注册与工作区](03-platform/01-registry-and-workspace.md) · [登录与入口](03-platform/02-auth-and-entry.md) · [多语言、日志、健康检查与公共函数](03-platform/03-shared-services.md) | 草案，待确认 |
| 04-modules | 11 个模块的设计：[01 Planner](04-modules/01-planner.md)、[02 Company](04-modules/02-company.md)、[03 Diary](04-modules/03-diary.md)、[04 Learning Meetings](04-modules/04-learning-meetings.md)、[05 Language Learning](04-modules/05-language-learning.md)、[06 AI Management](04-modules/06-ai-management.md)、[07 Weather](04-modules/07-weather.md)、[08 Stock](04-modules/08-stock.md)、[09 Repository Management](04-modules/09-repository-management.md)、[10 Agent](04-modules/10-agent.md)、[11 Project Hub](04-modules/11-project-hub.md) | 草案，待确认 |
| 05-data | [存储总表与数据规则](05-data/01-storage-map.md) · [Planner 数据、备份与同步](05-data/02-planner-data-and-sync.md) · [其他模块数据](05-data/03-module-data.md) | 草案，待确认 |
| 06-interfaces | [云端接口与外部请求](06-interfaces/01-cloud-apis.md) · [事件、全局对象与模块间调用](06-interfaces/02-events-and-globals.md) | 草案，待确认 |
| 07-migration | [上线与回滚](07-migration/01-cutover-and-rollback.md) · [已知问题汇总](07-migration/02-known-issues.md) | 草案，待确认 |

### 旧草案

已全部并入新目录并删除：`01-overall-architecture.md`（02-architecture）、`02-module-design.md`（04-modules）、`03-data-architecture.md`（05-data）、`04-interface-contracts.md`（06-interfaces）、`05-migration-strategy.md`（07-migration）。旧报告中提到的这些文件可在 Git 历史中查看。

## Project Hub

- [正式开发设计书 v1.0](project-hub/project-hub-design-v1.0.md) · [JSON Schema](project-hub/schemas/project-registry.schema.json) · [空注册表示例](project-hub/examples/project-registry.example.json)
- 正式实现位于根目录 `project-hub.html` 和 `src/project-hub/`。重构版位于 `01ReCode/dev/project-hub.html` 和 `dev/src/project-hub/`。
- 编号固定为 `ooooApp01`……和 `ooooGame01`……，两类独立递增。
- 首期采用 LocalStorage 和 JSON 导入导出，不做云同步或自动建仓。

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

写设计时可以只读查阅以上文档和正式源码，以代码核对为准；修改 `01ReCode/` 以外的内容须另行批准。

## 设计维护规则

设计写明做什么、边界和验收；状态使用草案/待确认/已批准/已实现/已废弃。只有项目所有者批准后才成为实施依据。改变 V2.1 基线须走正式决策与版本更新流程。
