# 慢慢计划深度重构评估报告

> **历史评估基准（2026-12-09）**：本报告只反映检查基准 Commit `e60983bb544aaeb26f90830bf06272d579ebabee` 当时的静态检查结果，不代表当前 `main` 的代码状态。Planner Domain 后续实施与验收进展请以[2026-12-10 专项交接](planner-domain-refactoring-handoff-2026-12-10.md)和[过程记录](planner-domain-refactoring-log-2026-12-10.md)为准。以下原始评估数据和结论按当时事实保留，不回写覆盖。

- 日期：2026-12-09
- 检查分支：`main`
- 检查基准 Commit：`e60983bb544aaeb26f90830bf06272d579ebabee`
- 仓库版本：`10.73.35`
- 检查性质：第一阶段全面静态检查、目录/配置/文档/测试盘点
- 当前结论：**完成第一轮全面检查；暂不修改业务代码；等待第二阶段架构与依赖分析。**

## 1. 执行摘要

仓库已经从早期单页计划工具发展为一个包含多个本地工作区、Supabase 后端、PWA、自动化测试和独立实验室的综合应用。现有目录归位和部分模块拆分已经提供了基础，但核心业务仍存在较大的集中式文件、全局 API 与脚本加载时序依赖、手工维护的资源清单，以及测试/发布流程之间的覆盖不均衡。

本轮最重要的结论：

1. **不建议整体推倒重做，也不建议引入大型前端框架或构建链。** 当前原生 HTML/CSS/JavaScript + GitHub Pages + Supabase 的部署形态能满足现有项目，重构目标应是降低耦合、提高可测试性和可维护性，而不是追求技术栈更新。
2. **Planner 核心是最高优先级的分析对象。** `src/planner/planner-core.js` 仍是一个约 117 KB、455 行的 IIFE，承担状态、存储、同步、备份、业务规则、DOM 渲染和初始化等多类职责。不能仅按函数或文件大小拆分，必须先建立调用关系、状态所有权和初始化时序图。
3. **Company 是第二个高风险区域。** 前端主业务文件约 149 KB，后端 company-api 约 51.8 KB；它们与数据库 schema、Edge Function、权限和业务数据关联。需要把前端结构整理与后端/API/数据库变更分开。
4. **当前自动化测试不是完整的重构安全网。** 仓库有 22 个 Playwright E2E spec 和多组历史验证脚本，但 Planner 完整业务验收尚未完成；常规验证 workflow 与 nightly E2E 均为手动触发，自动 push smoke 目前只聚焦学习会议。
5. **已发现一处验证 workflow 路径不一致线索。** `.github/workflows/validate-v10.13.yml` 引用了 `tests/test-one-star-memo-migration.mjs`，但当前仓库文件树中的对应脚本位于 `scripts/test-one-star-memo-migration.mjs`；同一 workflow 还检查 `/tmp/planner-inline.js`，但该 workflow 内容中未见生成该临时文件的步骤。需要在后续修复或执行该 workflow 前核实。
6. **本阶段没有运行测试、构建、浏览器验收或 Supabase 操作。** 因此报告中的规模统计是静态定位数据，不是运行质量、性能或安全审计结论。

## 2. 检查范围与证据边界

本轮读取了 `main` 的递归 Git Tree（Tree SHA 与检查 Commit 一致），并重点检查：

- 根目录：`README.md`、`index.html`、`package.json`、`VERSION`、`sw.js`、`i18n.js`、公共基础设施脚本。
- 主业务：Planner、Company、外语学习、学习会议、AI 工作管理、仓库管理、日记、天气和股票模块。
- 后端：Supabase Edge Functions、migrations 目录及相关技术文档。
- 工程：Playwright 配置、E2E 测试、历史验证脚本、GitHub Actions workflow。
- 文档：项目总览、技术手册、结构评估、当前交接、分支规约、既有代码体检报告。

检查方式为 GitHub 当前文件读取、目录树统计、源码模式统计及文档交叉核对。**未执行本地命令、Playwright、Node 验证脚本、浏览器手工操作、数据库查询或安全扫描。** 函数数量等指标由简单静态模式统计得到，受代码写法影响，只用于帮助确定审查顺序，不应视为精确复杂度指标。

## 3. 仓库现状快照

### 3.1 文件与目录规模

| 项目 | 当前观察值 |
|---|---:|
| Git Tree 中的文件数 | 266 |
| `docs/` 文件 | 78 |
| `src/` 文件 | 33 |
| `src/` 一级业务模块 | 10 |
| `scripts/` 文件 | 35 |
| `tests/e2e/` Playwright spec | 22 |
| `supabase/` 文件 | 25 |
| `testnisa-lab/` 文件 | 38 |
| 根目录 `index.html` | 约 90 KB / 550 行 |
| Planner 核心 | 约 117 KB / 455 行 |
| Company 主业务脚本 | 约 149 KB / 1,346 行 |

