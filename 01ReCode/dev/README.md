# dev｜重构代码工作区

本目录用于存放基于原项目正式源码重构后的代码。原正式源码只读，不在原路径修改（2026-12-26 起停止修复，见[工作区总览](../README.md)）；所有重构写入仅发生在 `01ReCode/` 内。本目录不是只针对现有 V2 模块追加功能，而是整个项目重构后的代码工作区。

## 开发方式（项目所有者 2026-12-23 确认）

1. **每个模块对应一套测试**（2026-12-26 确认），放在 [`tests/`](tests/README.md)。修改哪个模块就运行哪个模块的测试，放到新仓库之前全部运行一次。
2. 目标覆盖整个项目，按模块/层次分批实施；分批是控制风险的方式，不缩小整体重构范围。
3. 没有测试覆盖的功能一律标记为“未测试”，不得写成已验证。
4. 全部完成后放到新的仓库；创建仓库和上线由项目所有者另行批准。
5. 代码要容易读懂、容易维护，不照搬旧代码。发现问题直接修改设计和本目录的代码。
6. 不改变存储 Key、数据格式、接口和认证方式。B1～B3 已单独修复，Planner 存储层拆分仍须等项目所有者验收。

## 重构依据与写法

- 先读取和分析原项目对应源码，确认现有入口、调用关系、数据行为和兼容要求，再确定重构方式。
- 当前 `dev/src/` 已有代码只作为可评估、可复用的候选实现，不默认其目录结构或实现方式必须保留。
- 每个重构批次都应记录原实现位置、重构后位置、规范差异、保留/调整/合并/重写的理由和待核验项。

- 每个模块一个目录，使用 ES 模块（与现有 Company 模块相同），页面用 `<script type="module">` 加载入口文件。
- 按需要拆成入口、数据或接口、页面、文案；小模块不强行拆分。
- 页面结构由模块生成，宿主页面只提供空的挂载元素；已有结构时直接沿用。
- 公共能力只从注册表的 `ctx` 取得，不再回退到 `window.PlannerI18n`、`window.PlannerCompanyContext`。

## 进度

历史整理基准：正式代码 `20515e9`。该基准仅为既有记录；整体重构开始前应重新确认当前原项目代码状态，并以本轮读取到的源码版本记录为准。不得自动同步正式代码变更；先分析其影响，再决定重构工作区如何处理。

状态口径（2026-12-25 对齐）：下表的“代码完成”只表示 `dev/src/` 对应模块代码已整理，不表示已接入正式入口、构建通过、功能测试通过或人工验收。Weather 早先在正式页面通过的相关测试，不代表 `dev/src/` 版本通过测试。当前 `dev/src/` 不接入 `index.html`、`sw.js`、正式构建或 Pages 部署。

2026-12-26：每个模块的测试放在 [`tests/`](tests/README.md)，那里写明已覆盖和未覆盖的范围；下表的“未测试”指未覆盖的功能。正式版到提交 `b683e43` 为止的修复都已包含。

| 模块 | 代码 | 测试 | 主要变化 |
|---|---|---|---|
| 平台层（第一批） | 6 个脚本和公共函数完成 | 仅 Node/jsdom 新旧对比，页面未测试 | 见 [platform/README](src/platform/README.md) |
| 平台基础能力（WP-02b） | i18n、logger、runtime logs、health check 与有序 bootstrap 已写入 | 未测试 | 保留旧 API、Key/schema 与逻辑；待宿主页接入 |
| Weather | 完成 | 改动曾在正式页面上通过相关测试；本目录版本未测试 | 页面结构移入模块；暂时保留旧的单文件写法和回退 |
| Stock | 完成 | 未测试 | 拆为入口、数据、页面、文案 |
| Diary | 完成 | 未测试 | 拆为入口、接口、页面、日期；编辑弹窗由模块生成；去掉无人使用的 `window.DevelopmentDiary` |
| Repository Management | 完成 | 验收项目已覆盖（模拟云端） | 拆为入口、接口、数据规则、页面、文案；保存前重新读取云端并合并；用户填写的内容不再被翻译；页面框架只在模块中 |
| Agent | 完成 | 未测试 | 拆为入口、接口、页面；仍使用独立登录 |
| AI Management | 完成 | 验收项目已覆盖 | 拆为入口、数据规则、页面、文字；操作前先采用其他页面保存的数据；恢复前下载原文；用户填写的内容不再被翻译 |
| Learning Meetings | 完成 | 验收项目已覆盖 | 拆为入口、数据规则、日历导出、页面、状态、文案；操作前先采用其他页面保存的数据；`closeWorkspace()` 仍供 Planner 调用 |
| Language Learning | 完成 | 验收项目已覆盖 | 拆为入口、数据规则、存储、托业题库、页面、状态；去掉旧启动方式的回退代码；显示页面时不再写入数据 |
| Company | 完成 | 验收项目已覆盖（模拟云端） | 拆为公共代码、规则、客户、业务（列表、编辑、详情、8 个概览和分析页面）、记录五部分；各部分之间用内部对象 `parts` 互相调用；分析页面共用一个页面框架 |
| Planner | 界面、规则、备份已拆分 | 验收项目已覆盖 | 存储、同步、登录仍在 `planner-core.js`；等所有者验收 B1～B3 后再拆 |
| Project Hub | 完成 | 验收项目已覆盖 | 独立页面；页面文件拆成列表、窗口、文件、文字等 |

