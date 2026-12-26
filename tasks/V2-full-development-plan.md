# 全项目代码重构计划

- 建立日期：2026-12-25（JST）
- 任务编号：V2-DEV-01（目标已由项目所有者重新明确）
- 状态：整体重构原则已确认；WP-00 盘点未完全收尾但不阻塞可独立开发任务；项目所有者已明确授权按未完成顺序连续批量开发，测试/构建/发布后置
- 重构产物工作区：`01ReCode/`
- 规范依据：`01ReCode/standards/`
- 重构策略：以原正式源码为只读依据；所有修改仅写入 `01ReCode/`；目标覆盖整个项目。测试、正式切换和发布不在当前源码重构阶段内。
- 本计划依据：项目所有者明确要求在原有代码基础上，对整个项目进行重构，使其符合当前确定的编码规范；原正式代码保持不动。

- WP-00 进度（2026-12-25）：进行中，首轮盘点已完成，范围补齐与目录逐项核对继续进行，见[交接报告](../reports/2026-12-25-refactor-handoff-WP00.md)
- D1 决定（2026-12-25）：项目所有者选择 A。G0 未通过不再阻塞仅依赖仓库源码、且不改变业务行为/数据契约的独立代码重构；每个具体开发批次仍须单独确认。生产/运行证据依赖、认证/权限、数据迁移、API/RPC/Edge Function、Key/schema、备份格式、架构边界、正式入口等继续阻塞并需单独授权。

## 1. 目标

以整个现有项目为对象，先读取并理解原正式源码，再按当前编码规范完成系统性代码重构。重构不是脱离原有实现重新开发，也不是只在现有 `dev/src/` 上追加功能。需要逐模块/逐层识别现状，决定保留、调整、合并或重写，并将全部重构产物写入 `01ReCode/`。

本任务不承诺未经核验的固定完工日期。工作量应在工作区内逐批盘点后更新。

## 2. 已确认的范围与边界

### 2.1 允许范围

- 为重构目的只读查看原项目正式源码，理解现有入口、模块、调用链、数据读写和兼容行为。
- 在 `01ReCode/` 内读取、创建、修改和提交所有重构代码、设计、任务、进度和报告。
- 重构代码可放在 `01ReCode/dev/src/` 或经记录确认的其他 `01ReCode/` 内代码目录；不得写回正式源码目录。
- 将现有 `01ReCode/dev/src/` 作为候选实现进行评估，按规范决定复用、调整、合并或重写。
- 开发过程中记录原实现位置、重构后位置、规范差异、兼容影响、未知项和后续测试需求。

### 2.2 明确不做

- 不修改仓库原正式版本代码、正式入口、正式配置或正式运行文件。
- 不将 `01ReCode/dev/` 接入正式运行入口。
- 不修改 Service Worker、正式构建/部署流程或 Pages 发布配置。
- 不运行系统性测试、集中测试、完整回归测试或人工验收；这些工作统一后置。
- 不执行正式系统切换、部署或发布。
- 不修改 `01ReCode/` 以外的正式源码、正式入口或正式配置。
- 不读取或操作数据库、Supabase、生产环境、真实业务数据、部署环境或发布系统；如确有需要，须另行申请授权。
- 不擅自改变 V2.1 Frozen 架构基线。
- 不把代码已写入、基本加载检查或代码整理标记为“测试通过”。

### 2.3 越界阻塞处理

如果某项重构需要原正式源码之外的数据库、生产环境、真实业务数据或部署证据，暂停该部分并记录具体对象、原因、拟执行操作及所需权限，等待项目所有者单独明确授权。原正式源码本身可作为只读重构依据，但任何写入仍严格限制在 `01ReCode/`。

## 3. 当前已知基线

以下状态只依据当前已读取的 `01ReCode/` 内部记录：

- V2.1 设计基线：Frozen。
- `dev/src/` 已记录 9 个模块完成代码整理：Weather、Stock、Diary、Repository Management、Agent、AI Management、Learning Meetings、Language Learning、Company。
- 上述 9 个模块的代码整理不代表完成 V2 全部功能、完成主页面整合、接入正式运行时或通过测试。
- 集中测试未完成；按本次决定，集中测试后置，不作为当前开发前置条件。
- Planner 尚未开始。
- B1/B2 尚未修复、验证并经项目所有者手动验收；Planner 存储层拆分继续受此条件约束。
- 当前材料不足以确认 9 个模块与 V2 最终目标之间的全部差距，也不足以确认所有模块的真实依赖和最终入口；这些差距必须在 `01ReCode/` 授权范围内逐项盘点，无法证实的内容标记为待确认。

