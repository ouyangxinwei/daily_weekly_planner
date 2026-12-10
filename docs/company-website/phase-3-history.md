# Phase 3：交易、附件、经营分析与项目交付历史

> 本文收敛原 Phase 3-A 至 Phase 3-D-A 共 10 份文档。保留数据库迁移、Storage 安全、API 路由、金额与统计口径、审计边界、算法、部署证据和未完成事项。原始阶段文档归档于 `docs/archive/company-website/`。

## 1. 阶段概览与当前状态

Phase 3 在 Phase 1/2 业务工作区上增加交易、文档、私有附件、财务视图、审计历史、经营分析和项目交付分析。

| 子阶段 | 版本/PR | 代码/后端/验证事实 | Pages / 用户验收 |
|---|---|---|---|
| 3-A 交易、文档、私有附件 | V10.56.0 | Migration 已应用；company-api v6 ACTIVE；用户确认真实验收 | 2026-11-21 用户验收 OK；前端记录中也出现 V10.57.0 页面基线，功能版本仍为 V10.56.0 |
| 3-B-A 实体附件入口 | V10.59.0 / PR #72 | 合并提交 `08ceb873b1749a2318fab38c986ef7b590520411`；验证 Run #423 success；复用 v6 和 Bucket | 对应 Pages build/deploy 证据未确认；用户验收暂缓 |
| 3-B-B 月度收支趋势 | V10.60.0 / PR #74 | 合并提交 `6b29839b0dbf7975597ac44ede571d068e89a941`；Run #427 success | Pages 部署未确认；用户验收暂缓 |
| 3-B-C 状态变更历史 | V10.61.0 / PR #76 | 合并提交 `c14c1cbadd93bf8cb62ce092732f60e69116730d`；Migration 已应用；company-api v8 ACTIVE | Pages 部署和真实浏览器验收未确认/暂缓 |
| 3-B-D 活动时间线 | V10.62.0 / PR #78 | 合并提交 `5441c765f02c1547a2bb247506b67690955c265e`；五个 Migration 已应用；company-api v9 ACTIVE；PR 验证 Run #460 success | Pages 部署未确认；用户验收暂缓 |
| 3-C-A 经营决策台 | V10.63.0 / PR #81 | 合并提交 `a147f23cb8c339cd8783f626e5964698d4bdcebf`；Run #467 success；无 DB/API 变更 | Pages 部署和真实浏览器验收未确认 |
| 3-C-B 客户/项目收支贡献 | V10.64.0 / PR #83 | 合并提交 `6e6326ca40960b3ec9c99155373535c67752851c`；Run #474 success；无 DB/API 变更 | Pages 部署和真实浏览器验收未确认 |
| 3-C-C 客户关系健康 | V10.65.0 / PR #85 | 合并提交 `8e3bc14957fae6a83f6ea9f2ffbd15180d1b8363`；Run #478 success；无 DB/API 变更 | Pages 部署和真实浏览器验收未确认 |
| 3-D-A 项目交付分析 | V10.66.0 / PR #92 | 合并提交 `ddf732117dbf358cab0115a8109db6c09e55094a`；PR Run #505 success | Pages Run #362（45710549224）build/deploy success；用户真实浏览器验收待确认 |

**状态解释：** PR 合并、专项验证、数据库/API 部署、Pages 部署和用户真实浏览器验收是不同维度。上表未明确成功的项目不应因为代码已合并而写成“已部署”或“已验收”。Nightly Playwright 未运行或未取得通过结果的，不记录为通过。

当前生产 API 版本以最新技术基线和实际 Supabase 状态为准；历史文档中的 v6/v8/v9 是阶段部署记录，不代表当前版本。路线文档截至 2026-12-02 记载 company-api v10 ACTIVE。

## 2. 3-A：交易收支、业务文档与私有附件（V10.56.0）

### 2.1 功能范围

- 交易：收入/支出、金额、币种 JPY/CNY/USD、状态 planned/completed/cancelled、交易日期、类别、备注；可选关联客户/项目。
- 文档：报价、合同、发票、订单、收据、其他；编号、状态 draft/issued/completed/void、日期、有效期/到期日、备注；可选关联客户/项目。
- 附件：交易和文档可上传、列出、下载、删除私有附件。
- 交易列表按当前筛选后的完整记录、按币种独立汇总已完成收入/支出/净额及预计收支；取消交易不计入。
- 不做汇率换算、统一财务报表、PDF 自动生成、电子签章、OCR 或附件版本管理。

### 2.2 数据模型和关联

