# WP-06f｜Planner 日期显示与版本号纯函数

- 日期：2026-12-25（JST）
- 范围：Planner formatter 与 Planner Core

## 源码依据

Core 原有首页日期标题直接构造 Intl.DateTimeFormat，选项为 year=numeric、month=long、day=numeric、weekday=long。运行版本处理函数则完成 trim、可选 v 前缀移除、2～4 段数字校验和 V 前缀展示，之后写入两个既有 DOM 节点。

## 实施

1. 新增 `formatCalendarDate(value, locale)`，保留原 Intl 选项；Core 继续提供当前 Date 和 PlannerI18n locale。
2. 新增 `normalizeVersionDisplay(value)`，将纯字符串处理与校验移入 formatter 模块；合法输入返回展示字符串，不合法输入返回 null。
3. Core 保留 DOM 更新职责；无效版本时仍不更新节点。版本网络请求、请求序号、fallback 行为不变。

## 保护边界

- 不改变版本 URL、fetch 参数、缓存策略、VERSION 文件或发布行为。
- 不涉及存储、云同步、认证、备份、数据迁移、API/RPC 或 B1/B2。
- 正式源码只读；仅修改 Recode 工作区。

## 未执行事项

未运行测试、语法检查、构建、页面或版本显示验证；未部署或发布。不能据此声称功能正确。

## 文件

- `dev/src/planner/planner-formatters.js`
- `dev/src/planner/planner-core.js`
- `dev/src/planner/README.md`
- `HANDOFF.md`
- `tasks/README.md`
- `tasks/V2-full-development-plan.md`
- `reports/README.md`
