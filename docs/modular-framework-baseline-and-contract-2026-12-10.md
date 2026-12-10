# 模块化框架重构：阶段 0 基线核对与阶段 1 最小接入契约方案（2026-12-10）

- 状态：**第 1～11a 批（含 3a、3b、10a、10b）均已通过用户页面验收，10 个模块都已接入；Planner 第 11b 批已实施，用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果），见 [Planner 接入设计方案](modular-framework-planner-design-2026-12-10.md) 第 10 节**
- 依据：[新一轮模块化框架重构总方案与交接说明](modular-framework-refactoring-handoff-2026-12-10.md) 第 5、9 节
- 核对对象：`main` @ `a7a3f77121fa88d9a245f6f93afd3a9b9a640bc4`
- 用户已确认：本轮只做阶段 0 和阶段 1 方案；试点模块选 **Weather**，Planner 等第 6～10 批页面验收完成后再接入
- 核对方式：静态读代码，用 grep 统计全局对象、事件、存储 key 和后端调用。没有运行页面、E2E 或数据库查询

## 1. 基线核对结果

| 项目 | 结果 |
|---|---|
| `main` HEAD | `a7a3f77`（本地已 fast-forward 同步） |
| `Code_Refactoring_BK261209` | `15db8568865113c6a4d1167640c058dd8c578992`，与文档一致，只读核对 |
| `Code_Refactoring_BK261210` | `e6094224734b403866f61ca84693d7bc17553192`，与文档一致，只读核对 |
| 服务端保护 | **未完成**：两条备份分支仍未在 GitHub 上配置阻止删除，需管理员在 Settings → Rules → Rulesets 设置。本轮未处理，也不能代为处理 |

## 2. 与《现有业务模块盘点》的差异

盘点文档的大部分结论仍然成立：`index.html` 550 行，20 个外部脚本，6 个 `<style>`，`src/` 下 10 个模块目录。新发现或需要更正的点如下：

| # | 发现 | 影响 |
|---|---|---|
| D1 | **工作区切换在业务模块里实现**：`window.PlannerWorkspace` 和 `planner-workspace-change` 事件由 `src/language-learning/language-workspace.js` 定义和派发（约第 917 行） | 主系统能力放在了 Language Learning 模块里。改 Language Learning 可能影响所有模块的切换 |
| D2 | **认证上下文在 Planner 模块里实现**：`window.PlannerCompanyContext` 由 `src/planner/planner-core.js` 定义，`planner-auth-change` 事件也由它派发 | Company、Diary、Repository Management、Learning Meetings 实际依赖 Planner 的内部文件 |
| D3 | **`sw.js` 的 `APP_FILES` 硬编码了每个模块的 JS/CSS 路径** | 新增或移动模块文件时，除 `index.html` 外还必须改 `sw.js`；盘点文档没有列出这一点（2026-12-10 更新：仍需手动维护，但 `validate-module-registry.mjs` 已加检查——页面加载的文件、ES 模块导入和运行时插入的样式表都必须在 `APP_FILES` 中，否则校验失败。） |
| D4 | Language Learning 的 CSS 不在 `index.html` 引用，而是由 JS 在运行时插入 `<link>` | 各模块 CSS 的加载方式不统一（2026-12-10 更新：外语学习样式表已改为 `index.html` 静态引入，放在 `<head>` 末尾以保持原来的层叠顺序。） |
| D5 | Weather 不使用 i18n，界面文字是写死的中文；Stock 使用 `PlannerI18n` | 公共能力是可选的，与总方案一致；但多语言支持需要逐模块记录（2026-12-10 更新：Weather 已支持中、英、日三种语言，见[契约差异表与试点方案](modular-framework-contract-gap-and-pilot-2026-12-10.md) §16。） |
| D6 | Agent、Stock 没有专用 E2E（与盘点一致）；Weather 有 `weather-dashboard.spec.js`（3 个用例），但 CI 中没有 Weather 相关的静态校验 | 试点时可以直接复用现有 Weather E2E（2026-12-10 更新：Stock 已有 `stock-dashboard.spec.js`，Agent 新增 `agent-workspace.spec.js`，两者都尚未在 CI 中运行。） |

## 3. 现有主系统机制（事实）

| 机制 | 现在由谁提供 | 使用方 |
|---|---|---|
| 多语言 `window.PlannerI18n` 和 `planner-language-change` 事件 | `i18n.js` | Planner、Diary、Company、Repository Management、Learning Meetings、AI Management、Stock |
| 认证 `window.PlannerCompanyContext` 和 `planner-auth-change` 事件 | `planner-core.js`（D2） | Company、Diary、Repository Management、Learning Meetings |
| 工作区切换 `window.PlannerWorkspace` 和 `planner-workspace-change` 事件 | `language-workspace.js`（D1） | AI Management、Company |
| 角色 `window.PlannerRole` | `role-control.js` | 入口流程、管理员导航 |
| 日志 `window.AppLogger` | `logger.js` | Planner |
| 启动时恢复工作区和角色 | `index.html` 第 99 行的内嵌脚本，读取 `personal-planner:active-workspace:v1` 和 `planner:user_role` | 全局 |
| 脚本加载顺序 | `index.html` 第 388～424 行：普通脚本、`defer` 和 `type="module"` 混用 | 全局 |
| 离线缓存清单 | `sw.js` 中的 `APP_FILES`（D3） | 全局 |

