# Phase 1：公司业务基础工作区与数据安全历史

> 本文由原 Phase 1-A 至 1-I-E 共 13 份阶段文档收敛而来。保留设计基线、实际实施差异、数据库/API 安全约束、数据模型、日期/进度规则和可核验交付证据。原始阶段文件归档于 `docs/archive/company-website/`，本文件是日常查阅入口，不替代 SQL Migration 和源代码。

## 1. 阶段范围与结果

Phase 1 建立个人公司网站工作区的核心业务能力：客户、项目、任务、跟进、关联导航、项目进度和任务日期筛选。当前定义的 13 个工作项均已完成并通过用户阶段验收：

| 工作项 | 内容 | 结果 |
|---|---|---|
| 1-A | 数据库、RPC 认证、私有文件存储设计 | 设计基线；部分能力在 3-A 才实施 |
| 1-B | 数据库最小实现 | 已应用 Migration，数据库层最小验证通过 |
| 1-C | company-api Edge Function | API 已部署；文档中的早期 v2/v3 记录属于历史版本 |
| 1-D | 客户工作区 | 已部署，用户真实 CRUD 验收通过 |
| 1-E | 项目和业务跟进 | 基础功能实现；以各后续交付记录为准 |
| 1-F | 项目详情和手动进度 | 已实现，随后由 1-H 扩展进度模式 |
| 1-G | 项目任务管理 | 已实现，用户验收通过后作为 1-H 基线 |
| 1-H | 项目任务与进度联动 | V10.45.0，PR #38，数据库触发器和 company-api v5 已部署，用户验收通过 |
| 1-I-A | 跨模块导航 | V10.46.0，PR #40，用户验收通过 |
| 1-I-B | 关联信息展示 | V10.47.0，PR #42，用户验收通过 |
| 1-I-C | 关联筛选上下文 | V10.48.0，PR #43，用户验收通过 |
| 1-I-D | 关联记录快捷打开/编辑 | V10.49.0，PR #45，用户验收通过 |
| 1-I-E | 任务截止日期筛选 | V10.50.0，PR #48，Actions 和 Pages 成功，用户验收通过 |

Phase 1 的结论是核心业务工作区已达成，不代表公司网站所有后续分析、交易和附件能力全部完成。

## 2. 原始设计基线（1-A）

### 2.1 目标和明确边界

- 复用慢慢计划现有 Supabase 项目 `kopvznygsqsheibsjjvv` 和自定义账号认证。
- 第一版业务记录集中在 `public.company_records`；客户、项目、任务、跟进、交易、文档和文件元数据通过 `record_type` 区分。
- 差异字段使用 JSONB `data`，并以 `schema_version` 标记不兼容结构变化。
- 文件二进制放 Storage，不放 JSONB；交易保留原始金额和币种，不做自动汇率转换。
- 第一版 owner 对应现有账号 `oooo`；预留未来归属扩展，但不建设员工/组织系统。
- 不修改 `planner_cloud_data`、计划模块数据、现有登录/同步 RPC 和备份结构。

### 2.2 数据模型

七种记录类型：`customer`、`project`、`task`、`follow_up`、`transaction`、`document`、`file`。

业务类型允许空值或 `trade`、`software`、`ecommerce`。主要列包括：

| 字段 | 类型/规则 | 用途 |
|---|---|---|
| id | UUID 主键 | 记录 ID |
| owner_username | TEXT 非空 | 当前 owner 为 `oooo` |
| record_type | TEXT | 七种记录类型之一 |
| business_type | TEXT 可空 | 贸易/软件/电商 |
| title | TEXT 非空 | 名称 |
| status | TEXT 可空 | 由记录类型管理状态 |
| parent_record_id | UUID 可空 | 主父级关系 |
| related_record_ids | UUID[] | 额外关联 |
| amount | NUMERIC(20,6) | 原始金额 |
| currency | JPY/CNY/USD | 原始币种 |
| record_date / due_date | TIMESTAMPTZ | 业务日期/截止日期 |
| data | JSONB | 类型扩展字段 |
| schema_version | SMALLINT | JSONB 结构版本 |
| created_at / updated_at | TIMESTAMPTZ | 时间戳 |

