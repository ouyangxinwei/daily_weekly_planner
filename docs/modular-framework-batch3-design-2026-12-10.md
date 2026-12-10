# 模块化框架第三批设计方案：把工作区切换和登录状态移回主系统（2026-12-10）

- 状态：**第 3a 批（工作区切换）、第 3b 批（登录状态）均已通过用户页面验收；第三批完成**
- 前置：第一批（Weather）和第二批（Stock）都已由用户确认页面验收通过，见 [基线核对与最小接入契约方案](modular-framework-baseline-and-contract-2026-12-10.md) 第 10、11 节
- 要解决的问题：基线文档第 2 节的 **D1**（工作区切换写在 Language Learning 模块里）和 **D2**（登录状态写在 Planner 模块里）
- 核对对象：`main` @ `81f72d9`，只做了静态阅读

## 1. 为什么要做

两个试点证明了注册表能处理模块的启动、挂载区域和多语言。但多数业务模块还依赖另外两项系统能力：**当前处在哪个工作区**，以及**当前是否已登录**。这两项现在都放在某个业务模块的文件里：

- 改 Language Learning，可能会让计划、公司、AI 三个工作区都切换不了；
- 改 Planner，可能会让 Company、Diary、Repository Management 都拿不到登录信息；
- 新的模块负责人必须读懂别人模块的内部代码，才知道这些能力从哪里来。

这违反了总方案第 2.1 节的要求：“主系统只负责系统级事情”，而“模块不依赖其他模块的私有实现”。

## 2. 现状（静态核对）

### 2.1 工作区切换（D1）

| 项目 | 现状 |
|---|---|
| 实现位置 | `src/language-learning/language-workspace.js` 第 873～890 行的 `currentWorkspace()` 和 `setWorkspace()`；第 890 行导出 `window.PlannerWorkspace = { set, current }` |
| 按钮绑定 | 同一文件第 917～920 行，在 Language Learning 的 `init()` 里给 `#workspace-plan`、`#workspace-language`、`#workspace-company`、`#workspace-ai` 绑定点击：先调 `setWorkspace`，再派发 `planner-workspace-change` |
| 状态保存 | `<html data-workspace>`（`plan` 时删除该属性）+ LocalStorage `personal-planner:active-workspace:v1` + 四个按钮的 `aria-pressed` |
| 夹带的业务逻辑 | `setWorkspace` 末尾有 `if (next === 'language') render()`，也就是切到外语工作区时重新渲染外语页面 |
| 其他写入方 | `index.html` 第 99 行的启动脚本（首屏前恢复工作区，防止闪烁）；`entry-flow.js` 第 54 行（管理员进入时删除 `data-workspace`） |
| 使用方 | AI Management（监听事件，并调 `PlannerWorkspace.current()`）；Company（`company-business.js`、`company-website.js` 监听事件，直接读 `data-workspace`） |
| 加载时机 | Language Learning 是 `type="module"` 脚本，在所有普通脚本之后才执行，所以页面加载完成前点工作区按钮不会有反应 |
| 校验和测试 | `validate-v10.35.mjs` 只检查按钮 ID 是否存在；E2E 测试 `language-workspace`、`module-workspaces-smoke`、`company-navigation`、`weather-dashboard` 等会点击这些按钮 |

### 2.2 登录状态（D2）

| 项目 | 现状 |
|---|---|
| 实现位置 | `src/planner/planner-core.js`：变量 `cloudSession`；第 71 行定义 `window.PlannerCompanyContext = { getAuth() }`，返回 `{ url, key, username, password }`，其中 url 和 key 每次通过 `getCloudConfig()` 从设置对话框的输入框读取 |
| 登录 | `planner-core.js` 第 40～46 行：调用 RPC `planner_login` 成功后写入 `cloudSession={username,password}`，再派发 `planner-cloud-authenticated` |
| 退出 | `planner-core.js` 第 397～401 行：清空 `cloudSession` 和密码输入框，显示登录页，再派发 `planner-auth-change` |
| 使用方：`getAuth()` | `company-business.js`、`company-records-workspace.js`、`company-website.js`、`diary.js`、`repository-management.js` |
| 使用方：`planner-auth-change` | `entry-flow.js`、Company 的 3 个文件、Diary、Learning Meetings、Repository Management |
| 使用方：`planner-cloud-authenticated` | `entry-flow.js`（进入工作区） |
| 测试依赖 | 6 个 E2E 文件（Company 系列和 `development-diary.spec.js`）在页面加载**之后**直接覆盖 `window.PlannerCompanyContext`，以注入假的登录信息。所以使用方必须**每次调用时**都去读这个全局对象 |
| 校验 | `validate-v10.67.mjs`、`validate-v10.68.mjs` 检查 `repository-management.js` 中包含 `PlannerCompanyContext` 字样 |

