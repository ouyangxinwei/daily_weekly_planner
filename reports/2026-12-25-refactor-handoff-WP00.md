# 全项目代码重构交接报告｜WP00（只读盘点与交接）

- 日期：2026-12-25（JST）
- 仓库 / 分支：`ouyangxinwei/daily_weekly_planner` / `main`
- 起始提交：[`e3dc309`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/e3dc3090a119218a84080e9bd5d5badcefea98a0)
- 结束提交：见 [HANDOFF](../docs/rebuild/HANDOFF.md)「WP00 提交记录」（提交无法在自身内容中写入自己的 SHA）
- 重构规范：`01ReCode/standards/` v0.1

## 0. 接手者先看

1. **本轮没有修改任何代码。** 本轮是只读盘点、静态检查和交接文档。
2. 此前 2026-12-25 的提交（[`4f95696`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/4f95696)…`e3dc309`）按 Git 记录也只改文档。重构代码停在 2026-12-23 的 [`2feea58`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/2feea58)，属于**前期模块整理**，不是本轮成果，也不等于整体重构完成。
3. `dev/src/` 覆盖 9 个业务模块。**Planner、平台脚本、`index.html`、`sw.js`、服务端代码尚无重构版。**
4. 原正式源码自 `20515e9` 起在 `01ReCode/` 外只改过一份文档（`docs/implementation/slowly-planner-v2-refactoring-taskbook.md`），所以 `dev/src/` 的代码基准没有漂移。
5. 项目所有者已于 2026-12-25 选择 **D1-A**：G0 未通过不阻塞仅依赖仓库源码、且不改变业务行为/数据契约的独立代码重构；每个具体开发批次仍须单独确认。生产/运行证据、认证/权限、数据迁移、API/RPC/Edge Function、Key/schema、备份格式、架构边界、正式入口等继续阻塞并须单独授权。

## 1. 本轮工作概况

| 项目 | 内容 | 状态 |
|---|---|---|
| 目标 | 按[交接提示词](../prompts/refactor-handoff-report-prompt.md)生成可接续的报告 | 已完成 |
| 原源码盘点（[计划](../tasks/V2-full-development-plan.md) WP-00） | 结构、入口、注册、存储、接口、依赖 | **部分完成**（深度见 2.1） |
| `dev/src/` 静态检查与规范评估 | 见第 3、6 节 | 部分完成（非逐行审核） |
| 代码重构 | — | 本轮未开始 |

本轮写入文件：本报告；更新 `HANDOFF.md`、`README.md`、`reports/README.md`、`tasks/README.md`、`tasks/V2-full-development-plan.md`。

依据说明：本轮只能看到仓库内的记录，看不到此前聊天中的工作过程。

审核状态：**非独立审核**（作者自查）。共同规范库的 L0 原文链接本会话无法打开，仅读了仓库内摘要 `docs/ai-coding-behavior-standard.md`。

## 2. 原项目源码分析

### 2.1 阅读深度

| 深度 | 路径 |
|---|---|
| 全文阅读 | `module-registry.js`、`workspace-shell.js`、`auth-context.js`、`sw.js`、`role-control.js`、`index.html` 第 394 行至结尾、`src/company/company-module.js` |
| 局部阅读 / 定向检索 | `src/planner/planner-core.js`、`planner-domain.js`、`entry-flow.js`、`i18n.js`、`credential-fields.js`、`logger.js`、`health-check.js` |
| 仅量化扫描（行数、全局对象、事件、存储、请求） | 其余 `src/**/*.js`、`runtime-logs.js` |
| 仅检索路由、RPC、建表语句 | `supabase/functions/*`、`supabase/migrations/*` |
| 本轮未读 | `index.html` 第 1–393 行（仅检索）、`tests/`、`scripts/`、`testnisa-lab/`、`88WordGame/`、`99aiweb/`、`tools/`、多数 `docs/` |

未读原因：单轮时间取舍，且部分目录是否属于重构范围尚未决定（D2）。既有逐模块台账见 [R0 进度报告 02](R0-G0-001-progress-02.md) 及 `docs/architecture/appendices/`，属历史证据，本轮未重新逐项核对。

