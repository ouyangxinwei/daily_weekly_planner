# Language Learning 模块（外语学习区）

| 项目 | 内容 |
|---|---|
| 模块 ID | `language-learning`（第 8 批已接入模块注册表） |
| 负责人 | 项目所有者 |
| 职责 | 外语学习工作区：数据维护、筛选、托业题库、导入导出 |
| 文件 | `language-workspace.js`（`type="module"`，在 `index.html` 中带 `?v=` 缓存参数引入）、`language-workspace.css`（D4 起在 `index.html` 的 `<head>` 末尾静态引入，带 `data-lw-style`；模块不再自行插入） |
| 入口 | `window.PlannerModules.register({ id: 'language-learning', mount: '#language-workspace-root', init })`；没有注册表时按原方式在 DOM 就绪后调用 `init()` |
| 挂载点 | 主页面在共享头部 `#shared-workspace-header` 之后提供静态的 `<section id="language-workspace-root">`；如果页面上没有，`init()` 仍会在同一位置创建它 |
| 使用的公共能力 | 工作区：`ctx.workspace.current()`，取不到时回退到 `window.PlannerWorkspace`；重新进入外语工作区由注册表调用 `activate`（生命周期 L3，2026-12-10），只有不经过注册表的旧启动方式才自己监听 `planner-workspace-change`。本模块不使用 i18n（界面文字固定为中文） |
| 挂载点和错误上报（迁移 R1） | 通过注册表启动时使用 `ctx.root`，按 id 查找只留给没有注册表的启动方式。本地数据读取失败、已保存数据无法识别（`load`）、V1 迁移写回失败（`migrate`）、保存失败（`save`）时调用 `ctx.reportError` 写入 AppLogger，界面提示不变。导入无效 JSON 属于用户错误，不上报。见 [契约差异表与试点方案](../../docs/modular-framework-contract-gap-and-pilot-2026-12-10.md) §11 |
| 数据归属 | LocalStorage `personal-language-study-workspace:v1` 及其备份 `personal-language-study-workspace:v1:pre-v2-backup`；不访问 Supabase |
| 测试 | `tests/e2e/language-workspace.spec.js`、`tests/e2e/toeic-workspace.spec.js`；静态校验 `scripts/validate-v10.35.mjs`、`validate-v10.38.mjs`、`validate-module-registry.mjs` |

## 不再负责的事

从模块化框架第 3a 批（2026-12-10）起，**工作区切换由主系统负责**。本模块只在两种情况下重新渲染外语页面：从其他工作区切回外语时（注册表调用 `activate`，L3 起），以及启动时当前已经是外语工作区时。不要在本模块里重新定义 `PlannerWorkspace`，也不要给工作区按钮绑定点击事件。设计见 [第三批设计方案](../../docs/modular-framework-batch3-design-2026-12-10.md) 第 4 节。
