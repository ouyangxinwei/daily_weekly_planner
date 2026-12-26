# 模块生命周期设计：重新进入与销毁（2026-12-10）

> 状态：**已完成**。用户已批准（2026-12-10），L1～L4 全部已实施，页面验收和 E2E 由用户确认通过（2026-12-10），见 §9。
> 对应[契约差异表与试点方案](modular-framework-contract-gap-and-pilot-2026-12-10.md) §3 第 3 项：契约只有 `init`，没有销毁，也没有处理重复进入。
> 契约本身见[基线与契约](modular-framework-baseline-and-contract-2026-12-10.md) §5；注册表实现见 [module-registry.js](https://github.com/ouyangxinwei/daily_weekly_planner/blob/Code_Refactoring_BK261226/module-registry.js)。

## 1. 结论

1. **现在不加 `destroy`。** 应用是单页面，10 个挂载点一直留在 `index.html` 中，没有任何代码会移除模块。模块的生命周期就是页面的生命周期，写一个永远不会被调用的 `destroy` 只会增加没有测试的代码。以后真的出现“卸载模块”的需求（例如按需加载或换掉挂载点），再按 §6 加。
2. **加两个可选钩子：`activate(ctx)` 和 `deactivate(ctx)`**，用来统一处理“切换回来时刷新”“离开时暂停”。现在已经有 4 处模块各自监听 `planner-workspace-change` 做这件事，写法各不相同。
3. **把“`init` 只运行一次”写进契约。** 注册表已经这样做（状态不是 `registered` 就不再启动），但契约没写，模块各自又加了 `dataset.initialized` 之类的保护。

## 2. 现状盘点（只读，2026-12-10）

### 2.1 模块怎样被“进入”

| 进入方式 | 模块 | 现在怎么处理重新进入 |
|---|---|---|
| 工作区切换（`PlannerWorkspace.set`，改 `<html data-workspace>`，CSS 控制显示，派发 `planner-workspace-change`） | AI 工作管理（`ai`）、外语学习（`language`）、公司（`company`） | 各自监听 `planner-workspace-change`，判断当前工作区后重绘或刷新：AI `render()`；外语 `render()`；公司业务 `refreshCurrentTab()`，公司网站 `onWorkspaceChange` |
| 计划工作区（默认，`data-workspace` 为空） | Planner、Weather、Stock、日记 | 没有处理。切回计划时 Weather / Stock 不刷新，只能等用户点“立即刷新” |
| `<dialog>` 打开 | 仓库管理、Agent | 在各自的“打开”按钮里处理：仓库管理每次打开重新读取云端；Agent 已登录时刷新 |
| 带 `hidden` 的区块打开 | 学习会议（`openWorkspace` / `closeWorkspace`） | 在打开函数里处理 |

### 2.2 全局监听和定时器

所有模块的 `window` / `document` 监听都只在 `init` 里添加一次，`init` 又只运行一次，所以**目前没有监听叠加的问题**；阶段 5 的 M2（反复进入 10 次）主要检查的是重新进入时的重绘，而不是泄漏。

| 模块 | 全局监听 | 定时器 |
|---|---|---|
| Planner | `click`、`focus`、`load`、`visibilitychange`、语言切换 | 2 个 `setInterval`（每 5 分钟检查版本；定时清理过期计划和回收站并重绘），页面存在期间一直运行 |
| 公司 | 工作区切换 ×2、登录变化 ×3、语言切换 ×3、`company-business-tab-change` | 无 |
| AI 工作管理 | 工作区切换、语言切换、`storage` | 无 |
| 外语学习 | 工作区切换 | 无 |
| 日记、学习会议、仓库管理 | 登录变化、语言切换 | 无 |
| Weather、Stock | 语言切换 | 只有请求超时用的 `setTimeout` |
| Agent | 无 | 无 |

## 3. 契约补充（建议）

### 3.1 注册字段

```js
PlannerModules.register({
  id, name, owner, mount, init,          // 不变
  workspace: 'ai',                       // 可选：'plan' | 'language' | 'company' | 'ai'
  activate(ctx) {},                      // 可选：重新进入所属工作区时调用
  deactivate(ctx) {}                     // 可选：离开所属工作区时调用
});
```

- `workspace` 不写时，注册表不调用 `activate` / `deactivate`；模块保持现在的行为。
- 只写 `workspace` 而没有钩子也合法（以后 `list()` 可以显示模块所属工作区）。
- 对话框和学习会议这类“自己打开”的模块不填 `workspace`，继续在自己的打开函数里处理（见 §5 第 2 项）。

### 3.2 调用规则

| 规则 | 内容 |
|---|---|
| `init` | 每个模块每次页面加载最多运行一次（已是现状，写进契约）。模块不必再自己加“已初始化”保护，但保留也无害 |
| 何时调用 `activate` | 注册表收到 `planner-workspace-change`，且当前工作区从“不是”变成“是”该模块的 `workspace` 时调用 |
| 首次启动 | **不调用** `activate`。首次显示由 `init` 负责；这与现在 4 处监听的行为一致（它们也只响应切换事件），迁移后不会多渲染一次 |
| 何时调用 `deactivate` | 当前工作区从“是”变成“不是”该模块的 `workspace` 时调用 |
| 前提 | 只对状态为 `started` 的模块调用；`failed`、`missing-mount` 的模块不调用 |
| 要求 | 两个钩子都可能被调用很多次，必须可以重复执行、执行要快；不能在钩子里添加全局监听 |
| 错误 | 抛错或返回的 Promise 被拒绝时，按 §10.1 规则上报，步骤名为 `activate` / `deactivate`；模块状态保持 `started`（一次刷新失败不代表模块不可用） |
| 顺序 | 先对离开的模块调用 `deactivate`，再对进入的模块调用 `activate`；同一组内按注册顺序 |
| `list()` | 增加 `workspace` 和 `active`（当前是否在所属工作区），便于阶段 5 的 M3 检查 |

### 3.3 注册表需要的改动（批准后实施）

- `register()` 校验 `workspace` 取值和两个钩子的类型。
- 注册表在启动时记下当前工作区，只添加**一个** `planner-workspace-change` 监听，比较前后工作区后调用钩子。
- 当前工作区读取 `PlannerWorkspace.current()`；没有 `PlannerWorkspace` 时不调用钩子。
- 预计改动约 40 行，加在 `module-registry.js` 内；不改 `workspace-shell.js` 和事件名。

## 4. 迁移计划（每步单独提交、单独验收）

| 步骤 | 模块 | 改动 | 行为变化 |
|---|---|---|---|
| L1 | 注册表 | 实现 §3；`validate-module-registry.mjs` 加假 DOM 测试：切换工作区时钩子的调用次数和顺序、首次启动不调用、钩子出错只上报不改状态、`failed` 模块不调用 | 无（还没有模块使用） |
| L2（试点） | AI 工作管理 | 去掉自己的 `planner-workspace-change` 监听，改为 `workspace: 'ai', activate: render` | 无。它的处理最简单（一行），适合作为试点 |
| L3 | 外语学习、公司 | 同样改为 `activate`；公司业务和公司网站的两个监听合并到公司模块的一个 `activate` 中 | 无 |
| L4（需确认） | Weather、Stock | `workspace: 'plan', activate: () => refresh(false)`。`refresh(false)` 遵守 10 分钟缓存，缓存有效时不发请求 | **有**：从其他工作区回到计划时，超过 10 分钟的数据会自动刷新 |

L1～L3 不改变用户能看到的行为；L4 是新功能，需要用户确认（§7 问题 1）。

## 5. 明确不做

1. 不加 `destroy`（理由见 §1）。
2. 对话框（仓库管理、Agent）和学习会议不纳入钩子。它们的“打开”由模块自己的按钮触发，注册表无法可靠知道何时打开；它们现在的处理已经正确。如果以后需要统一，可再加 `ctx.onOpen` 之类的约定。
3. Planner 内部的子模块切换（计划、工作、整理等按钮）不纳入，它属于 Planner 自身。
4. Planner 的两个 `setInterval` 不改为离开时暂停：其中一个负责过期计划清理和到期提醒，离开计划工作区时仍应运行。
5. 不改 `planner-workspace-change` 等事件名，不改 LocalStorage key。

## 6. 以后需要 `destroy` 时的约定（备用）

出现模块卸载需求时再实施，届时规则为：

- `init(ctx)` 可以返回一个清理函数，或模块注册 `destroy(ctx)`；注册表在卸载时调用，然后把状态设为 `destroyed`，之后允许再次 `init`。
- 注册表为每个模块提供 `ctx.signal`（`AbortController` 的 signal），模块添加全局监听时传入 `{ signal }`，卸载时统一取消，避免逐个移除。
- 这需要先把所有模块的全局监听改为带 `signal`（见 §2.2 的清单），工作量较大，现在没有收益。

## 7. 待用户确认

1. **Weather / Stock 回到计划时是否自动刷新（§4 L4）**：用户 2026-12-10 决定自动刷新，已实施（§9）。注意 Stock 的缓存是 15 分钟，Weather 是 10 分钟。
2. **试点模块**：建议 AI 工作管理（改动最小）。
3. **是否同意不加 `destroy`**，只加 `activate` / `deactivate`。

## 8. 验证计划

- 每步运行工作流中的全部 node 命令和 `scripts/validate-*.mjs`、`scripts/test-*.mjs`。
- 注册表测试用假 DOM 和假的 `PlannerWorkspace` 模拟切换，不需要浏览器。
- 页面验收对应阶段 5 的 M1、M2、M3：反复切换工作区，列表不重复、内容正确；`PlannerModules.list()` 显示 `workspace` 和 `active`。按用户 2026-12-10 的决定，页面验收先记入 pending-work P-016。
- E2E 由 GitHub Actions 手动工作流执行，本地不运行。

## 9. 实施记录

### L1 注册表 + L2 AI 工作管理试点（2026-12-10）

| 项目 | 内容 |
|---|---|
| 状态 | 已实施；用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果） |
| 注册表 | `module-registry.js`：校验 `workspace` 和钩子类型；启动时记录模块是否在所属工作区；只添加一个 `planner-workspace-change` 监听，先 `deactivate` 后 `activate`；钩子出错上报、不改状态；`list()` 增加 `workspace` 和 `active` |
| AI 工作管理 | 注册改为 `workspace: 'ai', activate: () => render()`；删除 `init` 里的工作区监听；没有注册表的旧启动方式仍保留原监听 |
| 行为差异 | 原来在 AI 工作区内再次点击“AI”按钮也会重绘一次；现在只有从其他工作区切回才重绘。内容由同一份数据渲染，看不出区别 |
| 检查 | 注册表假 DOM 测试（首次不调用、顺序、无变化不调用、出错上报、失败模块不调用、没有 `PlannerWorkspace` 时不调用）；AI 模块用真实注册表测试切换后重绘。三处故意改坏均被检查发现。E2E **未执行** |
| 缓存 | `sw.js` CACHE_NAME → `v10-73-67-lifecycle-l1-l2` |

页面验收清单：
1. 在 AI 工作管理里改一个筛选或排序，切到外语再切回 AI，内容正常、没有重复。
2. 反复切换 10 次，点一次“新增”只出现一个表单（阶段 5 M2）。
3. 控制台执行 `PlannerModules.list()`：`ai-management` 显示 `workspace: 'ai'`，在 AI 工作区时 `active: true`，其他模块 `workspace: null`。

### L3 外语学习、公司（2026-12-10）

| 项目 | 内容 |
|---|---|
| 状态 | 已实施；用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果） |
| 外语学习 | 注册改为 `workspace: 'language', activate: () => render()`；工作区监听移到只在旧启动方式使用的 `legacyInit`。`index.html` 中的 `?v=` 从 2.1.2 升到 2.1.3（R1、D4 修改此文件时漏升，这次一并补上） |
| 公司 | website、business 各导出 `activate`（内容与原监听相同：website 重新加载客户，business 刷新当前标签页）；`company-module.js` 的一个 `activate` 按原顺序调用两者；records 原来就没有工作区监听 |
| 行为差异 | 与 L2 相同：已在该工作区时再点一次工作区按钮不再重新加载；从其他工作区切回时与原来一致 |
| 检查 | 静态断言 + 公司入口用真实注册表测试启动顺序和 `activate` 顺序；故意调换顺序、删掉外语的钩子均被发现。E2E **未执行** |

现在除旧启动方式外，模块里已经没有 `planner-workspace-change` 监听；工作区切换的重新进入全部由注册表负责。

页面验收清单：
1. 外语：在外语里切换一个分类，切到计划再切回外语，内容正常、没有重复。
2. 公司：在“业务”某个标签页时切到计划再切回，标签页内容重新加载；客户列表正常。

### L4 Weather / Stock 切回计划时自动刷新（2026-12-10，用户决定）

| 项目 | 内容 |
|---|---|
| 状态 | 已实施；用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果） |
| 改动 | Weather、Stock 注册时加 `workspace: 'plan', activate: () => refresh(false)`；缓存 key、接口、缓存时长都不变 |
| 行为变化 | 从外语、公司、AI 工作区切回计划时：缓存过期（Weather 10 分钟、Stock 15 分钟）就重新请求；未过期只重新显示缓存，并显示“缓存有效，未发送新请求” |
| 检查 | 用真实注册表测试两个模块：缓存有效时不请求、过期时只请求一次、留在计划不再请求、失败只上报一次 `refresh`；故意删掉钩子或改成强制刷新均被发现。E2E **未执行** |
| 缓存 | `sw.js` CACHE_NAME → `v10-73-68-lifecycle-l4` |

页面验收清单：
1. 打开计划，等 10 分钟以上，切到外语再切回计划：天气重新加载，更新时间变化。
2. 马上再切一次：状态显示“缓存有效，未发送新请求”。
3. Stock 同样检查（15 分钟）。

---
最后核对日期：2026-12-10
