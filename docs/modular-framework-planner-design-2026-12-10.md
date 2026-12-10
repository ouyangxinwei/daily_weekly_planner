# 模块化框架：Planner 模块接入设计方案（2026-12-10）

- 状态：**设计已批准；第 11a 批用户验收通过；第 11b 批用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果）；11c 未决定**
- 前置：第 1～10 批（含 3a、3b、10a、10b）均已通过用户页面验收，已有 9 个模块接入注册表。见 [基线核对与最小接入契约方案](modular-framework-baseline-and-contract-2026-12-10.md) 和 [Company 接入设计方案](modular-framework-company-design-2026-12-10.md)
- 核对对象：`main` @ `3726211`，只做了静态阅读

## 1. 为什么 Planner 不能照搬前几批的做法

前几批的做法是：把脚本顶层的事件绑定和启动代码移进 `init(ctx)`，再交给注册表在 DOM 就绪后调用。Planner 不适合直接这样做，原因有三：

1. **它是同步执行的普通脚本，别的模块依赖它的执行时机。** `planner-core.js` 在 `index.html` 第 402 行以普通 `<script>`（没有 `defer`）加载，HTML 解析到这里就立即执行。如果改由注册表启动，按现有规则要等到 `DOMContentLoaded`，那时 `role-control.js`、`entry-flow.js`、Diary、Learning Meetings，以及以 ES module 方式加载并立即启动的 Language Learning 和 Company，都已经先执行了。第 3 节列出了具体的依赖。
2. **启动代码分散在全文件。** 文件共 421 行，约 115 KB，很多行很长。脚本顶层大约有 30 行是“立即执行”的语句（事件绑定、初始赋值、启动加载），夹在约 400 行函数和常量声明之间。其中几处有注释说明是**有意提前绑定**，例如第 58 行“Bind core controls before loading/rendering local data so a data error cannot disable navigation”和第 100 行。直接把这些语句移到一个 `init` 里，可能改变执行顺序，或触发 `const`/`let` 的暂时性死区（TDZ）。
3. **Planner Domain 重构还有页面验收没做完。** [基线文档第 4 节](modular-framework-baseline-and-contract-2026-12-10.md) 记录：Planner Domain 第 6～10 批已提交，Playwright 34/34 通过，但**页面验收待完成**。交接文档第 3.3 节要求“不得把 Domain 重构与模块入口、模块加载、公共接口建设混成一个大批次”。

## 2. 现状（静态核对）

### 2.1 文件和加载

| 文件 | 规模 | 说明 |
|---|---|---|
| `src/planner/planner-domain.js` | 474 行 | 纯规则，导出 `window.PlannerDomain`。由 Domain 重构负责，**本方案不改** |
| `src/planner/planner-core.js` | 421 行，约 115 KB | 一个 IIFE：状态、存储、云端同步、备份导入导出、DOM 渲染、事件绑定、模块切换、撤销、主题、发布说明、自动化测试状态 |

加载顺序（`index.html` 第 391～428 行）：logger → runtime-logs → health-check → **module-registry → workspace-shell → auth-context** → weather → stock → credential-fields → planner-domain → **planner-core** → 管理员导航内嵌脚本 → diary → repository-management（defer）→ role-control → entry-flow → learning-meetings → agent（defer）→ ai-management（defer）→ language-learning（module）→ company（module）。

### 2.2 不定义全局对象，但向其他公共能力“注入”

`planner-core.js` 自己**不导出**任何 `window.*` 对象。它在启动时调用：

| 调用 | 位置 | 作用 |
|---|---|---|
| `PlannerAuth.setConfigProvider(getCloudConfig)` | 第 71 行 | 让 `PlannerAuth.getAuth()` 能返回 Supabase 配置。Company、Diary、Repository Management 都通过它取得登录信息 |
| `AppLogger.init({appVersion})` | 第 418 行 | 初始化日志存储 |
| `PlannerHealthCheck.init({..., hasCloudSession, checkSupabase})` | 第 419 行 | 把云端状态检查交给健康检查 |
| `PlannerLearningMeetings?.closeWorkspace()` | 模块切换时 | 调用 Learning Meetings 的公开接口 |
| `PlannerCredentialFields?.clearSyncPasswordField()` | 退出时 | 清空密码输入框 |
| `navigator.serviceWorker.register('./sw.js')` | 第 420 行 | 在 `load` 事件里注册 SW |

