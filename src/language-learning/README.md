# Language Learning 模块（外语学习区）

| 项目 | 内容 |
|---|---|
| 模块 ID | `language-learning`（尚未接入模块注册表） |
| 负责人 | 待指定 |
| 职责 | 外语学习工作区：数据维护、筛选、托业题库、导入导出 |
| 文件 | `language-workspace.js`（`type="module"`，在 `index.html` 中带 `?v=` 缓存参数引入）、`language-workspace.css`（运行时由 JS 插入 `<link>`） |
| 挂载点 | 运行时在 `#app-shell > .top` 之后创建 `<section id="language-workspace-root">` |
| 使用的公共能力 | 工作区切换：`window.PlannerWorkspace` 和 `planner-workspace-change` 事件，由主系统 `workspace-shell.js` 提供 |
| 数据归属 | LocalStorage `personal-language-study-workspace:v1` 及其备份 `personal-language-study-workspace:v1:pre-v2-backup`；不访问 Supabase |
| 测试 | `tests/e2e/language-workspace.spec.js`、`tests/e2e/toeic-workspace.spec.js`；静态校验 `scripts/validate-v10.35.mjs`、`validate-v10.38.mjs` |

## 不再负责的事

从模块化框架第 3a 批（2026-12-10）起，**工作区切换由主系统负责**。本模块只在两种情况下重新渲染外语页面：收到 `planner-workspace-change` 事件且当前是外语工作区时，以及启动时当前已经是外语工作区时。不要在本模块里重新定义 `PlannerWorkspace`，也不要给工作区按钮绑定点击事件。设计见 [第三批设计方案](../../docs/modular-framework-batch3-design-2026-12-10.md) 第 4 节。
