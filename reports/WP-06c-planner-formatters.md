# WP-06c｜Planner 日期格式化纯函数抽离

- 日期：2026-12-25（JST）
- 状态：代码已写入；未测试、未构建、未运行页面。
- 范围：仅 Planner 日期展示格式化；不涉及存储、同步、认证、备份、迁移或数据契约。

## 修改

新增 `dev/src/planner/planner-formatters.js`：
- `formatDueAt(value, locale)`：输出原有到期时间展示格式（月/日、小时/分钟）。
- `formatDateTime(value, locale)`：输出原有同步时间展示格式（年/月/日、小时/分钟/秒）。
- 两个函数均只接收值与 locale，不读取 DOM、全局状态、存储或网络。

更新 `dev/src/planner/planner-core.js`：
- 通过 ES Module import 引入两个格式化函数。
- 原 `formatDueAt()` 包装函数仍从 `PlannerI18n.locale()` 取得当前 locale。
- 原 `formatSyncTimestamp()` 仍先调用既有 `validSyncTimestamp()` 校验；无效时间仍使用原有 i18n 文案“暂无可用时间”。
- Intl.DateTimeFormat 的选项保持原样；格式化调用点与业务流程不变。

## 边界

- 本次抽离的是两个纯展示函数，不是 Planner 数据/同步域。
- `validSyncTimestamp`、同步比较、云端请求、LocalStorage、备份和状态管理均留在 Core。
- 正式 `src/planner/planner-core.js` 未修改；仅改动 `01ReCode/dev/src/planner/`。
- 未执行测试、语法检查、构建或页面验证；ES Module 引用与实际显示仍待集中验证。

## 后续

继续从 Planner Core 中识别不依赖存储/DOM/认证的纯格式化与展示辅助逻辑；遇到数据读写、云端接口、备份格式或身份权限即停止抽离并登记门禁。
