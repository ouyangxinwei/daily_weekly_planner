# V10.73.32 入口切换恢复 — 2026-12-02

## 故障原因
V10.73.31 更新 `index.html` 时发生非预期的大段内容删除，文件从约21万字符缩短至约13.6万字符。管理员工作区导航脚本、子工作区脚本以及 `role-control.js`、`entry-flow.js` 的 script 引用一并丢失，导致首页个人／管理员入口按钮没有对应的事件监听器，无法进入登录流程。

## 修复方式
- 以 V10.73.29 已知完整的 `index.html` 为基础恢复全部页面结构和脚本。
- 只重新应用本次需要的窄范围改动：管理员导航增加第六个「测试画面」直接链接；移除旧的测试画面 iframe overlay 和系统维护中的旧入口。
- 恢复 `role-control.js`、`entry-flow.js`、管理员模块导航和子工作区脚本引用。
- `test-screens.html` 删除遗留 iframe embedded 模式及 postMessage 返回桥接，仅通过 `test-navigation.js` 的浏览器历史恢复返回原管理员页面实例。

## 保护范围
- 不修改登录认证、Supabase RPC、账号权限、数据库访问策略、个人数据和原有五个管理员模块业务逻辑。
- 不修改测试页面内部实验项目。

## 本次修改文件
- `index.html`：恢复完整主页面及脚本引用，保留第六个测试画面直达入口，删除旧 iframe overlay。
- `test-screens.html`：移除遗留 iframe 嵌入模式和 postMessage 返回事件。
- `VERSION`、`package.json`、`sw.js`：更新至 10.73.32 并刷新缓存标识。
- 三语 CHANGELOG、开发历史、管理员入口说明、功能说明和本交接文档。

## 验证
- 已检查 `entry-flow.js`、`role-control.js`、管理员导航和子工作区脚本引用均恢复。
- 已检查管理员导航有六个入口，测试画面为独立链接，旧 iframe overlay 已移除。
- 仍需实际浏览器确认个人入口、管理员入口登录，以及测试画面进入／返回。
