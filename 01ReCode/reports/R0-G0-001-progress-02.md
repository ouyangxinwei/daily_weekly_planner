# R0-G0-001 只读核验进度报告 02

- 核验日期：2026-12-23（JST）
- 核验 HEAD：`193075460e709df22dd52bb5d72a4bc2ea82fa62`（本轮开始时的最新 `main`）
- 方法：静态阅读源码、SQL 和 Git 历史。未运行页面、测试或构建，未访问生产环境。
- **结论：G0 未通过。** 源码侧的台账已补齐；剩余缺口都需要生产只读核验或真实页面核验。

详细台账不在此重复：[A 依赖](../../docs/architecture/appendices/module-dependency-matrix.md) §7 · [B 数据](../../docs/architecture/appendices/data-ownership-inventory.md) §8 · [C 接口](../../docs/architecture/appendices/module-api-inventory.md) §8。

## 1. 核验范围

| 范围 | 结果 |
|---|---|
| 平台脚本、`index.html`、`sw.js` | 已读 |
| 10 个模块的入口、存储、请求和事件代码 | 已读；`company-business.js` 的图表与卡片渲染部分只做了调用点检索 |
| Company 纯计算文件（趋势、贡献、健康度等 8 个） | 只确认不含 DOM、存储、请求和全局访问；未逐行核验算法 |
| 4 个 Edge Function | company、AI、Stock 已读；agent-api 已读路由、认证、限流和任务创建，未逐行核验步骤执行逻辑 |
| 18 个迁移与 `docs/*.sql` | 已读表、权限、主要函数；触发器内部未逐行核验 |
| 独立页面 | 只核对存储、全局和与主应用的关系 |

`git diff 1f98f54..HEAD` 除文档外只涉及 `CLAUDE.md`，因此业务代码与此前基线一致。

## 2. 新发现

状态：**源码确认** = 代码可直接证明；**推断** = 由代码推导，未运行验证。

| # | 发现 | 证据 | 影响 | 状态 |
|---|---|---|---|---|
| F1 | 读取认证信息会读 Planner 的 DOM，并写入连接配置 Key | `planner-core.js:36,399`；`auth-context.js:45-49` | Company、Diary、Repository 无法脱离 Planner 页面独立运行；影响 R1/R2 | 源码确认 |
| F2 | `ctx.auth` 优先读兼容别名 `PlannerCompanyContext` | `module-registry.js:58-62` | 该别名仍在主路径，不能先删 | 源码确认 |
| F3 | AI 工作管理接口的 RPC 参数名与 SQL 不一致 | `ai-work-management-api/index.ts:67,175,188`；`20261129110041` | 该接口可能一直不可用；Web 端不调用 | 推断，待核验 |
| F4 | 会议云端路由不接受 `feeType` | `company-api/index.ts:293-294`；`learning-meetings.js:220` | 不能直接接通会议云同步 | 源码确认 |
| F5 | 三个 Edge Function 共用同一限流计数 | `company-api/index.ts:204-219`；`agent-api/index.ts:96-104`；`ai-work-management-api/index.ts:109-121` | Agent 与 Company 互相消耗额度 | 源码确认算法相同；密钥相同待核验 |
| F6 | AI 工作管理 V1→V2 直接覆盖，没有迁移前备份 | `ai-management-workspace.js:20` | 与外语学习的保护不一致；`accounts` 会丢失 | 源码确认 |
| F7 | 学习会议数据没有版本号 | `learning-meetings.js:8,231-270` | 将来改字段时没有可靠的迁移判断 | 源码确认 |
| F8 | 除 AI 外，本地存储模块都不监听 `storage` | 全仓检索，仅 `ai-management-workspace.js:61` | 多标签页编辑可能互相覆盖 | 源码确认；未做页面复现 |
| F9 | 两种全局行为覆盖：`window.confirm`、弹窗的 `showModal/close` | `i18n.js:208`；`index.html:601-602` | 模块迁出主页面后行为会变化 | 源码确认 |
| F10 | Diary 与 Meetings 绑定全部工作区按钮，并共用 `body` 类 | `diary.js:36`；`learning-meetings.js:637-657` | 新增同前缀按钮会被意外绑定 | 源码确认 |
| F11 | 同步对话框登录不派发登录事件 | `planner-core.js:471` | 登录成功没有统一通知 | 源码确认 |
| F12 | `exportPdf` 无调用方，且模板中误含 Agent 弹窗 | `planner-core.js:109-179` | 死代码 | 源码确认 |
| F13 | 其他死代码：一星迁移函数、`SESSION_KEY`、`/projects/:id/tasks` 的前端分支、`planner-workspace-entry` 无订阅者 | `planner-core.js:4,53,81`；`company-business.js:1068`；`entry-flow.js:66` | 清理前需各自确认 | 源码确认 |
| F14 | Planner 的表和 RPC 不在迁移目录；`planner_sync` 在仓库中没有定义 | `docs/*.sql`；`supabase/migrations/` | 迁移目录不能重建数据库 | 源码确认 |
| F15 | 服务端同步时间不含 memo，由客户端字段补足 | `migration_V10.25…sql`；`planner-core.js:47` | 改快照格式时必须保留 `_clientSyncMeta` | 源码确认 |

