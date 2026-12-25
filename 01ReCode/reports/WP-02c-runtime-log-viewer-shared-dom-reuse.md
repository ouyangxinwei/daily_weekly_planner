# WP-02c｜运行日志面板复用共享 DOM 工厂

- 日期：2026-12-25（JST）
- 工作包：WP-02｜Platform 公共能力
- 状态：代码已写入；未测试、未构建、未运行页面
- 目标文件：[runtime-logs.js](../dev/src/platform/runtime-logs.js)
- 共享能力：[shared/dom.js](../dev/src/platform/shared/dom.js)

## 本批修改

运行日志面板原有私有 `node(tag, className, value)` helper 直接创建 DOM 节点。现在改为导入 Platform 共享 `createElement()` 创建节点，再保留本地 wrapper 处理文本赋值。

保留既有语义：
- `node()` 参数顺序、内部作用域和所有调用点不变。
- className 仍只在 truthy 时赋值。
- value 仍以 `value !== undefined` 为判断条件，再直接赋给 `textContent`；不把 null/false 等输入改成共享工厂的跳过语义。
- 日志面板 DOM 标签、class、节点顺序、事件、筛选、详情、导出及 AppLogger 调用均未调整。
- 新增的是静态 ES Module import，不新增依赖；共享 DOM 模块无初始化副作用。

## 边界

- 仅修改 `01ReCode/dev/src/platform/runtime-logs.js`。
- 根目录原始 `runtime-logs.js` 保持只读。
- 不改变日志字段、IndexedDB、日志筛选/导出、全局 API、存储或认证。
- 未测试、未构建、未运行页面；不能据此宣称日志面板已验证。

## 后续

继续检查 Platform 其余消费者是否存在语义相同的私有 DOM 工厂。若文本 coercion、属性处理或事件绑定语义不同，保留 wrapper，不强行统一。
