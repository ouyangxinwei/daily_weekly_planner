# 01ReCode 任务登记

本目录记录整个项目代码重构任务、依赖、状态和交接；所有重构产物仅写入 `01ReCode/`。

## 重构基本要求

- 以原项目现有正式源码为基础，先读取、理解和分析真实实现，再确定重构方案。
- 原正式源码只读，不得在原位置修改；所有重构后的代码、设计和记录只写入 `01ReCode/`。
- 重构目标覆盖整个项目；现有 `01ReCode/dev/src/` 代码可复用，但不默认作为唯一或最终架构起点。
- 统一遵守 `01ReCode/standards/` 中当前确定的编码规范。
- 每个批次需记录原实现、目标实现、规范差异、兼容影响、未确认事项和交接状态。
- 数据库、生产环境、真实业务数据、部署和发布不属于源码重构默认范围；如需访问，必须单独说明并取得授权。

## 操作边界

- 允许为重构目的只读查看原项目正式源码；不得修改原正式源码、正式入口或正式配置。
- 允许在 `01ReCode/` 内创建、修改和提交重构代码及配套材料。
- 不因源码只读权限而默认获得数据库、Supabase、生产环境、真实业务数据、部署或发布权限。
- 如确需访问上述系统或资源，必须先说明具体对象、目的、操作和权限并取得项目所有者授权。

## 候选任务路线图与审查状态

- **PH-01｜Project Hub 项目中心：设计已提交，基础页面与数据模块已写入，未测试。** 见 [任务卡](PH-01-project-hub.md)、[正式设计书](../design/project-hub/project-hub-design-v1.0.md) 和 [进度报告](../reports/PH-01-project-hub-progress-01.md)。项目编号固定为 `ooooApp01` / `ooooGame01`，支持独立仓库与共享仓库目录；代码只在 `dev/`，首期使用独立 LocalStorage Key。

- [设计实施候选任务路线图](design-implementation-candidates.md)：候选排序，不构成任务批准或实施授权。
- **DOC-01｜设计文档内部完整性审查：已完成文档审查并提交报告**（[审查报告](../reports/DOC-01-design-document-review.md)）。仅为五份设计文本的内部交叉审查，不代表设计完整、R0/G0 通过或具备开发条件。
- **DOC-02｜模块设计卡模板：已完成并提交**（[模板](../design/templates/module-design-card-template.md)）。本任务仅建立空白模板与填写/评审规则，不代表任何模块已完成设计、事实核验或获批实施。
- **DOC-03｜数据/接口契约模板：已完成并提交**（[模板](../design/templates/data-interface-contract-template.md)）。本任务仅建立模板及填写/评审规则，不代表任何数据对象、接口或运行行为已核验，也不构成数据访问或实施授权。
- **DOC-04｜DOC-02 / DOC-03 联合一致性检查：已完成并提交**（[检查报告](../reports/DOC-04-template-consistency-review.md)）。两份模板核心规则一致；已澄清文档状态与接口生命周期的区别，并统一 N/A 写法。仅为模板文本检查，不代表具体模块或契约已核验。
- **V2-DEV-01｜全项目代码重构计划：原计划已被整体重构原则取代，需按新目标更新执行分解。** 核心要求是以原正式源码为只读依据，所有重构产物仅写入 `01ReCode/`，覆盖整个项目并遵守当前编码规范；不得仅以现有 `dev/src/` 作为后续开发起点。

- **WP-00｜原源码与 dev/src 盘点：进行中**（[交接报告](../reports/2026-12-25-refactor-handoff-WP00.md)）。已完成首轮入口/模块/数据/API 静态盘点；仍需补齐根页面前段、测试/脚本/工具、子项目与文档范围的分类和逐项核对。未改代码、未执行测试。项目所有者已选择 D1-A：允许在 G0 未通过时开展不依赖生产证据、不改变业务行为/数据契约的独立源码重构；每个具体开发批次仍须单独确认。

- **WP-01 / WP-02a｜平台层第一批：代码完成，页面未测试**。见 [platform/README](../src/platform/README.md)。
- **WP-02b｜平台基础能力：代码已写入，未测试**。i18n、logger、runtime-logs、health-check 和有序 bootstrap 已迁入 `dev/src/platform/`；未接入正式入口。

## 任务卡字段

