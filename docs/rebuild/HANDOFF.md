# HANDOFF｜慢慢计划 Recode 后续工作交接

- 更新日期：2026-12-25（JST）
- 工作区：`01ReCode/`
- 重构产物写入范围：仅限 `01ReCode/`；原正式源码只读
- 本文用途：下次继续时先读本文，避免重复调查、越界读取或误把代码整理当成测试完成。

## 0. 最新交接（平台层第一批，2026-12-25）

- 授权：项目所有者 2026-12-25 10:31（JST）要求按模块顺序直接写代码；同时段记录的 D1-A（见下文）限定为不改变业务行为/数据契约的纯源码重构。本批次按这两项执行。B1/B2 限制不变；部署、切换、生产访问未授权。
- **待所有者确认：** ① 本批含认证相关文件（`auth-context.js`、`credential-fields.js`、`shared/basic-auth.js`），仅做源码重构、未改认证含义，但 D1-A 将认证/权限列为单独授权事项；② 新增 `dev/src/platform/` 公共层是否视为架构边界变化。任一项不认可，可单独回退本批。
- **需说明：** 下文 D1-A 与第 5 节写明当前阶段不执行测试。本批在看到该记录前已在 Node/jsdom 中做过新旧脚本对比（临时脚本，未入库，不访问网络和生产数据）。
- 已完成：`dev/src/platform/` 公共函数与 6 个平台脚本，见 [platform/README](../../src/platform/README.md)；dev/src 内重复的转义、认证编码、项目 URL 已改用公共实现。
- 检查：jsdom 中新旧平台脚本同场景对比一致（忽略模板缩进）；语法与 import 引用检查。**页面测试未执行**，ES 模块加载时序未在真实页面验证。
- 下一步：`i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js` → 宿主页与缓存清单 → Planner 非存储部分 → 服务端。

## 0.1 WP00 交接（2026-12-25）

- 先读：[WP00 全项目重构交接报告](../../reports/2026-12-25-refactor-handoff-WP00.md)。
- WP00 只做只读盘点与文档，**没有修改代码**。
- 项目所有者已明确选择 **D1-A（2026-12-25）**：R0/G0 未通过不阻塞仅依赖仓库源码、且不改变业务行为/数据契约的独立代码重构；每个具体开发批次仍须单独确认。生产/运行证据、认证/权限、数据迁移、API/RPC/Edge Function、Key/schema、备份格式、架构边界和正式入口等仍须单独授权。

### WP00 提交记录

- 起始提交：`e3dc3090a119218a84080e9bd5d5badcefea98a0`
- 报告与索引提交（WP00 结束提交）：[`282038ed530bb2a63e0dceecf0066779a044e6e9`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/282038ed530bb2a63e0dceecf0066779a044e6e9)
- 本记录由其后的一个提交写入，只改本文件。

## 1. 已确认的重构基本要求

项目所有者已明确要求：以原项目现有代码为基础，在 `01ReCode/` 内完成整个项目的代码重构，使代码符合当前确定的编码规范。

执行时必须遵守：
- 读取并分析对应原正式源码，作为重构事实依据；原正式源码只读，不得直接修改。
- 所有重构后的代码和相关文档均写入 `01ReCode/`，不得将修改写回正式源码目录。
- 重构对象是整个项目，不是仅在现有 `dev/src/` 上继续追加功能；现有 `dev/src/` 可评估、复用、调整或重写。
- 以 `01ReCode/standards/` 中当前确定的编码规范为统一标准；遇到规范与现有实现冲突时，记录差异并按规范重构。
- 不得凭空改变产品行为、数据契约或安全边界；源码无法证明的事项标记待核验。
- 数据库、生产环境、真实业务数据、部署和发布不属于本次源码重构的默认范围；需要时另行申请授权。

## 2. 当前状态（仅据 Recode 内已有记录）

| 项目 | 当前记录 |
|---|---|
| V2.1 设计基线 | Frozen |
| R0/G0 | 未通过；D1-A 允许符合边界的源码独立重构继续，但不改变 G0 状态 |
| dev/src 模块代码整理 | 9 个模块已完成代码整理 |
| dev/src 集中测试 | 未完成；仍按未测试管理 |
| Planner | 未开始 |
| B1/B2/B3 | 2026-12-25 已在两版修复，待所有者验收；验收前仍是 Planner 存储层拆分前置条件 |
| 正式系统切换 | 未授权、未执行 |
| 部署/发布 | 未执行 |