它还派发和监听事件：登录时调用 `PlannerAuth.announceSignedIn()`（派发 `planner-cloud-authenticated`，`entry-flow.js` 监听），退出时调用 `announceSignedOut()`（派发 `planner-auth-change`）；监听 `planner-language-change` 重新渲染。

### 2.3 脚本顶层的“立即执行”语句

| 行 | 内容 |
|---|---|
| 18 | `document` 级点击委托：整体上传/下载 |
| 30～51 | 入口登录表单 `#access-form` 的 submit |
| 59～60 | 模块切换按钮；`initTheme()` |
| 71 | `PlannerAuth.setConfigProvider` |
| 101～102、105 | 云端上传/下载按钮；排序方式初始值 |
| 285～287 | 分类管理 |
| 384～397 | 撤销、回收站、归档、周期标签、快速添加、计划对话框、优先级、搜索、云端账号等主要界面绑定 |
| 405、413～417 | 发布说明、运行时版本检查（`focus`、`visibilitychange`、5 分钟定时器）、自动化测试状态 |
| 418～420 | **启动块**：日志初始化 → 读取云端设置 → 健康检查 → 语言监听 → 读取当前模块 → `load()` → 迁移 → 渲染 → 每分钟定时刷新 → SW 注册 |

只有第 418～420 行是集中在文件末尾的一整块，其余分散在声明之间。

## 3. 改成由注册表启动会影响什么

如果像前几批那样，让注册表在 `DOMContentLoaded` 时调用 Planner 的 `init`：

| 依赖 | 现在 | 改动后 | 风险 |
|---|---|---|---|
| `#sync-logout` 的点击处理顺序 | Planner 的退出处理先绑定，`role-control.js` 的 `clearRole` 后绑定，所以先退出，再清除角色 | `clearRole` 先执行 | 中：退出流程的中间状态会变，`entry-flow` 对 `planner-auth-change` 的处理可能看到不同的角色 |
| `PlannerAuth.setConfigProvider` | 在 Diary、Learning Meetings、Language Learning、Company 启动之前设置 | Language Learning 和 Company 会先启动 | 低～中：页面刚打开时通常还没登录，但如果某个模块在启动时就读取配置，会拿到 `null` |
| 入口登录表单 `#access-form` | Planner 先绑定 submit，`entry-flow.js` 后读取 | 顺序反过来 | 待查：需要逐个核对 `entry-flow` 的行为 |
| “先绑定控件、再加载数据” | 绑定在 `load()` 之前，即使数据出错，导航也可用 | 如果把所有语句都放进一个 `init`，并且有一处抛错，后面的绑定都不会执行 | 中 |
| 错误处理 | 启动出错时，是一个未捕获的异常 | 注册表捕获后记录到 AppLogger，状态为 `failed` | 低：反而更容易排查 |

结论：**不能改变 Planner 的执行时机。** 接入要做到“登记进注册表”，同时“仍然在原来的时间点同步执行”。

## 4. 设计决定（建议）

### 4.1 注册表加一个可选项：`startNow`

在 `module-registry.js` 的 `register` 中加一个可选参数 `startNow: true`：挂载点已经存在时，**立即同步**调用 `init`，不等 `DOMContentLoaded`；挂载点不存在时，仍然按原规则等待。其他模块不传这个参数，行为不变。

这是对 [接入契约第 5 节](modular-framework-baseline-and-contract-2026-12-10.md) 的补充，需要同步更新契约，并说明它只用于“页面主体、其他模块依赖其执行时机”的情况，目前只有 Planner 使用。

### 4.2 Planner 作为模块 `planner`，挂载点 `#app-shell`

`#app-shell`（`index.html` 第 213 行）在 `planner-core.js` 之前就已存在，`startNow` 时一定能找到。

### 4.3 分批实施

