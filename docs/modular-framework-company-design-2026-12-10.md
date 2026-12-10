# 模块化框架：Company 模块接入设计方案（2026-12-10）

- 状态：**已完成：第 10a 批（启动方式）和第 10b 批（改用 `ctx`）均已通过用户页面验收**
- 前置：第 1～9 批（含 3a、3b）均已通过用户页面验收，已有 8 个模块接入注册表。见 [基线核对与最小接入契约方案](modular-framework-baseline-and-contract-2026-12-10.md) 第 10～17 节
- 核对对象：`main` @ `49f04f5`，只做了静态阅读

## 1. 为什么要先写设计

Company 是最大的业务模块，共 14 个 JS 文件、约 3200 行。它不像前几批那样只有一个入口文件，有三点需要先定下来：

1. **它算一个模块还是三个模块？** 现在有 3 个入口文件，各自启动，并且互相通过全局对象调用。
2. **启动顺序的依赖目前是隐含的。** 三个入口之间存在先后依赖，靠 `index.html` 中脚本的排列顺序来保证。
3. **测试和校验多。** 有 5 个 E2E（其中 `company-navigation` 由夜间工作流定时运行），还有 15 个 `validate-v10.5x/6x` 静态校验覆盖它。

## 2. 现状（静态核对）

### 2.1 文件结构

| 类型 | 文件 | 行数 | 说明 |
|---|---|---|---|
| 入口 1 | `company-website.js` | 236 | 客户管理；**负责创建** `#company-workspace-root`（在 `.top` 之后动态插入）；导出 `window.CompanyWebsite` |
| 入口 2 | `company-business.js` | 1345 | 业务主界面：标签导航 `#cw-business-nav`、概览、待办、项目、趋势、决策等；import 10 个规则文件；导出 `window.CompanyBusiness`；派发 `company-business-tab-change` |
| 入口 3 | `company-records-workspace.js` | 584 | 交易、单据、附件、现金流；import `company-records-rules.js`；导出 `window.CompanyRecords`；监听 `company-business-tab-change` |
| 纯规则 | `company-records-rules.js`、`company-overview-metrics.js`、`company-todo-center.js`、`company-business-trends.js`、`company-decision-center.js`、`company-contribution-analysis.js`、`company-customer-health.js`、`company-project-customer-overview.js`、`company-project-delivery-analysis.js`、`company-task-date-filter.js`、`company-record-loader.js` | 共约 1050 | 用 ES module `export` 导出，没有副作用，不访问 DOM 和全局对象 |
| 样式 | `company-website.css`、`company-business.css` | 469 | 在 `index.html` 中静态引入 |

`index.html` 第 426～428 行依次以 `type="module"` 引入三个入口。

### 2.2 启动链路和隐含的顺序依赖

三个入口的结尾都是同一种写法：`if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();`。ES module 执行时，页面已经是 `interactive` 状态，所以三个入口会**按脚本的排列顺序依次立即调用 `init()`**：

1. `company-website` 的 `init()` 创建 `#company-workspace-root`；
2. `company-business` 的 `init()` 先检查 `if (!root()) return;`。**如果第 1 步还没执行，它会直接放弃启动。** 检查通过后，它会安装标签导航 `#cw-business-nav` 和各个面板；
3. `company-records-workspace` 的 `init()` 先检查 `if (!install()) return;`。它依赖第 2 步生成的 `#cw-business-nav` 和工作区根节点。

这个顺序只靠 `index.html` 中三行 `<script>` 的先后来保证，代码里没有任何显式声明。

### 2.3 依赖的主系统能力

| 能力 | 用法 |
|---|---|
| 登录信息 | 三个入口都通过 `window.PlannerCompanyContext?.getAuth?.()` 读取（`authContext()` / `auth()`），然后用 Basic 认证调用 `company-api` |
| 多语言 | 只有 `company-website.js` 直接调用 `window.PlannerI18n?.t(...)`；business 和 records 的界面文字由 `i18n.js` 的 DOM 观察器统一翻译 |
| 工作区 | website 和 business 直接读取 `document.documentElement.dataset.workspace === 'company'`，并监听 `planner-workspace-change` 事件 |
| 事件 | 监听 `planner-auth-change`（清空内存数据并重新加载）和 `planner-language-change` |