金额与币种必须同时为空或同时有值；transaction 必须有金额和币种。禁止 EUR 等未支持币种；不使用浮点金额，不跨币种直接相加。

主要关系：
- project 的 parent 指向 customer。
- task 的 parent 指向 project。
- follow_up 的 parent 指向 project 或 customer，并可用 related_record_ids 关联客户。
- transaction 优先 parent 指向 project，客户可额外关联。
- document 的 parent 指向 customer 或 project。
- file 的 parent 指向被附件关联的业务记录。

所有 parent/related 关系都必须验证同一 owner，不能信任客户端提供的 owner 或关联 ID。

### 2.3 安全架构

浏览器 → HTTPS `company-api` Edge Function → 受限 `company_*` RPC → `public.company_records`。

- 浏览器不直接访问业务表或有写权限的 RPC。
- 沿用现有自定义账号密码；不迁移 Supabase Auth。Basic Authorization 只通过 HTTPS 传输。
- Edge Function 负责 CORS、输入大小/字段校验、限流和统一错误；数据库 RPC 再次验证密码和 owner。
- service-role/secret key 仅存在服务端 Secrets，不能进入前端或仓库。
- `company_records` 启用 RLS，不向 anon/authenticated/service_role 授予表级直接权限；业务 RPC 使用 SECURITY DEFINER、空 search_path、显式 schema，并仅向 service_role 授权 EXECUTE。
- 更新采用白名单；禁止修改 id、owner、record_type、created_at 等不可变字段；删除检查引用，不做无声级联删除。
- 日志不得保存密码、Secret Key、签名 URL 或请求正文。
- 原有 planner 登录/同步 RPC 的公开 SECURITY DEFINER 风险提示是既有架构问题，Phase 1 不擅自修改旧认证系统。

### 2.4 设计与实际实施的区别

1-A 是设计文件，不代表所有能力当时已经落地。1-B 实际先实现业务表和 RPC；1-C 加入 Edge Function 与 IP 限流；私有 Storage 则到 Phase 3-A 才真正实施。设计中“第一版文件能力”不能被误读为 1-B/1-C 已部署。

## 3. 数据库实现（1-B）

- Migration：`20261120032536_company_records_stage_1b`。
- SQL 源文件：`supabase/migrations/20261120032536_company_records_stage_1b.sql`。
- 创建单一业务表、主键及三个业务查询索引；启用 RLS。
- 六个业务 RPC：`company_verify_credentials`、`company_list_records`、`company_get_record`、`company_create_record`、`company_update_record`、`company_delete_record`。
- 列表默认每页 20、最大 100；初始搜索仅标题；创建不接受客户端 owner/id/时间戳；更新限制白名单；删除前检查父子和额外引用。
- Migration 已应用；表、索引、RLS、角色权限、RPC 权限和辅助函数权限均做过 SQL 核验。
- 数据库事务内使用临时测试记录验证 customer/transaction 创建、读取、更新、删除；非法币种 EUR 被拒绝；测试数据已清理。
- 尚未使用真实用户凭据执行端到端 CRUD；该边界在 1-C 文档中也有明确说明。

## 4. Edge Function 与 API（1-C）

### 4.1 API 与路由

函数名 `company-api`，生产地址：

`https://kopvznygsqsheibsjjvv.supabase.co/functions/v1/company-api`

核心路由：

| 方法 | 路径 | 用途 |
|---|---|---|
| POST | `/auth/verify` | 验证现有账号 |
| GET/POST | `/customers` | 客户列表/创建 |
| GET/PATCH/DELETE | `/customers/:id` | 客户详情/更新/删除 |
| GET/POST | `/records` | 通用记录列表/创建 |
| GET/PATCH/DELETE | `/records/:id` | 通用记录详情/更新/删除 |

列表默认 limit 20、最大 100，支持 offset、business_type、status、q；通用列表支持 record_type。客户路由强制 customer 类型。

### 4.2 请求校验与错误