继续复用 `public.company_records`，不增加业务表结构：

| record_type | 主要字段 |
|---|---|
| transaction | title、status、amount（NUMERIC 原值）、currency、record_date、data.direction、data.category、data.notes |
| document | title、status、record_date、due_date、data.document_type、data.document_number、data.notes |
| file | title=原文件名、status=stored、parent_record_id、data.file={bucket,path,fileName,mimeType,fileSize,uploadedAt} |

关联规则：
- parent_record_id 优先指向项目，否则客户，否则为空。
- 同时关联项目和客户时 related_record_ids 保存 customer_id。
- data.customer_id、data.project_id、data.project_title 为筛选/显示冗余字段，须与主关系保持一致。
- 客户/项目仍被交易或文档引用时不可删除；有附件的交易/文档不能删除，需先删除附件。
- 金额以字符串传输并按 BigInt 微单位计算，避免浮点精度问题。

### 2.3 私有 Storage

Migration 源文件：`supabase/migrations/20261121090000_company_documents_storage_stage_3a.sql`。

- Bucket：`company-documents`，`public=false`。
- 单文件上限 10 MiB；允许 PDF、PNG、JPEG、WebP、TXT、CSV、Word、Excel、PowerPoint 等 12 种 MIME 类型。
- 不创建 `storage.objects` 客户端策略；anon/authenticated 不能直接访问对象。
- 对象路径由服务端生成：`<所属记录 id>/<随机 UUID>`；原始文件名只保存为元数据。
- 上传/下载通过短时签名 URL；下载 URL 有效期 300 秒。
- 签名 URL 不写日志、LocalStorage 或业务记录；前端只接受本项目 Storage URL。
- 删除时先删对象，成功后再删元数据；Storage 删除失败保留元数据，允许重试。

### 2.4 company-api v6 文件接口

| 方法/路径 | 作用 |
|---|---|
| POST `/files/upload-url` | 验证账号、文件名、MIME、大小和所属记录，生成短时上传 URL |
| POST `/files` | 上传后确认对象存在、大小/类型一致并创建 file 元数据 |
| POST `/files/abort` | V10.58 增加；确认失败时清理无元数据引用的孤儿对象 |
| GET `/files?parent_record_id=` | 列出业务记录附件 |
| GET `/files/:id/download-url` | 创建 300 秒下载 URL |
| DELETE `/files/:id` | 删除 Storage 对象后删除元数据 |

`POST/PATCH/DELETE /records` 不允许直接创建/修改/删除 file 记录，附件必须走专用端点。

交易校验：status 只能 planned/completed/cancelled；amount > 0、最多 6 位小数、整数最多 14 位；direction 只能 income/expense。V10.58 起服务端拒绝非法精度/普通十进制格式错误，避免数据库静默四舍五入。

文档状态必须为 draft/issued/completed/void，document_type 使用允许列表。

V10.58 起上传确认会读取对象开头 64 字节校验内容与声明 MIME 是否匹配；不匹配返回 `FILE_CONTENT_MISMATCH` 并删除对象。若上传成功但登记失败，`/files/abort` 只清理没有附件元数据引用的对象，避免响应丢失时误删已登记文件。

### 2.5 前端和验证

- `company-records-rules.js`：文件类型/大小、精确金额解析/汇总、筛选/排序和关联字段。
- `company-records-workspace.js`：交易、文档面板、编辑窗口和附件窗口；中英日三语。
- `company-business.js` 只增加标签切换事件和扩展标签保护。
- 上传流程：前端校验 → upload-url → 浏览器 PUT 签名 URL（仅公开 apikey，不带 Basic Authorization）→ POST /files 确认。
- V10.56 验证脚本及既有 20 个验证脚本通过；新增 E2E 使用模拟 API/Storage，在本地系统 Chrome 通过。三个既有 E2E 在未修改的 V10.54.0 上也同样失败，不认定为本次回归。
- 生产 Migration 已应用；实际 Migration history 版本为 `20261121020047`（与仓库文件名时间戳不同，SQL 可重复执行）；Bucket 已核验私有、10 MiB、12 种 MIME；Storage policies 查询为空；company-api v6 ACTIVE。
- 用户 2026-11-21 明确确认生产浏览器验收 OK，Phase 3-A 正式完成。
- 版本说明：交易/附件功能代码版本为 V10.56.0；前端部署记录提到 V10.57.0 页面基线，V10.57.0 是之后独立的开发日记模块，不能混淆两者。

