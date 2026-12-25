# Planner（重构工作区）

状态：**非存储域第一步已写入；未测试、未接入宿主页。**

## 当前实现

- `planner-domain.js`：从正式只读源码 `src/planner/planner-domain.js` 迁移的纯业务规则模块。
- 通过 ES module 导出 `PlannerDomain` 默认对象；原有对象成员名称和函数实现保持不变。
- 覆盖周期键、完成状态、回收站、归档、排序、全局检索、优先级统计、计划规范化、分类和分页等纯规则。

## 明确不包含

- LocalStorage / IndexedDB 读写、云端同步、RPC/API、认证和权限。
- 备份导入导出、数据迁移、Key/schema 修改。
- DOM 渲染、事件绑定、宿主页或正式入口接入。
- Planner Core 的整体拆分与 B1/B2 缺陷修复。

## 约束

- 本目录代码以原正式实现为事实来源；正式 `src/planner/` 保持只读。
- B1/B2 未修复、验证并经项目所有者验收前，不启动 Planner 存储层拆分。
- 本模块只是非存储域的迁移起点，不代表 Planner 功能已完成或已验证。
- 状态：未测试。

## WP-01c｜Planner Core 迁入

- 新增 planner-core.js：从正式只读源码迁入完整 Planner 页面、数据管理、同步、备份和入口逻辑。
- 开发宿主页通过 platform/app-bootstrap.js 先导入 planner-domain.js，再将导出对象桥接到 window.PlannerDomain，随后导入 Planner Core，维持原有 Core 调用约定。
- 开发副本只做两项宿主适配：禁用 Service Worker 注册，避免开发页影响正式站点缓存；运行版本文件读取路径改为仓库根目录 ../../VERSION。
- 注意：Planner Core 含存储、云同步、备份、认证和业务数据逻辑。本次仅迁入原实现，未重构这些部分；B1/B2 门禁仍然有效。
- 未测试、未构建、未运行页面；不能视为 Planner 已可用或已验收。

## WP-06b｜Planner Domain 按职责拆分

- 将原单文件纯规则实现拆分为 periods、lifecycle、query、normalize 四个 ES Module。
- planner-domain.js 保留为稳定聚合出口，Planner Core 仍通过同一个 PlannerDomain 对象读取原公开成员。
- 规则函数体来自原已迁入版本，按职责移动；不改规则、字段、数据结构或持久化行为。
- 未测试、未运行页面；导入依赖和 API 成员等价性待集中验证。