- JSON body 最大 32 KB；校验 JSON 对象、允许字段、标题长度、业务类型、状态、UUID、关联 ID、日期、金额/币种和 JSONB 类型。
- 拒绝 owner、id、created_at、updated_at 等不可变字段。
- 统一错误结构 `{ error, request_id }`，不返回内部堆栈。
- 主要 HTTP 状态：400 参数错误、401 认证失败、403 来源不允许、404 不存在、409 关联冲突、413 请求过大、415 内容类型错误、429 限流、500 内部错误、503 服务/配置不可用。
- CORS 允许正式 Pages 来源和 localhost 5173/4173 开发来源；CORS 不等于身份认证。

### 4.3 IP 限流

Migration：`20261120032938_company_api_rate_limit_stage_1c`。

- 每个来源 IP 每 60 秒最多 30 次请求。
- 只信任 Supabase 边缘代理的 `cf-connecting-ip`；缺失使用 unknown 桶，不采信可伪造的 x-forwarded-for。
- 使用服务端 HMAC-SHA256 对 IP 做哈希，数据库不保存原始 IP。
- 原子 UPSERT 计数，过期数据低频清理；不锁定账号。
- 限流技术表与 RPC 只允许服务端访问。

### 4.4 历史版本记录冲突

原 1-C 文件的头部写当前部署 v3，部署段落仍保留较早的 v2 记录。此为文档跨时间记录未同步，不代表两个当前部署同时存在。阶段合并只保留“早期部署曾记 v2，后续记录 v3；当前生产版本另见 README/roadmap 与实际部署证据”的历史事实，不把旧版本写成当前版本。

## 5. 前端业务功能（1-D 至 1-G）

### 5.1 客户工作区（1-D，V10.41.0）

- 公司网站工作区作为独立工作区入口，与计划、外语学习并列。
- 客户列表支持总数、当前显示数量、分页、名称搜索、业务类型筛选、状态筛选。
- 新增/编辑字段包括名称、业务类型、状态、联系人、邮箱、电话、网站、地址和备注。
- 客户状态初版：prospect、active、inactive；业务类型 trade/software/ecommerce。
- 使用现有内存登录会话；密码不写 LocalStorage，service-role key 不下发浏览器。
- 数据通过 company-api，业务数据不进入计划 LocalStorage 或 planner_cloud_data。
- 新增 Playwright mock API 用例；用户另在 Pages 真实账号下验证客户 CRUD OK。

### 5.2 项目与跟进（1-E，V10.42.0）

- 项目支持列表、搜索、状态筛选、分页、新建、编辑、删除；必须关联一个客户，业务类型从客户继承。
- 项目状态：计划中、进行中、暂缓、已完成、已取消。
- 项目字段：名称、客户、开始日期、预计完成日期、说明。
- 跟进支持列表、搜索、状态筛选、分页和 CRUD；必须关联客户，可选关联该客户的项目。
- 跟进方式：电话、邮件、会议、即时消息、其他；状态 pending/completed；字段包括主题、跟进时间、结果、下次跟进日期和备注。
- 仍使用 company_records 与通用 records API；删除被引用客户/项目时数据库拒绝，不级联删除。

### 5.3 项目详情与手动进度（1-F，V10.43.0）

- 项目详情展示客户、状态、开始/预计完成日期、说明和进度；列表/详情均显示进度条。
- 初始进度 0–100 整数，手动维护，保存至 `data.progress_percent`；旧记录缺少字段兼容为 0。
- 1-F 不自动按任务计算；自动联动在 1-H 才实现。

### 5.4 项目任务（1-G，V10.44.0）

- 任务必须关联一个 project；客户归属由项目继承，不重复保存。
- 状态：todo、in_progress、blocked、completed；due_date 可选；说明保存在 data.description。
- 支持搜索、项目/状态筛选、分页、CRUD；项目详情可进入当前项目筛选后的任务列表。
- 被任务或跟进引用的项目不能直接删除；删除任务不影响项目或同项目其他任务。
- API 服务端校验项目 owner/type、任务状态和更新后的项目关联。

## 6. 项目进度联动（1-H，V10.45.0）

Migration：`20261120065100_company_project_progress_linkage_stage_1h.sql`；company-api v5 已部署。

### 6.1 两种进度模式

| 模式 | 规则 |
|---|---|
| 手动 | 0–100 整数；保存 `manual_progress_percent`，同步当前显示字段 `progress_percent` |
| 自动 | 已完成任务数 ÷ 项目任务总数 × 100%，四舍五入；所有任务等权；无任务为 0% |

