# WP-06a｜Planner 非存储域第一步

- 日期：2026-12-25（JST）
- 状态：代码已写入；未测试、未接入宿主页
- 修改范围：仅 `01ReCode/dev/src/planner/` 与 Recode 进度/交接文档

## 新增

- `planner-domain.js`：以正式只读源码 `src/planner/planner-domain.js` 为基准，将纯规则模块迁入重构工作区。
- `README.md`：明确 Planner 非存储域与受阻存储域的边界。

## 迁移范围

周期键、完成状态、回收站、归档、列表排序、全局检索、优先级汇总、计划规范化、分类、分页等已有纯函数。原对象成员名称与函数实现保持不变，模块改为 ES module 导出 `PlannerDomain`。

## 未涉及

- LocalStorage/IndexedDB、数据 Key/schema、云端同步、RPC/API、认证权限。
- 备份导入导出、数据迁移、Planner Core、DOM/页面渲染、事件绑定。
- B1/B2 修复、正式入口、构建、缓存清单、部署和发布。

## 未执行

未运行测试、语法检查、构建、页面验证或人工验收；不能据此宣称模块可运行或行为已验证。

## 后续

继续从 Planner Core 中识别纯计算/展示规则，按依赖拆分；所有存储、同步、备份、认证相关部分继续等待对应门禁。