“代码整理完成”不代表模块已接入正式入口、构建通过、功能测试通过或人工验收通过。

## 3. 最近完成的工作

- [01ReCode 内部一致性审查](../../reports/01ReCode-internal-consistency-review.md)
- [设计实施候选任务路线图](../../tasks/design-implementation-candidates.md)
- [DOC-01｜五份设计文档内部完整性审查](../../reports/DOC-01-design-document-review.md)
- [DOC-02｜模块设计卡模板](../../design/templates/module-design-card-template.md)：已建立统一模板，覆盖责任角色分离、证据登记、模块边界、依赖、数据/接口、生命周期、风险、测试验收、迁移回滚和 Review Gate。模板未填入具体模块事实。
- [DOC-03｜数据与接口契约模板](../../design/templates/data-interface-contract-template.md)：已建立数据实体/字段、读写责任、一致性、迁移阶段门禁、备份恢复/回滚，以及 API/RPC/Context/Event 契约、权限、失败语义、兼容和废弃规则。未填入具体系统事实。
- [DOC-04｜DOC-02 / DOC-03 模板联合一致性检查](../../reports/DOC-04-template-consistency-review.md)：已完成交叉检查；修正状态语义和 N/A 写法，明确模块设计卡为模块级索引、数据/接口契约为细节权威来源。

DOC-01 已完成五份设计文档的内部文本交叉审查。结论是总体方向基本自洽，但责任归属、证据状态、数据迁移判据、接口契约字段和迁移授权边界仍有待完善。此前审查范围较窄；本次整体重构应以原正式源码为事实依据，不能把旧审查的“未读取目录外源码”限制误当作整体重构规则。

## 4. 下一步建议

DOC-02 与 DOC-03 已建立模板，但它们不应成为整体代码重构的前置阻塞。D1-A 已确认：不依赖生产证据且不改变业务行为/数据契约的独立源码工作可在 G0 未通过时推进；每个具体批次仍需项目所有者单独确认。下一步继续完成原项目源码盘点和重构差距分析，再根据真实代码决定哪些设计卡/契约模板需要填写。

- （WP00 已部分完成，未读范围见报告 2.1）先对原项目代码建立完整文件与模块清单，标记入口、依赖、数据读写、公共能力和关键调用关系。
- 将每个模块与当前编码规范逐项对照，区分可保留、需调整、需合并、需重写和待核验。
- 评估 `01ReCode/dev/src/` 现有实现可复用的部分，不默认从其现有架构继续追加。
- 分批把重构实现写入 `01ReCode/`，原正式源码始终保持不变。
- 测试、正式切换和发布按项目所有者后续安排执行；不能把代码完成描述为测试通过。

## 5. 明确不做的事项

- 不重新整理或复制 9 个已完成模块。
- 不把旧的正式页面测试记录转写成 dev/src 测试通过。
- 不启动 Planner 存储层拆分。
- 不修复 B1/B2，除非另有明确授权与任务卡。
- 当前阶段不运行测试或构建，不连接生产环境，不写数据库，不部署；后续批次如需这些操作，按各自授权和项目规则处理。
- 不修改 `01ReCode/` 以外的正式源码；如需访问数据库、生产环境或部署环境，必须另行授权。

## 6. 交接报告提示词

- [全项目代码重构交接报告生成提示词](../../prompts/refactor-handoff-report-prompt.md)：每个重构批次结束时使用，生成可供下一位执行者接续的证据化交接报告。

## 7. 下次开始时的固定步骤

1. 先读取本文件。
2. 再读取 `01ReCode/README.md`、`tasks/README.md` 和 `dev/README.md`。
3. 原正式源码仅作只读分析；所有写入与 Git 变更必须限制在 `01ReCode/`。
4. 先说明本轮目标、允许修改的 Recode 文件和不做事项。
5. 完成后记录实际修改、提交号、文件链接、未完成项及下一步交接。

### D1-A 与 WP00 范围盘点更新提交