**安全备注（只记录，本方案不改）：** `getAuth()` 会把明文密码交给每个调用它的模块，模块再拿去做 Basic 认证或 RPC 参数。改成令牌要同时改后端 RPC 和 Edge Function，属于认证方式的产品和安全变更，超出结构重构的范围。建议另行立项。

## 3. 设计原则

1. **只搬位置，不改行为**：全局对象名、事件名、事件触发时机、LocalStorage key、`getAuth()` 的返回结构、按钮 ID 和 `aria-pressed` 都保持不变。
2. **两件事分两批**：先做工作区切换（3a），验收通过后再做登录状态（3b）。工作区切换不涉及凭据，风险较低，适合先做。
3. **使用方本批不改**：Company、Diary 等模块继续读 `window.PlannerCompanyContext` 和 `data-workspace`，以后各模块整理时再改用 `ctx`。
4. **主系统文件保持很小**：每个文件只做一件事，不引入框架。

## 4. 第 3a 批：工作区切换移到主系统

### 4.1 改法

新增主系统文件 `workspace-shell.js`，作为普通脚本放在 `module-registry.js` 之后加载：

```js
// Host-owned workspace state (moved from language-workspace.js, behaviour unchanged).
window.PlannerWorkspace = Object.freeze({
  current,              // 'plan' | 'language' | 'company' | 'ai'
  set(ws, { notify = true } = {}) { /* data-workspace + localStorage + aria-pressed; dispatch planner-workspace-change when notify */ }
});
// Binds #workspace-plan/-language/-company/-ai clicks to set(id).
// On DOM ready calls set(current(), { notify: false }) to sync aria-pressed (same as today, no event at boot).
```

- 从 `language-workspace.js` 删除 `currentWorkspace`、`setWorkspace`、`window.PlannerWorkspace` 的定义和四行按钮绑定。
- Language Learning 原来“切到外语时重新渲染”的逻辑改为在模块内部监听：`planner-workspace-change` 事件触发时，如果 `PlannerWorkspace.current() === 'language'`，就调用 `render()`。模块启动时如果当前已经是外语工作区，也调用一次 `render()`。
- **事件的唯一差别：** 现在 `PlannerWorkspace.set()` 默认会派发 `planner-workspace-change`；原来只有点按钮才派发，直接调 `set()` 不派发。经检查，仓库里除了按钮，没有别的代码调用 `PlannerWorkspace.set()`，所以实际行为不变。启动同步用 `notify: false`，不会多派发一次事件。
- 注册表的 `ctx` 增加 `ctx.workspace`（就是 `PlannerWorkspace`），供以后接入的模块使用。
- `index.html` 第 99 行的首屏启动脚本**保留**，因为它必须在 `<head>` 中最早执行；`entry-flow.js` 第 54 行不动。

### 4.2 拟改文件

| 文件 | 改动 |
|---|---|
| `workspace-shell.js`（新增） | 如上 |
| `src/language-learning/language-workspace.js` | 删除切换实现和按钮绑定，改为监听事件后渲染 |
| `module-registry.js` | `ctx` 增加 `workspace` |
| `index.html` | 引入 `workspace-shell.js` |
| `sw.js` | `APP_FILES` 加入新文件，更新 `CACHE_NAME` |
| `scripts/validate-module-registry.mjs` 或新增校验脚本 | 检查 `PlannerWorkspace` 只在主系统文件中定义；Language Learning 不再给工作区按钮绑定点击；加载顺序正确。另在模拟 DOM 中测试 `set`/`current`、写入 LocalStorage、`aria-pressed` 和事件派发 |
| `.github/workflows/validate-v10.13.yml` | 加入 `node --check workspace-shell.js` |
| 文档 | 基线文档补一条记录；在 `src/language-learning/` 增加或补充模块说明，写明它不再负责工作区切换 |

### 4.3 风险和验证

- **风险：**
  - 工作区按钮比以前更早可以点击（不再等 module 脚本执行），这是改善，但可能暴露出某个模块还没初始化完就收到事件的情况。Company 和 AI Management 的事件处理只在当前工作区匹配时才刷新，预计没有影响，需要页面验收确认。
  - 外语页面的渲染时机从“`set` 内部同步调用”变成“事件处理中调用”，同属一次点击，用户应该感觉不到差别。