`src/` 当前一级模块：`agent`、`ai-management`、`company`、`diary`、`language-learning`、`learning-meetings`、`planner`、`repository-management`、`stock`、`weather`。

目前目录归位整体清晰；不建议为了目录形式统一而移动根目录公共脚本、PWA 文件、实验室或测试辅助文件。既有结构评估文档的模块边界仍然有效，后续以当前源码为准补充依赖，不重新做一次无目的的目录搬迁。

### 3.2 技术形态

- 前端：原生 HTML、CSS、JavaScript；页面以经典脚本方式加载，未见前端打包器或框架运行时。
- 发布：GitHub Pages，仓库文档规定由 `main` 作为正式发布源。
- PWA：根目录 `sw.js` + `manifest.webmanifest`，采用显式静态资源缓存清单。
- 后端：Supabase Edge Functions、Postgres migrations、私有 Storage 等。
- 自动化：Playwright + Node.js；GitHub Actions 有学习会议 smoke、nightly E2E、手动验证及代码审查试点 workflow。
- 依赖：`package.json` 直接开发依赖为固定版本 `@playwright/test@1.56.1`；当前文件树未发现 npm/yarn/pnpm 锁文件。

当前不需要为了重构而先引入 Vite、Webpack、React、Vue 或 TypeScript 全量迁移。若未来确有必要，应由明确的工程收益和迁移成本证明，而不是把工具链升级当成重构目标。

## 4. 关键模块评估

### 4.1 Planner 核心 — 最高优先级

文件：`src/planner/planner-core.js`

静态观察：

- 约 117,237 字符、455 行。
- 约 112 个传统函数声明、14 个箭头函数赋值模式。
- 约 83 处事件监听注册、40 处 LocalStorage 调用、6 处 fetch 调用。
- 约 91 处 `window.*` 全局引用；没有 ES module import/export。
- 仍以一个 IIFE 闭包承载大量共享状态和行为。

从源码职责可见，核心同时覆盖：

- 七个 Planner 数据分区及当前模块状态。
- LocalStorage 读取、校验、保存和迁移。
- 登录、云端同步及覆盖保护。
- 单模块/整体 JSON 备份导入导出。
- 计划增删改、分类、归档、回收站、撤销、搜索和分页。
- DOM 渲染、事件绑定、工作区切换和初始化。

**判断：** 这是本次深度重构的第一目标，但不是第一批就要拆成多个文件的对象。拆分前必须画清楚：状态变量归属、读写入口、函数调用图、DOM 查询和操作边界、事件注册时机、全局 API 暴露点、异步流程与脚本初始化顺序。

**后续建议：** 先对核心进行只读依赖分析，识别可独立测试的纯函数、数据存储适配边界和业务服务边界；优先设计接口，暂时保留 IIFE 兼容层。每次只迁移一组依赖闭合的职责，并对照现有 LocalStorage 键、JSON 格式、云端 RPC 契约和用户数据。

### 4.2 Company 前端 — 高优先级

重点文件：

- `src/company/company-business.js`：约 149,026 字符、1,346 行、77 个函数声明、11 个 import、38 个事件监听。
- `src/company/company-records-workspace.js`：约 49,140 字符、585 行。
- `src/company/company-website.js`：约 22,474 字符、237 行。

既有文档已记录 Company 内部通过多个辅助文件分担日期过滤、概览指标、待办、趋势、决策、贡献度、客户健康、交付分析、记录加载和规则等职责；主入口、业务工作区和记录工作区之间仍通过 `window.CompanyWebsite`、`window.CompanyBusiness`、`window.CompanyRecords` 等全局对象协作。

**判断：** 已有辅助模块，不等于模块边界已完全稳定。未来重点是明确数据读取、业务计算、页面渲染和工作区协调职责，减少全局对象之间的隐式调用。保留整个 `src/company/` 作为迁移边界，不把它拆散到多个目录。

### 4.3 Company 后端与 Supabase — 高风险边界

- `supabase/functions/company-api/index.ts`：约 51,819 字符、1,119 行，包含大量路由、输入校验、认证与数据库/Storage 访问流程。
- `supabase/functions/agent-api/index.ts`：约 33,668 字符、803 行。
- `supabase/migrations/` 保存多阶段数据库变更。
- 业务文档明确说明：源码存在不代表生产 Edge Function 已部署；部分 Planner RPC 的初始 SQL 不在当前 migrations 目录中，新环境初始化不能只凭 migrations 目录推定完整。