| 批次 | 内容 | 风险 |
|---|---|---|
| **11a** | 1. 注册表增加 `startNow`，校验脚本用 vm 测试“立即启动”和“挂载点不存在时等待”；<br>2. `planner-core.js` 只把文件末尾**已经集中的启动块**（第 418～420 行）包进 `function boot(ctx){...}`，在原位置调用 `PlannerModules.register({id:'planner', mount:'#app-shell', startNow:true, init:boot})`，没有注册表时直接 `boot()`；<br>3. 其余分散的绑定**不动**；<br>4. README、SW 缓存名、校验和文档 | 低：执行时机和顺序都不变，只是启动块改为由注册表调用。区别只有启动块出错时会被捕获并记录 |
| **11b** | 把分散的立即执行语句（第 2.3 节表中除启动块以外的各行）整理成几个命名函数，例如 `bindEntryLogin()`、`bindNavigation()`、`bindPlanEditor()`、`bindCloudSync()`、`bindReleaseInfo()`，在 `init` 中**按原来的相对顺序**、在 `boot` 之前调用。每个语句都要核对是否会碰到 TDZ，或是否依赖它所在位置之后才初始化的变量 | 中：搬动的代码多，需要逐段核对，建议配合 Planner 相关 E2E |
| **11c（可选，另议）** | 把 `window.PlannerI18n`（48 处）和 `window.AppLogger`（22 处）改为优先用 `ctx` 并保留回退 | 低，但改动点多、收益小；建议等 11b 稳定后再决定做不做 |

11a 只做最小、可验证的一步；11b 和 11c 是否做、何时做，等 11a 验收后再定。

## 5. 本方案明确不做

- 不拆分 `planner-core.js` 文件，也不改变其加载方式（仍是普通同步脚本，不改为 `defer` 或 ES module）。
- 不改 `planner-domain.js`，不与 Domain 重构的第 6～10 批混在一起。
- 不改 LocalStorage key、数据格式、云端 RPC、登录方式和同步逻辑。
- 不改 `role-control.js`、`entry-flow.js` 和其他模块。
- 不更新 VERSION 和 CHANGELOG；`APP_VERSION` 不变。

## 6. 验证计划（11a）

- **静态：**
  - 注册表：`startNow` 在挂载点存在时同步调用 `init`，在挂载点不存在时等到 DOM 就绪；不传 `startNow` 的模块行为不变（vm 测试）；
  - `planner-core.js` 注册为 `planner`，挂载点 `#app-shell`，`startNow: true`；启动块的语句顺序与原来一致；
  - `planner-core.js` 在 `index.html` 中的位置和加载方式不变；
  - 现有所有 `validate-*.mjs` 通过（其中许多直接检查 `planner-core.js` 的字符串）。
- **E2E（本地按惯例不跑）：** 与 Planner 相关的有 `planner`、`plan-user-journey`、`entry-flow`、`entry-flow-diagnostics`、`local-storage-fail-closed`、`module-workspaces-smoke`、`admin-workspace-navigation` 等。
- **页面验收：**
  1. 打开页面，登录、选择身份、进入计划工作区都正常；
  2. 计划的新增、编辑、完成、删除、回收站、归档、搜索、排序正常；
  3. 各模块（计划、工作、学习记录、整理、成绩、未来、备忘）切换正常；
  4. 云端上传、下载、整体同步正常；
  5. 切换语言、切换主题正常；
  6. 退出后回到入口页面；
  7. 在控制台执行 `PlannerModules.list()`，`planner` 的状态为 `started`。

## 7. 待你确认

1. **Planner Domain 第 6～10 批的页面验收**：先完成它再做 11a，还是不等它，直接做 11a？（11a 不碰 Domain 代码，两者在代码上没有交叉；但如果 11a 后出现问题，会更难判断原因。）
2. 同意给注册表加 `startNow` 选项，并补充到接入契约。
3. Planner 作为模块 `planner`，挂载点 `#app-shell`。
4. 先只做 11a；11b、11c 等 11a 验收后再决定。
5. Planner 相关 E2E 由谁运行：你本地运行，还是手动触发 CI。