### 2.2 入口与调用关系

`index.html` 第 394–431 行按顺序加载：
`i18n → logger → runtime-logs → health-check → module-registry → workspace-shell → auth-context → weather → stock → credential-fields → planner-domain → planner-core → 内联导航 → diary → repository(defer) → role-control → entry-flow → learning-meetings → agent(defer) → ai-management(defer) → language(module) → company(module)`。
另有两段内联脚本（管理员导航、子工作区；后者改写各弹窗的 `showModal/close`）。

- 模块注册：`PlannerModules.register({id, mount, init, workspace?, activate?})`；共 10 个业务模块。
- 注册表向模块提供 `ctx.root / i18n / logger / workspace / auth / reportError`（`module-registry.js`）。
- Planner 用 `startNow: true` 同步启动（`planner-core.js:514`），其他模块依赖它保持原时序。
- `sw.js`：网络优先；`APP_FILES` 是手写清单，任何文件增删或改名都要同步。

### 2.3 公共能力与跨模块依赖

| 能力 | 提供方 | 使用方式 |
|---|---|---|
| 模块注册与生命周期 | `module-registry.js` | 全部模块 |
| 工作区切换 | `workspace-shell.js`（`planner-workspace-change`） | 注册表、部分模块 |
| 认证 | `auth-context.js`：`PlannerAuth`，兼容别名 `PlannerCompanyContext` | Company、Diary、Repository |
| 多语言 | `i18n.js`（`planner-language-change`） | 大部分模块 |
| 日志 | `logger.js`、`runtime-logs.js` | 经 `ctx.reportError` 等 |
| 认证事件 | `planner-cloud-authenticated`、`planner-auth-change` | 入口页与业务模块 |
| 直接跨模块调用 | `planner-core.js` → `PlannerLearningMeetings.closeWorkspace()`；Company 三部分经 `window.Company*` | — |

### 2.4 数据读写

| 模块 | 存储 / 接口（源码所见） |
|---|---|
| Planner | LocalStorage：`personal-planner:v1`、`personal-work:v1`、`personal-language:v1`、`personal-organizer:v1`、`personal-results:v1`、`personal-future:v1`、`personal-memo:v1`，以及 `personal-planner:` 前缀的 `memo-migration / active-module / theme / sync-meta / sort-mode / supabase-config / supabase-session`（均 `:v1`，`planner-core.js:4`）；RPC `planner_login`、`planner_get_data` 等 |
| Diary | RPC `planner_diary_*` |
| Company | Edge Function `company-api`；Storage 签名 URL |
| Repository | `company-api/repositories`（PUT 整体覆盖） |
| Agent | Edge Function `agent-api`（独立登录，凭据仅内存） |
| Stock | `stock-market-api`；`planner:stock-dashboard:v1` |
| Weather | `api.open-meteo.com`；`planner:weather-dashboard:v2` |
| Language | `personal-language-study-workspace:v1`（及 `:pre-v2-backup`） |
| AI Management | `planner:ai-work-management:v1` |
| Learning Meetings | `planner:learning_meetings` |
| 平台 | `personal-planner:language:v1`、`personal-planner:active-workspace:v1`、`planner:user_role`、`personal-planner:runtime-log-settings:v1`；IndexedDB `manman-planner-runtime-logs` |

`ai-work-management-api` 与 `company-api/learning-meetings` 在仓库中存在，本轮检索未见 Web 端调用（`learning-meetings.js:4` 注释也说明云端方案未使用）。线上状态与外部调用方：**待核验**。

## 3. 编码规范符合情况

评估对象是 `dev/src/`（原源码差距列在证据中）。依据为静态扫描与抽查，不是逐行代码审核。规范 v0.1 没有规定具体的命名格式、行宽或文件长度。