**判断：** 后端文件较大，但其重构风险不仅是代码本身，还涉及 API 契约、RLS、RPC、数据库触发器、附件私有 Storage、账号认证和生产部署状态。前端拆分与后端拆分应分批进行；未得到明确授权不得执行 SQL、migration、部署或生产数据写操作。

### 4.4 多语言与页面入口 — 中高优先级

- `i18n.js`：约 82,014 字符、222 行；行数较少但存在高密度长行。
- `index.html`：约 90 KB、550 行，包含主页面结构、6 个 style 区块、3 个内联 script 区块及多组资源引用。
- 当前脚本使用经典脚本加载顺序；Planner 核心在页面脚本序列中有明确位置，其他模块部分使用 `defer` 或依赖前序全局对象。

**判断：** 入口文件不宜与 Planner 内部拆分同时改造。先列出 DOM ID、脚本顺序、CSS 归属、初始化依赖和各工作区入口。多语言系统应先区分词条数据、翻译 API、动态 DOM 翻译和语言持久化，再决定是否拆分。

### 4.5 其他工作区 — 中优先级

| 模块 | 观察 | 重点 |
|---|---|---|
| 外语学习 | 约 51 KB / 930 行 | 本地数据 schema、动态 UI、与 AI 管理的工作区状态依赖 |
| 学习会议 | 约 41 KB / 650 行 | 当前 LocalStorage + JSON/ICS；仓库保留的云端方案暂不使用 |
| AI 工作管理 | 约 19 KB / 57 行 | 当前 schema v2、本地 LocalStorage + JSON；旧云端代码不能被误恢复为现行路径 |
| 仓库管理 | 约 21 KB / 193 行 | Supabase 独立数据表、API 认证和批量清空确认 |
| 日记 | 约 9 KB | 依赖主应用认证上下文，数据独立 |
| 天气/股票 | 各自独立脚本 | 外部 API、缓存和错误处理，不应耦合到 Planner 数据层 |
| testNisa | 独立实验应用 | 独立 IndexedDB，保持与主应用数据隔离 |

这些模块不应全部统一成同一种存储方式。重构时必须保留现有业务决定：学习会议是本地维护；AI 工作管理不恢复云同步；公司业务、日记、仓库管理与 Planner 本地分区保持数据边界；testNisa 使用独立数据库。

## 5. 工程质量与自动化现状

### 5.1 Playwright 与验证脚本

当前有 22 个 E2E spec，覆盖入口导航、Planner、Company、外语学习、学习会议、仓库管理、日记、天气、AI 管理、存储失败保护和稳定性等方向。

但覆盖文件数量不等于覆盖充分。既有交接明确指出：完整 Planner E2E、Planner 核心业务专项测试和整体人工验收尚未完成。当前 `planner.spec.js` 已覆盖模块导航和七模块 LocalStorage 分区隔离等基础场景，但尚不能据此认定备份恢复、迁移、同步冲突、回收站、撤销、异常恢复等关键路径已被完整覆盖。

### 5.2 Actions workflow

- `learning-meetings-smoke.yml`：push 到 main 且命中指定路径时运行，仅覆盖学习会议冒烟。
- `nightly-e2e.yml`：注释明确自动计划已关闭，使用 workflow_dispatch 手动运行完整 E2E/稳定性测试。
- `validate-v10.13.yml`：手动触发的验证 workflow，包含语法检查、迁移/隔离验证和部分 E2E。
- `open-code-review-pilot.yml`：代码审查试点 workflow。

**需要核实的具体问题：**

1. `validate-v10.13.yml` 调用 `node tests/test-one-star-memo-migration.mjs`，但当前 Git Tree 中对应文件是 `scripts/test-one-star-memo-migration.mjs`。
2. 同一 workflow 执行 `node --check /tmp/planner-inline.js`，但该 workflow 文件中未发现生成 `/tmp/planner-inline.js` 的步骤。需确认是否依赖外部步骤/历史环境，或已成为失效检查。
3. 验证 workflow 目前是手动触发；本轮没有执行，不能断言该 workflow 当前成功或失败。

这两项应先在后续工程验证批次中确认，避免重构开始后把既有验证流程问题误判为新回归。

### 5.3 依赖锁定与可重复性

当前没有发现 lock 文件，Actions 使用 `npm install` 而非 `npm ci`。直接依赖版本已固定，但间接依赖解析结果未由仓库锁文件固定。建议评估是否增加 npm lockfile，并在确认本地/CI 一致后将安装流程切换为锁定安装；这属于工程可重复性改进，不应与业务模块拆分混在同一批次。

### 5.4 PWA 缓存

