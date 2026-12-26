# WP-03d / WP-06d｜模块生命周期诊断与 Planner HTML 转义复用

- 日期：2026-12-25（JST）
- 状态：代码已写入；未测试、未构建、未运行页面。
- 范围：模块注册表的诊断元数据（向后兼容追加）与 Planner Core 对现有共享 HTML 转义函数的复用。

## WP-03d｜模块生命周期诊断

更新 `dev/src/platform/module-registry.js`：
- 每个模块记录注册时间、首次启动时间、失败时间、最近动作时间。
- 记录最近生命周期动作（register/init/activate/deactivate）与最近错误消息。
- 缺失挂载点时记录 mount 失败原因与时间。
- 初始化 Promise 异常仍将模块状态置为 failed；异步成功只更新时间戳。
- activate/deactivate hook 异常记录错误，不改变模块整体 started 状态。
- `PlannerModules.list()` 在原有字段基础上追加诊断字段；原字段名称和值保持不变，未暴露 ctx 或凭据。

## WP-06d｜Planner HTML 转义复用

更新 `dev/src/planner/planner-core.js`：
- 删除 Core 内重复定义的 `escapeHtml()`。
- 改为导入已有共享实现 `platform/shared/html.js`。
- 该共享函数与原 Core 实现使用相同的空值处理、字符串转换和五类 HTML 实体映射。
- 所有原调用位置不变，继续对标题、分类、备注、URL 和打印文档等动态内容执行转义。

## 边界

- 未改变模块初始化顺序、挂载选择器、workspace 事件、业务 API 或模块激活规则。
- 未改变 Planner 数据、存储 Key、云同步、认证、备份或迁移。
- 仅修改 `01ReCode/dev/`；正式源码保持只读。
- 未运行测试、语法检查、构建或浏览器验证；新增诊断字段与模块加载路径待后续集中验证。