### 2.4 内部协作

- business 调用 `window.CompanyWebsite.refresh / showAllCustomers / focusCustomer` 和 `window.CompanyRecords.reload / openAttachments`。
- records 调用 `window.CompanyBusiness.loadRecords / switchTab / openCustomer`，并监听 business 派发的 `company-business-tab-change`。
- 模块外部（Planner、entry-flow 等）**没有**代码引用 `window.Company*`；这三个全局对象只在 Company 内部和 E2E 中使用。

### 2.5 测试和校验

- E2E：`company-website`、`company-business`、`company-records`、`company-task-due-date`、`company-navigation`。5 个文件都在页面加载后覆盖 `window.PlannerCompanyContext`，用来注入测试凭据；第 5 批已经让 `ctx.auth.getAuth()` 每次调用时读取这个别名，所以覆盖仍然有效。`company-navigation` 由 `nightly-e2e.yml` 定时运行。
- 静态校验：`validate-v10.50`～`v10.66` 中有 15 个读取 `src/company/*`（v10.50～54、56、58～66）。经检查，没有一个断言依赖启动语句、`<script>` 标签或 `window.Company*` 的赋值写法。

## 3. 设计决定（建议）

### 3.1 作为**一个**模块接入：`company`

总方案第 4 阶段说过：“Company 等较大模块可由一个负责人整体负责，不必为了形式拆给多人。”三个入口共享同一个根节点、同一套登录信息和标签导航，内部互相调用，拆成三个注册模块只会把这些内部依赖暴露到注册表层面。所以作为一个模块接入。

### 3.2 新增唯一入口 `src/company/company-module.js`，显式声明启动顺序

```js
// company-module.js (ES module, the only Company <script> in index.html)
import { init as initWebsite } from './company-website.js';
import { init as initBusiness } from './company-business.js';
import { init as initRecords } from './company-records-workspace.js';

function init(ctx) {
  initWebsite(ctx);   // creates #company-workspace-root
  initBusiness(ctx);  // needs the root; installs #cw-business-nav
  initRecords(ctx);   // needs the business nav
}

if (window.PlannerModules) window.PlannerModules.register({ id: 'company', name: '个人公司', owner: '', mount: '#app-shell', init });
else init();
```

- 三个入口文件**不再自行启动**，改为 `export function init(ctx)`。函数体不变，只把文件末尾的 `readyState` 启动语句删掉，并在 `init` 开头保存 `ctx`。
- 三个全局对象 `window.CompanyWebsite`、`CompanyBusiness`、`CompanyRecords` **保留**，因为 Company 内部和 E2E 都在用。它们仍在模块加载时定义，和 Learning Meetings 的做法一致。
- **挂载点：** 有两个方案，建议用 A：
  - **A（建议）：** 和第 8 批 Language Learning 一样，在 `index.html` 共享头部之后放一个静态的 `<section id="company-workspace-root" class="cw-root" aria-label="个人公司网站">`，`mount` 设为 `'#company-workspace-root'`。`company-website` 的 `init()` 保留“找不到时自己创建”的逻辑作为回退。
  - **B：** `mount` 设为 `'#app-shell'`，根节点仍由代码动态创建。不改 HTML，但挂载点的含义不准确。
  - 选 A 时需要确认：动态创建时，根节点在 DOM 中的位置相对 Language Learning 的根节点是怎样的。两者都插在 `.top` 之后，后插入的会排在前面。实施时先在页面上确认现在的实际顺序，静态 HTML 按同样的顺序放置，保证 DOM 结构不变。

### 3.3 改用 `ctx` 提供的公共能力（保留回退）

| 现在 | 改为 |
|---|---|
| `window.PlannerCompanyContext?.getAuth?.()` | `(ctx.auth \|\| window.PlannerCompanyContext)?.getAuth?.()` |
| `window.PlannerI18n?.t(...)`（website） | `(ctx.i18n \|\| window.PlannerI18n)?.t(...)` |
| `document.documentElement.dataset.workspace === 'company'` | `(ctx.workspace?.current?.() \|\| document.documentElement.dataset.workspace) === 'company'` |