- AI 开发规范 D1-A 门禁澄清：`bdfc2de25c28136de2728d426b7a29575418c2e8`
- 任务登记与全项目计划更新：`c20e0ef7f3afa95c8e4b4dd74f494c7979ffabd6`、`ab1e7a1f7d6f57c0c69fbc0c48b0634cbb9d16af`
- WP00 报告 D1-A 与仓库结构补充：`f6d58e9c8185321e21805850fe4f6b3f1d58abde`、`52cab5555070897d8869486afbd132a1c6740f8a`、`0a7a2ae2c0ebc29156122c14e22683b4a1060bf9`
- WP00 仓库范围清单：`9d885b5c854631cff6d3a70d235400bcb65a1cff`
- 设计迁移门禁澄清：`ba61c9afaac40eb088c4b2b2061ace217e39ba89`
- 报告索引：`3d2fa2aec498fabe7c92a7e5aa46006a387ea931`
- 工作区总览 D1-A 状态：`fcf2ba1606ce050428248c522054a5e8438db2d0`


## 0.2 最新交接（WP-02b 平台基础能力，2026-12-25）

- 项目所有者本轮要求：从未完成项按顺序连续批量开发；开发优先，不执行测试、构建或发布。
- 本批新增 `dev/src/platform/i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js` 和 `bootstrap.js`。
- 四个源脚本来自仓库根目录对应文件，按原内容迁入并加来源说明；不改变公开全局 API、LocalStorage Key、IndexedDB schema、日志字段、Supabase 检查和 GitHub Actions 查询行为。
- bootstrap 导入顺序：i18n → logger → runtime logs → health check。后续 Recode 宿主页应先加载此入口，再加载 module registry 与业务模块。
- 未修改正式源码、`index.html`、`sw.js`、构建、缓存清单；未接入正式页面。
- **未执行测试、构建、页面验证或发布**，因此不能视为已验证或可运行。
- 下一步：继续处理模块层的独立源码整理（优先 Agent 错误处理与模块 root DOM 查询）；Planner 存储层继续等待 B1/B2 单独授权与验收。


## 0.3 最新交接（WP-03a Agent API 错误处理，2026-12-25）

- 修改 `dev/src/agent/agent-api.js`：网络请求失败、HTTP 非成功响应和成功响应 JSON 无效分别记录脱敏日志；日志不包含用户名、密码、Authorization、请求体、任务 ID 或响应正文。
- 保留独立 Agent 凭据仅驻留内存、Basic Token 生成、API URL/路径、HTTP 方法、请求体、缓存策略、原有三种服务端错误映射和返回 `payload.data` 的约定。
- Agent 工作区已在打开、连接、刷新、创建任务、Run 操作中捕获请求异常并显示状态；本批无需改动其 DOM/事件流程。
- 未访问 Agent API、数据库或远程服务；未运行 smoke test、测试、构建或页面验证。
- 下一步按顺序评估 Planner 非存储逻辑；B1/B2 与 Planner 存储层仍然阻塞。


## 0.4 最新交接（WP-06a Planner 非存储域第一步，2026-12-25）

- 新增 `dev/src/planner/planner-domain.js`：从只读正式源码 `src/planner/planner-domain.js` 迁移纯业务规则，改为 ES module 导出 `PlannerDomain` 默认对象。函数实现与公开成员名称保持不变。
- 新增 `dev/src/planner/README.md`，明确纯 domain 与存储/接口/渲染边界。
- 已覆盖周期键、完成状态、回收站、归档、排序、全局检索、优先级统计、计划规范化、分类和分页等现有纯规则。
- 未迁移 Planner Core、DOM、LocalStorage、云端同步、RPC/API、认证、备份或迁移；未处理 B1/B2。Planner 存储层仍阻塞。
- 未运行测试、语法检查、构建或页面验证；未接入宿主页。
- 下一步：继续盘点 Planner Core 中可独立迁移的纯展示/计算逻辑；凡涉及持久化、同步、备份或认证的代码先排除。


## 0.5 最新交接（WP-03b Weather / Stock 缓存错误记录，2026-12-25）

