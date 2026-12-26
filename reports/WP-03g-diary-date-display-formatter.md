# WP-03g｜Diary 日期显示格式化抽离

- 日期：2026-12-25（JST）
- 工作包：WP-03 业务模块代码整理
- 状态：代码已写入；未测试、未构建、未运行页面、未发布。
- 范围：仅修改 `01ReCode/dev/src/diary/`，正式源码保持只读。

## 本批实现

- 在 `diary-date.js` 新增纯函数 `formatDiaryDate(value, language, options)`。
- 将语言到 Intl locale 的映射及 `Intl.DateTimeFormat` 调用集中到日期模块。
- Diary Core 保留 `formatDate(value, options)` 包装函数，仍从现有 i18n 上下文读取语言，再委托给日期模块。
- 日期解析仍复用既有 `parseDate()`；默认语言、locale 映射、Intl 选项和渲染调用点保持一致。

## 边界

- 不修改日期 key 规则、周起始日、日期运算、日记查询、保存流程、API、数据字段或认证。
- 不修改正式源码、正式入口或发布配置。

## 未执行事项

- 未运行测试、语法检查、构建、页面验证或发布。
- 仅完成静态源码拆分；不能据此声称运行正确或已验收。

## 后续

继续审查 Diary 与 Company 的展示层职责，避免把日期业务规则、时区语义或数据访问混入通用格式化模块。