三个入口共用一个很小的内部辅助对象，比如 `company-context.js`，导出 `setContext(ctx)`、`auth()`、`t()`、`isCompanyWorkspace()`，避免在三个文件里重复写回退逻辑。

### 3.4 分批实施

| 批次 | 内容 | 风险 |
|---|---|---|
| **10a** | 新增 `company-context.js` 和 `company-module.js`；三个入口改为 `export init`，删除自启动语句；`index.html` 把三个 `<script>` 换成一个；加静态挂载点（方案 A）；`sw.js` 加入新文件；补充校验和 README | 中：只改启动方式，不改业务。风险在启动顺序和 ES module 的导入方式（某个文件导入失败会让整个 Company 无法启动） |
| **10b** | 三个入口里的 `auth`、`t`、工作区判断改为通过 `company-context.js` 使用 `ctx` | 低：机械替换，有回退 |

10a 验收通过后再做 10b。也可以在 10a 验收通过后合并做，由你决定。

## 4. 本方案明确不做

- 不拆分 `company-business.js`（1345 行）的内部结构，也不改任何业务规则文件。
- 不删除 `window.CompanyWebsite`、`CompanyBusiness`、`CompanyRecords`。内部协作和 E2E 都依赖它们，改成 import 调用要另行评估。
- 不改 `company-api`、数据库、RLS 和 CSS。
- 不改 E2E 注入凭据的方式。
- 不更新 VERSION 和 CHANGELOG。

## 5. 验证计划

- **静态：**
  - 加载顺序：`index.html` 只剩一个 Company 入口，并且在主系统文件之后；
  - 三个入口不再出现 `document.readyState` 自启动语句，并且都导出 `init`；
  - `company-module.js` 按 website → business → records 的顺序调用；
  - `window.Company*` 仍然存在；
  - `company-api` 的路径没有改；
  - `validate-v10.50`～`v10.66` 全部通过。
- **E2E（建议由你或手动 CI 运行；本地按惯例不跑）：** `company-website`、`company-business`、`company-records`、`company-task-due-date`、`company-navigation`。
- **页面验收：**
  1. 进入公司工作区后，客户、业务各标签、交易和单据、附件、现金流趋势都能正常显示；
  2. 新增和编辑客户、项目、跟进、任务、交易正常；
  3. 在各标签之间切换正常；
  4. 退出后重新登录，数据会重新加载；
  5. 切换语言后，文字跟着变；
  6. 在控制台执行 `PlannerModules.list()`，`company` 的状态为 `started`。

## 6. 待你确认

1. 同意 Company 作为**一个**模块 `company` 接入，由新增的 `company-module.js` 统一入口，并显式声明启动顺序。
2. 挂载点选用**方案 A**（静态 `#company-workspace-root`）。
3. 分 10a（启动方式）和 10b（改用 `ctx`）两批实施，还是合并为一批。
4. Company 的 5 个 E2E 是否由你运行，或者手动触发 CI 来运行，作为 10a 验收的一部分。10a 改的是启动链路，E2E 的价值比前几批高。

## 7. 本次验证记录

| 项目 | 结果 |
|---|---|
| 代码改动 | 无 |
| 文档相对链接检查 | 通过（0 个断链） |
| E2E 和页面验证 | 未执行（只做了设计） |
| GitHub Actions 和 Pages | 未检查 |

## 8. 第 10a 批实施记录（2026-12-10）

用户回复“开始 10a”。第 6 节的第 1、2 项按建议执行：Company 作为一个模块接入，挂载点用方案 A。第 3 项按分批处理，先做 10a。第 4 项（E2E 由谁运行）用户没有答复，本地按惯例不运行，标记为未执行。

**变更文件**