- `dev/src/stock/stock-data.js` 新增 `setReportError()` 注入点；缓存读取和写入失败分别上报 `cache-read` / `cache-save`。`stock-dashboard.js` 在初始化时注入注册表 `ctx.reportError`。
- `dev/src/weather/weather-dashboard.js` 的缓存读取/写入失败分别上报 `cache-read` / `cache-save`；保存失败仍返回当前网络数据，离线回退逻辑不变。
- 未修改天气/股票存储 Key、缓存格式、TTL、API URL、请求参数、业务展示或离线回退策略。
- 未测试、未构建、未调用天气/股票 API；不宣称行为已验证。
- 下一步：继续对其他模块的可观测性/纯代码边界做小批次整理；Planner Core 仍需按纯计算与持久化严格拆分。


## 0.6 最新交接（WP-03c Repository Management API 响应处理，2026-12-25）

- 修改 `dev/src/repository-management/repository-api.js`：成功 HTTP 响应若无法解析为 JSON 对象，或解析结果不是对象，记录模块错误并抛出明确的“云端返回了无法识别的数据”。
- HTTP 非成功响应仍保留既有认证失败、数据校验失败、限流和通用状态码提示；网络失败逻辑不变。
- 不改变 API 路径、请求方法、认证方式、PUT 整体覆盖语义、请求/响应业务字段或云端数据。
- 未调用远程 API、未测试、未构建；未接触数据库或真实业务数据。
- 后续继续检查其他模块的成功响应解析与静默错误；涉及接口契约、数据格式和存储行为的变更仍不擅自处理。


## 0.7 最新交接（WP-01c 独立开发宿主页与 Planner Core，2026-12-25）

- 项目所有者明确要求：直接按未完成顺序连续开发，尽量一次完成更多代码；本阶段不执行测试、构建、发布。
- 新增 `dev/index.html`，复制正式页面的结构、挂载点、对话框、内联管理导航和样式引用；外部脚本统一由 `dev/src/platform/app-bootstrap.js` 顺序动态导入。
- 新增 `dev/src/platform/app-bootstrap.js`，按正式页面当前顺序依次加载 Platform、Weather、Stock、Planner Domain、Planner Core、Diary、Repository Management、Role Control、Entry Flow、Learning Meetings、Agent、AI Management、Language Learning、Company。
- 新增 `dev/src/planner/planner-core.js`，迁入完整 Planner Core 原实现。开发副本禁用 Service Worker 注册，VERSION 路径指向仓库根目录。
- `dev/index.html` 是独立开发预览入口，不代表已可运行；本批没有测试、构建或浏览器验证。
- 正式 `index.html`、`src/planner/planner-core.js`、`sw.js`、缓存清单和发布配置均未修改。Planner 存储/云同步/备份/认证逻辑本批只是迁入，不代表重构完成；B1/B2 门禁保持。
- 下一步：继续把 Planner Core 中纯展示/DOM 代码与纯规则边界逐步分离；再补齐模块间导航/生命周期整合；所有存储、同步和认证相关行为只做只读梳理，不擅自改契约。


## 0.8 最新交接（WP-06b Planner Domain 职责拆分，2026-12-25）

- Planner 纯规则实现已拆分为 `planner-domain-periods.js`、`planner-domain-lifecycle.js`、`planner-domain-query.js`、`planner-domain-normalize.js` 四个模块。
- `planner-domain.js` 保留稳定聚合出口，默认导出 PlannerDomain；开发宿主页的兼容桥与 Planner Core 调用约定不变。
- 规则函数体按职责从原 dev Domain 文件移动，没有主动改变业务规则、数据字段或存储行为。
- 未测试、未构建、未运行页面。Planner Core 存储/云同步/备份/认证/迁移逻辑仍未重构，B1/B2 门禁保持。
- 下一步：继续处理 Planner Core 中可独立抽离的纯展示和交互代码；同时完善开发宿主页与模块生命周期的整合记录。禁止在本阶段改动持久化/云端契约。


## 0.9 最新交接（WP-04a Recode 宿主启动生命周期可观测性，2026-12-25）