编号、标题、状态、执行者/Owner、批准依据、设计版本、规范版本、前置任务、目标/非目标、文件/模块、数据/API 影响、风险、步骤、测试、人工验收、回滚、提交号、证据、遗留项和交接。

## 状态

提案 → 待批准 → 已批准/待开始 → 进行中 → 待审核 → 待人工验收 → 已完成；阻塞项明确标记，不以伪完成绕过门禁。

## 当前任务与实施状态

- [R0-G0-001｜补齐重构前真实代码基线证据](R0-G0-001.md)：历史源码侧核验已完成，G0 未通过；当前仅允许在 `01ReCode/` 内进行已授权的只读文档核对。生产只读访问及任何目录外核验均须另行取得明确授权。本任务不包含生产写入或部署。
- **dev/src 既有代码：已记录 9 个模块完成过一轮代码整理**（Weather、Stock、Diary、Repository Management、Agent、AI Management、Learning Meetings、Language Learning、Company）；具体代码/测试状态以 [dev 进度表](../docs/rebuild/progress.md) 为准。此项授权来自项目所有者 2026-12-23 的明确决定，不等同于 R1–R7 全阶段授权。
- **Planner：未开始**；B1、B2、B3 已独立修复，经项目所有者手动验收后才可开始 Planner 存储层拆分。
- **集中测试：未开始/未完成**；当前 dev 模块不得标记为测试通过。
- **正式系统切换：未授权、未执行**；正式源码、运行入口、Service Worker、构建与部署保持原状。

当前不应再使用“没有任何已获批代码迁移工作”概括整个工作区。准确表述是：已有 dev/src 代码整理的专项授权并已完成 9 个模块；R0 G0 仍未通过；Planner、集中测试和正式切换仍未完成。

- **WP-03a｜Agent API 错误处理：代码已调整，未测试**。见 [agent-api.js](../src/agent/agent-api.js)；脱敏日志不记录凭据或请求/响应内容。

- **WP-06a｜Planner 非存储域第一步：已写入，未测试**。纯 domain 规则迁入 `dev/src/planner/planner-domain.js`；Planner 存储层仍受 B1/B2 阻塞。

- **WP-03b｜Weather / Stock 本地缓存错误可观测性：代码已调整，未测试**。不改变缓存 Key、格式、TTL 或业务回退行为。

- **WP-03c｜Repository Management API 响应处理：代码已调整，未测试**。仅明确处理无效成功响应，不改变请求或数据契约。

- **WP-01c｜独立 Recode 宿主页与 Planner Core：代码已写入，未测试**。新增 `dev/index.html`、`dev/src/platform/app-bootstrap.js`、`dev/src/planner/planner-core.js`；完整记录见 [WP-01c 报告](../reports/WP-01c-recode-host-and-planner-core.md)。

- **WP-06b｜Planner Domain 职责拆分：代码已写入，未测试**。新增四个职责模块并保留 planner-domain.js 聚合出口；见 [WP-06b 报告](../reports/WP-06b-planner-domain-split.md)。


- **WP-04a｜Recode 宿主启动生命周期可观测性：代码已写入，未测试。** 为 `dev/src/platform/app-bootstrap.js` 增加逐模块加载状态、耗时、错误快照与只读诊断接口；保持原导入顺序和业务 API。见 [WP-04a 报告](../reports/WP-04a-recode-bootstrap-observability.md)。


- **WP-06c｜Planner 日期格式化纯函数抽离：代码已写入，未测试。** 新增 `planner-formatters.js` 并由 Planner Core 使用，格式化参数化 locale，保留原 Intl 选项与无效时间文案；不涉及存储/同步/认证。见 [WP-06c 报告](../reports/WP-06c-planner-formatters.md)。


- **WP-03d / WP-06d｜模块生命周期诊断与 Planner HTML 转义复用：代码已写入，未测试。** 模块注册表追加生命周期诊断字段；Planner Core 复用既有共享 HTML 转义函数。见 [报告](../reports/WP-03d-06d-module-lifecycle-and-html-reuse.md)。


- **WP-03e｜共享 DOM 构造复用：代码已写入，未测试。** 新增 `dev/src/platform/shared/dom.js`；Learning Meetings 保留 `h()` 兼容导出，Repository Management 复用同一 DOM 构造能力。见 [WP-03e 报告](../reports/WP-03e-shared-dom-construction.md)。