自动模式的统计写入 `progress_task_completed`、`progress_task_total`。任务新增、删除、状态变化或改派项目后重算受影响项目；切换自动模式立即重算。

切换规则：
- 默认 manual，兼容旧项目。
- 自动模式保留最近一次手动值。
- 从 auto 切回 manual 时恢复 `manual_progress_percent`，不使用自动计算值覆盖手动值。
- 任务变化不能覆盖手动模式进度。

### 6.2 数据库触发器安全

- PostgreSQL 触发器在同一事务内重算，避免任务保存成功而进度不同步。
- task INSERT/UPDATE/DELETE 后重算旧项目和/或新项目；project 新建为 auto 或模式切换为 auto 时重算。
- 项目行按 ID 顺序加锁，降低任务改派并发死锁风险。
- 触发器 SECURITY DEFINER、空 search_path、完整 schema、按 owner/type/project ID 过滤；普通角色无直接执行权限。
- 不级联删除任务，保留原有引用保护。

### 6.3 交付证据

- PR #38，合并提交 `7ea28149eb9578d8f9080aa0f69ae8b96215f5be`。
- Pages run 44691110062 success；验证 run 44691110192 success。
- 数据库事务测试覆盖 0/50/100%、手动进度恢复、状态变化、任务改派和删除，测试记录回滚。
- 用户确认 V10.45.0 真实浏览器验收通过。
- Playwright run 停在 Chromium 安装步骤，未取得测试通过结论；不记录为 Playwright 通过。

## 7. 跨模块导航与关联体验（1-I-A 至 1-I-D）

### 7.1 导航规则（1-I-A，V10.46.0）

使用真实记录 ID 导航，不按名称猜关联对象：

| 起点 | 操作 | 目标 |
|---|---|---|
| 客户 | 查看项目/跟进 | 按 customer ID 筛选 |
| 项目 | 所属客户/查看客户 | 定位 customer |
| 项目详情 | 管理任务/查看跟进 | 按 project ID 筛选 |
| 任务 | 查看项目 | 打开项目详情 |
| 跟进 | 查看客户/项目 | 打开对应记录 |

客户详情通过 GET /customers/{id} 读取。跨页关联筛选必须基于完整分页数据，而不是只查当前页。

### 7.2 关联信息预览（1-I-B，V10.47.0）

- 客户卡片显示关联项目、任务、跟进总数；每类最多预览 3 条。
- 项目详情最多预览 6 条关联任务和跟进。
- 任务显示状态/截止日期/说明，跟进显示日期/状态/结果；项目可显示进度。
- 关联失败显示提示，不阻断客户/项目主体。
- 不新增表、字段、索引、Migration 或 API。

### 7.3 筛选上下文（1-I-C，V10.48.0）

- 项目按客户筛选、任务按项目筛选、跟进按客户/项目筛选时显示当前上下文。
- 提供清除关联筛选入口，恢复完整列表。
- 跟进列表主动更改项目筛选时自动清除旧客户筛选，避免条件冲突。
- 保留搜索、状态筛选、分页、CRUD 和导航。

### 7.4 关联记录快捷编辑（1-I-D，V10.49.0）

- 客户卡片关联项目/任务/跟进预览、项目详情任务/跟进预览可直接点击。
- 点击后切换对应模块并打开记录编辑窗口，预填原有关联。
- 从项目详情打开编辑前先关闭详情弹窗，避免模态叠加。
- 支持键盘焦点、语义化按钮和三语。
- 不新增 DB/API，不写入数据；用户 2026-11-20 明确确认验收 OK。

## 8. 任务截止日期筛选（1-I-E，V10.50.0）

日期均按浏览器本地日历日期：

| 快速筛选 | 规则 |
|---|---|
| 逾期 | due_date 早于今天，且状态非 completed |
| 今日到期 | due_date 等于今天 |
| 未来 7 天 | 今天至第 6 天（含今天） |
| 无截止日期 | due_date 为空或缺失 |