| 项目 | 判定 | 证据 |
|---|---|---|
| 代码组织与模块边界 | 部分符合 | 9 个模块各有目录；脚本检查未见跨模块 import。`company/shared/company-dom.js:2` 等仍用 `document` 级查询，架构标准要求限制在模块 root；Company 用可变对象 `parts` 互调 |
| 命名 | 部分符合 | 文件多按“模块-职责”命名；`company/rules/` 沿用 `company-` 前缀，其他子目录不一致；部分压缩代码用单字母变量（如 `weather/weather-dashboard.js`） |
| 文件职责 | 部分符合 | 大多拆为入口/接口/数据/页面/文案；Weather 仍是单文件 |
| 依赖方向 | 部分符合 | 脚本检查未见循环 import。仍依赖宿主全局 `window.PlannerModules`；Weather 回退 `window.PlannerI18n`；保留 `window.PlannerLearningMeetings`、`window.LanguageWorkspace`、三个 `window.Company*`（E2E 使用） |
| 公共能力复用 | **不符合** | HTML 转义 4 份：`language-dom.js:8`、`agent-view.js:64`、`ai-view.js:8`、`diary-view.js:34`；Basic 认证编码 3 种写法：`company-api.js:7`、`repository-api.js:5`、`agent-api.js:9`；项目 URL 硬编码 4 处（`company-api.js`、`repository-api.js`、`agent-api.js`、`stock-data.js`） |
| 错误处理 | 部分符合 | Company、Diary、Repository 有统一上报。`agent-api.js` 不上报错误且 `.catch(()=>({}))` 吞掉解析失败；`stock-data.js:16`、`weather-dashboard.js:12` 缓存写入静默失败 |
| 数据访问与接口契约 | 部分符合 / 待核验 | 多数模块有独立 api/store 文件，代码注释声明 Key 与接口沿用正式版；Learning Meetings 数据无版本号；运行兼容性与线上 RPC **待核验** |
| 安全性 | 部分符合 / 待核验 | `ctx.auth` 向模块传递明文密码（`auth-context.js:13` 注释已记录，改动需后端配合）；多处 `innerHTML`，转义完整性未逐处审核 |
| 可维护性 | 部分符合 | 仍有超长行：`ai-view.js`（最长 3393 字符）、`repository-text.js`（2219）、`diary-view.js`（1007）、`weather-dashboard.js`（925）；`business-text.js` 1026 行 |

原正式源码的主要差距：`planner-core.js` 约 119 KB 且高度压缩；`company-business.js` 约 161 KB；`i18n.js` 约 142 KB；`index.html` 含大量内联样式与脚本。

## 4. 重构结果（本轮无代码变化）

“处理方式”列是**现状（12-23 已做）→ 下一步建议**。所有 `dev/src/` 代码均未接入运行、未做完整测试，行为与数据兼容只能写“按设计保持，待核验”。规范依据为第 3 节各项。

| 模块 | 原位置 | 重构位置（`01ReCode/dev/src/`） | 处理方式 | 原因 / 未解决 |
|---|---|---|---|---|
| Weather | `src/weather/` | `weather/` | 调整 → 继续调整 | 去全局回退、拆文件 |
| Stock | `src/stock/` | `stock/` | 调整 → 保留+小改 | CSS 与原版不同，原因待核验；离线切语言状态错误沿用 |
| Diary | `src/diary/` | `diary/` | 调整 → 保留+小改 | DOM 范围、转义复用 |
| Repository | `src/repository-management/` | `repository-management/` | 调整 → 继续调整 | 认证复用、长行；整份覆盖的并发风险 |
| Agent | `src/agent/` | `agent/` | 调整 → 继续调整 | 错误处理；CSS 与原版不同，原因待核验 |
| AI Management | `src/ai-management/` | `ai-management/` | 调整 → 继续调整 | 长行、转义；schema 1 升级无备份 |
| Learning Meetings | `src/learning-meetings/` | `learning-meetings/` | 调整 → 保留+小改 | 无版本号；保留对 Planner 的全局接口 |
| Language | `src/language-learning/` | `language-learning/` | 调整 → 保留+小改 | 多标签页覆盖 |
| Company | `src/company/` | `company/` | 重组拆分 → 继续调整 | 规则文件部分改用公共日期函数；`parts` 与全局对象 |
| Planner | `src/planner/` | 无 | 暂缓（存储层阻塞） | 见 B1/B2 |
| 平台脚本（根目录 `*.js`） | 仓库根目录 | 无 | 未开始 | 是其他模块收敛全局依赖的前提 |
| `index.html`、`sw.js`、根 CSS | 仓库根目录 | 无 | 未开始 | 宿主与缓存清单 |
| 服务端 | `supabase/` | 无 | 待决策（D2） | 部署不在默认范围 |