## 8. 本次验证记录

| 项目 | 结果 |
|---|---|
| 代码改动 | 无 |
| 文档相对链接检查 | 通过（0 个断链） |
| E2E 和页面验证 | 未执行（只做了设计） |
| GitHub Actions 和 Pages | 未检查 |

## 9. 第 11a 批实施记录（2026-12-10）

用户回复“开始 11a”。第 7 节的处理如下：
- 第 1 项：不等 Planner Domain 第 6～10 批的页面验收，直接做 11a；
- 第 2～4 项：按建议执行；
- 第 5 项（E2E 由谁运行）：用户没有答复，本地按惯例不运行，标记为未执行。

**变更文件**

| 文件 | 改动 |
|---|---|
| `module-registry.js` | `register()` 增加可选项 `startNow`：当 `startNow === true` 且挂载点已经存在时，立即同步调用 `start`；否则仍然 `whenReady`。其他模块不受影响 |
| `src/planner/planner-core.js` | 文件末尾原有的 3 行启动块（第 418～420 行）**原样**包进 `function boot(){...}`，后面加 `PlannerModules.register({id:'planner',name:'慢慢计划',owner:'',mount:'#app-shell',startNow:true,init:boot})`，没有注册表时直接 `boot()`。这一行是 IIFE 的最后一条语句，位置和原来的启动块相同。其余代码没改 |
| `src/planner/README.md`（新增） | 模块说明 |
| `sw.js` | `CACHE_NAME` 改为 `daily-weekly-planner-v10-73-56-planner-registry` |
| `scripts/validate-module-registry.mjs` | 新增 11a 检查：<br>- vm 测试 `startNow`：页面仍在 `loading` 时，挂载点存在就在 `register()` 内同步启动，而且不登记 `DOMContentLoaded`；挂载点不存在时等待 DOM，之后状态为 `missing-mount`；出错时被隔离，状态为 `failed`；只有 `=== true` 才生效；<br>- `boot` 正好是原来的 3 行，顺序不变；<br>- 注册语句和挂载点；<br>- `boot()` 只在没有注册表时直接调用；<br>- `planner-core.js` 仍是普通同步脚本，`#app-shell` 和注册表都在它之前 |
| `docs/modular-framework-baseline-and-contract-2026-12-10.md` | 契约第 5.1 节补充 `startNow` |

**时机：** HTML 解析到 `planner-core.js` 时，`readyState` 是 `loading`，`#app-shell` 已经存在，所以 `startNow` 让 `boot` 在 `register()` 内立即执行，执行时机和顺序都和原来一样。唯一的区别是：如果 `boot` 抛错，原来是未捕获的异常，现在由注册表捕获，记录到 AppLogger，状态为 `failed`。`boot` 是脚本的最后一条语句，后面没有别的代码会因此少执行或多执行。

**验证**

| 项目 | 结果 |
|---|---|
| `validate-v10.13.yml` 中的静态命令（本地逐条执行） | 92/92 通过 |
| `scripts/validate-*.mjs` 和 `scripts/test-*.mjs` 全量 | 全部通过，0 失败（`test-plan-migration`、`test-one-star-memo-migration` 从 `planner-core.js` 中提取代码，也都通过） |
| E2E：`planner`、`plan-user-journey`、`entry-flow`、`entry-flow-diagnostics`、`local-storage-fail-closed`、`module-workspaces-smoke`、`admin-workspace-navigation` 等 | **未执行** |
| 页面验收 | **用户确认通过（2026-12-10）**：第 6 节的 7 项 |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及数据。

**接入进度：** 10 个模块都已登记到注册表。Planner 分散的绑定（11b）和改用 `ctx`（11c）是否做，等 11a 验收后再决定。

## 10. 第 11b 批实施记录（2026-12-10）

11a 页面验收通过后，用户回复“开始 11b”。

**核对时发现的约束：** 原文件第 362～382 行的追踪代码（`installActionTracing` 的原内容）会把 `load`、`save`、`switchModule`、`openDialog`、`closeDialog`、`undoLastAction`、`exportBackup`、`confirmDeleteCategory` 等 23 个函数**替换**为带 AppLogger 追踪的版本。所以：
- 在它之前直接传函数引用绑定的事件（分类管理中的 `confirmDeleteCategory`），用的是**未追踪**版本；
- 在它之后绑定的，用的是追踪版本。