- 日期筛选可与任务名称、状态、项目筛选组合。
- 先对完整任务集应用条件，再计算总数和分页；结果集变小时校正当前页。
- 新增纯函数 `company-task-date-filter.js`，固定日期测试覆盖边界。
- 不新增数据库字段或 API；不改变项目进度联动。
- PR #48 合并提交 `97c5cdaf25871c793c174ebbaa5e70594d560dd7`；验证 run 44714456423 success；Pages run 44714657241 build/deploy success；用户 2026-11-20 确认验收 OK。

## 9. V10.58 完整读取与分页保护（跨 Phase 1 的修复）

V10.58 是修复版本，不是新阶段。它修复 Phase 1 关联预览、任务日期筛选和关联筛选等路径在分页时可能只读取前 100 条或不校验完整性的风险。

- `fetchCompleteList()` 每页读取并核对 total；total 必须保持一致，不能提前空页/短页，最终条数必须等于 total；offset 超过 1,000,000 报错，不返回部分数据。
- `createRecordCache()` 合并相同请求、按路径缓存；失败不缓存；支持强制刷新和 invalidate。
- 完整读取统一用于 customer/project/task/follow_up、工作台、日期筛选、关联预览和编辑器选项。
- 缓存：进入工作台/列表最多复用 15 秒；同页筛选/分页/编辑器/关联预览/切语言最多复用 60 秒；手动刷新强制 0 秒；新增/编辑/删除清空缓存。
- 429 提示明确告知等待约 1 分钟；关联读取失败显示不可读取，不伪装为 0。
- company-api 内部任务/附件扫描改为严格分页，读取不完整返回 503 LIST_INCOMPLETE。
- 交易金额服务端要求 >0、整数最多 14 位、小数最多 6 位、普通十进制格式；文件上传确认时检查前 64 字节内容与 MIME 声明一致；上传登记失败可调用 /files/abort 清理孤儿对象。
- V10.58 文档同时修订了 2-B 的未来 7 天笔误、2-C 关联跟进标签和逾期项目筛选、2-D/3-A 状态与版本描述。
- 验证脚本覆盖 0/1/99/100/101/250/10,001/10,250 条完整读取及短页、空页、total 变化、非法数据、缓存、429 和文件/金额校验。

## 10. 验收、部署和测试纪律

- 每个工作项的代码合并、自动化验证、Pages 部署和用户真实浏览器验收是独立状态。
- mock API Playwright 测试不等于真实账号/生产 API 验收；未取得通过结果的 Playwright 不标记为通过。
- 用户真实浏览器验收由用户在 Pages 上确认；不要求用户把真实密码发到聊天。
- 纯文档变更不运行完整 Playwright；数据库改动至少做 schema/权限和关键 CRUD 验证。
- 历史阶段中记录的部署版本仅代表当时状态，不代表当前生产版本。

## 11. 主要 Migration 与技术对象索引

| 对象 | 版本/用途 |
|---|---|
| `20261120032536_company_records_stage_1b` | company_records、业务 RPC、安全权限 |
| `20261120032938_company_api_rate_limit_stage_1c` | IP 限流技术表/RPC |
| `20261120065100_company_project_progress_linkage_stage_1h` | 项目任务自动进度触发器 |
| `company_records` | 七种业务记录的主表 |
| `company_api_rate_limits` | Edge Function IP 限流技术表 |
| `company-api` | Edge Function，负责认证、路由、校验和安全边界 |
| `company-task-date-filter.js` | 任务本地日期筛选规则 |
| `company-record-loader.js` | 完整分页、缓存与一致性检查 |
| `company-records-rules.js` | 交易/文档/附件规则和精确金额处理 |

## 12. 相关源文件和历史参考

- 数据库 Migration 源文件位于 `supabase/migrations/`；实际 schema 以迁移和当前数据库为准。
- Edge Function 源码位于 `supabase/functions/company-api/`；部署状态以 Supabase 实际状态为准。
- 前端公司模块位于 `src/company/`；规则模块、数据加载器与 UI 模块保持现有导入关系。
- 原始设计、实施和验收全文保存在 `docs/archive/company-website/` 对应归档文件。
- 公司产品语义总基线仍为 `docs/product-specification.md`；本文件聚焦 Phase 1 技术与阶段历史。