- **验证：**
  - 静态：CI 静态校验，加上新增的检查；
  - E2E（建议在 CI 或由你运行；按惯例本地不跑）：`language-workspace.spec.js`、`module-workspaces-smoke.spec.js`、`company-navigation.spec.js`、`weather-dashboard.spec.js`；
  - 页面验收：
    1. 四个工作区来回切换，按钮高亮正确；
    2. 刷新页面后停在上次的工作区；
    3. 外语工作区内容正常显示；
    4. 公司工作区切进去会加载数据；
    5. 管理员入口进入后不残留工作区。

## 5. 第 3b 批：登录状态移到主系统（3a 验收通过后才开始）

### 5.1 改法

新增主系统文件 `auth-context.js`，放在 `planner-core.js` 之前加载：

```js
window.PlannerAuth = Object.freeze({
  setConfigProvider(fn),     // planner-core registers getCloudConfig (url/key still come from the settings form)
  signIn({ username, password }), // stores the session, dispatches 'planner-cloud-authenticated'
  signOut(),                 // clears the session, dispatches 'planner-auth-change'
  isSignedIn(),
  getAuth()                  // same shape as today: { url, key, username, password } or null
});
// Compatibility: window.PlannerCompanyContext = { getAuth: () => PlannerAuth.getAuth() }
// Kept as a plain writable global, because E2E specs overwrite it after load.
```

- `planner-core.js` 保留登录界面和调用 `planner_login` 的逻辑，只做三处替换：
  - 登录成功后，把写 `cloudSession` 和派发 `planner-cloud-authenticated` 改为 `PlannerAuth.signIn(...)`；
  - 退出时，把清空 `cloudSession` 和派发 `planner-auth-change` 改为 `PlannerAuth.signOut()`；
  - 原来读 `cloudSession` 的地方改为 `PlannerAuth.isSignedIn()` 或 `PlannerAuth.getAuth()`。
- 删除 `planner-core.js` 中 `window.PlannerCompanyContext` 的定义，改由 `auth-context.js` 提供兼容别名。
- **事件触发时机不变：**
  - 登录：先更新界面（`updateCloudUI()`），再派发事件。`signIn` 要在 `updateCloudUI()` 之后调用，或者拆成“保存会话”和“派发事件”两步，实施时按代码确定，保证顺序和现在一样。
  - 退出：仍然在登录页显示之后再派发事件。
- 注册表的 `ctx` 增加 `ctx.auth`，只提供 `getAuth` 和 `isSignedIn`，不提供登录和退出。
- Company、Diary、Repository Management 等使用方本批不改。

### 5.2 拟改文件

`auth-context.js`（新增）、`src/planner/planner-core.js`（只改上面三处，逐处列出 diff）、`module-registry.js`、`index.html`、`sw.js`、校验脚本、CI 语法检查和文档。

### 5.3 风险和验证

- **风险较高：**
  - 登录和退出是所有云端模块的入口，事件顺序一旦出错，就可能停在登录页，或者退出后仍保留数据。
  - `planner-core.js` 是长行压缩代码，替换时必须逐处核对 `cloudSession` 的每个读写点；实施前会先列出完整清单。
  - 6 个 E2E 文件依赖“覆盖全局对象”的写法，兼容别名必须保持可写。
- **验证：**
  - 静态：CI 静态校验；在模拟 DOM 中测试 `auth-context.js` 的会话、事件顺序和 `getAuth()` 的返回结构；
  - E2E（建议在 CI 或由你运行）：`entry-flow`、`plan-user-journey`、Company 系列、`development-diary`、`repository-management-*`、`learning-meetings`；
  - 页面验收：
    1. 登录后进入工作区；
    2. 公司和日记数据能正常读取；
    3. 退出后回到登录页，公司数据被清空；
    4. 重新登录后正常。

## 6. 本方案明确不做

- 不改认证方式（明文密码改令牌）、RPC、Edge Function 和数据库。
- 不把登录界面从 `planner-core.js` 搬出来。登录表单和设置对话框的 DOM 都在 Planner 里，搬动的范围大，留到以后单独评估。
- 不改 Company、Diary 等使用方的读取方式，也不改 E2E 的注入方式。
- 不改 `index.html` 第 99 行的首屏启动脚本和 `entry-flow.js`。
- 不更新 VERSION 和 CHANGELOG（不是正式发布）。

## 7. 待你确认

