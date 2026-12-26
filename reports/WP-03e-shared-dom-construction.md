# WP-03e｜共享 DOM 构造复用

- 日期：2026-12-25（JST）
- 范围：`01ReCode/dev/src/platform/shared/dom.js`、Learning Meetings、Repository Management
- 目标：将两个业务模块中重复的 DOM 节点创建机制收敛到 Platform 公共层，减少实现分叉，并保持动态文本以 DOM text API 写入。

## 源码依据

- `dev/src/learning-meetings/meetings-view.js` 原本导出 `h(tag, attrs, children)`，负责创建元素、设置 text/className、绑定 on* 事件、设置普通属性并追加子节点。
- `dev/src/repository-management/repository-view.js` 的 `addOption`、`stat`、`pill`、`button` 分别重复执行同类 DOM 创建、文本赋值、属性赋值和事件绑定。
- Repository Management 的动态列表本身使用 `textContent` 构造；本批不改变其列表渲染或静态 SHELL 模板。

## 实施内容

1. 新增 `platform/shared/dom.js`，将原 Learning Meetings `h()` 的节点构造语义提取为 `createElement()`。
2. Learning Meetings 改为导入共享函数并以原名称 `h` 继续导出，既有调用点和入口导入不变。
3. Repository Management 的四个小型 DOM helper 改为复用共享函数，保留原有节点类型、class、文本、事件和 append 顺序。

## 兼容与安全边界

- `text` 仍写入 `textContent`，不将业务文本拼接进 HTML。
- `on*` 属性仍注册为事件监听器；普通属性仍通过 `setAttribute` 设置；false/null/undefined 仍跳过。
- 不改变模块 API、业务字段、存储 Key、云端请求、认证、导入导出格式或 CSS。
- 只修改 Recode 工作区；正式源码和正式入口保持只读。

## 未执行事项

- 未运行测试、语法检查、构建或页面验证。
- 未访问远程 API、数据库、生产环境；未部署或发布。
- 因未测试，不能将本批描述为已验证或可运行。

## 文件

- `dev/src/platform/shared/dom.js`
- `dev/src/learning-meetings/meetings-view.js`
- `dev/src/repository-management/repository-view.js`
- `dev/src/platform/README.md`
- `HANDOFF.md`
- `tasks/README.md`
- `reports/README.md`
