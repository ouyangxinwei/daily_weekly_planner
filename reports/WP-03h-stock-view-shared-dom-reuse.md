# WP-03h｜Stock View 复用共享 DOM 构造器

- 日期：2026-12-25（JST）
- 工作包：WP-03 业务模块代码整理
- 状态：代码已写入；未测试、未构建、未运行页面、未发布。
- 范围：仅修改 `01ReCode/dev/src/stock/stock-view.js`，正式源码保持只读。

## 本批实现

- Stock View 移除本地 `el(tag, className, value)` DOM helper。
- 改为导入 `platform/shared/dom.js` 的 `createElement` 并以 `el` 名称复用，保持当前调用形式。
- 标签名、className、动态文本 textContent、节点追加顺序与渲染逻辑不变。

## 边界

- 不修改股票数据、行情来源、缓存、计算、货币/百分比/日期格式、投资说明或 API。
- 不修改正式源码、正式入口或发布配置。

## 未执行事项

- 未运行测试、语法检查、构建、页面验证或发布。
- 仅完成静态 DOM helper 复用；不能据此声称运行正确或已验收。

## 后续

继续识别其他模块中语义完全等价的本地 DOM helper；对带有领域特化行为的 helper 不强行合并。