**B1、B2 仍然存在**（`planner-core.js:254-290`）：目标数据来自内存缓存或规范化结果，可能覆盖较新数据或丢失未知字段；直接写入目标 Key，不更新目标同步时间。二者仍是 R5 的前置条件。

**更正既有记录：**

- Service Worker 缓存名现为 `daily-weekly-planner-v10-73-72-company-select-escape`，基线报告 §6.1 记录的是旧值。
- `personal-planner:supabase-session:v1` 已确认没有任何读写。
- 基线报告 §2.4 的全局对象清单缺少 `PlannerDomain`、`PlannerRole`、`PlannerCredentialFields`、`LanguageWorkspace`，以及 `window.confirm` 覆盖。

## 3. 与目标设计的对照

| 设计 | 要点 | 标记 | 依据 |
|---|---|---|---|
| 01 总体 | 模块化单体、注册表与 ctx 已存在 | 已有源码证据支持 | `module-registry.js` |
| 01 | Platform 不依赖具体业务模块 | **与实际代码不一致** | F1；健康检查与主题也由 Planner 启动或管理 |
| 01 | 模块不直接操纵 Main 私有 DOM | 设计尚未落实 | F9、F10；附件 A §7.4 |
| 01 | Main 逐步减少业务 DOM | 设计尚未落实 | 307 个静态 id 仍集中在 `index.html` |
| 01 | dev/src 不接入正式加载链 | 已有源码证据支持 | `index.html`、`sw.js` 均无引用 |
| 02 模块 | 10 个模块与 Owner | 已有源码证据支持 | 10 处注册调用 |
| 02 | Planner 七分区为同一业务域 | 已有源码证据支持 | 同一 Core、同一结构、同一云端快照 |
| 02 | 停用时机 | 设计尚未落实 | 无模块实现 `deactivate` |
| 02 | 每模块设计卡 | 设计尚未落实 | 尚无设计卡 |
| 03 数据 | 每个数据域有唯一 Owner | 已有源码证据支持 | 本地 Key 没有多模块写入；连接配置归属见 D1 |
| 03 | 迁移前备份、失败可恢复 | **与实际代码不一致** | 外语学习符合；AI 工作管理不符合（F6） |
| 03 | 每个数据域有版本 | **与实际代码不一致** | 学习会议没有版本（F7） |
| 03 | 源码定义不等于部署事实 | 已有源码证据支持 | 附件 C 四类证据分开记录 |
| 04 契约 | 复用注册表、ctx 和现有事件 | 已有源码证据支持 | 仅 6 个事件，无需新增总线 |
| 04 | 凭据不进入契约 | **与实际代码不一致** | `getAuth()` 返回密码；按既有决定暂不改变 |
| 04 | 超时、重试、幂等 | 设计尚未落实 | 只有 Weather、Stock 设超时 |
| 04 | 源码与部署一致性 | 证据不足无法判断 | 缺口 E1、E2 |
| 05 迁移 | 禁止两套代码写同一数据域 | 已有源码证据支持 | 当前只有一套实现 |
| 05 | B1/B2 先行 | 设计尚未落实 | 二者未修复 |
| 05 | R3 Weather 试点的独立性 | 已有源码证据支持 | 只有一个 root、一个缓存 Key、一个外部接口 |