- 更新 `dev/src/platform/app-bootstrap.js`：保持原有 21 个模块导入步骤及顺序不变，统一通过 `loadStep()` 记录加载状态、时间、耗时和错误。
- 新增开发宿主只读诊断接口 `window.PlannerRecodeBootstrap.getStatus()` / `getSteps()`，并通过 `recode-bootstrap-state` 事件发布冻结的状态快照。
- 顶层状态包含 pending、loading、ready、failed；失败时保留原有页面提示与控制台错误，并记录错误名称/消息。
- Planner Domain → `window.PlannerDomain` → Planner Core 的兼容顺序保持不变；未改变业务模块初始化、存储、认证、接口或数据契约。
- 未测试、未构建、未运行页面；诊断接口及事件尚未经过浏览器验证。正式入口、正式源码、Service Worker、缓存清单和部署配置未修改。
- 报告：[WP-04a｜Recode 宿主启动生命周期可观测性](../../reports/WP-04a-recode-bootstrap-observability.md)。
- 下一步：继续静态梳理九个业务模块的注册入口、挂载点、ctx 依赖和生命周期；同时识别 Planner Core 可独立抽离的纯展示/格式化函数。存储、同步、认证、备份、迁移和 B1/B2 仍不处理。


## 1.0 最新交接（WP-06c Planner 日期格式化纯函数抽离，2026-12-25）

- 新增 `dev/src/planner/planner-formatters.js`，导出纯函数 `formatDueAt(value, locale)` 与 `formatDateTime(value, locale)`。
- Planner Core 通过 ES Module 引入；原包装函数仍负责从 PlannerI18n 读取 locale、校验同步时间和提供“暂无可用时间”翻译。
- Intl 格式化选项保持原样；未修改任何数据字段、存储 Key、同步/API、认证或备份行为。
- 正式 Planner Core 保持只读；开发副本未测试、未构建、未运行页面。
- 报告：[WP-06c｜Planner 日期格式化纯函数抽离](../../reports/WP-06c-planner-formatters.md)。
- 下一步：继续梳理 Planner Core 的纯展示辅助函数，优先提取不依赖 DOM/存储/认证的格式化和视图模型；复杂渲染与持久化继续留在 Core，B1/B2 门禁不变。


## 1.1 最新交接（WP-03d / WP-06d，2026-12-25）

- WP-03d：模块注册表增加注册、启动、失败、最近动作时间和最近错误摘要；`PlannerModules.list()` 仅追加诊断字段，原字段保持不变，不暴露 ctx 或凭据。
- WP-06d：Planner Core 删除重复 `escapeHtml()`，复用既有 `platform/shared/html.js`；调用点不变，转义规则保持一致。
- 两项均仅修改 `01ReCode/dev/`；不涉及业务数据、存储、同步、认证、备份、迁移、API 契约或正式入口。
- 未测试、未构建、未运行页面。
- 报告：[WP-03d / WP-06d｜模块生命周期诊断与 Planner HTML 转义复用](../../reports/WP-03d-06d-module-lifecycle-and-html-reuse.md)。
- 下一步：继续完善模块映射与依赖边界文档，并静态识别业务模块内可复用的纯函数；涉及真实数据和契约的部分继续保持只读。


## 1.2 最新交接（WP-03e 共享 DOM 构造，2026-12-25）

- 新增 `dev/src/platform/shared/dom.js`，集中提供 `createElement(tag, attrs, children)`，统一节点创建、文本写入、事件绑定和属性设置。
- Learning Meetings 的原 `h()` 改为共享函数别名并继续导出，保持现有模块入口的命名兼容。
- Repository Management 的 option、stat、pill、button 辅助函数改用同一共享实现；模块专属结构与 CSS class 保持原样。
- 动态文字仍通过 `textContent` 写入；本次不改静态 shell HTML、数据行为、LocalStorage、云端 API、认证或数据契约。
- 仅修改 `01ReCode/dev/` 与配套文档；未测试、未构建、未运行页面、未发布。
- 报告：[WP-03e｜共享 DOM 构造复用](../../reports/WP-03e-shared-dom-construction.md)。
- 下一步：继续审查模块之间可证明一致的纯函数与 DOM 边界；优先完成目录/模块/入口/ctx 依赖映射，再评估 Planner Core 的下一批纯展示职责抽离。存储、同步、认证、备份、迁移和 B1/B2 仍保持保护边界。


