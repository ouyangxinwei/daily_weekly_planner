# WP-06h｜Planner 模块名称展示规则抽离

- 日期：2026-12-25（JST）
- 状态：代码已写入独立 Recode 工作区；未测试、未构建、未运行页面

## 本批变更
- `planner-formatters.js` 新增 `getModuleNoun(module)`，集中返回七个 Planner 子模块的既有显示名称。
- 新增 `getModuleRecordLabel(module)`，统一应用原有“记录”后缀规则。
- Planner Core 保留 `moduleNoun()` 与 `moduleRecordLabel()` 两个本地包装函数，避免大范围改动调用点；包装函数只将当前模块键传给纯 formatter。

## 兼容性与边界
- 七个模块的中文显示名称、未知模块 fallback 和“记录”后缀判断均按原逻辑保留。
- 不修改模块 key、存储 key、云端分区、数据字段、API/RPC、认证或同步行为。
- 只修改 `01ReCode/dev/src/planner/` 和本批文档；正式源码不变。
- 未测试、未构建、未运行页面，不能视为运行验证通过。

## 后续
- 可继续梳理 Core 中其他静态显示映射；涉及数据契约或同步语义的映射不纳入纯展示抽离。