## 集中测试清单

- 通用：中、英、日切换；深浅主题；手机宽度；刷新后重新进入；离线缓存。
- 接入方式：模块脚本的加载时机（ES 模块晚于普通脚本执行）、空挂载元素、`sw.js` 文件清单。
- Stock：15 分钟缓存、手动刷新、请求失败时显示旧数据、部分股票缺失。
- Diary：日 / 周视图、搜索、分类、新增、编辑、删除、输入校验；切换到其他模块时退出日记；登录状态变化后重新读取。
- Repository Management：读取、新增、编辑、删除、清空、导入预览与合并、导出；管理员页面内打开和关闭。
- Agent：连接、创建任务、创建 / 执行 / 暂停 / 恢复 Run；关闭后密码被清除；管理员页面内打开和关闭。
- AI Management：首次使用的预设工具、新增、编辑、删除、评分、隐藏、排序、筛选、点击次数；导出、合并导入、坏数据恢复；两个标签页同时打开。
- Learning Meetings：新增、编辑、删除、清空、筛选；JSON 导入导出、`.ics` 导出、AI 解析导入；坏数据时不覆盖原文；与日记、Planner 分区之间切换。
- Language Learning：新增、编辑、删除、筛选、分页；练习中心、错题、学习记录、笔记；托业题库的选题、判分、原文展开、清除；V1 数据升级与升级前备份；坏数据时只读打开；导入导出。
- Company（第一批）：登录验证、客户的新增、编辑、删除、搜索、筛选、分页；各种错误提示；中日英三种语言；切换账号。
- Company（第二批）：交易和单据的新增、编辑、删除、筛选、分页；各币种合计；附件的上传、下载、删除，以及过大、类型不允许、上传中断等失败情况；月度现金流；切换标签、语言和账号。
- Company（概览和分析）：8 个页面的数字和原版对比；点击数字后跳转到的筛选结果；趋势按周、按月；收支按币种；读取失败时的提示；加载中切换账号。
- Company（第三批）：项目、任务、跟进的新增、编辑、删除、搜索、筛选、分页；从客户、项目、任务之间互相跳转；手动和自动进度；活动历史；快速切换标签。
- 写入类测试使用测试数据，不对真实云端数据做清空或批量导入。

## 有意修正的显示问题

- AI Management：导入确认框原来会直接显示 `\n` 字样，改为正常换行。
- Company：跟进列表为空时，按钮原来误写成“新增任务”，改为“新增跟进”；列表翻到第一页或最后一页时，对应的翻页按钮改为不可点。

## 经项目所有者同意修正的问题

- Company：编辑跟进时，时间按 UTC 显示、按本地时间保存；在日本每保存一次，跟进时间就提前 9 小时，新增时的默认时间也早 9 小时。重构版统一按本地时间显示和保存（2026-12-23 同意）。正式版已于 2026-12-25 同样修正，待验收；已经偏移的旧数据不会自动恢复。
- Language Learning：两个页面同时打开时，旧页面切换标签或保存会覆盖另一个页面的数据；改为操作前先采用最新数据。两个页面编辑同一条内容时仍以后保存的为准。正式版和重构版已于 2026-12-25 同时修正，待验收。
- Learning Meetings：导入旧备份会产生重复 `id`，删除一条时两条都消失；改为分配新 `id`。正式版和重构版已于 2026-12-25 同时修正，待验收。
- Repository Management：清单没有读取成功时也能新增，保存后云端原有清单会被全部覆盖；改为读取成功之前不能修改。正式版和重构版已于 2026-12-25 同时修正，待验收。重构版同时补上缺少的 `createElement` 导入，之前列表无法显示。
- Learning Meetings：两个页面同时打开时会互相覆盖；改为操作前先采用最新数据，数据格式不变（2026-12-26，只在重构版）。
- AI Management：更新通知还没到就操作时，会覆盖另一个页面的数据；改为操作前先采用最新数据，数据格式不变（2026-12-26，只在重构版）。其他修正见[模块设计](../design/04-modules/06-ai-management.md)。
- Repository Management：两处同时编辑、或导入预览后清单有变化时会互相覆盖；改为保存前重新读取云端并合并，接口和数据格式不变（2026-12-26，只在重构版）。其他修正见[模块设计](../design/04-modules/09-repository-management.md)。

## 沿用的既有问题（本次未改）

- Stock：离线显示旧缓存时切换语言，状态会变成“行情已更新”。
- Diary：会绑定所有 `module-`、`workspace-` 开头的按钮，已集中到 `bindNavigation()`。
- AI Management：旧版（schema 1）数据升级时直接覆盖，没有先备份。
- Learning Meetings：数据没有版本号。
- Repository Management：保存前会重新读取并合并，但读取和写回之间别处保存的内容仍会被覆盖；完全避免要改接口。