## 3. 3-B-A：客户、项目、任务、跟进附件入口（V10.59.0）

- 客户卡片、项目列表、任务列表、跟进列表新增统一附件入口；交易和业务文档沿用 3-A。
- 复用 `window.CompanyRecords.openAttachments(record)`，不重写附件 UI/API。
- 复用 v6：upload-url、签名 URL PUT、files 确认、list、download-url、delete、abort。
- Bucket 仍为 private、10 MiB；不新增表/字段、不改 RLS/Storage policy/认证/API 版本。
- 附件元数据仍为 file 记录，parent_record_id 指向 customer/project/task/follow_up；有附件的业务记录不能直接删除。
- PR #72 合并，Run #423 success；无后端迁移。
- 对应 Pages build/deploy 成功证据未取得；真实浏览器验收暂缓。不能据代码合并或 Actions 验证推定已部署。

## 4. 3-B-B：按币种月度收支趋势（V10.60.0）

- 最近 12 个自然月（含当前月），默认 JPY，可切换 JPY/CNY/USD。
- 每月显示 completed 收入、completed 支出和交易笔数；顶部显示 12 个月已完成收入/支出/净额及 planned 收入/支出。
- planned 独立展示，不混入实际净额；cancelled 排除。
- 月份按交易 record_date 的 YYYY-MM 归属，不用 created_at/updated_at 替代。
- 只统计所选币种；不换汇、不跨币种合计；金额使用 BigInt 微单位。
- 只读取完整 transaction 记录；不重复读取客户、项目、文档、附件；切币种只重算已加载数据，刷新才重新请求。
- 新增 `getMonthlyCashflow` 和 `scripts/validate-v10.60.mjs`，覆盖 12 月边界、币种隔离、状态、精度和无效数据。
- PR #74、Run #427 success；不改 DB/API/Storage。
- Pages build/deploy 未确认；用户暂缓真实浏览器验收。

## 5. 3-B-C：业务状态变更历史（V10.61.0）

### 5.1 记录规则

只覆盖 project、task、follow_up：
- 创建时写初始状态事件（old_status=null）。
- 只有 status 实际变化才写事件；标题、说明、日期、关联或项目进度变化不生成状态事件。
- 时间由 PostgreSQL `clock_timestamp()` 生成，客户端不能伪造。
- 重复写相同状态不生成事件；重新打开后再次完成会产生新的完成事件。
- 初始状态即 completed 的新记录也记为该日完成事件。
- 完成趋势按 new_status=completed 且 old_status 不为 completed 的事件时间统计。
- V10.61 上线前历史不可可靠还原，不回填、不伪造。

### 5.2 数据库和 API

- Migration：`20261124120058_company_record_status_history_phase_3b_c.sql`。
- 表：`public.company_record_status_history`，外键关联 company_records；删除业务记录时级联清理对应状态历史。
- RLS 开启，撤销 public/anon/authenticated/service_role 直接表权限。
- 触发器 SECURITY DEFINER、空 search_path，普通角色无 EXECUTE。
- RPC `company_list_status_history`：内部调用 `company_assert_access(username,password)`，限定 owner、record_type 和 record_id，只授权 service_role。
- Edge Function GET `/status-history?record_id=...` 或按 record_type 分页；复用 Basic 认证、CORS、限流、no-store。
- company-api v8 ACTIVE；Migration 已应用，历史表 0 行（未插入测试业务记录）。
- PR #76 已合并；未取得可核验的验证 workflow 成功记录；Pages 与真实浏览器验收未确认/暂缓。

## 6. 3-B-D：业务活动时间线（V10.62.0）

### 6.1 事件规则

覆盖 customer、project、task、follow_up：
- 创建和删除由数据库触发器记录。
- 普通更新只记录实际变化的字段名称，不保存旧值、新值或整份 JSONB 快照。
- project/task/follow_up 的状态事件复用 V10.61 status history，不重复写入第二条状态事件。
- customer 状态变更记录为活动表中的字段名。
- 自动项目进度产生的 `data.progress_percent` 更新不生成噪声活动。
- 时间由 PostgreSQL clock_timestamp() 生成。
- 删除事件保存记录 ID、类型、标题快照和时间；活动表不设业务记录外键，删除后仍可保留审计事件。
- V10.62 上线前不回填历史；字段历史不保存客户备注、跟进内容、描述、金额等值。

### 6.2 数据库与 API

Migration versions：`20261124223326`、`20261124223414`、`20261124223517`、`20261124223644`、`20261124224743`。最终表 `public.company_record_activity_history`；过渡表 `company_record_activity` 已确认为空并在清理 Migration 删除。