## 4. 全量开发工作包与顺序

### WP-00｜开发工作区盘点与任务基线

目标：
- 盘点原项目正式源码的整体结构、入口、模块、调用关系、数据读写和公共能力；同时盘点 `01ReCode/dev/` 现有代码以评估复用价值。
- 以原项目正式源码为主要依据，并结合 `01ReCode/` 内已有重构代码，区分现状、规范差距、可复用实现、需调整/合并/重写部分和待确认项。
- 不重复整理已完成的 9 个模块；只记录它们与 V2 集成目标之间尚未完成的工作。

交付：
- V2 功能开发总清单（模块/能力、状态、依赖、代码位置、下一步）。
- 已有实现复用清单。
- 外部证据依赖及授权请求清单（如有）。

完成标准：
- 每个已知模块/能力均有明确状态；未知项不猜测。
- 后续工作包有清晰的代码范围和前置依赖。

### WP-01｜V2 基础架构与应用骨架

目标：
- 在 `01ReCode/dev/src/` 内完成 V2 运行骨架所需的应用组织结构。
- 明确 Main、Platform、业务模块和适配层的职责边界，遵循 V2.1 Frozen。
- 建立模块注册、加载、生命周期和公共上下文的工作区内实现（仅实现 V2.1 已规定的能力，不自行引入新架构）。

交付：
- 可供 V2 模块使用的应用骨架。
- 公共上下文/模块注册与加载实现。
- 对应开发说明和待确认项。

完成标准：
- 基础代码结构齐备，模块有一致的接入约定。
- 不连接正式入口、不改变正式运行行为。

### WP-02｜Platform 公共能力

目标：
- 盘点并实现 V2 模块确实需要的共享能力。
- 优先复用现有工作区实现，避免每个模块重复实现相同功能。
- 明确公共能力的所有者、输入输出和调用方式。

交付：
- 公共能力实现及模块使用约定。
- 公共能力与消费者映射。

完成标准：
- 共享能力有单一明确实现来源。
- 不为尚无真实消费者或依据的抽象预先增加复杂度。

### WP-03｜现有 9 个模块的 V2 接入与功能补齐

范围：
- Weather
- Stock
- Diary
- Repository Management
- Agent
- AI Management
- Learning Meetings
- Language Learning
- Company

目标：
- 以原项目对应模块的真实实现为重构基准，并对照当前编码规范分析差距；将 `dev/src/` 既有代码作为候选复用来源，而非默认起点。
- 补齐必要的模块接入、上下文使用、生命周期和功能衔接。
- 只修改确实需要修改的模块；不为追求统一而重复拆分或重写已完成代码。

交付：
- 逐模块接入/补齐代码。
- 每个模块的功能完成记录、遗留问题和后续测试点。

完成标准：
- 每个模块的 V2 开发状态有证据可追踪。
- 未完成或依赖外部证据的事项明确保留，不伪报完成。

### WP-04｜模块间协作与主页面整合

目标：
- 完成 V2 主页面与各业务模块之间的导航、加载和协作。
- 按 V2.1 既定边界处理跨模块调用，避免模块之间形成未登记的隐式依赖。
- 处理模块切换、公共状态和必要的错误反馈。

交付：
- V2 主页面/宿主整合代码。
- 模块协作与调用关系记录。
- 尚未实现的交互和流程清单。

完成标准：
- 约定范围内的主流程代码已连接。
- 不触碰正式页面入口或正式部署配置。

### WP-05｜数据访问与存储能力（受前置条件约束）

目标：
- 盘点工作区已有数据访问实现，明确模块数据责任和复用点。
- 在允许范围内完成不改变现有数据 Key、数据格式、接口及认证方式的必要衔接。
- 将 B1、B2 作为独立缺陷工作包记录；未经可靠证据不得猜测根因或直接声称修复。
- Planner 存储层拆分必须等待 B1、B2 修复、验证并经项目所有者手动验收。

