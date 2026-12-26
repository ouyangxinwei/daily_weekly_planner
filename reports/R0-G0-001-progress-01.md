# R0-G0-001 只读核验进度报告 01

- 核验基线：`a05ad43b07b7e3f6f686531db68d9cb14f6f8b2c`
- 核验范围：本轮已读取的模块注册、平台入口、事件、Company 域内协作、Planner/外语学习/学习会议/AI 工作管理等源码。
- 性质：阶段性静态代码证据；不是 G0 最终报告，不代表测试或生产核验通过。

## 1. Git 基线
- 本轮开始前 `main` 为 `63eeaa6bbb9eef314b12ad1c162c5848be88191b`。
- 与工作区上次提交比较为 identical（无新提交）。
- 本任务登记提交后，核验 HEAD 固定为本报告所列 `a05ad43...`。
- 本轮没有修改业务源码；没有运行构建、测试或部署。

## 2. 注册表与平台生命周期

| 证据 | 代码位置 | 已确认事实 |
|---|---|---|
| Module Registry | `module-registry.js:43` | 按注册 mount selector 通过 `document.querySelector` 获取 root |
| ctx 注入 | `module-registry.js:52-61` | 提供 i18n、workspace、auth、logger 等；auth.getAuth 运行时读取兼容别名 |
| workspace 监听 | `module-registry.js:103` | 监听 `planner-workspace-change` 并协调生命周期 |
| 注册校验 | `module-registry.js:112-125` | 校验 id/mount/init/生命周期方法；startNow 会同步启动 |
| 全局导出 | `module-registry.js:134` | 导出冻结的 `window.PlannerModules` |
| Workspace | `workspace-shell.js:10-12,22-26,30-38` | 使用 active-workspace Key、全局 document ID 查询、写 localStorage、派发事件并导出 `PlannerWorkspace` |
| Auth | `auth-context.js:52,56,59-64` | 登录/退出事件由 auth context 派发；导出 `PlannerAuth` 与兼容 `PlannerCompanyContext` |
| i18n | `i18n.js:3,121,126,128,204,207,209,211` | 持久化语言偏好、全局查询语言选择器、观察 body，并派发含 language/locale 的事件 |
| Entry | `entry-flow.js:4,66,88,92` | 使用全局 document ID 查询；派发 workspace-entry；监听登录/退出事件 |
| Main/Admin DOM | `index.html:409,544-547,572,590,604-610` | Main 管理工作区节点、弹窗和页面节点搬移，仍存在全局 DOM 协调 |

## 3. 事件的首轮代码证据

| 事件 | 代码证据 | 观察 |
|---|---|---|
| `planner-workspace-change` | 发布：`workspace-shell.js:26`；接收：`module-registry.js:103`；兼容监听：Company/Language Learning | 注册表是主要生命周期接收者；兼容路径须进一步逐模块核实 |
| `planner-cloud-authenticated` | 发布：`auth-context.js:52`；接收：`entry-flow.js:88` | 登录完成后入口流程响应 |
| `planner-auth-change` | 发布：`auth-context.js:56`；接收：`entry-flow.js:92`、Company、Diary、Learning Meetings、Repository Management | 事件无 payload；主要用于退出后的清理/刷新 |
| `planner-language-change` | 发布：`i18n.js:128,209` | detail 含 language/locale；多个模块订阅 |
| `planner-workspace-entry` | 发布：`entry-flow.js:66` | 现有报告未发现接收者；本轮尚未完成全仓库订阅者排除证明 |
| `company-business-tab-change` | 发布：`src/company/company-business.js:198`；接收：`src/company/company-records-workspace.js:586` | detail 含 tab；仅 Company 域内导航协作 |

## 4. Company 域内调用方向

- `company-module.js:14,30,34`：统一初始化 Company 子部分，兼容路径监听 workspace change，注册为一个 company 模块。
- `company-business.js:113,198,378,1083,1141`：Business 调用 Website 的客户刷新/聚焦能力，派发 tab change，按当前 tab 调用 Records reload，并使用 Records 的附件接口。
- `company-records-workspace.js:130,149,349-350,465,477,586,591`：Records 复用 Business 数据/导航/失效通知，监听 tab change，导出 CompanyRecords 全局对象。
- `company-website.js:132,174,200,206,223,239`：Website 调用 Business 的关联记录/客户关系/缓存失效接口，监听 auth/language，导出 CompanyWebsite。
- `company-context.js`：为三个子部分共享 ctx、auth、i18n、workspace 和错误上报能力；具体定义行号仍需单独整理。