## 1.3 最新交接（WP-06e Planner 本地日期格式化，2026-12-25）

- `dev/src/planner/planner-formatters.js` 新增纯函数 `formatLocalDate(date = new Date())`，使用本地时区的年月日字段并补零输出 `YYYY-MM-DD`。
- Planner Core 删除内联 `localDate()`，PDF 导出 HTML 标题改为调用共享 formatter；格式和时区语义按原实现保持。
- 未改变 PDF 内容结构、备份文件格式、数据字段、存储、云同步、认证或 API 契约。
- 仅修改 `01ReCode/dev/` 和交接文档；未测试、未构建、未运行页面、未发布。
- 报告：[WP-06e｜Planner 本地日期格式化纯函数](../../reports/WP-06e-planner-local-date-formatter.md)。
- 下一步：继续梳理模块注册/挂载/ctx 映射与 Planner 非存储视图职责；数据契约和 B1/B2 保护边界不变。


## 1.4 最新交接（WP-06f Planner 日期显示与版本号纯函数，2026-12-25）

- Planner formatter 新增 `formatCalendarDate(value, locale)`，承接首页日期标题的 Intl 格式选项；Core 仍提供当前 Date 和当前 locale。
- 新增 `normalizeVersionDisplay(value)`，抽离运行版本字符串 trim、可选 v 前缀、2～4 段整数校验及 V 前缀展示格式；无效输入返回 null。
- Core 的 `applyRuntimeVersion` 仍负责向原两个 DOM 节点写入版本；网络读取、fallback 和请求序号控制不变。
- 未测试、未构建、未运行页面；未改正式源码、存储、同步、认证、备份和 API 契约。
- 报告：[WP-06f｜Planner 日期显示与版本号纯函数](../../reports/WP-06f-planner-display-formatters.md)。


## 1.5 最新交接（WP-04b 模块注册与宿主整合映射，2026-12-25）

- 新增 [模块注册、挂载与生命周期映射](../../reports/module-integration-map.md)，登记九个业务模块的注册 id、mount、workspace、hook、ctx 与 bootstrap 顺序。
- 已确认仅 Weather、Stock、AI Management、Language Learning、Company 声明 workspace；Diary、Repository Management、Learning Meetings、Agent 依赖内部按钮/dialog/事件控制显示。未声明不直接视为缺陷。
- Weather 仍为 IIFE，保留 registry 与 DOMReady/立即 init 双路径；Company 由单入口按 customers → business → records 顺序启动；Learning Meetings 仍暴露 Planner 兼容出口。
- 本批只读静态梳理并补充文档，未改模块代码、注册定义、ctx、事件、数据或接口。
- 未测试、未构建、未运行页面、未发布。报告：[WP-04b](../../reports/WP-04b-module-integration-map.md)。
- 下一步：继续建立 Planner Core 跨模块 window API 调用清单、模块宿主 DOM 选择器清单，并在源码证据充分后推进可独立的接入整理；workspace hook 和 Weather IIFE 迁移不得在缺乏交互证据时直接实施。


## 1.6 最新交接（WP-04c 跨模块全局 API 映射，2026-12-25）

- 新增 [跨模块全局 API 与兼容调用映射](../../reports/cross-module-api-map.md)，记录 Planner Core 读取的 Platform/业务全局对象、模块对外暴露的 window API、Platform 内部依赖与已知事件。
- Planner Core 通过 registry 注册为 planner，mount 为 #app-shell，startNow=true；其 init 使用主宿主上下文，但 Core 当前仍有多处直接 window 访问。
- 明确 Planner → Learning Meetings 的 closeWorkspace() 是源码可见的跨模块调用；LanguageWorkspace 与 Company 三个 part 全局对象暂保留，消费者范围待全仓扫描。
- 本批只做静态映射；未删除/修改全局 API、事件、认证、数据契约或模块启动行为。
- 未测试、未构建、未运行页面、未发布。报告：[WP-04c](../../reports/WP-04c-cross-module-api-map.md)。
- 下一步：继续完成全仓 window API 消费者扫描与 Planner Core 宿主 DOM 依赖清单；再决定可以安全转为 ctx 或宿主协调事件的接口。


## 1.7 最新交接（WP-06g Planner 展示纯函数抽离，2026-12-25）