如果把所有绑定都挪到追踪之后，分类删除确认会多出追踪日志。因此本批把追踪代码本身也作为一个步骤，放在原来的相对位置。

**变更文件**

| 文件 | 改动 |
|---|---|
| `src/planner/planner-core.js` | 脚本顶层原有的 72 条立即执行语句（不含声明）原样移进 11 个命名函数，加上紧挨着它们的说明注释一起移动。`startPlanner(ctx)` 按原顺序调用这 11 个函数，最后调用 `boot`：<br>`bindEntryActions` → `bindModuleSwitchAndTheme` → `connectCloudConfig` → `bindCloudSyncButtons` → `restoreSortOrder` → `bindCategoryManagement` → `installActionTracing` → `bindPlanControls` → `bindCloudAccount` → `startReleaseAndVersionInfo` → `bindAutomationTests` → `boot`。<br>注册改为 `init:startPlanner`，没有注册表时直接 `startPlanner()`。所有函数和变量声明都没改，也没有改变顺序 |
| `src/planner/README.md` | 写明启动步骤，以及追踪步骤对顺序的约束 |
| `sw.js` | `CACHE_NAME` 改为 `daily-weekly-planner-v10-73-57-planner-startup-steps` |
| `scripts/validate-module-registry.mjs` | 11a 的注册断言改为 `startPlanner`。新增 11b 检查：<br>- `startPlanner` 中的调用顺序；<br>- 每个步骤包含代表性语句，而且该语句在文件中只出现一次；<br>- 追踪用的原始函数表在追踪步骤之前就已捕获 |

**为什么移动后行为不变：**
- 被移动的都是“立即执行”的语句；所有 `const`/`let` 声明和函数声明都留在原处。
- 这些语句移到文件末尾执行时，所有声明都已经初始化，不会因为 TDZ 报错。
- 这些语句只修改 DOM、事件、存储和计时器，不会给后面声明的初始值提供数据。
- 所有声明的初始值也不依赖这些语句的结果：初始值只有 DOM 查询、常量、对象、`Object.create(null)` 和 `APP_VERSION` 计算，被移动的语句不改变这些值。
- 执行时机由 `startNow` 保证，仍是 HTML 解析到该脚本时同步执行。
- 唯一的区别和 11a 一样：如果某一步抛错，现在由注册表捕获并记录，状态为 `failed`，后续步骤不执行。原来是未捕获的异常，同样会导致脚本后续部分都不执行。

**验证**

| 项目 | 结果 |
|---|---|
| 语法解析核对（临时脚本，未提交；用本地 `node_modules/playwright` 自带的 Babel 解析器） | 通过：<br>- 按 `startPlanner` 的调用顺序展开 11 个函数体，得到的 72 条语句和原文件顶层的 72 条语句**逐条相同、顺序相同**；<br>- 原有的 137 个顶层声明（不含新增函数）**逐条相同、顺序相同**；<br>- 顶层只剩注册这一条语句；<br>- 新函数名在原文件中都没有出现过，不会覆盖已有函数 |
| `validate-v10.13.yml` 中的静态命令（本地逐条执行） | 92/92 通过 |
| `scripts/validate-*.mjs` 和 `scripts/test-*.mjs` 全量 | 全部通过，0 失败 |
| E2E：`planner`、`plan-user-journey`、`entry-flow`、`entry-flow-diagnostics`、`local-storage-fail-closed`、`module-workspaces-smoke`、`admin-workspace-navigation` 等 | **未执行** |
| 页面验收 | 用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果）。清单：第 6 节的 7 项，另外再验一项：<br>8. 在“管理分类”里删除一个分类（确认删除），能正常删除 |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及数据。

**后续：** 11c（`PlannerI18n`、`AppLogger` 改为优先用 `ctx`）是否做，等 11b 验收后再决定。

---
最后更新：2026-12-10
