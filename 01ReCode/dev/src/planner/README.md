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
