# Scripts

本目录存放开发辅助脚本，主要用于静态契约验证、数据迁移逻辑测试，以及 Agent API 冒烟测试；它们不是网站运行时的业务入口。

## 文件说明

### 版本功能静态验证

以下 `validate-v*.mjs` 脚本通过读取项目源码、配置、迁移 SQL 和文档并执行断言，检查对应功能的关键约定；它们通常不启动浏览器，也不等同于完整 E2E 测试。

| 文件 | 用途 |
|---|---|
| [validate-v10.13.mjs](./validate-v10.13.mjs) | 检查整理模块的独立存储、模块切换、JSON 备份和云端分区等 V10.13 约定。 |
| [validate-v10.14.mjs](./validate-v10.14.mjs) | 检查成绩、未来等模块的入口、默认分类、存储隔离及相关迁移约定。 |
| [validate-v10.25.mjs](./validate-v10.25.mjs) | 检查云端同步前确认、快照保护和同步元数据等约定（脚本输出标记为 V10.26）。 |
| [validate-v10.26.mjs](./validate-v10.26.mjs) | 检查云端同步取消后的状态清理、同步确认和快照保护等约定。 |
| [validate-v10.27.mjs](./validate-v10.27.mjs) | 检查跨模块移动记录、目标模块存储/分类及失败回滚等约定。 |
| [validate-v10.29.mjs](./validate-v10.29.mjs) | 检查对应历史版本的模块与数据行为约定。 |
| [validate-v10.33.mjs](./validate-v10.33.mjs) | 检查模块间移动计划、Memo 独立性和云端同步边界等约定。 |
| [validate-v10.34.mjs](./validate-v10.34.mjs) | 检查外语学习工作区独立模块、备份导入导出和资源接入等约定。 |
| [validate-v10.35.mjs](./validate-v10.35.mjs) | 检查外语学习工作区后续功能及其代码/文档约定。 |
| [validate-v10.36.mjs](./validate-v10.36.mjs) | 检查对应外语学习工作区版本的功能约定。 |
| [validate-v10.37.mjs](./validate-v10.37.mjs) | 检查对应外语学习工作区版本的功能约定。 |
| [validate-v10.38.mjs](./validate-v10.38.mjs) | 检查外语学习工作区后续功能及其代码/资源约定。 |
| [validate-v10.39.mjs](./validate-v10.39.mjs) | 检查天气看板的入口、时区、预报、缓存和 Service Worker 接入约定。 |
| [validate-v10.50.mjs](./validate-v10.50.mjs) | 检查公司网站任务截止日期筛选功能。 |
| [validate-v10.51.mjs](./validate-v10.51.mjs) | 检查公司网站客户/项目概览功能。 |
| [validate-v10.52.mjs](./validate-v10.52.mjs) | 检查公司网站待办事项功能。 |
| [validate-v10.53.mjs](./validate-v10.53.mjs) | 检查公司网站项目与客户关联及贡献汇总功能。 |
| [validate-v10.54.mjs](./validate-v10.54.mjs) | 检查公司网站业务趋势分析功能。 |
| [validate-v10.56.mjs](./validate-v10.56.mjs) | 检查公司业务记录、交易/文档/附件、API 和安全约定。 |
| [validate-v10.58.mjs](./validate-v10.58.mjs) | 检查公司 API 完整分页读取和缓存行为约定。 |
| [validate-v10.59.mjs](./validate-v10.59.mjs) | 检查公司业务附件类型、大小和相关接口约定。 |
| [validate-v10.60.mjs](./validate-v10.60.mjs) | 检查公司月度现金流统计及金额/币种边界。 |
| [validate-v10.61.mjs](./validate-v10.61.mjs) | 检查公司业务状态历史记录及其数据库/API 约定。 |
| [validate-v10.62.mjs](./validate-v10.62.mjs) | 检查公司业务活动历史记录及其数据库/API 约定。 |
| [validate-v10.63.mjs](./validate-v10.63.mjs) | 检查公司业务决策中心的指标、建议和数据边界。 |
| [validate-v10.64.mjs](./validate-v10.64.mjs) | 检查客户与项目贡献分析及金额归属约定。 |
| [validate-v10.65.mjs](./validate-v10.65.mjs) | 检查客户关系健康度分析及相关指标约定。 |
| [validate-v10.66.mjs](./validate-v10.66.mjs) | 检查项目交付进度分析及日期/风险边界。 |
| [validate-v10.67.mjs](./validate-v10.67.mjs) | 检查仓库管理初始数据、前端接入、导入保护和版本约定。 |
| [validate-v10.68.mjs](./validate-v10.68.mjs) | 检查仓库管理云端 API、数据库迁移、RLS 和权限约定。 |
| [validate-v10.70.mjs](./validate-v10.70.mjs) | 检查仓库管理批量清除功能及相关前端/版本约定。 |
| [validate-module-registry.mjs](./validate-module-registry.mjs) | 检查主系统模块注册表 `module-registry.js` 的行为（模拟 DOM），以及 Weather 和 Stock 两个试点的接入顺序、SW 缓存、注册调用和 `ctx.i18n` 的使用。第 3a 批起，还检查主系统 `workspace-shell.js` 负责的工作区切换：加载顺序、外语模块不再自己实现切换，以及在模拟 DOM 中验证切换行为。第 3b 批起，还检查主系统 `auth-context.js` 负责的登录状态：加载顺序、Planner 不再保存自己的会话、登录和退出事件的触发顺序不变，并在 vm 中验证 `PlannerAuth` 和兼容别名的行为。 |