交付：
- 可先行完成的数据访问衔接代码。
- B1/B2 缺陷处理记录及其依赖。
- Planner 存储层工作包的明确阻塞状态（如前置条件尚未满足）。

完成标准：
- 不擅自改变存储 Key、数据格式、接口或认证方式。
- 不绕过 B1/B2 门禁启动 Planner 存储层拆分。
- 因目录外证据缺失无法安全实现的内容，列为待授权事项。

### WP-06｜Planner 功能开发

目标：
- 在不违反 WP-05 前置条件的范围内，盘点并实现 Planner 可独立推进的非存储层功能。
- 存储层拆分、数据迁移及依赖 B1/B2 的部分单独列为阻塞，不用临时方案掩盖。

交付：
- 可独立开发的 Planner 功能代码。
- 存储层未完成项、依赖和后续接续步骤。

完成标准：
- 非存储层功能与受阻部分明确分离。
- 不在 B1/B2 未满足前实施 Planner 存储层拆分。

### WP-07｜功能收尾与开发阶段交接

目标：
- 汇总所有模块和公共能力的实现状态。
- 补齐开发阶段所需的代码、文档和交接信息。
- 建立后续集中测试清单，但不执行测试。

交付：
- V2 功能开发状态总表。
- 未完成项/已知问题/外部授权依赖清单。
- 后续测试与人工验收清单。
- 开发阶段交接说明。

完成标准：
- 每项功能均标记为已实现、部分实现、未实现或阻塞，并有对应代码/记录依据。
- 不将未测试功能标记为已验证。
- 不进行正式切换或发布。

## 5. 工作包依赖关系

推荐顺序：

1. WP-00 工作区盘点。
2. WP-01 基础架构。
3. WP-02 Platform 公共能力。
4. WP-03 现有 9 个模块接入与补齐（可按依赖分批推进）。
5. WP-04 主页面与模块整合（可与 WP-03 交错迭代）。
6. WP-05 数据访问与存储能力；B1/B2 单独处理并保留验收门槛。
7. WP-06 Planner 非存储层功能先行；存储层拆分等待 B1/B2 门槛满足。
8. WP-07 功能收尾和后续测试交接。

WP-01 至 WP-04 可采用小步迭代，不要求所有模块设计卡先全部完成。项目所有者后续明确要求：对目录内可独立开发、由仓库源码充分证明且不越过既定保护边界的未完成任务，直接按顺序连续批量开发，不再逐个小批次停下来等待确认。遇到真实接口/数据事实不足时，记录缺口并处理不依赖该事实的其他任务。

## 6. 开发完成的定义（不等于测试完成）

本任务的“开发完成”指：
- 约定范围内的 V2 功能代码已实现，或剩余部分被明确列为阻塞/未完成；
- 主页面与模块的目标代码整合已完成；
- 数据/接口衔接已完成到当前获批且有证据支持的范围；
- 代码、功能状态、遗留问题和后续测试点均有记录。

以下事项不属于本次开发完成标准：
- 系统性测试、集中测试、回归测试；
- 完整人工验收；
- 正式入口切换；
- 构建/部署/发布；
- 旧正式实现退役。

“代码完成”不表示功能正确、运行稳定、构建通过或测试通过。

## 7. 估时规则

此前 15～28 个工作日仅为粗略计划区间，不是承诺。WP-00 完成后，依据实际代码差距、依赖和外部授权阻塞重新估算。若目录外证据或 B1/B2 验收成为关键路径，整体日历时间相应延长。

## 8. 每批开发的执行记录

每批任务开始前记录：
- 工作包/模块 ID；
- 本次目标与非目标；
- 允许读取/修改的 `01ReCode/` 内具体路径；
- 前置依赖与证据；
- 预计修改文件；
- 是否存在外部授权依赖。

每批完成后记录：
- 实际修改文件和提交；
- 已实现能力；
- 未完成项和阻塞；
- 基本代码检查情况（如执行；不称为系统测试）；
- 后续测试点；
- 下一批任务。

## 9. 当前第一步

**先执行 WP-00：对原项目正式源码进行只读全量盘点，并盘点 `01ReCode/` 内已有重构代码，形成全项目规范差距与重构清单。**

WP-00 不修改正式源码，不访问数据库或生产环境，不执行部署。盘点结果提交后，再按真实依赖拆分模块/层次重构批次。所有代码修改只写入 `01ReCode/`。