规则文件对比：`company-records-rules.js`、`company-project-customer-overview.js`、`company-record-loader.js` 与原版逐字节相同；其余规则文件有差异。导出名称仅 `company-task-date-filter.js` 少了 `getLocalDateKey`（改由 `shared/company-date.js` 提供）。行为等价**未测试**。

此前经所有者同意或记录的有意行为修正（见 [dev/README](../docs/rebuild/progress.md)）：Company 跟进时间时区、空列表按钮与翻页按钮、AI 导入确认框换行。正式代码未改。

**B1 / B2（Planner 既有缺陷，均未修复、未验收）**
- B2：静态阅读可见。移动计划时直接写目标分区 Key（`planner-core.js` 第 255–290 行一带），而 `save()`（第 103 行）只更新当前分区的同步时间。未做运行复现。
- B1：上述移动代码对无法解析的目标数据有拦截，但经 `moduleCache` 的路径不重读原始数据。B1 是否仍成立、哪些字段会丢失：**待核验**。

## 5. Git 变更记录

- 新增：`01ReCode/reports/2026-12-25-refactor-handoff-WP00.md`
- 修改：`01ReCode/HANDOFF.md`、`01ReCode/README.md`、`01ReCode/reports/README.md`、`01ReCode/tasks/README.md`、`01ReCode/tasks/V2-full-development-plan.md`
- 删除：无
- 原正式源码：**未修改**（本轮写入均在 `01ReCode/`，提交前以 `git status` 核对）
- commit SHA：见 [HANDOFF](../docs/rebuild/HANDOFF.md)「WP00 提交记录」

前期代码提交（非本轮）：[`b207f9a`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/b207f9a) Weather、[`4483fc5`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/4483fc5) Stock/Diary/Repository/Agent、[`dc58d46`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/dc58d46) AI/Meetings、[`f860ca4`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/f860ca4) Language、[`ac3edf2`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/ac3edf2) [`b3a0b79`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/b3a0b79) [`76f7f8a`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/76f7f8a) [`2feea58`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/2feea58) Company。

## 6. 检查与测试

实际执行（Node v22.24.0，基于 `e3dc309`）：

| 检查 | 范围 | 结果 |
|---|---|---|
| `node --check` 语法 | `dev/src` 78 个 JS；正式 `src/` 与根目录 39 个 JS | 全部通过 |
| 相对 import 目标文件与导出名 | `dev/src` | 无缺失文件。脚本报出 16 处 `$` 未解析，人工核对两个 `*-dom.js` 确有 `export const $`，属脚本正则误报 |
| 循环依赖、跨模块 import | `dev/src` | 未发现 |
| 规则文件与 CSS 逐字节对比 | Company 规则、10 个 CSS | 结果见第 4 节；CSS 8 个相同，Agent、Stock 不同 |

**未执行：** 页面加载、单元/集成/E2E（现有 `tests/e2e/` 面向正式代码）、`scripts/validate-*`、手动验收、数据迁移与回滚、安全测试。语法与引用检查**不代表测试通过**。

仍存风险：`dev/src` 从未在完整页面中集成运行（Company 仅有记录中的假数据点检）；ES 模块加载时序晚于普通脚本；`sw.js` 清单未适配；长期并存会产生正式版与重构版漂移。

## 7. 未完成事项（按优先级）