- RLS 开启，不建客户端策略；撤销 public/anon/authenticated/service_role 直接权限。
- 触发器 SECURITY DEFINER、空 search_path；RPC `company_list_activity_history` 先调用 `company_assert_access`，按 owner/record_id 分页。
- Edge Function GET `/activity-history?record_id=...&limit=...&offset=...`，复用 Basic、IP 限流、CORS、no-store。
- 前端把客户/项目/任务/跟进入口统一升级为活动历史；时间线合并创建、字段变更、状态和删除，倒序展示。
- 旧记录没有历史时显示“无历史”状态，但不解释为从未发生修改。
- 五个 Migration 已应用，company-api v9 ACTIVE；表 RLS 开启、客户端不能执行历史 RPC、service_role 可执行；活动表当时 0 行（无测试业务数据）。
- PR #78 合并；PR 验证 Run #460 success；Pages build/deploy 未确认，真实浏览器验收暂缓。

## 7. 3-C-A：统一经营决策台（V10.63.0）

目标：将客户、项目、任务、跟进、交易和活动历史汇总为经营决策入口。

### 7.1 指标和优先事项

- KPI：客户数、进行中项目、未完成任务、待处理跟进、交易记录数。
- 紧急：逾期任务、逾期项目、逾期待跟进。
- 高优先级：受阻任务、今日到期任务。
- 建议关注：未来 7 天到期任务/项目、pending 跟进缺少下次日期、未关联项目的未完成任务。

### 7.2 财务与活动

- 按 JPY/CNY/USD 独立显示最近 12 个月 completed 收入、支出、净现金流和 planned 收支；不换汇、不跨币种合计。
- 净现金流只是已录入交易收入减支出，不等同利润、毛利或可用现金余额。
- 活动区从最近更新的 6 条当前记录分别读取最新活动，再合并排序；这是受 record_id API 限制的近期视图，不是完整全局审计流；已删除记录不会成为候选记录。
- 不计算客户终身价值、项目利润率、投资回报，不做 AI 客户评分或预测。
- 新增 `company-decision-center.js`；复用完整分页、缓存、BigInt 金额规则和 company-api。
- PR #81 / Run #467 success；无 DB/API 变更；Pages/用户验收待确认。

## 8. 3-C-B：客户与项目收支贡献分析（V10.64.0）

- 默认最近 12 个自然月，按交易 record_date 归属。
- JPY/CNY/USD 分开；completed 实际收支/净现金流与 planned 预计收支分开；cancelled 排除。
- 金额 BigInt 微单位精确计算。
- 客户视图按 data.customer_id；项目视图按 data.project_id；缺少客户关联但有项目时可从项目 parent_record_id 推导客户；未关联交易单独统计。
- 客户维度与项目维度是两种独立归属分析：同一交易可在客户视图和项目视图各出现一次，两视图不能相加为整体总额；整体总额按原始交易只计一次。
- 客户收入占比分母为该币种/期间全部 completed 收入（含未关联收入）。
- 不推断客户利润、项目盈利能力、毛利或项目利润率。
- 新增 `company-contribution-analysis.js`；复用完整分页、recordRelations、parseAmountMicros；无 DB/API 变更。
- PR #83 / Run #474 success；Pages/真实浏览器验收待确认。

## 9. 3-C-C：客户关系健康度与跟进机会（V10.65.0）

透明、可解释的提醒规则，不做客户价值判断：
- pending 跟进的 next_follow_up_date 早于今天：逾期待跟进。
- pending 跟进缺少有效 next_follow_up_date：未安排下次日期。
- 有 active 项目但没有跟进历史：提示关注。
- 有 active 项目且最近跟进早于今天减 30 天：超过 30 天未联系。
- 无 active 项目且超过 30 天未联系：普通机会提示，不标记紧急风险。
- 新建不足 30 天且无跟进历史的客户，不仅因缺少历史标记为长期未联系。
- 客户关系结合 follow_up.data.customer_id、related_record_ids 或 customer parent_record_id 识别。
- 显示客户总数、有 active 项目的客户、逾期待跟进客户、缺少下次日期客户、长期未联系且有 active 项目客户、无跟进历史客户。
- 新增 `company-customer-health.js`；复用完整分页；不新增 DB/API。
- PR #85 / Run #478 success；Pages/真实浏览器验收待确认。

## 10. 3-D-A：项目计划进度与实际进度偏差（V10.66.0）

### 10.1 数据源与计算

