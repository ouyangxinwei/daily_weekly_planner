# Company 模块（个人公司）

已在模块化框架第 10a 批中作为**一个**模块接入注册表；第 10b 批改为通过 `ctx` 使用公共能力。设计见 [Company 接入设计方案](../../docs/modular-framework-company-design-2026-12-10.md)。

| 项目 | 内容 |
|---|---|
| 模块 ID | `company` |
| 负责人 | 项目所有者（整个模块统一负责） |
| 职责 | 个人公司业务：客户、项目、跟进、任务、业务概览、待办中心、趋势、决策、贡献分析、客户健康、交付分析、交易、单据、附件、现金流 |
| 唯一入口 | `company-module.js`（`index.html` 中唯一一个 Company 的 `<script type="module">`）。它调用 `PlannerModules.register({ id: 'company', mount: '#company-workspace-root', init })`，并在 `init` 中**按固定顺序**启动三个部分 |
| 启动顺序 | 1. `company-website.js`：填充根节点（客户管理）<br>2. `company-business.js`：依赖根节点，安装 `#cw-business-nav` 和各业务面板<br>3. `company-records-workspace.js`：依赖业务导航，加入交易、单据和现金流<br>三个文件都 `export function init(ctx)`，不再自行启动 |
| 上下文辅助 | `company-context.js`：`setContext`、`auth`、`t`、`isCompanyWorkspace`。三个部分不再直接读取 `PlannerCompanyContext`、`PlannerI18n` 和 `data-workspace`；迁移 R4 新增 `root()`（优先 `ctx.root`）、`reportError(error, action)` 和 `reportApiError(error, action, code)` |
| 纯规则文件 | `company-records-rules.js`、`company-overview-metrics.js`、`company-todo-center.js`、`company-business-trends.js`、`company-decision-center.js`、`company-contribution-analysis.js`、`company-customer-health.js`、`company-project-customer-overview.js`、`company-project-delivery-analysis.js`、`company-task-date-filter.js`、`company-record-loader.js`：只通过 ES module `export` 导出，没有副作用 |
| 挂载点 | `index.html` 共享头部之后的静态 `<section id="company-workspace-root" class="cw-root">`，排在外语学习区根节点之前；页面上没有时，`company-website.js` 仍会自己创建 |
| 内部全局对象 | `window.CompanyWebsite`、`window.CompanyBusiness`、`window.CompanyRecords`：三个部分之间互相调用，E2E 也在用。它们在各文件加载时定义，**不供其他模块使用** |
| 内部事件 | `company-business-tab-change`（business 派发，records 监听） |
| 使用的公共能力 | 三个部分都通过 `company-context.js` 读取：`auth()`（`ctx.auth.getAuth()`，回退到 `window.PlannerCompanyContext`）、`t()`（`ctx.i18n`，回退到 `window.PlannerI18n`，只有 website 使用）、`isCompanyWorkspace()`（`ctx.workspace.current()`，回退到 `data-workspace`）。`company-module.js` 在启动各部分之前调用 `setContext(ctx)`。事件仍直接监听：`planner-auth-change`、`planner-language-change`。重新进入公司工作区由注册表调用 `company-module.js` 的 `activate`（生命周期 L3，2026-12-10），依次调用 website、business 导出的 `activate`；只有不经过注册表的旧启动方式才监听 `planner-workspace-change` |
| 挂载点和错误上报（迁移 R4） | 三个部分都通过 `company-context.js` 的 `root()` 取得根元素（注册表启动时为 `ctx.root`）。云端失败在各自的请求函数里统一上报一次，动作名为 `website-<method>`、`business-<method>`、`records-<method>`，文件直传失败为 `records-upload`；不带请求路径（路径里可能有搜索词）。账号或输入问题不上报：`AUTHENTICATION_FAILED`、`VALIDATION_ERROR`、`INVALID_JSON`、`REQUEST_TOO_LARGE`、`RECORD_NOT_FOUND`、`RECORD_IN_USE_OR_INVALID_RELATION`、文件过大或类型不允许、文件名无效、文件内容不符、金额无效。界面提示不变。见 [契约差异表与试点方案](../../docs/modular-framework-contract-gap-and-pilot-2026-12-10.md) §14 |
| 后端 | Edge Function `company-api`（Basic 认证），只连接慢慢计划的 Supabase 项目 |
| 样式 | `company-website.css`、`company-business.css`（在 `index.html` 中静态引入） |

## 测试

- E2E：`company-website`、`company-business`、`company-records`、`company-task-due-date`、`company-navigation`。其中 `company-navigation` 由 `nightly-e2e.yml` 定时运行；其余都通过覆盖 `window.PlannerCompanyContext` 注入测试凭据。

```powershell
npx playwright test tests/e2e/company-*.spec.js
```

- 静态校验：`validate-v10.50`～`v10.54`、`v10.56`、`v10.58`～`v10.66`，以及 `validate-module-registry.mjs`

## 已知问题和后续

- `company-business.js` 有 1345 行，内部结构没有拆分，留待以后评估。
- `getAuth()` 返回的结果中含明文密码，属于系统级安全事项，见 [第三批设计方案](../../docs/modular-framework-batch3-design-2026-12-10.md) 第 2.2 节。
