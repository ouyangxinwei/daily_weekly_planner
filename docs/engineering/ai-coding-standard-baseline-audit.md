# AI 编码行为规范基线审查

- 状态：**进行中（第一批源码审查已启动；当前完成一个共享基础设施关联单元）**
- 审查对象：慢慢计划仓库 `main` 分支既有代码
- 代码基准提交：[`0275fb361857c6d67ac0a271e657b7ef3dcfde1a`](https://github.com/ouyangxinwei/daily_weekly_planner/commit/0275fb361857c6d67ac0a271e657b7ef3dcfde1a)
- 基准日期：2026-11-29（UTC+09:00）
- 基准版本文件：根目录 `VERSION` = `10.73.9`
- 规范依据：共同规范库 `main` 的 `docs/0900-AI-AGENT-DEVELOPMENT/0920-AI-CODING-BEHAVIOR-STANDARD.md`（L0 唯一权威正文）
- 审查原则：重视实际影响，保持简单；不抠字眼、不为审查制造工作量。

## 1. 目标与边界

以七项 AI 编码行为规定为指导，对基准提交中已经存在的项目代码做一次适度、务实的自查，识别值得关注的维护性、正确性和风险问题。

本次是质量改进过程，不是追究历史开发过程，也不是要求所有旧代码都必须符合某种形式。已有实现只要能可靠满足目标、没有明显负面影响，就可以保留。

**第一轮只检查、分析和记录，不修改任何业务代码，不进行顺手重构。** 文档只记录审查范围、发现和进度。

## 2. 审查尺度

- 以实际影响为判断依据：优先关注功能正确性、数据完整性、安全边界、维护成本和明显复杂度。
- 允许合理取舍：有明确理由且没有实际问题的实现，不要求为了形式统一而修改。
- 只记录有价值的发现：不罗列琐碎风格差异，不追求发现数量。
- 证据优先：尽量引用具体文件、函数或行为；无法从代码确认的历史过程不作违规结论。
- 审查与修复分开：第一轮形成发现清单；是否修复及修复顺序另行决定。

## 3. 七项规定的审查视角

| 规定 | 本次关注点 |
|---|---|
| 先思考，再编码 | 从现有实现判断目标、约束和边界是否得到合理处理；不推测开发者当时是否思考。 |
| 优先简单方案 | 是否存在明显不必要的复杂度、重复实现或过度抽象。 |
| 控制修改范围 | 模块边界是否清晰，是否存在明显耦合或无关影响。 |
| 以目标判断完成 | 关键功能是否缺少必要行为、失败处理或可判断的完成条件。 |
| 先复现，再修复 | 仅在存在可查证记录时评估；没有历史证据时标记“无法判断”，不据此判定违规。 |
| 重要决策主动沟通 | 检查重要架构、数据、接口和安全决策是否有必要文档；不要求小改动写长篇说明。 |
| 根据风险控制流程 | 重点检查数据、权限、安全、云端接口和不可逆操作的保护是否与风险相称。 |

## 4. 结果分类

- **确认问题**：有直接证据，且对功能、数据、安全或维护有实际负面影响。
- **潜在风险**：存在可信风险，但尚未证实已造成问题。
- **可改进**：有简单且有价值的改进空间，但当前实现不构成明显问题。
- **符合/可保留**：实现合理，无需为规范而改动。
- **无法判断**：现有代码或记录不足以支持结论。

## 5. 审查范围与盘点进度

基准提交仓库树共 268 个条目（包含目录和文件），涵盖主应用、公司业务模块、Supabase Edge Functions 与 migrations、测试画面、自动化测试、脚本、工作流和项目文档。

| 区域 | 盘点范围 | 状态 |
|---|---|---|
| 主应用与共享基础模块 | 页面入口、计划/工作区、存储、日志、国际化、PWA | 第一批已完成（静态检查；未做运行测试） |
| 公司业务模块 | 前端模块、数据加载、业务规则、分析工作区 | 待审查 |
| 后端与数据 | Supabase Edge Functions、SQL migrations、数据边界和权限 | 待审查 |
| 其他工作区 | 外语、学习会议、开发日记、AI 工作管理、仓库管理 | 待审查 |
| 测试与自动化 | E2E、验证脚本、Agent 工作流、GitHub Actions | 待审查 |
| 文档与项目治理 | 架构说明、协作规则、需求与交付记录 | 待审查 |

### 初步盘点记录（不是完整代码审查结论）

- 仓库按功能划分了多个工作区，并包含共享入口/基础设施、Supabase 后端、迁移脚本和测试目录；后续按真实数据流和职责边界检查，不预设需要拆分。
- 文件体量较大的位置包括 `index.html`、`i18n.js`、`company-business.js`、`company-records-workspace.js` 和 `docs/development-history.md`。体量本身不等于问题，仅作为理解复杂逻辑时优先查看的入口。
- **文档版本信息存在不一致：** 根目录 `VERSION` 在基准提交中为 `10.73.9`，但 `README.md` 顶部写的是 `10.73.0`。这是已确认的文档一致性问题，暂不修改；后续核对版本管理约定后再决定如何处理。

## 6. 当前阶段结论与未完成事项

此前审查曾暂停于结构盘点；用户于 2026-11-29 明确要求继续，现已恢复第一批源码级审查。本事项仍为**未完成**，不是审查通过，也不是全项目代码审查完成。

第一批主应用与共享基础模块的两个关联单元已完成静态源码审查；其他业务模块及仓库区域尚未审查。后续发现按“影响优先”记录，每项尽量只包含：
- 发现及分类；
- 相关文件/位置；
- 简要证据和实际影响；
- 是否建议处理。

不罗列琐碎风格差异，也不把过程证据缺失推断成违规。

## 7. 分批执行与进度恢复

本次审查采用共同规范库的[既有代码 AI 基线审查与分批执行规范](https://github.com/ouyangxinwei/oooo_Dev_Standard/blob/main/docs/0900-AI-AGENT-DEVELOPMENT/0930-LEGACY-CODE-BASELINE-AUDIT.md)。

项目侧进度台账：[ai-coding-standard-audit-progress.md](ai-coding-standard-audit-progress.md)。每次继续审查前先读取进度台账；每批结束更新已检查范围、发现、未检查范围和下一步建议。所有批次继续使用本报告顶部记录的固定 SHA，不跟随 main 最新提交漂移。第一轮仍只检查和记录，不修改业务代码。

## 8. 后续处理（暂缓）

本事项仍未完成全项目审查。第一批主应用与共享基础模块已完成静态源码审查；后续继续按台账进入公司业务模块等范围。审查发现的修复仍须另行决定和授权。当前不修改业务代码，也不安排自动执行。

本报告只针对上述固定基准提交。后续 `main` 的新提交不自动改变本次审查基线。


## 9. 第一批源码审查记录（2026-11-29）

### 9.1 本次已检查的关联单元

本次继续使用固定基准 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a`，检查了以下文件及相互关系：

- `index.html`：页面脚本加载顺序、启动初始化、模块状态读取/保存、健康检查接线及 Service Worker 注册相关代码；本次只检查与本关联单元有关的代码段，不代表整个大型文件已完成逐行审查。
- `entry-flow.js`、`role-control.js`：入口选择、登录后进入工作区、角色显示状态。
- `i18n.js`：语言设置持久化、动态节点翻译和语言切换事件。
- `logger.js`、`runtime-logs.js`：日志初始化、IndexedDB 写入/读取、降级存储、筛选与导出。
- `health-check.js`：本地数据、日志、PWA、云端只读检查和部署状态检查。
- `sw.js`、`manifest.webmanifest`：PWA 配置、静态资源预缓存、网络优先与离线回退。

### 9.2 审查结果

**潜在风险 A-001：运行日志的内存降级记录可能无法被读取和导出**

- 分类：潜在风险；优先级：低。
- 位置：`logger.js` 的 `queueWrite()` 与 `getAll()`。
- 证据：写入事务失败时，`queueWrite()` 会把记录放入内存数组 `fallback`；但只要 `db` 变量仍非空，`getAll()` 就只读取 IndexedDB，不会合并 `fallback`。因此在数据库连接对象仍存在、但后续事务持续失败的降级场景中，这些内存日志可能不会出现在日志列表或导出结果中。
- 实际影响：故障期间的诊断日志可能缺失；不影响计划业务数据的保存。
- 建议：暂不修改。若后续处理，采用最小修复：读取 IndexedDB 后合并内存降级记录，并按日志 ID 去重；同时补充对应验证。

**符合/可保留的设计 A-002：角色选择仅控制界面显示，不承担授权**

- 位置：`role-control.js`、`entry-flow.js` 及相关界面说明。
- 证据：代码注释明确指出角色只控制界面显示，不是授权；界面文案也说明数据访问仍由登录、API 和数据库规则控制。
- 结论：当前实现与其声明的职责一致，不作为缺陷。后续涉及安全判断时仍必须以服务端/API/数据库权限为准，不能把前端角色当作安全边界。

**符合/可保留的设计 A-003：Service Worker 预缓存资源路径完整**

- 位置：`sw.js` 的 `APP_FILES`。
- 证据：将预缓存清单中的 47 个资源路径与固定基准提交的仓库树逐项比对，未发现缺失路径。
- 结论：静态清单检查未发现路径遗漏；这不等同于浏览器安装、更新和离线行为测试通过。

**本次未确认其他需要登记的问题。** 这只是本关联单元的静态源码检查结果，不代表已运行浏览器测试，也不代表整个主应用与共享基础模块审查完成。

### 9.3 下一步

继续审查主应用核心状态与数据持久化关联单元：模块切换、状态缓存、数据校验/恢复、删除/归档/回收站、备份导入导出，以及整体/单模块云端同步之间的数据边界。仍只检查和记录，不修改业务代码。


## 10. 第一批第二个关联单元：核心状态与数据持久化（2026-11-29）

### 10.1 检查范围

固定基准仍为 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a`。本次针对 `index.html` 中以下关联函数进行静态检查，并交叉检查 `docs/supabase-setup.sql` 与 `docs/migration_V10.25_sync_overwrite_protection.sql`：

- 模块状态：`safeState()`、`load()`、`loadModuleState()`、`switchModule()`、`moduleCache`、`save()`、`commitState()`。
- 数据迁移：计划分类迁移、随机计划过期处理及启动时状态恢复。
- 删除与归档：`trashPlans()`、`restoreTrashItem()`、`cleanExpiredTrash()`、归档与取消归档。
- JSON 备份：单模块导出/导入、整体七模块导出。
- 云端同步：单模块上传/下载、整体上传/下载、云端快照校验、整体本地写入及回滚。
- 后端契约：`planner_put_data` 对 `p_data` 执行整份 JSON 替换；V10.25 的 `planner_get_data` 返回服务端快照时间和模块时间。

### 10.2 审查结果

**潜在风险 A-004：整体云端下载会将缺失的可选分区按空数据处理**

- 分类：潜在风险；优先级：中。
- 位置：`index.html` 的 `validateWholeCloudSnapshotCore()`、`downloadAllCloudState()`。
- 证据：云端缺少 `results`、`future` 或 `memo` 分区时，校验函数不会拒绝快照，而是用 `emptyModuleState()` 补齐；随后整体下载会把七个模块全部写入本地。结合 `planner_put_data` 整份 JSON 替换的契约，这种兼容旧云端快照的处理可能把本机这几个分区已有的数据覆盖为空。
- 实际影响：当旧云端快照缺少新模块分区、而本机这些模块已经有数据时，用户确认整体下载后可能丢失本机对应模块数据。
- 现有保护：整体下载有明确确认提示，且本地写入失败时会尝试回滚；但确认文案没有指出“缺失分区将作为空数据覆盖”。
- 建议：暂不修改。后续可选择对缺失分区采取拒绝整体下载，或在确认界面明确列出将被空数据覆盖的模块，并要求额外确认。由用户决定取舍。

**潜在风险 A-005：单模块上传在云端计划分区无效且本机计划数据损坏时，可能把空计划状态一并写回云端**

- 分类：潜在风险；优先级：中。
- 位置：`index.html` 的 `uploadCloudState()`。
- 证据：上传非计划模块时，如果远端快照不能通过 `safePlannerCloudState(remote)`，代码回退到 `loadModuleState('plan')`；该读取在本机计划数据无效时会返回空状态并将计划模块标记为写入锁定，但当前非计划模块上传流程只检查当前模块是否被锁定。随后整个 payload 会提交给 `planner_put_data`，而该 RPC 将整份 JSON 替换为新数据。
- 实际影响：在“远端计划分区无效 + 本机计划数据也无法读取 + 用户上传其他模块”的组合场景下，原云端计划数据可能被空计划状态替换。
- 建议：暂不修改。后续应在回退读取计划模块后检查 `storageBlockedModules.has('plan')`，若计划分区无法可靠保留，则中止其他模块上传，避免整份快照写入不完整数据。

**符合/可保留的设计 A-006：本地异常数据采用 fail-closed 保护**

- 证据：`load()` / `loadModuleState()` 对 JSON 读取或结构校验失败时保留原始 LocalStorage 内容并锁定写入；`save()` 默认拒绝写入，只有显式恢复路径允许写入。单模块导入先验证数据，整体导出遇到任一模块无效时取消生成。
- 结论：保护方向合理，建议保留。

**符合/可保留的设计 A-007：删除与恢复保留完成记录**

- 证据：移入回收站时将对应完成记录随项目保存；恢复时恢复完成记录并检查 ID 冲突；永久删除与 30 天自动清理仅移除回收站项目。
- 结论：数据生命周期设计整体合理。过期清理和实际浏览器行为本次未运行验证。

**符合/可保留的设计 A-008：整体下载有本地写入前快照和回滚尝试**

- 证据：`persistWholeLocalSnapshotCore()` 在写入前保存七个模块、同步元数据和迁移标记；发生写入异常时尝试恢复原值。
- 结论：有必要的失败保护；回滚本身仍受浏览器存储故障影响，不能视为绝对事务保证。

### 10.3 本批边界与结论

- 本次为固定 SHA 上的静态源码与 SQL 契约检查，没有连接用户 Supabase、没有执行真实上传/下载、没有模拟 LocalStorage 故障，也没有运行浏览器测试。
- 发现 A-004、A-005 均为条件性数据完整性风险，尚未证明在用户当前数据中已经发生。
- 第一批两个关联单元的计划检查范围已完成；主应用与共享基础模块的本次约定范围可以标记完成。公司业务模块及其他区域仍待后续审查。


## 11. 第二批：公司业务模块关联文件盘点（2026-11-29）

### 11.1 文件与数据流关系

本次仍固定使用 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a`，先依据基准提交的仓库树和源码导入关系建立审查分组：

| 业务边界 | 前端与共享模块 | 服务端/数据契约 |
|---|---|---|
| 客户管理 | `company-website.js` | `company-api` 的 `/customers`；`company_records` 中 `customer` 类型 |
| 项目、任务、跟进 | `company-business.js`、`company-record-loader.js`、`company-task-date-filter.js` | `/records`、`/projects/:id/tasks`；`company_records` 的 parent/related 关系 |
| 关系预览与跨模块导航 | `company-website.js`、`company-business.js` | 通过客户、项目、任务、跟进记录 ID 关联 |
| 业务分析 | `company-overview-metrics.js`、`company-todo-center.js`、`company-project-customer-overview.js`、`company-business-trends.js`、`company-decision-center.js`、`company-contribution-analysis.js`、`company-customer-health.js`、`company-project-delivery-analysis.js` | 由 company-api 读取的完整业务记录集 |
| 交易、文档、附件 | `company-records-workspace.js`、`company-records-rules.js` | company-api records/files 路由、`company_records`、私有 `company-documents` Storage bucket |
| API 与数据底座 | — | `supabase/functions/company-api/{index.ts,list-all.ts,validation.ts}`；company records、限流、Storage、状态历史及活动历史 migrations |

### 11.2 建议审查顺序

1. **核心记录与关系链**：客户/项目/任务/跟进 CRUD、父子与 related 关系、客户和项目关系预览、快捷导航、完整分页及缓存。跨前端、Edge API 和 SQL 一起审查。
2. **任务与项目状态**：截止日期筛选、自动项目进度、状态历史和活动历史。
3. **分析计算**：总览、待办、趋势、经营决策、客户关系健康、项目交付和收支贡献，检查输入完整性、边界日期和统计口径。
4. **交易、文档与附件**：金额/币种、业务关系、文件类型/大小/签名、上传失败清理、下载授权和删除生命周期。
5. **API 与数据库安全交叉复核**：认证、限流、字段校验、owner 隔离、关系约束、RLS/RPC 权限和 Storage 私有边界。

### 11.3 本次盘点阶段结论

- 已识别公司业务模块主要前端入口、共享纯逻辑模块、Edge API、SQL migrations 和 E2E 测试范围。
- 初步代码定位显示客户管理与项目/任务/跟进分属两个前端入口，但通过 `CompanyBusiness.loadCustomerRelations()` 和统一 company-api/records 数据模型连接；因此审查应以关系链为单位，不能只按文件逐个下结论。
- 本次仅完成文件关系盘点及部分入口代码定位，**不代表上述任何关联单元已经审查完成**。目前没有登记新的确认问题或潜在风险；也不据此判定无问题。
- 未修改业务代码、未运行 E2E、未连接真实 Supabase。下一步从“核心记录与关系链”单元开始，核对前端载荷、API 校验、SQL 关系约束及删除保护的一致性。


## 12. 公司业务模块第一个关联单元：核心记录与关系链（2026-11-29）

### 12.1 检查范围

固定基准仍为 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a`。本次围绕客户、项目、任务、跟进记录的 CRUD 和关系导航交叉检查：

- 客户界面：`company-website.js` 的 API 请求、分页、客户创建/编辑/删除和关系摘要调用。
- 项目/任务/跟进：`company-business.js` 的完整列表读取、关系汇总、项目详情、关联记录跳转、编辑载荷、删除与缓存失效。
- 完整读取：`company-record-loader.js` 的分页完整性校验、在途请求共享、短期缓存和失效机制。
- 服务端：`company-api/index.ts` 的通用字段校验、客户路由、records 路由、task-project 检查、列表分页；`list-all.ts` 的服务端分页扫描；`validation.ts`。
- 数据库：`20261120032536_company_records_stage_1b.sql` 的表结构、owner 访问检查、关联记录检查、创建/更新/删除 RPC；`20261120065100_company_project_progress_linkage_stage_1h.sql` 的项目/任务进度触发器。
- 参考 E2E：`company-website.spec.js`、`company-business.spec.js`、`company-navigation.spec.js`。这些测试通过 mock API 验证前端流程，不是实际 Supabase 集成测试。

### 12.2 潜在风险 A-009：项目与跟进记录的关系类型/一致性没有完整由服务端强制

- 分类：潜在风险；优先级：低/中。
- 证据：
  - 前端表单正常情况下会为项目选择客户；任务选择项目；跟进选择客户并可选其项目，并生成对应的 `parent_record_id`、`related_record_ids` 和 `data.customer_id/project_id`。
  - Edge API 的 `validateRecordCreate()` 对 task 有额外 `assertTaskProject()`，创建/修改 task 时会读取父记录并确认其 `record_type === 'project'`。
  - 但 project 和 follow_up 没有同等的类型/关系一致性校验。SQL 的 `company_assert_relations()` 主要检查父记录/related IDs 是否存在且属于同一 owner，没有检查父记录类型，也没有验证跟进记录中的 customer 与 project 是否对应。
  - customer PATCH 的允许字段也包括通用 parent/related 字段；数据库通用 RPC 接受这些字段。
- 实际影响：正常 UI 路径不容易触发；但若直接调用 API、未来新增客户端或出现前端缺陷，可能写入“项目挂在非客户记录下”或“跟进记录中的 customer/project 不匹配”等数据，导致客户关系摘要、筛选、导航和分析结果不一致。
- 建议：暂不修改。后续若决定处理，优先在 Edge API 增加按 record_type 的关系类型/一致性校验；必要时再补数据库约束，避免只依赖前端表单。
- 边界：本次是代码契约检查，未向真实 API 发送畸形请求，也未在真实数据库验证。

### 12.3 潜在风险 A-010：完整分页读取没有确定性的唯一排序键

- 分类：潜在风险；优先级：低/中。
- 证据：
  - SQL `company_list_records` 分页查询按 `updated_at DESC` 排序，没有追加唯一字段（例如 `id`）作为次级排序。
  - 前端 `fetchCompleteList()` 和 Edge API `collectAllPages()` 会检查每页 total 是否一致、页长度是否合理以及最终条数是否等于 total；但不会检查跨页重复 ID，也无法识别被跳过的 ID。
- 实际影响：当多条记录的 `updated_at` 相同时，数据库不保证这些记录跨请求的相对顺序稳定；若排序边界发生变化，分页可能出现重复或遗漏，而当前 total/条数检查未必能发现。分页期间有记录更新时，offset 分页也可能受到排序位置变化影响。
- 建议：暂不修改。后续可先增加确定性的次级排序（如 `updated_at DESC, id ASC`）；如果需要强保证并发写入期间的快照完整性，再评估游标分页或一致性快照，不为低频个人业务过度设计。
- 边界：这是根据 SQL 排序与分页算法识别的潜在风险，未通过并发压力测试复现。

### 12.4 符合/可保留的设计

- task 创建/修改时 Edge API 会确认父记录是当前用户可访问的 project；项目 ID 不是有效 project 时拒绝请求。
- 数据库读取、更新和删除均按 `owner_username` 限定；关联检查拒绝引用其他 owner 的记录。
- 删除 RPC 会阻止删除仍被其他记录通过 `parent_record_id` 或 `related_record_ids` 引用的记录。
- 前端保存/删除后会失效关系缓存并刷新当前视图，避免正常操作继续使用旧缓存。
- 客户关系加载失败时会显示不可用状态，而不是把失败误报为 0 条关联记录。

### 12.5 结论与下一步

本关联单元静态源码审查完成，新增 A-009、A-010 两项潜在风险；未确认已发生的数据错误。没有修改业务代码。E2E 文件采用 mock API，不能据此声称 Edge Function/SQL 集成通过；本次也没有运行 E2E 或连接真实 Supabase。

下一步进入第二个关联单元：任务截止日期筛选、自动项目进度，以及状态/活动历史之间的关系。


## 13. 公司业务模块第二个关联单元：截止日期、自动进度与历史（2026-11-29）

### 13.1 检查范围

固定代码基准仍为 `0275fb361857c6d67ac0a271e657b7ef3dcfde1a`。本次沿着任务日期、任务状态、项目进度和历史事件的联动检查：

- 日期筛选：`company-task-date-filter.js`、`company-business.js` 的任务完整集筛选/分页、`tests/e2e/company-task-due-date.spec.js`；对照 `docs/company-website/phase-1i-e-task-due-date-filters.md`。
- 自动项目进度：`company-business.js` 的项目/任务编辑载荷和显示；`20261120065100_company_project_progress_linkage_stage_1h.sql` 的任务与项目触发器；参考 `tests/e2e/company-business.spec.js`；对照 `docs/company-website/phase-1h-project-task-progress.md`。
- 状态历史：`20261124120058_company_record_status_history_phase_3b_c.sql`、`company-api/index.ts` 的 `/status-history`、`company-business.js` 的 `loadAllStatusHistory()`、`company-business-trends.js` 的完成趋势统计。
- 活动历史：`20261124223326_company_record_activity_phase_3b_d.sql`、`20261124223414_company_business_activity_history_phase_3b_d.sql`、`20261124223517_company_activity_history_deduplicate_phase_3b_d.sql`、`20261124223644_company_activity_history_empty_records_phase_3b_d.sql`、`20261124224743_company_customer_status_activity_phase_3b_d.sql`，以及前端 `loadAllActivityHistory()`、`openStatusHistory()` 和 API `/activity-history`。
- 参考设计记录：`docs/company-website/phase-3b-c-status-history.md`、`docs/company-website/phase-3b-d-business-activity.md`。

### 13.2 潜在风险 A-011：自动进度统计字段可能产生非业务活动历史噪声

- 分类：潜在风险；优先级：低。
- 证据：
  - 自动项目进度触发器在任务增删、状态变化或改派项目后，更新项目 `data.progress_percent`、`data.progress_task_total`、`data.progress_task_completed`。
  - 最终活动历史触发器 `company_log_record_activity()` 在比较 JSONB data 键时只排除 `progress_percent`（`k <> 'progress_percent'`），没有排除 `progress_task_total` 和 `progress_task_completed`。
  - 因此任务变化触发项目重算时，项目记录本身会产生一次 UPDATE；活动历史触发器可能把这两个派生统计字段记录为普通项目修改。
  - Phase 3-B-D 设计文档明确要求自动项目进度计算产生的进度更新不生成噪声活动；当前实现只过滤了百分比字段，没有过滤同属自动计算结果的任务总数/完成数。
- 实际影响：每次任务新增、删除或状态变化，都可能在项目活动时间线上额外显示一次“修改”事件，字段名为 `progress_task_total` / `progress_task_completed`。这会使用户误以为项目业务资料被手动修改，并增加活动历史噪声；不影响任务数据或进度计算结果。
- 建议：暂不修改。若后续决定修复，采用最小范围：活动字段差异计算时同时排除 `progress_task_total`、`progress_task_completed`，并在专项验证中确认项目真实字段修改仍会记录、自动重算不再产生额外活动。
- 边界：这是由触发器调用链和最终活动记录函数静态推导的结果；本次没有在真实数据库执行任务变更并读取历史以实测复现。

### 13.3 符合/可保留的设计

**任务截止日期筛选**
- `getLocalDateKey()` 使用浏览器本地年月日，日期比较按 YYYY-MM-DD 日期键进行，避免把截止日期当作 UTC 时间戳进行比较。
- `overdue` 定义为截止日期早于本地今天且状态不是 `completed`；`today` 为本地今天；`next7` 为今天至第 6 天（共 7 个日历日）；`none` 匹配空或无效日期键。
- 任务列表先读取完整任务集，再组合名称、状态、项目和截止日期筛选，最后计算总数并分页；与阶段 1-I-E 文档定义一致。
- 基准中存在对应 Playwright mock API 用例，覆盖逾期、今日、7 日边界、无日期、组合筛选和分页。本次未运行该测试。

**自动项目进度**
- 数据库触发器覆盖 task INSERT、UPDATE（类型/父项目/状态）、DELETE；改派时同时重算旧项目和新项目。
- 项目进入 auto 模式或新建为 auto 时立即重算；auto 模式下 API 阻止客户端直接修改自动进度字段；手动模式不被任务状态变化覆盖。
- 进度公式为已完成任务数 / 全部任务数 × 100%，四舍五入；没有任务时为 0%；统计数字同步保存。
- 受影响项目按 ID 顺序锁定，并在数据库事务中更新；手动进度单独保存在 `manual_progress_percent`，切回 manual 时恢复。
- 基准中存在 Playwright mock API 测试覆盖手动/自动切换、0/50/100%、任务新增/删除/状态变化。本次未运行测试；mock 测试不能代替数据库并发和触发器集成验证。

**状态与活动历史**
- 状态历史对 project/task/follow_up 记录初始状态和真实状态变化；使用数据库 `clock_timestamp()`，不接受客户端时间；重复写入相同状态不会生成状态变化事件。
- customer 状态不进入状态历史表，而由活动历史记录 status 字段变化，符合阶段 3-B-C / 3-B-D 的范围定义。
- 普通活动历史仅记录变更字段名，不记录字段值；项目/任务/跟进状态事件由 status history 单独记录，统一查询时合并，避免重复记录状态事件。
- 历史上线前不回填，避免用当前状态或 updated_at 伪造历史。状态历史随业务记录删除级联清理；活动历史不设业务记录外键，以保留删除事件，符合阶段设计文档。
- 历史表启用 RLS、撤销客户端直接访问；由 SECURITY DEFINER RPC 在账号认证和 owner 范围内读取，再经 company-api 暴露。
- 基准中存在 V10.61/V10.62 验证脚本，但本次没有执行；没有真实 Supabase 数据库集成测试结论。

### 13.4 本批结论与下一步

本关联单元静态源码审查完成，新增 A-011 一项低优先级潜在风险。日期筛选、自动进度和历史记录主流程与其阶段设计基本一致；没有确认任务数据或项目进度计算错误。

未修改业务代码，未运行测试，未连接真实 Supabase。下一步进入第三个关联单元：业务总览、待办、趋势、经营决策、客户关系健康、项目交付和收支贡献等分析纯计算模块及其输入数据完整性。