**需所有者决策**
- **D1（阻塞新代码）：** [AI 开发规范](../standards/ai-development-standard-v0.1.md)写明 R0 G0 未通过前不得启动后续重构、R1–R7 每批单独授权；`CLAUDE.md` 要求保持 V2.1 冻结。12-23 的授权覆盖了模块整理，12-25 要求整体重构，但记录中没有说明该门禁是否解除。请确认“整体重构可在 G0 未通过时进行”以及首批授权范围。
- D2：“整个项目”是否包含 `supabase/`、`tests/`、`scripts/`、`testnisa-lab/`、`88WordGame/`、`99aiweb/`。
- D3：平台层重构是否允许改变全局接口（涉及 E2E 与冻结架构）。
- D4：B1/B2 修复何时授权。

**尚未重构**
1. 平台脚本、`index.html`、`sw.js`、根 CSS
2. Planner（存储层受 B1/B2 阻塞；`planner-domain.js` 这类纯逻辑可先评估）
3. 服务端与其他目录（视 D2）

**规范问题：** 公共能力重复、DOM 全局查询、全局对象、Agent 错误处理、长行、`innerHTML` 转义审核。

**业务行为与兼容待确认：** 第 4 节各模块问题；另见 [dev/README](../docs/rebuild/progress.md)「沿用的既有问题」（交付分析读 `start_date` 而编辑存 `record_date`、“未来 7 天”口径、UTC 默认日期等）。

**需额外授权：** 生产只读核验（R0 缺口 E1–E5：函数版本、RPC 授权、迁移历史、`planner_sync`、外部调用方）；页面实测 E7；脱敏字段名清单 E8；部署与切换。

## 8. 下一步计划

工作量按相对规模给出（S/M/L），不是工期承诺。前提为 D1-A 已确认；但每个具体开发批次仍须项目所有者单独确认。

| 批次 | 目标与文件 | 依赖 | 风险 | 规模 |
|---|---|---|---|---|
| WP-02a | 在 `dev/src/platform/`（新建）提取转义、Basic 认证编码、项目配置，替换 `dev/src` 内重复实现 | D1 | 编码结果须与原实现一致（非 ASCII 账号） | S |
| WP-03a | Agent 错误处理；DOM 查询收敛到模块 root | WP-02a | 弹窗被移动后 root 查询需验证 | S–M |
| WP-01 | 重构 `module-registry.js`、`workspace-shell.js`、`auth-context.js`（共约 240 行）到 `dev/src/platform/` | D1、D3 | 事件时序、E2E 覆写别名 | M |
| WP-02b | `i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js` | WP-01 | 词典体量大、`window.confirm` 覆盖 | L |
| WP-04 | 重构版宿主页与缓存清单（仅在 `01ReCode/` 内） | WP-01、02 | 加载顺序 | L |
| WP-06a | Planner 非存储部分盘点与设计 | D1；存储层等 B1/B2 | 数据丢失风险最高 | L |

可独立推进（无需 D1，只读/文档）：完成 2.1 未读部分的盘点；逐文件审核 `innerHTML` 转义；对 `planner-core.js` 建函数与数据读写清单。

## 9. 开始前必须阅读

1. [`01ReCode/HANDOFF.md`](../docs/rebuild/HANDOFF.md)、[`01ReCode/README.md`](../docs/rebuild/README.md)
2. 本报告
3. [`standards/`](../standards/README.md) 全部 5 份
4. [`tasks/README.md`](../tasks/README.md)、[`tasks/V2-full-development-plan.md`](../tasks/V2-full-development-plan.md)
5. [`dev/README.md`](../docs/rebuild/progress.md)
6. [`reports/R0-G0-001-progress-02.md`](R0-G0-001-progress-02.md)
7. 根目录 [`CLAUDE.md`](../CLAUDE.md)、[协作规范](../docs/ai-collaboration-standard.md)、[Git 规则](../docs/git-branching-workflow.md)
8. 本批次对应的原源码与 `dev/src/` 模块

---

## 10. WP00 补充记录｜D1-A 与仓库范围盘点（2026-12-25）

### 10.1 D1-A 决定