- `planner-formatters.js` 新增 `parseReleaseHistory(markdown)`，把版本履历 Markdown 识别规则抽离为纯数据解析；Core 仍负责 DOM 创建和 textContent 安全写入。
- 新增 `getPlannerGreeting(module, hour)`，把首页问候语选择规则抽离；Core 仍负责当前时间与 DOM 更新。
- 保留原标题匹配、bullet 匹配、标题连接符替换、空结果 i18n 提示、模块优先级及 11:00/18:00 时间边界。
- 本批只修改 Recode Planner Core/formatters 和文档；不涉及存储、同步、认证、备份、迁移、API 或正式源码。
- 未测试、未构建、未运行页面、未发布。报告：[WP-06g](../../reports/WP-06g-planner-release-and-greeting-formatters.md)。
- 下一步：继续抽离 Planner Core 中可证明纯粹的展示数据转换，并盘点 DOM 宿主依赖；同步/备份/认证相关逻辑继续保持保护边界。


## 1.8 最新交接（WP-06h Planner 模块显示名称抽离，2026-12-25）

- `planner-formatters.js` 新增 `getModuleNoun(module)` 与 `getModuleRecordLabel(module)`，统一 Planner 七个子模块名称及“记录”后缀展示规则。
- Core 保留原 `moduleNoun()` / `moduleRecordLabel()` 本地包装函数，调用点不变；仅将静态显示映射委托给纯函数。
- 保留七个模块原有中文名称、未知模块 fallback 和后缀判断；不涉及模块键、存储键、云端分区、数据字段、API/RPC、认证或同步。
- 未测试、未构建、未运行页面、未发布。报告：[WP-06h](../../reports/WP-06h-planner-module-display-labels.md)。


## 1.9 最新交接（WP-06i Planner 模块文案替换规则抽离，2026-12-25）

- `planner-formatters.js` 新增 `formatModuleText(value, module)`，集中处理非 plan 模块的既有文案替换规则。
- Core 保留 `moduleText(value)` 包装函数，调用点不变；字符串转换顺序与替换词顺序保持原样。
- 不涉及数据、存储、同步、备份、认证、API/RPC 或正式源码。未测试、未构建、未运行页面、未发布。
- 报告：[WP-06i](../../reports/WP-06i-planner-module-copy-formatter.md)。


## 2.0 最新交接（WP-06j Planner 同步时间显示格式化，2026-12-25）

- `planner-formatters.js` 新增纯函数 `formatSyncTimestamp(value, locale, fallback)`；有效时间复用现有 `formatDateTime()`，无值返回调用方传入的 fallback。
- Planner Core 保留 `formatSyncTimestamp(value)` 包装函数，仍负责 `validSyncTimestamp()` 校验、locale 读取和 i18n fallback；原同步确认显示格式与文案来源保持不变。
- 不修改同步元数据结构、LocalStorage Key、云端字段、RPC/API、认证、备份、迁移或任何正式源码。
- 未测试、未构建、未运行页面、未发布。报告：[WP-06j](../../reports/WP-06j-planner-sync-timestamp-formatter.md)。
- 下一步：继续盘点 Planner Core 中可安全分离的纯展示/数据转换，并完成其他模块的消费者扫描；受保护的数据/接口/认证区域保持只读。


## 2.1 最新交接（WP-03f Repository Management 卡片 DOM 复用，2026-12-25）

- Repository Management 的 `render()` 将卡片、标题、链接、元信息、段落、空状态与操作区的重复 DOM 创建改为复用 `platform/shared/dom.js` 的 `createElement()`。
- 继续复用模块自身 `pill()`、`button()`、`stat()`；动态文本仍经 `textContent` 写入，链接属性、事件回调、筛选/排序规则和卡片结构保持原样。
- 不修改仓库记录字段、导入导出、云端 API、认证、持久化或数据契约；正式源码保持只读。
- 未测试、未构建、未运行页面、未发布。报告：[WP-03f](../../reports/WP-03f-repository-card-dom-reuse.md)。
- 下一步：继续完成其他模块的 DOM/公共能力复用审查，并推进 Planner 非存储展示逻辑；全仓消费者扫描和 WP-00 目录核对并行补齐。