`sw.js` 维护显式 `APP_FILES` 资源数组，并通过 `CACHE_NAME` 版本清理旧缓存。新增、改名或拆分 JS/CSS 时，需要同步检查：

- `index.html` 的资源路径和加载顺序。
- `sw.js` 的资源列表和 cache name。
- Playwright、静态验证脚本和 GitHub Actions 路径过滤。
- README、技术手册、模块交接文档。

未来可考虑增加自动化资源清单核对，但不建议在第一批就重写缓存策略。

## 6. 数据与安全保护边界

本轮未进行安全审计；以下是重构时必须保护的边界，而不是漏洞结论：

1. Planner 七个模块的 LocalStorage key、schema、迁移标记和单模块/整体 JSON 备份格式。
2. Planner 登录、RPC、云端快照分区与覆盖保护；同步并非实时双向合并。
3. Company 客户/项目/任务/跟进/交易/文档/附件关联规则、RLS、RPC、触发器和私有 Storage。
4. 签名下载 URL、密码、Token、service-role/secret key 不得持久化到前端、日志或提交到仓库。
5. AI 工作管理、学习会议、日记、仓库管理和 testNisa 的存储方式各不相同，不能为了“统一架构”强行合并。
6. 项目删除保护、批量清空二次确认、失败时原数据保留等行为应作为回归验收项。
7. 不在本阶段触碰生产 Supabase，不运行 migration，不修改 Edge Function，不做真实数据写入。

## 7. 风险分级与建议顺序

| 优先级 | 区域 | 主要风险 | 下一步 |
|---|---|---|---|
| P1 | Planner 核心 | 状态与业务/存储/UI/同步混合，拆分容易改变数据行为 | 建立依赖、状态所有权、调用图和初始化时序 |
| P1 | Company 前后端 | 前端全局协作 + 大型 API + 数据库/权限契约 | 明确模块/API/数据库边界，先只读分析 |
| P1 | 回归验证体系 | 核心业务覆盖未完成，验证 workflow 有路径疑点 | 核实 workflow 并建立重构前基线 |
| P2 | 页面入口和脚本加载 | 经典脚本顺序、全局对象、DOM ID 依赖 | 建立加载依赖表，不先改加载方式 |
| P2 | PWA 缓存 | 文件路径和缓存清单手工同步 | 增加清单一致性核对 |
| P2 | i18n | 词条与翻译逻辑密集耦合 | 评估数据与运行时接口边界 |
| P2 | 依赖锁定 | CI 间接依赖解析不完全可复现 | 单独评估 lockfile 与 npm ci |
| P3 | 文档 | 专题记录较多，需明确主文档和当前状态 | 后续随阶段同步，避免大规模文档搬迁 |

### 推荐实施阶段（本报告只提出建议，不代表批准执行）

1. **第二阶段：架构与依赖分析。** 优先 Planner：函数调用、状态变量读写、DOM 依赖、全局 API、脚本初始化顺序；随后对 Company 做同样分析。
2. **第三阶段：确认目标架构与迁移方案。** 定义边界、模块接口、兼容层、回滚点、测试门槛和每批范围；提交用户确认。
3. **第四阶段：逐批重构。** 优先纯函数/低副作用职责，再迁移数据访问和业务服务，最后调整 UI/入口；每批修改后在真实页面验证。
4. **第五阶段：整体验收。** 完成关键业务回归、PWA 离线/更新检查、数据边界检查、Supabase 契约检查及 Pages 实际部署确认。

## 8. 本阶段未执行事项

- 未修改业务代码、配置、数据库或生产数据。
- 未运行 `npm install`、Node 验证脚本或 Playwright。
- 未进行浏览器手工验收、性能测试、压力测试或安全扫描。
- 未执行 Supabase SQL/migration、Edge Function 部署或 Storage 操作。
- 未调整 `VERSION`、三语 CHANGELOG、Service Worker 缓存版本或任何业务行为。

本次只新增本评估报告及文档中心索引链接。文档提交触发的 Pages 部署不代表业务功能已验收。

## 9. 分支与基线保护

- 日常重构继续按仓库规约直接提交到 `main`。
- 永久基线分支：`Code_Refactoring_BK261209`。
- 该分支应保持在重构前基线 Commit `15db8568865113c6a4d1167640c058dd8c578992`，不得删除、重命名、重置或移动。
- 当前 GitHub 分支元数据均显示 `protected=false`；因此永久保留规则目前是仓库规约，不应误称为 GitHub 服务端删除保护已启用。

---

**第一阶段状态：已完成。下一步建议：进入第二阶段，先完成 Planner 核心依赖与状态边界分析；本报告不授权直接拆分或修改业务代码。**
