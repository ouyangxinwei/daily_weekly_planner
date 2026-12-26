# WP-06i｜Planner 模块文案替换规则抽离

- 日期：2026-12-25（JST）
- 状态：代码已写入独立 Recode 工作区；未测试、未构建、未运行页面

## 本批变更
- 新增纯函数 `formatModuleText(value, module)`，集中处理 Planner 非 plan 模块的文案适配。
- 保留原有字符串转换顺序：先 `String(value)`；plan 模块原样返回；其他模块先替换“整理内容/整理项目/整理”，再替换“计划”。
- Core 保留 `moduleText(value)` 包装函数，现有调用点及 `askConfirm()` 等行为不变。

## 影响边界
- 只修改 `01ReCode/dev/src/planner/` 与本批报告/索引。
- 不涉及模块键、数据字段、存储、同步、备份、认证、API/RPC 或正式源码。
- 未测试、未构建、未运行页面，需后续集中验证不同模块的提示文案。