| 文件 | 改动 |
|---|---|
| `src/company/company-module.js`（新增） | 唯一入口：import 三个部分的 `init`，按 website → business → records 的顺序调用；通过 `PlannerModules.register({ id: 'company', mount: '#company-workspace-root', init })` 注册。没有注册表时，按原方式在 DOM 就绪后启动 |
| `src/company/company-website.js` | 删除末尾的 `readyState` 自启动语句，改为把 IIFE 内的 `init` 保存到模块变量 `startWebsite`，并 `export function init(ctx)`。`createRoot()` 改为：挂载点已有内容就直接返回；挂载点为空（静态挂载点）就填充内容；不存在时才创建并插入到 `.top` 之后（回退）。业务代码和 `window.CompanyWebsite` 都没改 |
| `src/company/company-business.js`、`src/company/company-records-workspace.js` | 同样删除自启动语句，改为 `startBusiness`/`startRecords` 加 `export function init(ctx)`。业务代码、全局对象和事件都没改 |
| `index.html` | 三个 Company `<script type="module">` 合并为一个 `company-module.js`；在共享头部之后、外语根节点之前加静态挂载点 `<section id="company-workspace-root" class="cw-root" aria-label="个人公司网站">`。这个顺序和两者都在运行时插到 `.top` 之后时的实际顺序一致：Company 后执行，所以排在前面 |
| `src/company/README.md`（新增） | 模块说明 |
| `sw.js` | `APP_FILES` 加入 `./src/company/company-module.js`；`CACHE_NAME` 改为 `daily-weekly-planner-v10-73-54-company-module` |
| `scripts/validate-module-registry.mjs` | 第 3b 批中检查“登录在使用方之前加载”的断言改为看 `company-module.js`。新增 10a 检查：<br>- `index.html` 中只有一个 Company 脚本；<br>- 静态挂载点的位置；<br>- 注册调用；<br>- 三个部分的启动顺序；<br>- 三个文件都导出 `init` 且不再自启动；<br>- SW 缓存清单；<br>- website 的挂载点回退逻辑；<br>- 三个全局对象保留 |
| `scripts/validate-v10.56.mjs` | 原断言“`index.html` 中 business 脚本在 records 之前”改为检查 `company-module.js` 中 `initBusiness` 先于 `initRecords` 调用 |
| `.github/workflows/validate-v10.13.yml` | 新增 `node --check src/company/company-module.js` |

**时机变化：**
- 原来每个文件执行完立即调用自己的 `init`，所以 business 的 `init` 运行时，records 文件还没加载，`window.CompanyRecords` 也还不存在。
- 现在三个文件都加载完、全局对象都定义好之后，才由入口依次调用 `init`。按代码检查，`init` 期间只在事件处理器里调用其他部分的全局对象，所以这个变化不会影响行为；如果有影响，也只会让依赖更可靠。

**验证**

| 项目 | 结果 |
|---|---|
| `validate-v10.13.yml` 中的静态命令（本地逐条执行） | 91/91 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| Node 加载冒烟（临时脚本，未提交） | 通过：用最小的 window/document 桩在 Node 中 import `company-module.js`。import 依赖全部能解析，三个文件加载时没有报错，三个全局对象都已定义，注册表收到 `company @ #company-workspace-root`。**没有**调用 `init`，也没有验证 DOM 行为 |
| E2E：`company-website`、`company-business`、`company-records`、`company-task-due-date`、`company-navigation` | **未执行**。`company-navigation` 会在下一次夜间工作流中运行，结果未检查 |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 进入公司工作区后，客户列表正常；<br>2. 业务各标签（概览、待办、项目、趋势、决策、贡献、客户健康、交付）都能切换并显示；<br>3. 交易、单据、附件、现金流正常；<br>4. 新增和编辑客户、项目、跟进、任务、交易都正常；<br>5. 退出再登录后数据重新加载；<br>6. 切换语言后文字跟着变；<br>7. 外语工作区仍然正常（两者的根节点相邻）；<br>8. 在控制台执行 `PlannerModules.list()`，`company` 的状态为 `started` |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及数据。

**接入进度：** 9 个模块已接入，只剩 Planner。

## 9. 第 10b 批实施记录（2026-12-10）

10a 页面验收通过后，用户回复“开始 10b”。

**变更文件**

