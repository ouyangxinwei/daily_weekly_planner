# 03-01 模块注册与工作区

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `8c6b319`（2026-12-26）
- 代码：`src/platform/module-registry.js`、`workspace-shell.js`、`shared/workspaces.js`

## 1. 注册表的职责

- 在挂载点存在后启动模块，并传入 `ctx`。
- 一个模块出错时记录错误，不影响其他模块。
- 工作区切换时通知相关模块。

不负责：显示或隐藏页面、销毁模块、管理模块之间的调用。

## 2. 注册

```js
window.PlannerModules.register({ id, mount, init, name, owner, workspace, activate, deactivate, startNow });
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 小写字母开头，只含小写字母、数字、连字符，不能重复 |
| `mount` | 是 | 挂载点选择器 |
| `init(ctx)` | 是 | 只调用一次，可以返回 Promise |
| `name`、`owner` | 否 | 显示名称、负责人 |
| `workspace` | 否 | `plan`、`language`、`company`、`ai` 之一 |
| `activate(ctx)`、`deactivate(ctx)` | 否 | 进入、离开所属工作区时调用 |
| `startNow` | 否 | 挂载点已存在时在 `register()` 内立即启动，目前只有 Planner 使用 |

字段不合法时 `register()` 直接抛错。

## 3. `ctx`

| 成员 | 内容 |
|---|---|
| `id`、`root` | 模块 ID、挂载元素 |
| `i18n` | 多语言，见 [03-03](03-shared-services.md) |
| `logger` | 运行日志 |
| `workspace` | `set()`、`current()` |
| `auth` | 只读：`getAuth()`、`isSignedIn()`，见 [03-02](02-auth-and-entry.md) |
| `reportError(error, action)` | 按模块 ID 记录错误，`action` 默认为 `init` |

除 `root`、`id` 和 `reportError` 外，其他成员在对应能力未加载时为 `null`。

## 4. 生命周期

```text
registered ──找到挂载点──→ started ──init 的 Promise 失败──→ failed
     │                        ↕ activate / deactivate
     │                        （出错只记录，仍为 started）
     ├──没有挂载点──→ missing-mount
     └──init 抛错──→ failed
```

- 首次启动不调用 `activate`，首次显示由 `init` 完成。
- 切换时先对离开的模块调用 `deactivate`，再对进入的模块调用 `activate`。
- 失败后不会重试，要刷新页面。
- 没有 `destroy`。模块只初始化一次，事件监听一直保留。

## 5. 各模块的注册情况

| ID | 挂载点 | 工作区 | `activate` 的作用 |
|---|---|---|---|
| `planner` | `#app-shell` | — | — |
| `weather` | `#weather-dashboard` | `plan` | 按需刷新 |
| `stock` | `#stock-dashboard` | `plan` | 按需刷新 |
| `diary` | `#development-diary` | — | — |
| `learning-meetings` | `#learning-meetings-workspace` | — | — |
| `repository-management` | `#repository-management-dialog` | — | — |
| `agent` | `#agent-workspace-dialog` | — | — |
| `ai-management` | `#aiwm-app` | `ai` | 重新显示 |
| `language-learning` | `#language-workspace-root` | `language` | 重新显示 |
| `company` | `#company-workspace-root` | `company` | 客户和业务部分各自更新 |

没有声明工作区的模块由按钮或弹窗控制显示，这是现状，不是遗漏。目前没有模块使用 `deactivate`。

Project Hub 是独立页面，不注册。

## 6. 工作区切换

`window.PlannerWorkspace`：

- `current()`：返回当前工作区，无法识别时为 `plan`。
- `set(id, { notify })`：更新 `<html data-workspace>`、按钮状态和保存的选择，再发出 `planner-workspace-change`。`notify: false` 时不发事件。

| 项目 | 值 |
|---|---|
| 存储 Key | `personal-planner:active-workspace:v1` |
| 按钮 | `#workspace-plan`、`-language`、`-company`、`-ai` |
| 事件 | `planner-workspace-change`，不带数据，接收方用 `current()` 读取 |

工作区为 `plan` 时，`data-workspace` 属性会被删除，而不是设为 `plan`。

## 7. 诊断信息

`window.PlannerModules.list()` 返回各模块的 `id`、`name`、`owner`、`mount`、`status`、`workspace`、`active`，以及注册、启动、失败时间、最近一次动作和错误摘要。工作区清单在 `shared/workspaces.js`，注册表和工作区切换共用。

## 8. 已知问题

- 模块仍能绕过 `ctx`，直接读取 `window` 上的能力。
- `workspace` 接口允许任何模块切换工作区，没有限制。
- 目前没有模块使用离开通知。Weather 和 Stock 的请求在离开后不需要取消：有超时限制，结果只用于更新缓存和自己的页面。
