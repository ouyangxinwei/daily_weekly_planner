# WP-06j｜Planner 同步时间显示格式化抽离

- 日期：2026-12-25（JST）
- 工作包：WP-06 Planner 非存储层
- 状态：代码已写入；未测试、未构建、未运行页面、未发布。
- 范围：仅修改 `01ReCode/dev/src/planner/`，正式源码保持只读。

## 本批实现

- 在 `planner-formatters.js` 新增纯函数 `formatSyncTimestamp(value, locale, fallback)`。
- 函数接收已由 Core 校验并规范化的时间值、当前 locale 和调用方提供的 fallback 文案；有效值复用现有 `formatDateTime()`，空值返回 fallback。
- Planner Core 保留 `formatSyncTimestamp(value)` 包装函数，继续负责调用 `validSyncTimestamp()`、读取 `PlannerI18n.locale()` 和翻译“暂无可用时间”。
- 保留原有 Intl 日期时间格式、无效时间 fallback 来源和同步确认文案生成职责。

## 边界

- 不抽离或修改同步元数据结构、时间戳推断规则、LocalStorage Key、云端字段、RPC/API、认证、备份或迁移。
- 不改变同步流程、确认弹窗或数据覆盖行为。
- 不修改正式源码、正式入口或发布配置。

## 未执行事项

- 未运行测试、语法检查、构建、页面验证或发布。
- 本次仅完成静态源码拆分，不能据此声称运行正确或已验收。

## 后续

继续从 Planner Core 识别可证明纯粹的展示转换；存储/同步/认证/备份边界继续只读，待单独授权或前置门禁满足后处理。
