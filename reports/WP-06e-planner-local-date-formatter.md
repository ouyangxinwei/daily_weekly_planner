# WP-06e｜Planner 本地日期格式化纯函数

- 日期：2026-12-25（JST）
- 范围：`dev/src/planner/planner-formatters.js`、`dev/src/planner/planner-core.js`
- 类型：纯展示/格式化职责抽离

## 源码依据

Planner Core 原有 `localDate()` 只读取当前 Date 的本地年月日字段，以两位数字补零并拼成 `YYYY-MM-DD`。其调用点用于 PDF 导出 HTML 文档标题。该逻辑不依赖 DOM、应用状态、存储或网络。

## 实施

- 在既有纯 formatter 模块新增 `formatLocalDate(date = new Date())`。
- 保留本地时区的 `getFullYear/getMonth/getDate` 语义及补零方式。
- Core 删除内联 helper，PDF 导出标题改为调用 formatter。
- 显式 Date 参数允许调用方提供时间；不改变默认调用时取当前时间的行为。

## 保护边界

- 不改变 PDF HTML 结构、标题格式、备份文件格式或导出字段。
- 不涉及 LocalStorage、IndexedDB、云同步、API/RPC、认证、迁移或 B1/B2。
- 正式源码只读；仅修改 Recode 工作区。

## 未执行事项

未运行测试、语法检查、构建、浏览器或 PDF 导出验证；未部署或发布。不能据此声称运行正确。

## 文件

- `dev/src/planner/planner-formatters.js`
- `dev/src/planner/planner-core.js`
- `dev/src/planner/README.md`
- `HANDOFF.md`
- `tasks/README.md`
- `tasks/V2-full-development-plan.md`
- `reports/README.md`
