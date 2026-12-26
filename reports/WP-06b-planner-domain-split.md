# WP-06b｜Planner Domain 职责拆分

- 日期：2026-12-25（JST）
- 状态：代码已写入；未测试、未运行页面
- 范围：仅 01ReCode/dev/src/planner/ 与开发进度记录

## 新增模块

- planner-domain-periods.js：周期键、完成状态、完成记录处理、优先级基础规则。
- planner-domain-lifecycle.js：回收站、恢复、清理、归档。
- planner-domain-query.js：列表筛选、排序、全局检索、优先级统计、进度和分页。
- planner-domain-normalize.js：优先级/截止时间/URL/计划规范化、分类和状态规范化。

## 稳定出口

planner-domain.js 改为聚合模块，按命名空间汇总上述四个模块，并继续默认导出 PlannerDomain。Planner Core 的 window.PlannerDomain 兼容桥和调用方式不变。

## 边界

- 规则函数体来自原 dev 版 planner-domain.js，按职责移动；未主动改写业务规则。
- 不涉及 LocalStorage、IndexedDB、云端同步、RPC/API、认证、备份、数据迁移或正式源码。
- 未测试、未构建、未执行浏览器导入验证。拆分后的导入图和成员等价性待集中验证。