| 文件 | 改动 |
|---|---|
| `src/company/company-context.js`（新增） | 导出 `setContext(ctx)`、`auth()`、`t(text)`、`isCompanyWorkspace()`。每个函数都优先用 `ctx`，没有时回退到原来的全局对象：<br>- `auth()`：`ctx.auth.getAuth()`，回退到 `window.PlannerCompanyContext.getAuth()`，都没有时返回 `null`；<br>- `t()`：`ctx.i18n.t()`，回退到 `window.PlannerI18n.t()`，都没有时返回 `undefined`，调用方原有的“`|| 中文原文`”回退保持不变；<br>- `isCompanyWorkspace()`：`ctx.workspace.current()`，回退到 `data-workspace` |
| `src/company/company-module.js` | 在启动三个部分之前调用 `setContext(ctx)` |
| `src/company/company-website.js` | `authContext()` 改为调用 `auth()`；3 处 `window.PlannerI18n?.t(` 改为 `t(`；4 处 `data-workspace` 判断改为 `isCompanyWorkspace()` |
| `src/company/company-business.js` | `auth()` 改为调用 `company-context`；2 处 `data-workspace` 判断改为 `isCompanyWorkspace()` |
| `src/company/company-records-workspace.js` | `auth()` 改为调用 `company-context` |
| `src/company/README.md` | 更新“使用的公共能力”，加入上下文辅助文件 |
| `sw.js` | `APP_FILES` 加入 `./src/company/company-context.js`；`CACHE_NAME` 改为 `daily-weekly-planner-v10-73-55-company-context` |
| `scripts/validate-module-registry.mjs` | 新增 10b 检查：<br>- `setContext` 在启动各部分之前调用；<br>- 三个部分都 import `company-context.js`，不再直接读取 `PlannerCompanyContext`、`PlannerI18n` 和 `dataset.workspace`；<br>- SW 缓存清单；<br>- 在 Node 中实际执行 `company-context.js`：没有 `ctx` 时回退到全局对象，有 `ctx` 时优先用 `ctx`，两者都没有时返回 `null`/`undefined` |
| `.github/workflows/validate-v10.13.yml` | 新增 `node --check src/company/company-context.js` |

**行为对照：**
- `ctx.auth.getAuth()` 每次调用时都读取 `PlannerCompanyContext` 别名（第 5 批的做法），所以 E2E 在页面加载后覆盖别名来注入测试凭据，仍然有效。
- `PlannerWorkspace.current()` 读的就是 `data-workspace`（`language`/`company`/`ai` 原样返回，其余都视为 `plan`），所以“是否是公司工作区”的判断结果和原来一致。
- 事件监听（`planner-workspace-change`、`planner-auth-change`、`planner-language-change`、`company-business-tab-change`）没有改。

**验证**

| 项目 | 结果 |
|---|---|
| `validate-v10.13.yml` 中的静态命令（本地逐条执行） | 92/92 通过 |
| `scripts/validate-*.mjs` 全量 | 全部通过，0 失败 |
| Node 加载冒烟（第 10a 批的临时脚本，未提交） | 通过：import 依赖全部能解析，三个全局对象都已定义，注册成功。没有调用 `init` |
| E2E：5 个 `company-*.spec.js` | **未执行** |
| 页面验收 | **用户确认通过（2026-12-10）**。验收内容：<br>1. 进入公司工作区后，客户列表、业务各标签、交易和单据正常加载；<br>2. 客户卡片上的“联系人”、连接状态提示、删除客户的确认框在切换语言后会翻译；<br>3. 从其他工作区切回公司工作区时，数据会刷新；<br>4. 退出再登录后，数据会重新加载；未登录时显示“请先在计划工作区登录”；<br>5. 在控制台执行 `PlannerModules.list()`，`company` 的状态为 `started` |
| GitHub Actions 和 Pages | 未检查 |

**回滚：** 还原本批提交即可，不涉及数据。

**Company 接入完成。** 剩下的只有 Planner，见 [Planner 接入设计方案](modular-framework-planner-design-2026-12-10.md)。

---
最后更新：2026-12-10