1. 同意按 **3a（工作区切换）→ 验收 → 3b（登录状态）** 的顺序分两批做。
2. 新文件名和全局对象名：`workspace-shell.js`（沿用 `PlannerWorkspace`）、`auth-context.js`（新增 `PlannerAuth`，保留 `PlannerCompanyContext` 兼容别名）。
3. 同意 `PlannerWorkspace.set()` 默认派发 `planner-workspace-change`（目前仓库里没有按钮以外的调用方，实际行为不变）。
4. 第 2.2 节的安全备注（明文密码交给各模块）是否要另立事项，记录到待办。
5. 两批涉及的 E2E 测试较多。按惯例本地不跑，是否由你或 CI 运行这些 E2E，作为验收的一部分。

## 8. 设计阶段验证记录

| 项目 | 结果 |
|---|---|
| 代码改动 | 无 |
| 文档相对链接检查 | 通过（0 个断链） |
| E2E 和页面验证 | 未执行，只做了设计 |
| GitHub Actions 和 Pages | 未检查 |

## 9. 第 3a 批实施记录（2026-12-10）

用户回复“开始 3a”，按第 7 节的默认方案执行：
- 文件名用 `workspace-shell.js`，沿用全局对象 `PlannerWorkspace`；
- `set()` 默认派发 `planner-workspace-change` 事件；
- E2E 按惯例本地不跑。

**变更文件**

| 文件 | 改动 |
|---|---|
| `workspace-shell.js`（新增） | 定义 `window.PlannerWorkspace = { set, current }`（冻结对象），保存位置不变：`data-workspace`、`personal-planner:active-workspace:v1`、`aria-pressed`。负责绑定四个工作区按钮；`set()` 默认派发 `planner-workspace-change`，传 `{ notify: false }` 时不派发。DOM 就绪时调用 `set(current(), { notify: false })` 同步按钮状态 |
| `src/language-learning/language-workspace.js` | 删除 `WORKSPACE_KEY`、`currentWorkspace`、`setWorkspace`、`window.PlannerWorkspace` 的定义和四行按钮绑定。新增 `isLanguageWorkspace()`；收到切换事件时、或启动时已在外语工作区，就调用 `render()` |
| `src/language-learning/README.md`（新增） | 模块说明，写明工作区切换由主系统负责 |
| `module-registry.js` | `ctx` 增加 `workspace` |
| `index.html` | 在注册表之后引入 `workspace-shell.js`；外语模块的缓存参数从 `?v=2.1.0` 改为 `?v=2.1.1`，避免浏览器缓存了旧模块，和新的主系统文件重复绑定按钮。外语数据版本 `WORKSPACE_VERSION` 仍是 2.1.0，没有改 |
| `sw.js` | `APP_FILES` 加入 `./workspace-shell.js`；`CACHE_NAME` 改为 `daily-weekly-planner-v10-73-46-workspace-shell` |
| `scripts/validate-module-registry.mjs` | 新增 3a 检查：<br>- 加载顺序（注册表 → 工作区切换 → 各模块，并且在外语模块之前）；<br>- SW 缓存清单；<br>- 外语模块不再定义 `PlannerWorkspace`，也不再绑定按钮；<br>- `ctx.workspace`；<br>- 在模拟 DOM 中测试：恢复工作区、启动时不派发事件、点击派发一次事件、写入存储、`plan` 时删除属性、未知值回退为 `plan`、`notify: false` |
| `scripts/validate-v10.35.mjs` | 工作区存储 key 的断言改为检查 `workspace-shell.js` |
| `scripts/validate-v10.38.mjs` | 缓存参数断言改为允许 `2.1.x`；数据版本仍断言为 2.1.0 |
| `.github/workflows/validate-v10.13.yml` | 新增 `node --check workspace-shell.js` |

**没做的事：**
- AI Management 和 Company 的使用方式没改；
- `index.html` 第 99 行的首屏启动脚本、`entry-flow.js` 都没改；
- 登录状态（3b）没开始；
- VERSION 和 CHANGELOG 没更新。

**验证**

| 项目 | 结果 |
|---|---|
| CI 静态校验命令（本地逐条执行） | 87/87 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| E2E：`language-workspace`、`module-workspaces-smoke`、`company-navigation`、`weather-dashboard`、`stock-dashboard` | **未执行**：按惯例本地不跑 |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 计划、外语、公司、AI 四个工作区来回切换，按钮高亮正确；<br>2. 刷新页面后停在上次的工作区；<br>3. 外语工作区内容正常显示，切走再切回也正常；<br>4. 进入公司工作区会加载数据；<br>5. AI 工作区正常显示；<br>6. 用管理员入口进入后，不残留之前的工作区；<br>7. 控制台执行 `PlannerWorkspace.current()` 返回当前工作区 |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及用户数据。