## 最近开发批次

- **WP-02b｜平台基础能力：代码已写入，未测试。** 已把根目录 i18n、logger、runtime-logs、health-check 迁入 `src/platform/`，并新增有序加载入口 `bootstrap.js`。源文件只读，正式入口与缓存清单未改。

- **WP-03a｜Agent API 错误处理：代码已调整，未测试。** 网络失败、HTTP 失败和成功响应 JSON 无效现在会写入脱敏运行日志；保留独立 Agent 登录、Basic 认证、请求路径和既有错误提示映射。

- **WP-06a｜Planner 非存储域：第一步已写入，未测试。** 新增 `src/planner/planner-domain.js`，从只读正式源码迁移纯规则并改为 ES module 导出；未涉及存储、API、备份、认证、DOM 或正式入口。

- **WP-03b｜Weather / Stock 本地缓存错误可观测性：代码已调整，未测试。** 缓存读取/写入失败通过模块 `ctx.reportError` 记录；缓存 Key、数据结构、TTL、返回值和离线回退行为不变。

- **WP-03c｜Repository Management API 响应解析：代码已调整，未测试。** 成功响应若不是有效 JSON 对象，会明确上报错误；非成功响应继续使用原有错误映射。

## WP-01c｜独立 Recode 开发宿主页

- 已新增 index.html，以正式只读 index.html 为结构基准，保留原有页面挂载点、对话框、内联管理导航与样式布局。
- 页面外部脚本统一改由 src/platform/app-bootstrap.js 按正式加载顺序动态导入，模块只在 DOM 就绪后启动。
- Planner Core 迁入 src/planner/planner-core.js；其纯规则通过 planner-domain.js 的模块导出桥接到 Core 需要的 window.PlannerDomain。
- 开发宿主页不注册 Service Worker；正式源码、正式入口、缓存清单和部署配置未修改。
- 当前仅完成代码搭建，未测试、未构建、未运行页面。模块挂载点、CSS 路径、启动时序、登录与各业务流程均待集中验证。
- **WP-06b｜Planner Domain 职责拆分：代码已写入，未测试。** 纯规则按周期/完成、回收站/归档、列表/检索、分类/状态规范化拆为四个模块，planner-domain.js 保留原聚合 API。


## WP-04a｜宿主启动诊断

- `src/platform/app-bootstrap.js` 增加模块级加载状态、耗时和错误记录。
- 通过 `window.PlannerRecodeBootstrap` 提供只读状态查询，并发布 `recode-bootstrap-state` 事件。
- 既有导入顺序、Planner Domain 全局桥接、业务模块入口均保持不变。
- 代码已写入，**未测试、未构建、未运行页面**。见 [WP-04a 报告](../reports/WP-04a-recode-bootstrap-observability.md)。


## WP-03i｜Company 共享 DOM 工厂复用

- Company 的 `el(tag, className, text)` 改为复用 `platform/shared/dom.js` 的 `createElement()` 创建节点；Company wrapper 保留原参数、导出接口与文本赋值语义。
- Company button、option、form field 等现有消费者继续使用原 helper，不改业务调用点；Company 专用日期、locale、表单与状态消息仍留在 Company 层。
- 仅修改 `01ReCode/dev/src/company/shared/company-dom.js`；未测试、未构建、未运行页面。详见 [WP-03i 报告](../reports/WP-03i-company-shared-dom-factory-reuse.md)。


## WP-02c｜运行日志面板共享 DOM 复用

- Platform 运行日志面板的 `node()` helper 改为复用 `shared/dom.js` 的 `createElement()`；本地 wrapper 保留原文本赋值条件和 coercion。
- 不改日志字段、IndexedDB、筛选、详情、导出或全局 API。未测试、未构建、未运行页面。详见 [WP-02c 报告](../reports/WP-02c-runtime-log-viewer-shared-dom-reuse.md)。


## WP-02d｜健康检查面板共享 DOM 复用

- 健康检查结果列表的节点创建改为复用 Platform `shared/dom.js` 的 `createElement()`，保留本地 wrapper 的 class/text 赋值语义。
- 检查执行顺序、只读数据检查、Supabase、IndexedDB、Service Worker、GitHub Actions 与日志行为未调整。未测试、未构建、未运行页面。详见 [WP-02d 报告](../reports/WP-02d-health-check-shared-dom-reuse.md)。


## Project Hub｜独立项目管理页面（PH-01）

- 正式设计：[Project Hub v1.0](../design/project-hub/project-hub-design-v1.0.md)。
- 入口：`dev/project-hub.html`；`dev/index.html` 个人导航新增 Project Hub 链接。
- 模块目录：`dev/src/project-hub/`。
- 数据 Key：`planner:project-hub:registry:v1`，与正式版相同，与 Planner 的存储分开。
- 状态：2026-12-26 按正式版重新整理，旧原型已删除；测试结果见[模块设计](../design/04-modules/11-project-hub.md)。PH-01 进度报告只是旧原型的记录。
