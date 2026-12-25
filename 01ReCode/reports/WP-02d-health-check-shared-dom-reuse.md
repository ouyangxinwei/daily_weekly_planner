# WP-02d｜健康检查面板复用共享 DOM 工厂

- 日期：2026-12-25（JST）
- 工作包：WP-02｜Platform 公共能力
- 状态：代码已写入；未测试、未构建、未运行页面
- 目标文件：[health-check.js](../dev/src/platform/health-check.js)
- 共享能力：[shared/dom.js](../dev/src/platform/shared/dom.js)

## 本批修改

健康检查面板的 `render()` 原先在每次渲染时多次直接调用 `document.createElement()`，并分别设置 className 与 textContent。现在引入 Platform 的 `createElement()`，通过本地 `node(tag, className, value)` wrapper 统一创建节点。

保留原语义：
- `node()` 只在 className truthy 时赋值 className。
- 仅当 value !== undefined 时写入 textContent；null/false 等值继续遵循 DOM textContent 原生转换。
- 链接 href、target、rel 仍由原代码在节点创建后设置。
- render 的 DOM 层级、class、文本、追加顺序、空结果提示和状态统计均保持原样。
- 只调整健康检查结果列表的节点创建，不改检查执行顺序、数据读取、Supabase 只读检查、IndexedDB probe、Service Worker 检查、GitHub Actions 查询或日志记录。

## 边界

- 仅修改 `01ReCode/dev/src/platform/health-check.js`。
- 根目录正式版 `health-check.js` 保持只读。
- 不修改业务数据、API/RPC、认证、权限、存储 Key/schema 或部署流程。
- 未测试、未构建、未运行页面；不能据此宣称健康检查面板已验证。

## 后续

继续静态检查 Platform 和业务模块的 DOM 构造重复实现。对属性、事件或文本 coercion 不同的 helper 保留本地 wrapper，不为追求统一而改变行为。