## 10. 第 3b 批实施记录（2026-12-10）

用户确认 3a 页面验收通过，并回复“开始 3b”。

**与第 5.1 节设计的差异：** 设计中的 `signIn`/`signOut` 会自动派发事件。实施时发现两点：
- 网关登录是先保存会话、更新界面（`updateCloudUI()`），然后才派发 `planner-cloud-authenticated`；
- 同步对话框里的登录**从来不派发**事件。

为了保证事件时机和原来完全一致，把接口拆成两组：
- `signIn`/`signOut` 只保存或清除会话，不派发事件；
- `announceSignedIn`/`announceSignedOut` 只负责派发事件。

是否派发、何时派发，仍由 `planner-core.js` 在原来的位置决定。

**变更文件**

| 文件 | 改动 |
|---|---|
| `auth-context.js`（新增） | `window.PlannerAuth`（冻结对象）：`signIn`、`signOut`、`getSession`、`isSignedIn`、`setConfigProvider`、`getAuth`、`announceSignedIn`、`announceSignedOut`。`getAuth()` 返回结构不变：未登录时返回 `null`；配置无效时，仍抛出原来 `getCloudConfig()` 的错误。兼容别名 `window.PlannerCompanyContext = { getAuth }` 保持为可覆盖的普通全局变量 |
| `src/planner/planner-core.js` | 删除变量 `cloudSession`，改为函数 `authSession()`，读取 `PlannerAuth.getSession()`；原来的 25 处读取全部改为调用它。另有 4 处写入和派发改为 `PlannerAuth`：<br>- 网关登录：`signIn`，然后 `announceSignedIn`；<br>- 同步对话框登录：只调 `signIn`；<br>- 退出：`signOut`，然后 `announceSignedOut`。<br>`PlannerCompanyContext` 的定义改为 `PlannerAuth.setConfigProvider(getCloudConfig)`。登录界面、RPC 调用和健康检查的 `hasCloudSession` 都没改 |
| `module-registry.js` | `ctx` 增加 `auth`，是只读视图，只有 `getAuth` 和 `isSignedIn`，模块不能登录或退出 |
| `index.html` | 在 `workspace-shell.js` 之后、`planner-core.js` 之前引入 `auth-context.js` |
| `sw.js` | `APP_FILES` 加入 `./auth-context.js`；`CACHE_NAME` 改为 `daily-weekly-planner-v10-73-47-auth-context` |
| `scripts/validate-module-registry.mjs` | 新增 3b 检查：<br>- 加载顺序：在 Planner 和所有使用方之前；<br>- SW 缓存清单；<br>- `planner-core` 中已没有 `cloudSession`，也不再定义 `PlannerCompanyContext` 或派发登录事件；<br>- 网关登录的顺序是“`signIn` → `updateCloudUI` → `announceSignedIn`”，退出的顺序是“`signOut` → 显示登录页 → `announceSignedOut`”；<br>- 只有网关登录派发登录事件；<br>- `ctx.auth` 只读。<br>另在 vm 中测试 `PlannerAuth` 的会话、`getAuth` 的返回结构、事件名、配置错误时抛出异常，以及别名可以被覆盖 |
| `.github/workflows/validate-v10.13.yml` | 新增 `node --check auth-context.js` |

**没做的事：**
- Company、Diary、Repository Management、Learning Meetings、`entry-flow.js` 都没改，仍然读 `PlannerCompanyContext` 并监听原来的事件；
- 认证方式、RPC 和登录界面都没改；
- VERSION 和 CHANGELOG 没更新。

明文密码的安全备注（第 2.2 节）仍未处理，第 7 节第 4 项还在等你决定。

**验证**

| 项目 | 结果 |
|---|---|
| CI 静态校验命令（本地逐条执行） | 88/88 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| E2E：`entry-flow`、`plan-user-journey`、Company 系列、`development-diary`、`repository-management-*`、`learning-meetings` | **未执行**：按惯例本地不跑 |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 用网关登录后进入工作区；<br>2. 公司工作区的客户和业务数据、开发日记、仓库管理都能正常读取；<br>3. 同步对话框显示“已登录：用户名”，上传和下载正常；<br>4. 退出后回到登录页，再进公司工作区时数据已清空；<br>5. 重新登录后一切正常；<br>6. 控制台执行 `PlannerAuth.isSignedIn()`，登录后为 `true`，退出后为 `false` |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可。会话只保存在内存中，不涉及存储数据。

---
最后更新：2026-12-10