> 这些脚本按功能/历史版本累积保留，文件编号不代表当前应用版本，也不表示每个历史版本都有对应脚本。

### 数据迁移测试

| 文件 | 用途 |
|---|---|
| [test-plan-migration.mjs](./test-plan-migration.mjs) | 从 `index.html` 提取生产计划分类迁移函数，以测试数据验证分类迁移、回收站记录和完成状态等处理。 |
| [test-one-star-memo-migration.mjs](./test-one-star-memo-migration.mjs) | 从 `index.html` 提取一星记录迁移函数，以测试数据验证多个模块记录迁入 Memo 时的数据和完成状态处理。 |

这两个脚本使用本地测试数据验证迁移函数，不会连接生产数据库或修改用户云端数据。

### Agent API 冒烟测试

| 文件 | 用途 |
|---|---|
| [agent-api-smoke-test.ps1](./agent-api-smoke-test.ps1) | 使用隐藏输入的现有 Planner 密码调用 Agent API，创建任务并检查执行、暂停/恢复及报告持久化流程。 |

**注意：** 该 PowerShell 脚本会向配置的 Agent API 创建真实测试任务，不是纯静态检查；仅在明确准备好测试账号、目标仓库和 API 环境时手动运行。

## 如何运行

> 本目录的校验脚本只需要 Node.js，本地可直接运行。Playwright 浏览器 E2E（`tests/e2e/`）**本地默认不运行**：需要先下载匹配版本的 Chromium，耗时且容易卡住；只在用户明确要求时，优先用手动触发的 GitHub Actions 运行。见 [Git 分支与日常开发规则](../docs/git-branching-workflow.md) 第 3 节。

### 通过 npm 命令

项目在根目录 `package.json` 中为部分验证脚本配置了快捷命令。例如：

```bash
npm run test:validate:language
npm run test:validate:company-records
npm run test:validate:repositories-cloud
npm run test:validate:repositories-bulk-clear
```

可用命令及其对应脚本以 [package.json](../package.json) 的 `scripts` 字段为准；并非目录中的每个历史脚本都有独立 npm 命令。

### 直接运行单个脚本

在仓库根目录执行：

```bash
node scripts/validate-v10.70.mjs
node scripts/test-plan-migration.mjs
node scripts/test-one-star-memo-migration.mjs
```

PowerShell 冒烟测试需在 Windows PowerShell 环境中按需执行：

```powershell
.\scripts\agent-api-smoke-test.ps1
```

### 共享辅助模块（scripts/lib）

| 文件 | 用途 |
|---|---|
| [lib/release-contract.mjs](./lib/release-contract.mjs) | 版本标识检查：`assertAppVersionAtLeast`、`assertCacheNameAtLeast`、`assertPackageVersionAtLeast`。只检查 APP_VERSION / CACHE_NAME / VERSION 格式正确且**不低于**引入该功能的版本，不再逐个列出版本号。 |
| [lib/planner-domain.mjs](./lib/planner-domain.mjs) | `loadPlannerDomain()`：在隔离的 VM 中加载 `src/planner/planner-domain.js`，让校验直接调用真实的 Domain 规则，而不是搜索源码文本。 |

**编写新校验时：** 不要再写“版本号必须在某个列表中”或“源码必须包含某段压缩代码”这类断言；版本用上面的 AtLeast 函数，Planner 规则用 `loadPlannerDomain()` 做行为断言。代码已迁入 `src/` 的模块，从新路径读取。

**2026-12-10 B-1 修复：** `validate-v10.67.mjs` 不再强制要求 `data/repositories.seed.json`（个人仓库清单按设计不提交到公开仓库），只有本地存在该文件时才校验其结构，并始终断言页面不会加载它，本地运行已通过。`test-one-star-memo-migration.mjs` 在 workflow 中的路径已改为 `scripts/`，并改为从 `PlannerDomain` 注入 `isCompleted` 等函数，本地运行已通过。`validate-v10.13.mjs` 已于 2026-12-10 整理并通过（不在 CI 命令列表中，可手动运行）。

## 验证范围说明

- `validate-v*.mjs`：以源码/配置静态断言为主；通过只表示脚本检查的约定满足，不代表完整功能测试、浏览器验收或生产部署成功。
- `test-*-migration.mjs`：以本地构造的数据验证迁移函数；不代表已经在生产数据上执行迁移。
- `agent-api-smoke-test.ps1`：会调用远程 API 并创建测试任务，运行前必须确认目标环境。
- 是否接入 GitHub Actions、是否在当前 CI 中实际执行，应以对应 workflow 和最近一次运行记录为准，不能仅凭脚本存在推断。
- 新增或修改脚本时，应同步更新本文件，说明用途、运行方式及是否会访问/修改远程数据。