## 10. 2026-12-25 连续开发进度补充

- WP-01：已有模块注册/上下文/工作区能力；WP-01c 已新增独立开发宿主页与按正式顺序加载的 bootstrap，Planner Core 已迁入 dev。未测试、未接入正式入口。
- WP-02：基础 i18n、logger、runtime logs、health check 已迁入；消费者映射和其余共享能力仍需继续梳理。
- WP-03：9 个模块既有整理成果继续复用；本轮完成 Agent API、Weather/Stock 缓存错误处理、Repository API 响应处理的独立小改进。模块主流程衔接尚未集中核对。
- WP-04：dev/index.html 已保留原宿主页挂载点与内联导航；模块生命周期和主页面协作仍未验证、未全部完成。
- WP-05：受存储/接口/认证保护边界约束；不触碰生产数据、数据库、真实云端或契约。
- WP-06：Planner Domain 已迁入 ES Module，Planner Core 已迁入 dev；存储层、同步、备份、认证和迁移行为尚未重构，B1/B2 门禁保持。
- WP-00：全项目盘点仍需补齐目录级映射；按项目所有者最新要求，不再阻塞可独立开发的任务。
- 开发策略：尽量连续批量交付；不执行测试、构建、发布。代码已写入不等于可运行或验证通过。

- WP-06b：Planner Domain 已按周期/完成、回收站/归档、列表/检索/分页、分类/状态规范化拆分为四个 ES Module；原 PlannerDomain 聚合出口保留。未测试，存储层仍受 B1/B2 门禁约束。


## 11. WP-04a 进度补充（2026-12-25）

- Recode 宿主 bootstrap 已增加逐模块加载状态、时间/耗时、失败消息和顶层状态快照。
- 提供 `window.PlannerRecodeBootstrap.getStatus()` / `getSteps()` 只读诊断接口及 `recode-bootstrap-state` 事件。
- 原有模块导入顺序、Planner Domain 全局桥接、业务初始化参数不变。
- 代码仅写入 `01ReCode/dev/src/platform/app-bootstrap.js`；未测试、未构建、未运行页面。
- 详见 [WP-04a 报告](../reports/WP-04a-recode-bootstrap-observability.md)。


## 12. WP-06c 进度补充（2026-12-25）

- 新增 Planner 纯日期格式化模块 `dev/src/planner/planner-formatters.js`，导出到期时间与完整日期时间格式化函数。
- Planner Core 使用新模块；locale、时间有效性校验和 i18n fallback 仍由 Core 提供，Intl 选项不变。
- 不涉及存储、同步、认证、备份、迁移、API 或数据契约。
- 未测试、未构建、未运行页面。详见 [WP-06c 报告](../reports/WP-06c-planner-formatters.md)。

## 13. WP-03d / WP-06d 进度补充（2026-12-25）

- WP-03d：模块注册表为模块记录注册/启动/失败/最近动作时间、最近生命周期动作及最近错误摘要；`PlannerModules.list()` 保持旧字段并追加诊断字段。
- WP-06d：Planner Core 改为导入共享 `escapeHtml`，删除重复定义；原调用点与转义规则不变。
- 仅修改 `01ReCode/dev/`；未测试、未构建、未运行页面。存储、同步、认证、备份、迁移和 API 契约不在本批范围。
- 详见 [WP-03d / WP-06d 报告](../reports/WP-03d-06d-module-lifecycle-and-html-reuse.md)。


## 14. WP-06e 进度补充（2026-12-25）

- Planner formatter 新增 `formatLocalDate(date = new Date())`，按本地时区输出固定 `YYYY-MM-DD`。
- Planner Core 的 PDF 导出标题改为复用该纯函数，移除本地重复实现。
- 不改变 PDF 标题格式、备份格式、存储、同步、认证、数据字段或 API 契约。
- 未测试、未构建、未运行页面。详见 [WP-06e 报告](../reports/WP-06e-planner-local-date-formatter.md)。


## 15. WP-06f 进度补充（2026-12-25）

