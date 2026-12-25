# WP-06g｜Planner 版本履历解析与问候文案纯函数抽离

- 日期：2026-12-25（JST）
- 状态：代码已写入独立 Recode 工作区；未测试、未构建、未运行页面

## 本批变更

### 1. 版本履历 Markdown 解析
- `planner-formatters.js` 新增 `parseReleaseHistory(markdown)`，将 Markdown 文本解析为 `{ title, items }` 列表。
- 保留原有识别规则：仅识别一至二级标题、V 主次版本号开头的标题，以及标题后的 `-` / `*` 列表项。
- 保留标题中 ` — ` 转为 ` · ` 的显示规则。
- Planner Core 继续负责 DOM 创建和 `textContent` 写入；空结果提示仍由 Core 的 i18n 提供。

### 2. 首页问候语
- 新增 `getPlannerGreeting(module, hour)`，将模块类型与小时区间对应的固定中文问候语从 Core 抽离。
- Core 仍负责获取当前时间、更新日期标题和 DOM 文本。
- 模块优先级与小时边界保持原样：memo/organize/work/language/results/future 优先，其余模块按 11:00、18:00 分段。

## 影响边界
- 只修改 `01ReCode/dev/src/planner/` 内两个文件。
- 不修改存储、同步、认证、备份、迁移、API/RPC、数据 Key 或数据 Schema。
- 不修改正式源码、正式入口或发布配置。
- 本轮按要求不测试、不构建、不运行页面，功能行为尚未得到运行验证。

## 后续
- 后续可继续审查 Core 中纯展示决策与 DOM 渲染边界。
- 需要集中测试确认版本履历中不同 Markdown 标题/列表形态，以及各模块问候语显示。