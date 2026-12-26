# 设计文档索引

> 2026-12-26 起重构版就是仓库根目录的代码。本目录中的“重构版”指现在根目录的代码；“正式版”指替换前的旧代码，只保存在备份分支 `Code_Refactoring_BK261226`。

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
- 实现位于根目录 `project-hub.html` 和 `src/project-hub/`。
- 编号固定为 `ooooApp01`……和 `ooooGame01`……，两类独立递增。
- 首期采用 LocalStorage 和 JSON 导入导出，不做云同步或自动建仓。
