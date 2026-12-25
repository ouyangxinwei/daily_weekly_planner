# WP-03i｜Company 共享 DOM 工厂复用

- 日期：2026-12-25（JST）
- 工作包：WP-03｜现有业务模块代码整理
- 状态：代码已写入；未测试、未构建、未运行页面
- 目标文件：[company-dom.js](../dev/src/company/shared/company-dom.js)
- 依据：当前 Recode 共享 DOM 工厂 [dom.js](../dev/src/platform/shared/dom.js) 与 Company 公共 DOM helper。

## 本批修改

Company 的 `el(tag, className, text)` 原先直接调用 `document.createElement()` 并设置 class/text。现在改为调用 Platform 的 `createElement(tag, attrs)` 创建节点，再由 Company wrapper 处理 text。

保留 Company 的既有接口与特殊文本语义：
- `el(tag, className, text)` 的参数顺序、导出名称和返回值不变。
- className 仍只在 truthy 时赋值。
- text 仍仅在参数不是 `undefined` 时赋值，并保留 `null` 转为空字符串、`false` 按 DOM textContent 原规则转成文本的行为。
- `button()`、`setOptions()`、`formField()` 等消费者继续调用 Company 原 helper，不需要改动。
- 共享工厂只承担节点创建与 class 属性设置；Company 特有的 locale、日期、表单和状态消息能力仍留在 Company 层。

## 边界

- 仅修改 `01ReCode/dev/src/company/shared/company-dom.js`。
- 不修改正式源码、Company 业务规则、DOM 结构、事件、数据/API、认证或存储。
- 未修改 Company 日期语义；不把 Company 专用日期规则合并到通用模块。
- 未执行测试、构建、页面验证或发布；不能据此宣称 Company 模块已验证。

## 后续

继续静态检查 Company 各子模块的 DOM / 文案 / 日期边界。只有参数语义和副作用确实一致时才复用共享能力；对业务专用 helper 保留模块所有权。随后继续 Planner 非存储层与全项目目录映射。