- Planner formatter 新增 `formatCalendarDate(value, locale)` 和 `normalizeVersionDisplay(value)`。
- Core 首页日期标题复用日期 formatter；运行版本字符串校验与展示格式改由纯函数处理，DOM 更新和版本网络请求仍由 Core 负责。
- 保留原 Intl 选项、locale 来源、版本校验规则及无效输入时不更新的行为。
- 未测试、未构建、未运行页面。详见 [WP-06f 报告](../reports/WP-06f-planner-display-formatters.md)。


## 16. WP-04b 进度补充（2026-12-25）

- 根据当前 Recode 源码补齐九个业务模块的注册 id、mount selector、workspace、lifecycle hook、ctx 注入与 bootstrap 顺序。
- 记录 Weather IIFE 双启动路径、Company 三部分固定启动顺序、Learning Meetings 对 Planner 的 window 兼容出口。
- 发现部分模块未声明 workspace，但其当前显示由按钮/dialog/内部事件管理；需对照 V2.1 交互语义后再决定是否调整，不将未声明直接视为缺陷。
- 本批只做静态源码映射与文档，不改业务行为；未测试、未构建、未运行页面。详见 [WP-04b 报告](../reports/WP-04b-module-integration-map.md)。


## 17. WP-04c 进度补充（2026-12-25）

- 补充 Planner Core 注册信息：id=planner、mount=#app-shell、startNow=true；Planner 七个数据分区仍属于 Core 内部数据域，不等同七个 registry module。
- 新增跨模块全局 API 映射，记录 Planner Core 对 PlannerDomain、PlannerI18n、PlannerAuth、AppLogger、PlannerLearningMeetings、PlannerCredentialFields、PlannerHealthCheck、PlannerModules 的引用，以及业务模块暴露的兼容对象和 Platform 内部依赖。
- 明确 closeWorkspace 是 Planner 到 Learning Meetings 的直接调用；LanguageWorkspace 与 Company parts 的消费者范围尚待全仓检索。
- 仅静态梳理和文档更新；未改代码/行为，未测试、未构建、未运行页面。详见 [WP-04c 报告](../reports/WP-04c-cross-module-api-map.md)。


## 18. WP-06g 进度补充（2026-12-25）

- Planner formatter 新增 `parseReleaseHistory(markdown)`，将版本履历 Markdown 的标题/列表识别与纯数据结果分离；Core 继续使用 textContent 渲染 DOM。
- 新增 `getPlannerGreeting(module, hour)`，将模块问候语与小时区间选择规则从 Core 抽离。
- 保留既有 Markdown 标题/列表识别规则、标题连接符格式、空状态 i18n 提示、模块优先级和 11:00/18:00 边界。
- 仅修改 `01ReCode/dev/src/planner/` 及文档；未测试、未构建、未运行页面。详见 [WP-06g 报告](../reports/WP-06g-planner-release-and-greeting-formatters.md)。


## 19. WP-06h 进度补充（2026-12-25）

- 新增 `getModuleNoun(module)` 与 `getModuleRecordLabel(module)`，统一七个 Planner 子模块显示名称及记录后缀规则。
- Core 保留原本地函数包装，未改调用点；模块键、存储键、云端分区、数据字段和接口保持不变。
- 仅修改 Recode Planner Core/formatters 与文档；未测试、未构建、未运行页面。详见 [WP-06h 报告](../reports/WP-06h-planner-module-display-labels.md)。


## 20. WP-06i 进度补充（2026-12-25）

- 新增 `formatModuleText(value, module)`，将 Planner 非 plan 模块文案的既有替换规则抽离为纯函数。
- 保留字符串化、plan 原样返回及其他模块两阶段替换顺序；Core 保留本地包装函数，调用点不变。
- 不涉及任何数据/存储/同步/备份/认证/API 契约；未测试、未构建、未运行页面。详见 [WP-06i 报告](../reports/WP-06i-planner-module-copy-formatter.md)。


## 21. WP-06j 进度补充（2026-12-25）

- Planner formatter 新增 `formatSyncTimestamp(value, locale, fallback)`，复用既有完整日期时间格式化规则。
- Core 保留包装函数，仍负责时间戳有效性校验、locale 获取与翻译 fallback；未调整同步元数据、存储、云端字段或 RPC/API。
- 仅修改 `01ReCode/dev/src/planner/` 与配套记录；未测试、未构建、未运行页面。详见 [WP-06j 报告](../reports/WP-06j-planner-sync-timestamp-formatter.md)。