## 2.2 最新交接（WP-03g Diary 日期显示格式化抽离，2026-12-25）

- `diary-date.js` 新增纯函数 `formatDiaryDate(value, language, options)`，集中处理语言到 Intl locale 的映射和日期显示格式化。
- Diary Core 保留 `formatDate(value, options)` 包装函数，继续从现有 i18n 上下文读取语言并委托；日期解析复用既有 `parseDate()`。
- 不修改日期 key、周起始日、日期运算、日记查询/保存、API、数据字段或认证；正式源码保持只读。
- 未测试、未构建、未运行页面、未发布。报告：[WP-03g](../../reports/WP-03g-diary-date-display-formatter.md)。
- 下一步：继续审查 Diary/Company 展示层与公共能力复用，推进 Planner 非存储展示逻辑；全项目目录核对与消费者扫描继续并行。


## 2.3 最新交接（WP-03h Stock View 共享 DOM 复用，2026-12-25）

- Stock View 移除本地 `el(tag, className, value)` helper，改为导入 `platform/shared/dom.js` 的 `createElement` 并沿用 `el` 调用名。
- 保持 tag、className、动态文本 textContent、节点追加顺序与渲染逻辑；不改行情、缓存、计算、货币/百分比/日期格式或 API。
- 正式源码保持只读；未测试、未构建、未运行页面、未发布。报告：[WP-03h](../../reports/WP-03h-stock-view-shared-dom-reuse.md)。


## 2.4 最新交接（WP-03i Company 共享 DOM 工厂复用，2026-12-25）

- `dev/src/company/shared/company-dom.js` 的 `el(tag, className, text)` 现委托 `platform/shared/dom.js` 的 `createElement()` 创建节点，保留 Company 原 helper 接口。
- 文本赋值仍由 Company wrapper 执行，保留 `undefined` 不赋值、`null` 转空字符串及其他值按 DOM `textContent` 规则转换的语义；Company 的 button、option、formField 等调用点不变。
- 不合并 Company 专用日期/locale/表单逻辑；不改业务规则、数据/API、认证或存储。
- 仅修改 `01ReCode/dev/src/company/shared/company-dom.js` 与配套报告/索引；未测试、未构建、未运行页面、未发布。
- 报告：[WP-03i](../../reports/WP-03i-company-shared-dom-factory-reuse.md)。
- 下一步：继续完成 Company 子模块静态消费者核对与可复用能力检查，再推进 Planner 非存储展示逻辑和 WP-00 目录映射。


## 2.5 最新交接（WP-02c Platform 运行日志 DOM 复用，2026-12-25）

- `dev/src/platform/runtime-logs.js` 的私有 `node(tag, className, value)` helper 改为导入并复用 `shared/dom.js` 的 `createElement()`。
- wrapper 保留 `value !== undefined` 判断并直接设置 `textContent`，避免共享工厂对 null/false 的跳过规则改变旧调用语义。
- 不改日志字段、IndexedDB、AppLogger API、筛选、详情、导出或认证；根目录原脚本只读。
- 未测试、未构建、未运行页面、未发布。报告：[WP-02c](../../reports/WP-02c-runtime-log-viewer-shared-dom-reuse.md)。
- 下一步继续消费者扫描；只有 DOM 参数和副作用一致才合并，随后继续 Company 与 Planner 非存储层工作。


## 2.6 最新交接（WP-02d Platform 健康检查 DOM 复用，2026-12-25）

- `dev/src/platform/health-check.js` 的结果列表渲染通过本地 `node()` wrapper 复用 `shared/dom.js` 的 `createElement()`。
- 保留原 className truthy 判断、`value !== undefined` 的 textContent 赋值、链接属性、DOM 层级及追加顺序。
- 不改检查顺序、Supabase 只读检查、IndexedDB probe、Service Worker、GitHub Actions 查询、业务数据或日志字段；正式根目录脚本保持只读。
- 未测试、未构建、未运行页面、未发布。报告：[WP-02d](../../reports/WP-02d-health-check-shared-dom-reuse.md)。
- 下一步继续扫描 Recode 工作区中尚未统一的 DOM 构造点；同时保持 Planner 存储/同步/认证/备份保护边界。