结论：Company 仍是一个注册业务模块，内部 Website/Business/Records 通过 window 全局对象与事件协作；并非三个独立模块。下一步须把每个公开方法的定义/调用点及启动顺序形成完整表。

## 5. 数据结构首轮证据

| 域 | 代码位置 | 当前可确认事实 | 未完成项 |
|---|---|---|---|
| Planner 七分区 | `src/planner/planner-core.js:4` | 七个 LocalStorage Key 在同一 Core 内定义 | 需逐个核对读写调用和导出字段 |
| Planner Domain | `src/planner/planner-domain.js:327-359` | normalizeState 要求 schemaVersion=1、plans 数组、completions 对象；规范化后返回 schemaVersion/categories/plans/completions/trash | 需补齐各字段内部结构、类型、必填、默认值及计划记录白名单 |
| Planner 本地偏好 | `workspace-shell.js:10,24`、`i18n.js:3,126` | 当前工作区与语言偏好分别写入独立 Key | 需盘点所有平台/偏好 Key 的读写点 |
| Learning Meetings | `src/learning-meetings/learning-meetings.js:8,231-259` | 使用 `planner:learning_meetings`；读写 localStorage | 需补齐会议记录字段和 JSON/ICS 导入/导出 schema |
| Language Learning | `src/language-learning/language-workspace.js:6-7,62,142-180,189` | 独立 Key 与 pre-v2 backup Key；schema 迁移支持 1 与当前 SCHEMA，读取 V1 时先备份再写新结构 | 需补齐 items/records/notes/settings 字段类型和迁移条件 |
| AI Work Management | `src/ai-management/ai-management-workspace.js:3,17-23` | 独立 Key，SCHEMA=2；有 normalize、valid、JSON backup format/version | 需补齐 tools/categories/settings 字段 schema 与导入保护 |
| Weather / Stock | `src/weather/weather-dashboard.js:3,11-12`；`src/stock/stock-dashboard.js:4,43,47-49` | 分别使用独立缓存 Key | 需记录缓存结构、TTL/失效条件和 API 响应字段 |

## 6. 跨域 API 首轮证据

- Diary：`src/diary/diary.js:18,27`，直接向 Supabase REST RPC 路径发 POST，并传入用户名/密码字段；请求/响应字段与 RPC 签名需继续展开。
- Repository Management：`src/repository-management/repository-management.js:45,55`，通过 Company API 获取认证上下文并发起请求。
- Agent：`src/agent/agent-workspace.js:13`，使用独立 Basic Authorization 调用 Agent API；不使用主系统 ctx.auth。
- Company Business/Records/Website：分别在 `company-business.js:50`、`company-records-workspace.js:102,534`、`company-website.js:41` 调用 Company API；Records 上传另有签名 URL PUT 流程。
- Planner Core：`src/planner/planner-core.js:37-39` 通过自建 Supabase REST 请求封装云端同步；尚需逐项提取 endpoint、RPC、payload 和响应校验。
- Stock：`src/stock/stock-dashboard.js:171` 调用行情 API；Weather：`src/weather/weather-dashboard.js:21` 调用 Open-Meteo。

## 7. 当前 G0 判断

| 条件 | 当前判断 | 原因 |
|---|---|---|
| 10 模块与平台 Owner | 已满足（依据既有登记） | 当前模块注册声明和 Owner 登记表均已统一 |
| 关键 DOM/global/event/调用方向 | 部分完成 | 已确认主要注册、平台事件和 Company 域内部分调用；尚缺完整逐调用清单、DOM 所属/生命周期与全部全局读写点 |
| Key/schema/备份/API 来源可定位 | 部分完成 | 已定位主要 Key、若干 schema 和 API 入口；字段级结构及导入导出/迁移契约不完整 |
| 生产 DB 与源码/部署区分 | 已通过既有只读快照 | 本轮没有重新连接生产环境；既有报告中的线上状态仅为原核验时快照 |
| 未确认项显式标记 | 已满足（报告规则） | 未确认字段不作推断，需继续保持待核验 |

**结论：G0 仍未通过。** 本报告只是代码证据第一轮定位，不足以宣告完整依赖图、完整数据契约或完整 API 契约。

## 8. 下一轮优先项
1. 完成全局对象定义/读写/调用点和 DOM 查询归属台账，尤其 Planner、Company 和平台公共文件。
2. 补齐所有模块存储 Key、字段 schema、备份/导入导出与迁移的真实字段表。
3. 逐条提取 Planner RPC、Diary RPC、Company/Agent/Stock API 请求响应；与既有生产只读快照对照时注明快照日期，不把旧状态称为当前线上状态。
4. 更新 R0 主报告与三个附件，再做 G0 复核。