- **WP-06e｜Planner 本地日期格式化：代码已写入，未测试。** 新增 `formatLocalDate(date)`，Core PDF 导出标题复用；不改格式、时区或数据行为。见 [WP-06e 报告](../reports/WP-06e-planner-local-date-formatter.md)。

- **WP-06f｜Planner 日期显示与版本号纯函数：代码已写入，未测试。** 抽离日期标题 Intl 格式与版本字符串校验/展示格式，Core 保留 DOM 和网络职责。见 [WP-06f 报告](../reports/WP-06f-planner-display-formatters.md)。


- **WP-04b｜业务模块注册、挂载与生命周期映射：静态梳理完成。** 新增 [模块整合映射](../reports/module-integration-map.md)，记录九个模块的注册、mount、workspace、ctx、bootstrap 顺序与遗留风险。未改业务代码，未测试。


- **WP-04c｜跨模块全局 API 与兼容调用映射：静态梳理完成。** 新增 [跨模块 API 映射](../reports/cross-module-api-map.md)，记录 Planner Core 的全局依赖、模块对外 window API、Platform 内部依赖和事件。未修改运行行为。


- **WP-06g｜Planner 版本履历解析与问候文案纯函数抽离：代码已写入，未测试。** 新增 `parseReleaseHistory()` 与 `getPlannerGreeting()`；Core 仍负责 DOM 渲染，保留原 Markdown 识别与问候语规则。见 [WP-06g 报告](../reports/WP-06g-planner-release-and-greeting-formatters.md)。


- **WP-06h｜Planner 模块显示名称抽离：代码已写入，未测试。** 新增 `getModuleNoun()` / `getModuleRecordLabel()`，Core 通过本地包装函数保持现有调用点。见 [WP-06h 报告](../reports/WP-06h-planner-module-display-labels.md)。


- **WP-06i｜Planner 模块文案替换规则抽离：代码已写入，未测试。** 新增 `formatModuleText(value, module)`，Core 保留本地包装函数。见 [WP-06i 报告](../reports/WP-06i-planner-module-copy-formatter.md)。


- **WP-06j｜Planner 同步时间显示格式化抽离：代码已写入，未测试。** 新增 `formatSyncTimestamp(value, locale, fallback)`；Core 继续负责时间戳校验和 i18n fallback，不改同步元数据或云端行为。见 [WP-06j 报告](../reports/WP-06j-planner-sync-timestamp-formatter.md)。


- **WP-03f｜Repository Management 卡片 DOM 构造复用：代码已写入，未测试。** 卡片、链接、元信息、空状态和操作区复用共享 `createElement()`，保留原动态文本写入、筛选、排序和事件逻辑。见 [WP-03f 报告](../reports/WP-03f-repository-card-dom-reuse.md)。


- **WP-03g｜Diary 日期显示格式化抽离：代码已写入，未测试。** 新增 `formatDiaryDate(value, language, options)`；Core 保留 i18n 语言读取包装函数，不改日期 key、周规则或日记 API。见 [WP-03g 报告](../reports/WP-03g-diary-date-display-formatter.md)。


- **WP-03h｜Stock View 共享 DOM 构造器复用：代码已写入，未测试。** 移除 Stock View 本地 `el()` helper，改用共享 `createElement()`，保留原节点结构与文本写入。见 [WP-03h 报告](../reports/WP-03h-stock-view-shared-dom-reuse.md)。


- **WP-03i｜Company 共享 DOM 工厂复用：代码已写入，未测试。** Company 的 `el()` 委托共享 `createElement()` 创建节点，同时保留原 helper 接口和文本语义；Company 专用日期/表单等能力不合并。见 [WP-03i 报告](../reports/WP-03i-company-shared-dom-factory-reuse.md)。


- **WP-02c｜运行日志面板复用共享 DOM 工厂：代码已写入，未测试。** `runtime-logs.js` 复用 Platform `createElement()`，本地 wrapper 保留原文本赋值语义；不改日志字段、IndexedDB 或 AppLogger API。见 [WP-02c 报告](../reports/WP-02c-runtime-log-viewer-shared-dom-reuse.md)。


- **WP-02d｜健康检查面板复用共享 DOM 工厂：代码已写入，未测试。** 结果列表渲染复用 Platform `createElement()`，保留 class/text 赋值语义；不改健康检查顺序和只读行为。见 [WP-02d 报告](../reports/WP-02d-health-check-shared-dom-reuse.md)。
