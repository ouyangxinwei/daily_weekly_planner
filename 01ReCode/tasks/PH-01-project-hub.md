# PH-01｜Project Hub 原型任务记录（已作废）

- 状态：**原型任务已作废**；仅保留历史实现记录，不作为正式版开发依据
- 设计基线：[Project Hub 正式开发设计书 v1.0](../design/project-hub/project-hub-design-v1.0.md)
- JSON Schema：[project-registry.schema.json](../design/project-hub/schemas/project-registry.schema.json)
- 示例数据：[project-registry.example.json](../design/project-hub/examples/project-registry.example.json)
- 原型工作区：`01ReCode/dev/`（仅供参考）
- 正式开发位置：根目录 `index.html`、`project-hub.html`、`src/project-hub/`
- 本任务不得继续用于指导正式版代码修改

## 目标

在慢慢计划个人入口增加 Project Hub 一级模块，登记和管理 APP/GAME 项目，支持独立 GitHub 仓库与共享仓库子目录两种关联方式，并以 JSON 作为标准数据交换格式。

## 已确认决策

1. APP 编号：`ooooApp01`、`ooooApp02`……
2. GAME 编号：`ooooGame01`、`ooooGame02`……
3. 两类编号独立递增，大小写严格固定，ID 不可修改、不回收。
4. 项目允许先登记为空项目，repository 可为 null。
5. 支持 standalone 与 monorepo 两种 GitHub 仓库关联。
6. 首期 LocalStorage 持久化 + JSON 导入导出，不做云同步和自动建仓。
7. 该条原开发位置决策已被项目所有者 2026-12-25 的最新指示取代：正式功能必须直接在当前运行版追加。
8. 保持 Planner 既有存储 Key/schema 不变；Project Hub 使用独立 LocalStorage Key。

## 当前进度（2026-12-25）

- 已完成 PH-01a 静态追踪：Planner Core 的 MODULE_KEYS/moduleCache/switchModule 是固定清单，采用独立页面路由；不注册现有 Module Registry。
- 已写入独立页面、导航入口、项目注册 service、LocalStorage adapter、基础校验、zh/en/ja 文案和响应式样式。
- 当前代码状态：已写入，未测试、未构建、未运行页面；表单与数据流程仍需后续集中检查。
- 本批只修改 `01ReCode/dev/` 内文件；正式源码、正式入口、构建、Service Worker 和部署均未修改。

## 实施拆分

- PH-01a：静态追踪已完成。确认 Planner Core 的 MODULE_KEYS/moduleCache/switchModule 是固定清单，因此 Project Hub 采用独立页面路由，不注册到现有 Module Registry，避免改变 Planner 数据域与切换契约。
- PH-01b：创建独立 project-hub.html 页面与模块骨架、entry、service、storage、validation；只在 dev/index.html 增加个人导航链接。
- PH-01c：实现项目列表、概览、搜索筛选和详情。
- PH-01d：实现新增、编辑、归档、恢复及独立编号。
- PH-01e：实现 JSON 导入、导出、校验、备份提示和错误恢复。
- PH-01f：接入个人入口导航、zh/en/ja、深浅主题和响应式布局。

## 关键约束

- 新页面不注册现有 Module Registry，不增加 workspace enum，不改变 ctx/auth 契约或 Planner Core 的 MODULE_KEYS/moduleCache/switchModule。
- 先读现有实现再接入导航，不猜测 Planner Core 的切换行为。
- 只使用项目自身的 LocalStorage Key：`planner:project-hub:registry:v1`。
- 不把 GitHub Token、密码或 Secret 放进客户端。
- 不实现 GitHub 仓库创建、云同步或 Planner 存储拆分。
- 归档代替物理删除；不复用项目编号。
- 开发完成前状态标记为未测试；未执行测试/构建/部署不得宣称通过或已发布。

## 验收

以设计书第 11 节 A–E 为准。代码开发结束后统一执行集中测试与人工验收；在此之前保留“未测试”状态。


## 方向更正

本任务对应的是早期 `01ReCode/dev/` 原型，不代表正式版已集成。最新正式实施位置与方案以 [正式版 Project Hub 设计书](../design/project-hub/project-hub-design-v1.0.md) 和 `feature/project-hub-formal` 分支为准。旧原型代码不得直接视为已验证的正式功能。