**需要后续决策：**

| # | 事项 | 相关批次 |
|---|---|---|
| D1 | 连接配置归平台还是 Planner；是否去掉读取时写入 | R1/R2 |
| D2 | 兼容别名和全局回退的退役条件 | R1/R2 |
| D3 | 多标签页覆盖的最小保护方式 | R5 前 |
| D4 | 会议与 AI 的云端接口保留、修正还是退役 | 单独评审 |
| D5 | B1、B2 独立修复的授权 | R5 前 |

## 4. 对 V2.1 的影响

未发现需要推翻 V2.1 的差异，模块划分、渐进迁移和不建事件总线均有代码支持。**F1 是影响最大的差异**：平台认证当前反向依赖 Planner。R1/R2 应先处理它，否则使用主系统认证的模块无法真正独立。这只是建议，V2.1 保持 Frozen。

## 5. 剩余证据缺口

| # | 待核验 | 为什么影响后续安全 | 需要什么 |
|---|---|---|---|
| E1 | 线上 company-api、agent-api、ai-work-management-api、stock-market-api 的当前版本与源码是否一致 | 历史快照中 company-api 与仓库不同；按源码重构可能破坏线上契约 | Supabase 只读：函数列表与源码 |
| E2 | 线上 Planner / Diary / Company RPC 的定义、授权是否与仓库 SQL 一致 | Planner RPC 不在迁移目录，无法由仓库证明 | 只读查询函数定义与授权 |
| E3 | 线上迁移历史：仓库 18 个文件，历史快照为 17 条 | 未确认差的是哪一条，不能安全新增迁移 | 只读：迁移列表 |
| E4 | `planner_sync` 的结构、用途、是否仍有写入 | 仓库没有定义 | 只读：表结构与策略；用途需项目所有者确认 |
| E5 | AI 与会议云端接口有无外部调用方（如 iOS） | 决定能否修正或退役 | 只读：函数调用日志；项目所有者确认 |
| E6 | F3、F5 的线上实际行为 | 目前为静态推断 | E1、E2 的结果；必要时在非生产环境验证 |
| E7 | F8～F10 的实际页面表现、管理员弹窗移动、离线缓存 | 静态阅读不能证明时序 | 在测试环境或本地浏览器做只读操作，需另行授权 |
| E8 | 真实数据中是否存在未知字段（B1 的实际影响） | 决定 B1 修复的兼容要求 | 项目所有者提供脱敏字段名清单，不需要内容 |

E1～E5 **必须访问生产环境**。所需权限仅为 Supabase 项目 `kopvznygsqsheibsjjvv` 的元数据只读，不读取业务记录正文、不写入、不部署。本轮未执行，等待项目所有者授权。

## 6. G0 逐项判断

| 条件 | 判断 | 依据 |
|---|---|---|
| 10 个模块和平台 Owner 已记录 | 满足 | 责任归属登记表；10 处注册 |
| 关键模块调用方向明确 | 满足（源码） | 附件 A §7.5、§7.6 |
| 主要全局对象、DOM 和事件已记录 | 满足（源码） | 附件 A §7.1～§7.4 |
| 主要持久化 Key 和字段级 Schema 已记录 | 满足（源码） | 附件 B §8.1～§8.3 |
| 主要迁移、备份、导入和导出已记录 | 满足（源码） | 附件 B §8.1、§8.3 |
| 主要 API / RPC 定义、调用方和契约已记录 | 满足（源码） | 附件 C §8 |
| 仓库源码与生产环境证据已区分 | 满足 | 附件 C §8 四类证据 |
| 未确认项已列出，**且不影响后续重构安全** | **不满足** | 已列出 E1～E8，但 E1～E4 影响后续安全 |

**G0：未通过。** 即使以后通过，也不自动授权 R1～R7，也不解除 B1/B2 对 R5 的限制。

## 7. 未执行

未修改业务源码、模块行为、数据结构、数据库、RLS、RPC、Edge Function 或认证；未访问或写入生产环境；未修复 B1/B2；未启动 R1～R7；未运行测试、构建或真实页面；未主动执行部署或发布。