只读项目现有字段：start_date、due_date、data.progress_percent、status；复用完整分页与短时缓存；分析仅在浏览器执行，不写回记录。

计划进度：

`plannedProgress = round((today - start_date) / (due_date - start_date) * 100)`

结果限制 0%–100%：
- 今天早于开始日期：0%。
- 今天等于开始日期：0%；同日起止的计划当天及之后为 100%。
- 区间内按日历天线性计算。
- 今天等于预计完成日期：100%；晚于预计完成日期仍为 100%，另标记超期。

实际进度使用 data.progress_percent，缺失按 0%，限制 0–100。偏差：

`variance = actualProgress - plannedProgress`

单位为百分点（pp），不是相对百分比。该算法是当前时点估算，不是历史计划基线，也不代表实际工时。

### 10.2 数据质量和风险分级

- cancelled 项目完全排除。
- completed 项目保留在总数/列表，但不计入落后/超期风险。
- planned/active/on_hold 等未完成项目按日期比较。
- 缺开始/预计完成日期、无效日历日期、开始晚于结束日期：不计算偏差，单列“日期待补充/配置错误”，不能当作 0%。
- 初始偏差阈值：>=0 pp 符合计划/超前；-1 至 -10 pp 轻度偏差；-11 至 -25 pp 需要关注；<-25 pp 高风险。
- 超期独立标记，因此同一项目可以同时进度落后和超期。阈值是可调整初始产品规则，不是行业标准。

### 10.3 页面和交付

- KPI：项目总数、符合计划、进度落后、已超期、日期待补充。
- 项目卡显示状态、起止日期、计划/实际进度、偏差和风险；名称打开项目详情。
- 三语、窄屏和深色主题。
- `scripts/validate-v10.66.mjs` 覆盖日期边界、同日计划、四档风险、超期、缺失/无效日期和状态排除。
- PR #92，合并提交 `ddf732117dbf358cab0115a8109db6c09e55094a`；PR Run #505 success；Pages Run #362（45710549224）build/deploy success。
- Nightly Playwright 未运行；真实浏览器验收待用户确认。DB/API/生产数据无变更。

## 11. 后续 Phase 3-D 规划（未实施）

### 3-D-B：任务依赖和延期风险
- 先梳理现有任务状态、截止日期和项目关系可提供的证据。
- 如引入依赖关系，必须有明确可维护结构并检测无效依赖和循环。
- 不把任务列表顺序当作依赖，不做黑箱预测。

### 3-D-C：交付日期与客户承诺日期
- 项目内部预计完成日期与对客户承诺日期必须分开。
- 不得把现有 due_date 自动解释为客户承诺日期。
- 先评估 JSONB 可选字段与兼容策略，批准后再做编辑界面。

### 3-D-D：工作量与人员资源
- 当前没有稳定负责人、估算工时和实际工时字段。
- 未来可评估负责人、估算工时、实际工时；空值表示未知，不表示零。
- 初期只做工作量分布和资源可见性，不做人事绩效评价。

## 12. 持续维护与安全规则

1. 金额始终按原始币种保存；不同币种不得直接相加。
2. 净现金流不是利润；客户/项目贡献不是利润归属或盈利能力。
3. 状态历史和活动历史是不同数据：前者只记录状态变化；后者记录创建、字段名称变化、状态事件和删除。
4. 历史记录不回填，除非存在可验证数据来源；不得从当前状态伪造过去事件。
5. 活动历史只保存字段名，不保存敏感业务字段值。
6. 数据完整读取必须校验分页；失败不能显示为准确的 0。
7. 代码合并、专项验证、DB/API 部署、Pages 部署、真实浏览器验收分别记录。
8. 生产 DB/API 变更必须有 Migration、权限/安全验证和部署证据；仅文档变更不触碰生产数据。
9. 当前代码和生产状态以 main、当前 Supabase 状态和对应 Actions 证据为准；阶段文档中的 v6/v8/v9 仅为历史状态。

## 13. 相关实现索引

- 前端模块：`src/company/company-records-workspace.js`、`company-records-rules.js`、`company-decision-center.js`、`company-contribution-analysis.js`、`company-customer-health.js`、`company-business-trends.js`。
- Edge Function：`supabase/functions/company-api/`。
- 数据库迁移：`supabase/migrations/`，包括 3-A Storage、3-B-C status history 和 3-B-D activity history。
- 产品语义总基线：`docs/product-specification.md`。
- 原始阶段设计和验收全文：`docs/archive/company-website/`。