各模块的数据归属（存储 key 和后端调用）：

| 模块 | LocalStorage key | 后端 |
|---|---|---|
| Planner | `personal-planner:v1` 等 8 个 `personal-planner:*` key | Supabase（同步）、GitHub API（版本检查） |
| Diary | — | RPC `planner_diary_*`（6 个） |
| Language Learning | `personal-planner:active-workspace:v1`（系统级 key） | — |
| Learning Meetings | `planner:learning_meetings` | 无（company-api 路由已保留但未使用） |
| Company / Repository Management | — | Edge Function `company-api` |
| AI Management | `planner:ai-work-management:v1` | — |
| Agent | — | Edge Function `agent-api` |
| Stock | `planner:stock-dashboard:v1` | Edge Function `stock-market-api` |
| Weather | `planner:weather-dashboard:v2` | 公共 API Open-Meteo |

## 4. Planner Domain 重构的验收状态

第 1～5 批已由用户确认通过。第 6～10 批已提交，Playwright 34/34 通过，页面验收已由用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果；验收清单见[过程记录第 8 节](planner-domain-refactoring-log-2026-12-10.md#8-待用户页面验收)）。因此本轮不选 Planner 作试点，也不继续做 Planner 拆分。

## 5. 最小模块接入契约（草案）

原则：在现有全局对象和事件的基础上**补一层很薄的约定**。不引入框架和构建，不改现有事件名、存储 key 或数据格式。

### 5.1 模块注册

新增一个很小的主系统脚本 `module-registry.js`，提供 `window.PlannerModules`：

```js
window.PlannerModules.register({
  id: 'weather',                 // unique, kebab-case
  name: '天气',
  owner: '<负责人>',
  mount: '#weather-dashboard',   // mount point provided by the host page
  init(ctx) {},                  // called once when the mount point exists
  // optional (lifecycle L1): workspace: 'plan' | 'language' | 'company' | 'ai', activate(ctx), deactivate(ctx)
});
```

- **生命周期（L1，2026-12-10 实施）：** `init` 每次页面加载最多运行一次。声明了 `workspace` 的模块，在切回该工作区时由注册表调用 `activate(ctx)`，离开时调用 `deactivate(ctx)`；首次启动不调用；钩子出错按 `activate` / `deactivate` 上报，状态保持 `started`。不提供 `destroy`。详见[模块生命周期设计](modular-framework-lifecycle-design-2026-12-10.md) §3。原草案中的 `show` / `hide` / `destroy` 由此取代。

- 注册表只负责三件事：在挂载点存在时调用一次 `init`；捕获并报告模块错误；列出已注册模块，供健康检查和调试使用。
- `ctx` 只暴露主系统公开的能力：`ctx.root`（挂载点元素）、`ctx.i18n`（可选，即 `PlannerI18n`）、`ctx.logger`（可选，即 `AppLogger`）、`ctx.reportError(err)`。
- 未接入注册表的旧模块保持原样运行，以后逐个接入。
- **可选项 `startNow: true`（第 11a 批补充）：** 挂载点已经存在时，在 `register()` 内同步调用 `init`，不等 `DOMContentLoaded`；挂载点不存在时，仍按默认规则等待。只用于“页面主体、其他脚本依赖其执行时机”的模块，目前只有 Planner 使用。其他模块不要使用，见 [Planner 接入设计方案](modular-framework-planner-design-2026-12-10.md) 第 3、4 节。

### 5.2 挂载点和显示

- 主系统在 `index.html` 提供一个挂载点（固定 ID）。模块只在 `ctx.root` 内部查找和修改 DOM，不跨出挂载点。
- 显示和隐藏暂时沿用现有的 `data-workspace` 和 CSS 规则；`show`/`hide` 钩子是可选的，等有模块真正需要时再启用。

### 5.3 公共事件（沿用，不改名）

| 事件 | 含义 | 后续归属 |
|---|---|---|
| `planner-language-change` | 语言已切换 | 主系统（`i18n.js`） |
| `planner-auth-change` | 登录状态变化 | 主系统，最终从 `planner-core.js` 移出（D2，不在本轮范围） |
| `planner-workspace-change` | 工作区已切换 | 主系统，最终从 `language-workspace.js` 移出（D1，不在本轮范围） |

### 5.4 数据归属

- 每个模块在自己的 README 中列出它使用的 LocalStorage key、表、RPC 和 Edge Function。只能读写自己名下的 key；读取系统级 key 时只读。
- 不修改现有任何 key 或数据格式。

### 5.5 错误报告

模块抛出的异常由注册表捕获，再通过 `ctx.reportError` 写入 `AppLogger`（若存在），否则写入 `console.error`。一个模块出错不影响其他模块启动。

**方案 B 补充（2026-12-10，见[契约差异表与试点方案](modular-framework-contract-gap-and-pilot-2026-12-10.md) §8）：**
- 挂载点不存在：状态仍为 `missing-mount`，同时上报一条错误（动作名 `mount`，消息含选择器），不再静默。
- `init` 返回 Promise 且被拒绝：状态从 `started` 改为 `failed` 并上报（动作名 `init`）。不返回 Promise 的模块，内部异步失败仍需自己调用 `ctx.reportError`。
- `ctx.reportError(error, action?)`：可选第二个参数写明出错的步骤（如 `refresh`），记录为 AppLogger 的函数名；省略时为 `init`。

### 5.6 模块交付物

每个接入的模块提供一份 `src/<module>/README.md`，内容包括：职责、负责人、入口与挂载点、依赖的公共能力、数据归属、测试位置和运行方式、已知问题。

## 6. 公共资源清单（第一版）

| 资源 | 文件 | 状态 |
|---|---|---|
| 多语言 | `i18n.js`（`PlannerI18n`） | 可用 |
| 日志 | `logger.js`（`AppLogger`） | 可用 |
| 日志管理界面 | `runtime-logs.js` | 系统功能，模块不直接调用 |
| 健康检查 | `health-check.js` | 系统功能 |
| 认证上下文 | `PlannerCompanyContext`（位于 `planner-core.js`） | 可用，但位置不对（D2） |
| 工作区切换 | `PlannerWorkspace`（位于 `language-workspace.js`） | 可用，但位置不对（D1） |
| 角色 | `role-control.js`（`PlannerRole`） | 主系统内部使用 |
| 工作区头部样式 | `workspace-header.css` | 公共样式候选 |

## 7. 试点：Weather

**选它的理由：**
- 依赖最少：不使用 i18n、认证和工作区事件，只依赖 `#weather-dashboard` 挂载点和 `DOMContentLoaded`；
- 已有 3 个 E2E 用例，覆盖渲染、缓存复用、手动刷新和离线回退；
- 代码只有一个 JS 和一个 CSS，出问题时回滚成本最低。

**第一批（需用户批准后才开始）：**

| 项目 | 内容 |
|---|---|
| 目标 | 验证注册表能接入一个模块，且用户可见行为完全不变 |
| 拟改文件 | 新增 `module-registry.js`（以及给它的一个 `validate-*.mjs` 静态校验）；`src/weather/weather-dashboard.js` 改为通过 `PlannerModules.register` 启动；新增 `src/weather/README.md`；`index.html` 在 Weather 脚本前引入注册表；`sw.js` 的 `APP_FILES` 加入注册表并更新 `CACHE_NAME` |
| 不改 | Weather 界面、文案、存储 key `planner:weather-dashboard:v2`、API、CSS；其他 9 个模块 |
| 风险 | 脚本加载顺序：注册表必须在 Weather 之前加载；SW 缓存：新文件需要加入缓存清单并升级缓存名，否则离线时可能找不到注册表 |
| 验证 | `tests/e2e/weather-dashboard.spec.js`（3 个用例）、新校验脚本、`node --check`、现有 CI 静态校验，以及用户在页面上查看天气区块 |
| 回滚 | 还原该批次提交即可，不涉及数据 |

试点通过后，下一批候选是 Stock（使用 i18n，可以验证 `ctx.i18n`；需要先补 E2E）。

## 8. 待用户确认的事项

1. 是否同意第 5 节的契约草案，包括注册表名 `window.PlannerModules` 和文件名 `module-registry.js`。
2. 是否批准第 7 节的第一批范围。
3. D1、D2（工作区切换和认证不在主系统里）是否在 Weather 和 Stock 试点之后再单独立项处理。这两项影响面大，本方案建议不放进试点批次。
4. 两条备份分支的服务端保护需要你或管理员在 GitHub 上设置。
5. Planner 第 6～10 批页面验收：完成后再决定 Planner 何时接入。

## 9. 方案阶段验证记录

| 项目 | 结果 |
|---|---|
| 代码改动 | 无（方案阶段） |
| 文档相对链接检查 | 通过：本文、交接文档、docs/README.md 中的相对链接均可解析（0 个断链） |
| E2E 和页面验证 | 未执行，本轮只改文档 |
| GitHub Actions 和 Pages | 未检查 |

## 10. 第一批实施记录：Weather 试点（2026-12-10）

用户已回复“开始第一批”，批准了第 7 节的范围。第 8 节其余事项（命名、D1/D2 的处理时机、备份保护、Planner 验收）仍按原状态等待处理。

**变更文件**

| 文件 | 改动 |
|---|---|
| `module-registry.js`（新增） | 主系统注册表 `window.PlannerModules`（只读对象），提供 `register` 和 `list`。DOM 就绪且挂载点存在时调用一次 `init(ctx)`；`ctx` 包含 `id`、`root`、`i18n`、`logger`、`reportError`。模块出错时写入 `AppLogger.error`（没有则用 `console.error`），不影响其他模块。状态有 `registered`、`started`、`failed`、`missing-mount` |
| `src/weather/weather-dashboard.js` | 只改了最后的启动语句：有注册表时用 `PlannerModules.register({id:'weather',mount:'#weather-dashboard',init})` 启动，否则回退为原来的 `DOMContentLoaded` 启动。业务代码、文案、存储 key 和 API 都没改 |
| `src/weather/README.md`（新增） | 模块说明，内容按第 5.6 节要求 |
| `index.html` | 在 Weather 脚本前一行引入 `./module-registry.js` |
| `sw.js` | `APP_FILES` 加入 `./module-registry.js`；`CACHE_NAME` 改为 `daily-weekly-planner-v10-73-44-module-registry-weather-pilot` |
| `scripts/validate-module-registry.mjs`（新增） | 静态检查加载顺序、SW 缓存清单、Weather 注册调用和存储 key；并在模拟 DOM 中测试注册表行为：传入 ctx、出错隔离、缺少挂载点、重复 ID 和非法 ID、等待 `DOMContentLoaded` |
| `.github/workflows/validate-v10.13.yml` | 增加 `node --check module-registry.js`、`node --check src/weather/weather-dashboard.js` 和 `node scripts/validate-module-registry.mjs` |

**没做的事：** 其他 9 个模块、Weather 的界面和数据、VERSION 和 CHANGELOG（不是正式发布）。D1/D2 不在本批范围。

**验证**

| 项目 | 结果 |
|---|---|
| CI 静态校验命令（本地逐条执行 workflow 中的 `node --check` 和 `node scripts/...`） | 85/85 通过 |
| `scripts/validate-*.mjs` 全量（含新增脚本） | 全部通过，0 失败 |
| `tests/e2e/weather-dashboard.spec.js` | **未执行**：按惯例不在本地跑浏览器 E2E |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：打开首页，确认底部的“东京 · 横滨天气”区块正常显示 2 个城市、14 张日卡；点击“立即刷新”后状态更新；控制台没有 `PlannerModules` 报错。可以在控制台执行 `PlannerModules.list()`，应看到 `weather` 的状态为 `started` |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及用户数据。

**下一步：** 已于 2026-12-10 进入第二批，见第 11 节。

## 11. 第二批实施记录：Stock 试点（2026-12-10）

用户确认第一批页面验收通过，并回复“开始第二批”。本批要验证的契约能力是 `ctx.i18n`，也就是模块通过注册表拿到主系统多语言能力，而不是直接读全局对象。

**变更文件**

| 文件 | 改动 |
|---|---|
| `src/stock/stock-dashboard.js` | 启动方式改为 `PlannerModules.register({ id: 'stock', mount: '#stock-dashboard', init })`；没有注册表时回退到原来的启动方式。`init(ctx)` 保存 `ctx.i18n`，`copy()` 改为 `(i18n \|\| window.PlannerI18n)?.getLanguage?.()`。文案、存储 key、API、渲染逻辑和语言事件监听都没改 |
| `src/stock/README.md`（新增） | 模块说明 |
| `tests/e2e/stock-dashboard.spec.js`（新增） | 3 个用例：通过注册表启动并渲染 7 张卡片，且 `PlannerModules.list()` 中 weather 和 stock 都是 `started`；中、英、日切换时标题跟着变；API 失败时回退到缓存 |
| `scripts/validate-module-registry.mjs` | 新增 Stock 静态检查：加载顺序（i18n → 注册表 → Stock）、注册调用、`ctx.i18n` 的使用、存储 key 和 API 未变、E2E 文件存在 |
| `sw.js` | `CACHE_NAME` 改为 `daily-weekly-planner-v10-73-45-module-registry-stock-pilot`，因为 Stock 的 JS 改了 |
| `.github/workflows/validate-v10.13.yml` | 新增 `node --check src/stock/stock-dashboard.js` |

**没做的事：** `module-registry.js` 和 `index.html` 都没改（第一批已经提供了需要的能力和加载顺序）；其他 8 个模块没动；VERSION 和 CHANGELOG 没更新。

**验证**

| 项目 | 结果 |
|---|---|
| CI 静态校验命令（本地逐条执行） | 86/86 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| `tests/e2e/stock-dashboard.spec.js` | **未执行**：按惯例不在本地跑浏览器 E2E。这个文件是新写的，从没跑过，第一次运行可能还需要调整选择器或文案断言 |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：首页底部“美股七巨头”显示 7 张卡片；切换语言（中/英/日）后标题和按钮文案跟着变；控制台执行 `PlannerModules.list()`，`stock` 和 `weather` 的状态都应为 `started` |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及用户数据。

**试点小结和下一步：** 两个试点已经验证了注册表的三项能力：注册和启动、挂载点、`ctx.i18n`。尚未验证的是认证（`planner-auth-change` 和 `PlannerCompanyContext`）以及工作区切换，也就是第 2 节的 D1 和 D2。这两项都要先把系统能力从业务模块中移出来，影响面大，建议第二批验收通过后单独立项设计，而不是直接接入下一个模块。

**进展：** 用户确认第二批验收通过，并要求开始第三批设计。设计见 [第三批设计方案](modular-framework-batch3-design-2026-12-10.md)。

## 12. 第 4 批实施记录：AI Management 接入注册表（2026-12-10）

第三批（3a、3b）都已通过页面验收，用户回复“开始下一批”。按总方案阶段 4“逐模块推广”，本批选 AI Management，原因有三：
- 它是唯一既用 `PlannerI18n` 又用 `PlannerWorkspace` 的模块，正好验证 3a 新增的 `ctx.workspace` 在真实模块中可用；
- 不涉及登录和云端；
- 有现成的 E2E。

**变更文件**

| 文件 | 改动 |
|---|---|
| `src/ai-management/ai-management-workspace.js` | 原本在脚本顶层执行的副作用，全部移进 `init(ctx)`：5 个 `root` 监听、3 个 `window` 监听，以及 `load();render();`。函数定义和状态仍在顶层。启动方式改为 `PlannerModules.register({id:'ai-management',mount:'#aiwm-app',init})`，没有注册表时直接调用 `init()`。`tr()` 改为优先用 `ctx.i18n`，工作区判断改为优先用 `ctx.workspace`，两者都保留全局对象作为回退。存储 key、schema、界面和业务逻辑都没改 |
| `src/ai-management/README.md`（新增） | 模块说明 |
| `scripts/validate-module-registry.mjs` | 新增第 4 批检查：<br>- 注册调用；<br>- `ctx.i18n` 和 `ctx.workspace` 的使用；<br>- 存储 key 未变；<br>- `init` 之前没有监听或渲染 |
| `sw.js` | `CACHE_NAME` 改为 `daily-weekly-planner-v10-73-48-ai-management-registry` |
| `.github/workflows/validate-v10.13.yml` | 新增 `node --check src/ai-management/ai-management-workspace.js` |

**启动时机：** 脚本仍带 `defer`，执行时 `readyState` 已经是 `interactive`，注册表会立即调用 `init`，所以启动时机和原来一样。

**唯一的行为差异：** 原来 `load()` 或 `render()` 在顶层抛出异常时，会变成未捕获错误；现在由注册表捕获，写入日志，模块状态为 `failed`。用户能看到的界面没有变化。

**验证**

| 项目 | 结果 |
|---|---|
| CI 静态校验命令（本地逐条执行） | 89/89 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| E2E：`ai-management-workspace.spec.js` | **未执行**：按惯例本地不跑 |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 切到 AI 工作区，工具列表正常；<br>2. 新增、编辑工具，修改评分，隐藏工具，搜索、筛选、排序都正常；<br>3. 导出 JSON 后再导入，结果正常；<br>4. 切换中/英/日后界面文字跟着变；<br>5. 切到其他工作区再切回 AI，内容正常；<br>6. 在控制台执行 `PlannerModules.list()`，`ai-management` 的状态为 `started` |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及数据。

**接入进度：** 已接入 3 个模块（weather、stock、ai-management），还有 7 个未接入（Planner、Diary、Language Learning、Learning Meetings、Company、Repository Management、Agent）。下一批建议接入 Learning Meetings 或 Diary，用来验证 `ctx.auth`，以及模块如何响应 `planner-auth-change`。

## 13. 第 5 批实施记录：Diary 接入注册表并使用 `ctx.auth`（2026-12-10）

第 4 批页面验收通过后，用户回复“开始下一批”。本批选择 Diary：它是第一个通过 `getAuth()` 调用云端 RPC 的模块，可以验证 3b 新增的 `ctx.auth`。Learning Meetings 只监听 `planner-auth-change`，不调用 `getAuth()`，验证不到这一点。

**实施中发现的问题：** `development-diary.spec.js` 等 6 个 E2E 用例会在页面加载后覆盖 `window.PlannerCompanyContext`，用来注入测试凭据。3b 版本的 `ctx.auth.getAuth` 直接指向 `PlannerAuth.getAuth`，这种覆盖对它不起作用：模块改用 `ctx.auth` 之后，E2E 会拿到真实的未登录状态，测试会失败。

**处理：** 本批把 `ctx.auth.getAuth()` 改为**每次调用时**读取兼容别名 `PlannerCompanyContext.getAuth()`，别名不存在时再回退到 `PlannerAuth.getAuth()`。正常运行时别名本来就转调 `PlannerAuth`，结果相同；测试覆盖别名后，覆盖仍然有效。测试文件不用改。以后如果 E2E 改为通过 `PlannerAuth` 注入凭据，可以把 `ctx.auth` 直接指回 `PlannerAuth`。

**变更文件**

| 文件 | 改动 |
|---|---|
| `src/diary/diary.js` | 原来在 `DOMContentLoaded` 回调里做的启动（按钮绑定、模式切换、语言和登录事件监听）改为 `init(ctx)`，通过 `PlannerModules.register({id:'diary',mount:'#development-diary',init})` 启动；没有注册表时仍在 `DOMContentLoaded` 后调用 `init()`。多语言改为 `(i18n\|\|window.PlannerI18n)`，登录信息改为 `(authApi\|\|window.PlannerCompanyContext)?.getAuth?.()`。RPC、界面、`window.DevelopmentDiary` 都没改 |
| `module-registry.js` | `ctx.auth.getAuth` 改为每次调用时读取兼容别名（见上）；`ctx.auth` 仍只提供 `getAuth` 和 `isSignedIn` |
| `src/diary/README.md`（新增） | 模块说明 |
| `scripts/validate-module-registry.mjs` | 新增第 5 批检查：<br>- 注册调用；<br>- 使用 `ctx.i18n`/`ctx.auth`；<br>- 6 个 RPC 名称未变；<br>- 有注册表时不再自行启动。<br>3b 中对 `ctx.auth` 写法的精确断言改为：`ctx.auth` 存在，且注册表不暴露登录、退出和派发事件的方法。<br>另外在 vm 中验证：`ctx.auth` 只有两个方法，并且在运行中覆盖别名后，`getAuth()` 返回覆盖后的结果 |
| `sw.js` | `CACHE_NAME` 改为 `daily-weekly-planner-v10-73-49-diary-registry` |
| `.github/workflows/validate-v10.13.yml` | 新增 `node --check src/diary/diary.js` |

**启动时机：** `diary.js` 是普通脚本，加载时 `readyState` 为 `loading`，注册表会等到 `DOMContentLoaded` 再调用 `init`，和原来一样。

**验证**

| 项目 | 结果 |
|---|---|
| CI 静态校验命令（本地逐条执行） | 90/90 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| E2E：`development-diary.spec.js` | **未执行**：按惯例本地不跑。本批的别名设计就是为了让它不用修改也能继续通过 |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 登录后，在计划工作区点“开发日记”，本周记录正常加载；<br>2. 上一周、下一周、今天、日视图正常；<br>3. 搜索和分类筛选正常；<br>4. 新增、编辑、删除日记正常；<br>5. 切换中/英/日后文字跟着变；<br>6. 在日记模式下退出再登录，日记会重新加载；<br>7. 控制台执行 `PlannerModules.list()`，`diary` 的状态为 `started` |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及数据。

**接入进度：** 已接入 4 个模块（weather、stock、ai-management、diary），还有 6 个未接入：Planner、Language Learning、Learning Meetings、Company、Repository Management、Agent。注册表的 4 项上下文能力（`root`、`i18n`、`workspace`、`auth`）都已在真实模块中用过。

## 14. 第 6 批实施记录：Learning Meetings 接入注册表（2026-12-10）

第 5 批页面验收通过后，用户回复“开始下一批”。本批选 Learning Meetings，原因有三：
- 只用到本地存储和 `ctx.i18n`，不调用 `getAuth()`；
- 对外接口 `PlannerLearningMeetings` 会被 `planner-core.js` 直接调用，可以借此验证“模块对外接口在脚本加载时就定义好，启动副作用放进 `init`”这种拆法；
- 推送后，`learning-meetings-smoke.yml` 会自动跑冒烟 E2E（更正：完整的 `learning-meetings.spec.js` 只在手动触发 `validate-v10.13.yml` 时运行，见第 15 节）。

**变更文件**

| 文件 | 改动 |
|---|---|
| `src/learning-meetings/learning-meetings.js` | 原来在脚本顶层执行的 4 个事件绑定改为在 `init(ctx)` 中执行：入口按钮、工作区按钮的关闭、`planner-auth-change`、`planner-language-change`。启动方式改为 `PlannerModules.register({ id: 'learning-meetings', mount: '#learning-meetings-workspace', init })`，没有注册表时直接调用 `init()`。`lang()` 改为优先用 `ctx.i18n`。`window.PlannerLearningMeetings` 仍在脚本加载时定义，不放进 `init`。存储 key、界面和业务逻辑都没改 |
| `src/learning-meetings/README.md`（新增） | 模块说明 |
| `scripts/validate-module-registry.mjs` | 新增第 6 批检查：注册调用、`ctx.i18n`、存储 key 未变、对外接口定义在 `init` 之外且早于注册、顶层没有事件绑定 |
| `sw.js` | `CACHE_NAME` 改为 `daily-weekly-planner-v10-73-50-learning-meetings-registry` |

**启动时机差异（需要验收确认）：** `learning-meetings.js` 是普通脚本，原来在脚本执行时就绑定事件；现在由注册表在 `DOMContentLoaded` 后绑定。因此，点击工作区按钮时，“关闭学习会议”这个处理现在排在 `workspace-shell.js` 的切换处理**之后**，原来排在之前。两者都在同一次点击中完成，预计用户看不出差别；如果验收发现切换工作区时学习会议界面有残留，原因就在这里。

**验证**

| 项目 | 结果 |
|---|---|
| CI 静态校验命令（本地逐条执行） | 90/90 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| E2E：`learning-meetings.spec.js`、`learning-meetings-smoke.spec.js` | 本地未执行。**更正（第 7 批时核对）：** 推送 `115a1d3` 后，GitHub Actions 的 “Learning Meetings Playwright Smoke” 自动运行并**通过**（success）。`learning-meetings.spec.js` 属于只能手动触发的 `validate-v10.13.yml`，没有运行 |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 在计划工作区点“学习会议”，列表正常；<br>2. 新增、编辑、删除会议，以及筛选、导出 .ics 都正常；<br>3. AI 解析助手按月导入正常，JSON 导入导出正常；<br>4. 打开学习会议后切到其他工作区，学习会议会关闭，没有残留；<br>5. 打开学习会议后点击计划模块按钮（比如“日记”），学习会议会关闭；<br>6. 切换中/英/日时文字跟着变；<br>7. 退出登录时学习会议会关闭；<br>8. 在控制台执行 `PlannerModules.list()`，`learning-meetings` 的状态为 `started` |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及数据。

**接入进度：** 已接入 5 个模块（weather、stock、ai-management、diary、learning-meetings），还有 5 个未接入：Planner、Language Learning、Company、Repository Management、Agent。剩下的模块要么规模大（Planner、Company），要么有自己的启动方式（Language Learning 是 `type="module"`，Repository Management 和 Agent 用 `defer`）。建议下一批先接入 Repository Management 或 Agent。

## 15. 第 7 批实施记录：Repository Management 接入注册表（2026-12-10）

第 6 批页面验收通过后，用户回复“开始下一批”。本批选 Repository Management，而不是 Agent，原因有三：
- 它是第二个使用 `ctx.auth` 的模块，而且采用 `defer` 加载，可以验证 `defer` 脚本接入注册表的写法；
- 它有两个专用 E2E；
- Agent 目前没有任何 E2E。

**变更文件**

| 文件 | 改动 |
|---|---|
| `src/repository-management/repository-management.js` | 原来在脚本顶层执行的 15 行事件绑定（第 177～191 行：按钮、表单、筛选、语言和登录事件、对话框关闭）改为在 `init(ctx)` 中执行。启动方式改为 `PlannerModules.register({id:'repository-management',mount:'#repository-management-dialog',init})`，没有注册表时直接调用 `init()`。`lang()` 改为优先使用 `ctx.i18n`，`auth()` 改为优先使用 `ctx.auth`，两者都保留全局对象作为回退。API、项目地址校验、界面和业务逻辑都没改 |
| `src/repository-management/README.md`（新增） | 模块说明 |
| `scripts/validate-module-registry.mjs` | 新增第 7 批检查：注册调用、`ctx.i18n` 和 `ctx.auth` 的使用、API 未变、`init` 之前没有事件绑定 |
| `sw.js` | `CACHE_NAME` 改为 `daily-weekly-planner-v10-73-51-repository-management-registry` |

**启动时机：** 脚本带 `defer`，执行时 `readyState` 已经是 `interactive`，注册表会立即调用 `init`，和原来一样。

**更正之前的说法：** 本批核对 GitHub Actions 时发现，`.github/workflows/validate-v10.13.yml` **只能手动触发**（`workflow_dispatch`），推送时不会自动运行。因此：
- 前几批写的“CI 静态校验命令”，指的是这个工作流里的命令，由我在本地逐条执行，并不是 CI 自动运行的结果；
- 第 6 批写的“`learning-meetings.spec.js` 会在 CI 中运行”是错的，已在第 14 节更正。推送时自动运行的是 `learning-meetings-smoke.yml`；
- 已核对的 Actions 结果：`115a1d3` 和 `710e640` 的 “Learning Meetings Playwright Smoke” 都是 **success**；`115a1d3`、`b45ac83`、`8a09edb`、`710e640` 的 “pages build and deployment” 都是 **success**。

**验证**

| 项目 | 结果 |
|---|---|
| `validate-v10.13.yml` 中的静态命令（本地逐条执行） | 90/90 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| E2E：`repository-management-navigation.spec.js`、`repository-management-bulk-clear.spec.js` | **未执行**：本地按惯例不跑；它们所在的工作流只能手动触发 |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 以管理员身份登录后打开“仓库管理”，列表能正常从云端读取；<br>2. 新增、编辑、删除仓库正常；<br>3. 搜索，以及分类、状态、标签筛选正常；<br>4. 导出 JSON，再导入（含预览和确认）正常；<br>5. 清空功能正常（注意：会删除云端数据，可以先导出备份，或只在测试账号上试）；<br>6. 切换中/英/日后文字跟着变；<br>7. 打开对话框后退出登录，会提示重新打开；<br>8. 在控制台执行 `PlannerModules.list()`，`repository-management` 的状态为 `started` |
| GitHub Actions（本批推送后） | 第 8 批时核对：`41e2887` 的 “pages build and deployment” 为 success；该提交没有触发其他工作流 |

**回滚：** 还原本批提交即可，不涉及数据结构。

**接入进度：** 已接入 6 个模块（weather、stock、ai-management、diary、learning-meetings、repository-management），还有 4 个未接入：Planner、Language Learning、Company、Agent。

## 16. 第 8 批实施记录：Language Learning 接入注册表（2026-12-10）

第 7 批页面验收通过后，用户回复“开始下一批”。剩下 4 个模块中，本批选 Language Learning，理由如下：
- 它是唯一用 `type="module"` 加载的模块，可以验证 ES module 脚本接入注册表的写法；
- 它已经有 `init()` 函数，改动量最小；
- 它有两个 E2E。

Agent 没有 E2E；Company 和 Planner 规模大，建议放到后面单独评估。

**变更文件**

| 文件 | 改动 |
|---|---|
| `index.html` | 在共享头部 `</header>` 之后、`#top-secondary` 之前，新增静态挂载点 `<section id="language-workspace-root" aria-label="外语学习区"></section>`。位置、id 和 aria-label 都与原来 `init()` 动态创建的元素相同，DOM 结构不变。外语模块的缓存参数从 `?v=2.1.1` 改为 `?v=2.1.2` |
| `src/language-learning/language-workspace.js` | `init` 改为 `init(ctx)`，保存 `ctx.workspace`；`isLanguageWorkspace()` 优先使用 `ctx.workspace`。启动方式改为 `PlannerModules.register({ id: 'language-learning', mount: '#' + ROOT, init })`，没有注册表时仍按原方式启动。页面上没有挂载点时，`init()` 仍会自己创建。存储 key、数据版本 2.1.0、界面和业务逻辑都没改 |
| `src/language-learning/README.md` | 补充入口、挂载点、`ctx.workspace` |
| `scripts/validate-module-registry.mjs` | 新增第 8 批检查：<br>- 静态挂载点的位置；<br>- 缓存参数；<br>- 注册调用；<br>- `ctx.workspace`；<br>- 存储 key 和数据版本未变；<br>- 保留创建挂载点的回退逻辑 |
| `scripts/validate-v10.38.mjs` | 只更新了注释（缓存参数的正则本来就允许 `2.1.x`） |
| `sw.js` | `CACHE_NAME` 改为 `daily-weekly-planner-v10-73-52-language-learning-registry` |

**启动时机：** ES module 在 HTML 解析完成后执行，此时 `readyState` 是 `interactive`，注册表会立即调用 `init`，时机和原来一样。`validate-v10.35`、`validate-v10.38` 在 vm 中运行本模块时，环境里没有注册表，会走原来的启动路径，结果不受影响。

**验证**

| 项目 | 结果 |
|---|---|
| `validate-v10.13.yml` 中的静态命令（本地逐条执行） | 90/90 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| E2E：`language-workspace.spec.js`、`toeic-workspace.spec.js` | **未执行**：本地按惯例不跑，CI 也没有自动运行它们的工作流 |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 切到外语工作区，首页正常显示；<br>2. 各个标签页（含托业题库）正常；<br>3. 新增、编辑、筛选正常，导入导出备份正常；<br>4. 刷新页面后停在外语工作区，内容正常；<br>5. 切到其他工作区时外语内容隐藏，切回后正常；<br>6. 在控制台执行 `PlannerModules.list()`，`language-learning` 的状态为 `started` |
| GitHub Actions（本批推送后） | 未检查 |

**回滚：** 还原本批提交即可，不涉及数据。

**接入进度：** 已接入 7 个模块（weather、stock、ai-management、diary、learning-meetings、repository-management、language-learning），还有 3 个未接入：Agent、Company、Planner。

## 17. 第 9 批实施记录：Agent 接入注册表（2026-12-10）

第 8 批页面验收通过后，用户回复“开始下一批”。剩下的 3 个模块中，Agent 规模最小（63 行），而且不依赖主系统的多语言和登录信息，所以本批先接入它。Company 和 Planner 规模大、耦合多，建议先各写一份设计方案，再分批实施。

**变更文件**

| 文件 | 改动 |
|---|---|
| `src/agent/agent-workspace.js` | 原来脚本顶层执行的事件绑定（第 32～63 行：入口、关闭、连接、刷新、创建任务、任务列表、执行、暂停、恢复）全部移进 `init()`。启动方式改为 `PlannerModules.register({id:"agent",mount:"#agent-workspace-dialog",init})`，没有注册表时直接调用 `init()`。API、独立登录、界面和业务逻辑都没改 |
| `src/agent/README.md`（新增） | 模块说明；写明 Agent 使用自己的 agent-api 登录，不使用 `ctx.auth` |
| `scripts/validate-module-registry.mjs` | 新增第 9 批检查：注册调用；API 未变；不读取主系统的登录信息；`init` 之前没有事件绑定 |
| `sw.js` | `CACHE_NAME` 改为 `daily-weekly-planner-v10-73-53-agent-registry` |

**启动时机：** 脚本带 `defer`，执行时注册表会立即调用 `init`，和原来一样。管理员子工作区的内嵌脚本会把对话框移到管理面板里，但它在 `defer` 脚本之前执行，注册表仍然能按 id 找到挂载点。

**验证**

| 项目 | 结果 |
|---|---|
| `validate-v10.13.yml` 中的静态命令（本地逐条执行） | 90/90 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| E2E | **没有**：Agent 没有专用 E2E |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 以管理员身份进入后打开“Agent 管理”；<br>2. 输入 agent-api 账号后连接成功，任务列表正常显示；<br>3. 刷新、创建任务正常；<br>4. 查看详情、创建 Run、执行、暂停、恢复都正常（如果不想产生真实 Run，可以只验到“连接”和“任务列表”）；<br>5. 关闭对话框后会断开连接，密码被清空；<br>6. 在控制台执行 `PlannerModules.list()`，`agent` 的状态为 `started` |
| GitHub Actions | 第 8 批推送后（`65e55b1`）的结果**未检查**：核对时 GitHub API 达到调用频率上限 |

**回滚：** 还原本批提交即可，不涉及数据。

**接入进度：** 已接入 8 个模块：weather、stock、ai-management、diary、learning-meetings、repository-management、language-learning、agent。还有 Company 和 Planner 两个未接入，建议先各写一份设计方案再动手：
- **Company**：由多个 ES module 文件组成，内部通过 `window.CompanyBusiness` 等全局对象协作；
- **Planner**：`planner-core.js` 是一整个大文件，同时负责登录界面、模块切换、云端同步，还提供 `hasCloudSession` 等对外接口。

**进展：** 第 9 批验收通过后，用户回复“开始下一批”。按上面的建议，先写 Company 的设计方案，不改代码：[Company 接入设计方案](modular-framework-company-design-2026-12-10.md)。

---
最后更新：2026-12-10