## 22. WP-03f 进度补充（2026-12-25）

- Repository Management 卡片渲染复用 `platform/shared/dom.js` 的 `createElement()`，覆盖卡片、标题、链接、元信息、段落、空状态与操作区。
- 保留原有 textContent 安全文字写入、链接属性、按钮事件、筛选/排序规则、数据与接口契约。
- 仅修改 `01ReCode/dev/src/repository-management/` 与配套记录；未测试、未构建、未运行页面。详见 [WP-03f 报告](../reports/WP-03f-repository-card-dom-reuse.md)。

## 23. 当前开发时间估算更新（2026-12-25）

- 现阶段仍以全项目代码重构为目标，不以 Planner 单模块完成作为整体完工。
- 依据全项目范围（仓库盘点记录为 552 个文件）、剩余模块差距、WP-00 目录核对、WP-03/04 模块整合、WP-06 Planner 非存储层及 WP-07 交接工作，当前暂按 **15～28 个工作日** 估算剩余代码开发；按每周 5 个工作日折算约 **3～6 周日历时间**。
- 这是源码开发估算，不包含集中测试、构建验证、人工验收、正式入口切换、部署或发布；B1/B2 和需要额外授权的存储/认证/数据契约事项仍可能形成独立阻塞。
- 随着 WP-00 目录级清单和各模块差距收敛，再按实际剩余任务缩小区间；不能把未测试代码标记为已验证。


## 24. WP-03g 进度补充（2026-12-25）

- Diary 日期模块新增 `formatDiaryDate(value, language, options)`，集中处理 locale 映射与 Intl 日期显示；Core 保留 `formatDate()` 包装函数。
- 复用现有 `parseDate()`，不调整日期 key、周起始日、日期运算、查询/保存、API 或数据字段。
- 仅修改 `01ReCode/dev/src/diary/` 与配套记录；未测试、未构建、未运行页面。详见 [WP-03g 报告](../reports/WP-03g-diary-date-display-formatter.md)。


## 25. WP-03h 进度补充（2026-12-25）

- Stock View 移除重复本地 DOM helper，复用 `platform/shared/dom.js` 的 `createElement()`。
- 保留原 DOM 标签、class、文本、节点顺序和渲染行为，不改行情数据、缓存、计算或 API。
- 仅修改 `01ReCode/dev/src/stock/` 与配套记录；未测试、未构建、未运行页面。详见 [WP-03h 报告](../reports/WP-03h-stock-view-shared-dom-reuse.md)。


## 26. WP-03i 进度补充（2026-12-25）

- Company 公共 DOM helper 的节点创建委托给 `platform/shared/dom.js` 的 `createElement()`；保留 Company `el()` 原接口及文本赋值行为，现有消费者无需调整。
- Company 专用日期、locale、表单和状态消息 helper 仍由 Company 自己维护，未进行跨域合并。
- 仅修改 `01ReCode/dev/src/company/shared/company-dom.js` 与配套文档；未测试、未构建、未运行页面。详见 [WP-03i 报告](../reports/WP-03i-company-shared-dom-factory-reuse.md)。


## 27. WP-02c 进度补充（2026-12-25）

- Platform 运行日志面板复用 `shared/dom.js` 的 `createElement()`；保留本地 `node()` wrapper 的文本赋值判断和 `textContent` coercion。
- 不改变日志面板 DOM/事件、筛选、详情、导出、日志字段、IndexedDB 或 AppLogger API。
- 仅修改 `01ReCode/dev/src/platform/runtime-logs.js` 与配套文档；未测试、未构建、未运行页面。详见 [WP-02c 报告](../reports/WP-02c-runtime-log-viewer-shared-dom-reuse.md)。


## 28. WP-02d 进度补充（2026-12-25）

- Platform 健康检查结果列表复用 `shared/dom.js` 的 `createElement()`，通过本地 wrapper 保留 class 与文本赋值语义。
- DOM 结构、链接属性、检查顺序、只读检查、Supabase、IndexedDB、Service Worker、GitHub Actions 与日志行为未调整。
- 仅修改 `01ReCode/dev/src/platform/health-check.js` 与配套文档；未测试、未构建、未运行页面。详见 [WP-02d 报告](../reports/WP-02d-health-check-shared-dom-reuse.md)。
