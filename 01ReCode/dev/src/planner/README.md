# Planner（重构工作区）

状态：**非存储域第一步已写入；未测试、未接入宿主页。**

## 当前实现

- `planner-domain.js`：从正式只读源码 `src/planner/planner-domain.js` 迁移的纯业务规则模块。
- 通过 ES module 导出 `PlannerDomain` 默认对象；原有对象成员名称和函数实现保持不变。
- 覆盖周期键、完成状态、回收站、归档、排序、全局检索、优先级统计、计划规范化、分类和分页等纯规则。

## 明确不包含

- LocalStorage / IndexedDB 读写、云端同步、RPC/API、认证和权限。
- 备份导入导出、数据迁移、Key/schema 修改。
- DOM 渲染、事件绑定、宿主页或正式入口接入。
- Planner Core 的整体拆分。

## 约束

- 本目录代码以原正式实现为事实来源；正式 `src/planner/` 保持只读。
- B1～B3 已在 Core 中修复（2026-12-25）；经项目所有者验收前，不启动 Planner 存储层拆分。
- 本模块只是非存储域的迁移起点，不代表 Planner 功能已完成或已验证。
- 状态：未测试。

## WP-01c｜Planner Core 迁入

- 新增 planner-core.js：从正式只读源码迁入完整 Planner 页面、数据管理、同步、备份和入口逻辑。
- 开发宿主页通过 platform/app-bootstrap.js 先导入 planner-domain.js，再将导出对象桥接到 window.PlannerDomain，随后导入 Planner Core，维持原有 Core 调用约定。
- 开发副本只做两项宿主适配：禁用 Service Worker 注册，避免开发页影响正式站点缓存；运行版本文件读取路径改为仓库根目录 ../../VERSION。
- 注意：Planner Core 含存储、云同步、备份、认证和业务数据逻辑。本次仅迁入原实现，未重构这些部分；B1～B3 验收门禁仍然有效。
- 未测试、未构建、未运行页面；不能视为 Planner 已可用或已验收。

## WP-06b｜Planner Domain 按职责拆分

- 将原单文件纯规则实现拆分为 periods、lifecycle、query、normalize 四个 ES Module。
- planner-domain.js 保留为稳定聚合出口，Planner Core 仍通过同一个 PlannerDomain 对象读取原公开成员。
- 规则函数体来自原已迁入版本，按职责移动；不改规则、字段、数据结构或持久化行为。
- 未测试、未运行页面；导入依赖和 API 成员等价性待集中验证。


## WP-06c｜纯日期格式化函数

- 新增 `planner-formatters.js`，导出 `formatDueAt(value, locale)` 与 `formatDateTime(value, locale)`。
- 两个函数只依赖参数和 Intl，不读取 DOM、全局状态、存储或网络。
- Planner Core 继续负责读取当前语言、校验同步时间以及提供无效时间的翻译文案；显示格式选项保持原样。
- 本次没有抽离同步、持久化或数据校验逻辑；未测试、未构建、未运行页面。见 [WP-06c 报告](../../reports/WP-06c-planner-formatters.md)。


## WP-06d｜HTML 转义复用

- Planner Core 使用 `../platform/shared/html.js` 中已有的 `escapeHtml`，移除本地重复实现。
- 原调用点保持不变；共享函数与原实现采用相同的空值、字符串化和实体映射规则。
- 未测试、未构建、未运行页面。见 [WP-03d / WP-06d 报告](../../reports/WP-03d-06d-module-lifecycle-and-html-reuse.md)。


## WP-06e｜本地日期格式化纯函数

- `planner-formatters.js` 新增 `formatLocalDate(date = new Date())`，按本地时区输出 `YYYY-MM-DD`。
- Planner Core 的 PDF 导出标题改为调用该函数；年月日取值、补零规则和本地时区语义保持原样。
- 函数接受显式 Date 参数；不读取 DOM、存储、全局状态或网络。
- 未测试、未构建、未运行页面。存储、同步、认证、备份数据格式和迁移逻辑未改变。


## WP-06f｜日期显示与版本号纯函数

- 新增 `formatCalendarDate(value, locale)`，集中处理首页日期标题的 Intl 格式选项。
- 新增 `normalizeVersionDisplay(value)`，将原运行版本字符串校验/规范化逻辑抽为纯函数；无效输入返回 null，显示更新仍由 Core 负责。
- Core 保留原来的 DOM 写入时机、locale 来源、版本显示节点和无效版本时不更新的行为。
- 未测试、未构建、未运行页面；不涉及版本获取网络请求、存储、备份或数据契约。


## WP-06g｜版本履历解析与首页问候文案

- `planner-formatters.js` 新增 `parseReleaseHistory(markdown)`，纯函数输出标题与列表项；不创建 DOM、不访问全局对象。
- 新增 `getPlannerGreeting(module, hour)`，按当前模块与本地小时返回原有问候文案。
- Core 的 `renderReleaseHistory()` 负责按解析结果创建 section/h3/ul/li，并继续使用 `textContent`；空结果仍使用原 i18n 提示。
- Core 的 `updateDate()` 负责提供当前时间和模块，formatter 只做文案选择。
- 未测试、未构建、未运行页面。见 [WP-06g 报告](../../reports/WP-06g-planner-release-and-greeting-formatters.md)。


## WP-06h｜模块显示名称

- 新增 `getModuleNoun(module)` 与 `getModuleRecordLabel(module)`，集中管理 Planner 七个子模块的既有中文名称与记录后缀规则。
- Core 继续保留 `moduleNoun()` / `moduleRecordLabel()` 本地包装函数，因此现有调用点不变。
- 未改变模块 key、存储 key、云端分区或任何数据/API 契约；未测试、未构建、未运行页面。见 [WP-06h 报告](../../reports/WP-06h-planner-module-display-labels.md)。


## WP-06i｜模块文案适配

- 新增 `formatModuleText(value, module)`，保留 Planner 原有模块文案替换顺序和字符串转换行为。
- Core 保留 `moduleText(value)` 本地包装函数，不改变现有调用点。
- 未改变模块键、数据、存储、同步或 API 契约；未测试、未构建、未运行页面。见 [WP-06i 报告](../../reports/WP-06i-planner-module-copy-formatter.md)。


## WP-06j｜同步时间显示格式化

- 新增 `formatSyncTimestamp(value, locale, fallback)`，接收 Core 已校验的时间值、当前 locale 与调用方提供的 fallback；有效值复用 `formatDateTime()`。
- Core 保留本地包装函数，继续负责时间戳校验、locale 获取和 i18n fallback；同步元数据与云端行为不变。
- 未测试、未构建、未运行页面。见 [WP-06j 报告](../../reports/WP-06j-planner-sync-timestamp-formatter.md)。