项目所有者已明确选择 A：允许在 R0/G0 未通过时，开展仅依赖仓库现有源码、且不改变业务行为或数据契约的独立重构。每个具体开发批次仍须单独确认。该决定不代表 G0 通过，也不授权生产环境/数据库访问、真实业务数据读取、认证/权限改造、数据迁移、API/RPC/Edge Function 变更、Key/schema 或备份格式变化、冻结架构变更、正式入口接入、测试、构建、部署或发布。

### 10.2 仓库结构基线

完整路径范围、文件类型统计与目录边界见独立清单：[WP00 仓库全量结构与范围清单](WP00-repository-scope-inventory.md)。

基于 main 提交 65727d4a5f0996dbd4fdd9c24107bf873825848f 的 Git tree（递归结果 truncated=false）：共 **552 个文件条目**。顶层主要组成如下：

| 路径 | 文件数 | 初步归类 |
|---|---:|---|
| 01ReCode/ | 120 | 当前重构工作区及 9 个模块候选代码 |
| docs/ | 120 | 产品、架构、技术、历史与项目文档 |
| 88WordGame/ | 84 | README 定义为独立游戏项目；纳入仓库资产清点，是否纳入本轮代码重构须与独立项目规则协调 |
| scripts/ | 38 | 静态校验、迁移逻辑测试、辅助和远程 API 冒烟脚本 |
| testnisa-lab/ | 38 | 独立测试演练区，使用隔离 IndexedDB |
| tests/ | 28 | 主要为 Playwright E2E 测试 |
| src/ | 46 | 正式运行模块源码（只读） |
| supabase/ | 25 | Edge Functions 与 SQL migrations；涉及服务端契约，默认只读分析，不实施服务端变更 |
| 99aiweb/ | 9 | 独立站点/资料页候选，需核对入口与所有者边界 |
| 根目录其他文件 | 44 | 正式入口、平台脚本、样式、PWA、配置、说明与自动化工作流等 |

说明：以上是 Git tree 文件数，不等于已逐文件阅读或审核。Git tree 已完整返回，但本报告当前仍未完成 552 个文件的逐项语义盘点。

### 10.3 已补充阅读的范围

- 已读取 CLAUDE.md、根 README.md、项目总览、AI 编码行为摘要、AI 协作规范、Git 工作流、package.json、scripts/README.md、V2.1 架构/实施任务书及 01ReCode/ 当前规范索引。
- 已确认根目录 index.html 第 1–393 行此前未读；本轮已补读其页面结构和表单/对话框片段，但尚未完成逐个 DOM ID 与脚本调用的全量映射。
- 已确认 scripts/ 中含有会访问远程 API 并创建真实测试任务的 PowerShell 脚本；WP00 仅记录，不执行。
- 88WordGame/ README 将其定义为独立游戏项目；本轮不把其游戏架构或业务规则并入 Planner 的 V2.1 架构。

### 10.4 WP00 剩余工作

1. 对根目录正式运行脚本与 src/ 全部文件做逐项职责、入口、依赖、数据/API 读写和规范差距盘点（现有量化扫描不算逐文件审核）。
2. 补齐 index.html 的 DOM/脚本入口映射，并与根目录 JS、CSS、sw.js 交叉核对。
3. 逐项盘点 tests/、scripts/、tools/、testnisa-lab/、99aiweb/ 的用途、调用方式、数据边界和维护状态。
4. 对 88WordGame/ 与主应用作边界登记；不把独立游戏项目的架构直接套用到 Planner，也不擅自改其业务代码。
5. 对 supabase/ 只做仓库源码层面的静态盘点；线上部署状态、RPC 实际定义、真实调用方和生产数据均保持待核验，不访问生产环境。
6. 形成全项目清单：保留/调整/合并/重写/不纳入本批/待确认，并标注原位置、目标 Recode 位置、证据和风险。

**WP00 当前状态仍为进行中。** D1-A 解决了可独立源码重构的门禁冲突，但不代表 WP00 已完成，也不代表后续任何代码批次已获单独批准。
