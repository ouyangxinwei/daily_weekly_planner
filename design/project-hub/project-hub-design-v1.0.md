# Project Hub｜正式开发设计书 v1.0

- 文档编号：PH-DESIGN-001
- 版本：1.0
- 日期：2026-12-25（JST）
- 状态：设计基线；追加功能实施依据（2026-12-25 方向更正）
- 所属项目：daily_weekly_planner / 慢慢计划
- 实施位置：仓库根目录 `index.html`、`project-hub.html` 与 `src/project-hub/`
- 代码边界：允许增加 Project Hub；不得重构或改变既有 Planner 业务逻辑、数据契约和其他模块行为
- 修订：2026-12-25～26 按当前代码更正了实施位置、入口和文件结构；功能和数据约定不变。从 Project Hub 返回主应用的登录问题见[登录与入口](../03-platform/02-auth-and-entry.md)第 4 节

## 1. 项目目标

在慢慢计划中增加一个独立的一级业务模块 Project Hub（项目中心），集中登记、组织和追踪用户拥有或计划开发的 APP、Game 等工程。

Project Hub 管理的是“项目注册信息”，不是所有项目的源代码。每个登记项目可以：
- 尚未创建任何 GitHub 仓库，仅作为一个想法或空项目登记；
- 对应一个独立 GitHub 仓库；
- 对应共享 GitHub 仓库中的一个独立工程目录。

项目数量不设业务上限。项目中心必须允许大量 planned 状态的空项目存在，不要求登记后立即创建仓库或开始开发。

### 1.1 本期明确范围

- 首期项目类型：APP、GAME。
- 项目编号/默认仓库名采用精确大小写格式：
  - `ooooApp01`、`ooooApp02`、`ooooApp03`……
  - `ooooGame01`、`ooooGame02`、`ooooGame03`……
- APP 与 Game 使用各自独立的连续编号序列。
- 一个项目对应一个稳定、永久、不重复的 Project ID。
- 同时支持独立仓库和共享仓库目录两种存储位置。
- 页面以 JSON 数据模型驱动，支持 JSON 导入、导出和校验。
- 本期使用浏览器本地持久化，不引入云端同步或 GitHub 写入权限。

### 1.2 非目标

本期不实施：
- 自动创建 GitHub 仓库、自动创建分支或自动推送代码；
- 直接读取 GitHub 私有仓库、Issues、Pull Requests、Actions 或提交记录；
- 项目内部任务管理、工时管理、版本发布管理；
- Supabase 表、RLS、RPC、Edge Function 或认证改造；
- 跨设备自动同步；
- 修改现有 Planner 存储结构、Key、数据格式或 B1/B2 门禁；
- 除新增 `project-hub.html`、在 `index.html` 增加入口、在 `sw.js` 登记新文件外，修改其他页面、入口、构建和部署流程。

## 2. 术语与编号规则

| 名称 | 定义 | 示例 |
|---|---|---|
| Project ID | 项目永久标识，创建后不可修改 | `ooooApp01` |
| Project Type | 项目类别 | `app` / `game` |
| Display Name | 页面展示名称，可编辑 | `OOOO APP 01` |
| Standalone Repository | 项目拥有独立 GitHub 仓库 | 仓库名默认 `ooooApp01` |
| Monorepo Project | 项目位于共享仓库的独立子目录 | `projects/games/ooooGame01` |
| Project Path | 项目在共享仓库内的相对目录 | `games/ooooGame01` |

### 2.1 编号生成

1. APP 和 GAME 分别维护 next number。
2. 首个 APP 为 `ooooApp01`；首个 GAME 为 `ooooGame01`。
3. 序号至少两位补零；达到 100 后自然变为 `ooooApp100`，不截断、不循环。
4. ID 大小写敏感，必须严格保留 `ooooApp` 和 `ooooGame` 的大小写。
5. 项目 ID 创建后不可编辑；显示名称可以修改。
6. 归档或删除项目后，编号不回收、不复用。为避免误操作，MVP 仅提供归档，不提供物理删除。
7. 导入 JSON 时必须检查 ID 唯一性、类别与 ID 前缀一致性、编号计数器不倒退。

### 2.2 仓库命名

- 独立仓库默认建议使用与 Project ID 完全一致的仓库名，例如 `ooooApp01`。
- GitHub 仓库名可以由用户手动填写；系统不假设仓库已经存在。
- 共享仓库由多个项目共用，仓库名不要求等于项目 ID；每个项目必须填写唯一的相对 projectPath。
- 一个共享仓库中不能有两个项目指向同一个 projectPath。

## 3. 项目生命周期与状态

状态枚举：

| 状态值 | 中文 | 定义 |
|---|---|---|
| `planned` | 规划中 | 已登记，尚未建立工程 |
| `initialized` | 已初始化 | 工程目录或仓库已建立 |
| `active` | 开发中 | 当前正在开发 |
| `paused` | 已暂停 | 暂停推进，但保留项目 |
| `completed` | 已完成 | 达到当前项目完成目标 |
| `archived` | 已归档 | 不再作为活跃项目，记录保留 |

允许状态变更：
- planned → initialized / paused / archived
- initialized → active / paused / archived
- active → paused / completed / archived
- paused → planned / initialized / active / archived
- completed → active / archived
- archived → planned / initialized / active（用户显式恢复）

状态只是项目中心的管理状态，不自动推断 GitHub 仓库是否存在，也不调用外部服务。

## 4. 仓库关联模型

项目的 repository 字段允许为 null，代表尚未关联仓库。

### 4.1 独立仓库

`repository.mode = "standalone"`

- 一个项目对应一个 GitHub 仓库。
- 必须记录 owner、repository name、URL、default branch 和 visibility。
- projectPath 必须为空。
- URL 仅作为导航链接，不代表系统验证过仓库存在或当前用户有权限。

### 4.2 共享仓库

`repository.mode = "monorepo"`

- 多个项目可以关联同一个 GitHub 仓库。
- 每个项目必须记录非空 projectPath，使用相对路径，不以斜杠开头、不包含 `..` 路径穿越。
- 同一 repository URL 下 projectPath 必须唯一。
- URL 指向共享仓库；项目详情页同时展示仓库链接和项目目录路径。
- 本期不执行目录创建、移动或仓库迁移。

### 4.3 仓库状态与可见性

- visibility：`public` / `private` / `unknown`。
- defaultBranch：默认 `main`，用户可编辑。
- 仓库未创建时 repository 为 null；不要用虚构 URL 占位。
- 仓库 URL 必须是 HTTPS GitHub URL；不允许在 URL、备注或日志中存储 Token。

## 5. JSON 数据契约

### 5.1 权威数据文件

- Schema：`design/project-hub/schemas/project-registry.schema.json`
- 示例：`design/project-hub/examples/project-registry.example.json`
- 页面运行时的数据源：Project Hub registry 对象。
- JSON 导入/导出是跨设备迁移和备份的标准交换格式。

### 5.2 根对象字段

| 字段 | 类型 | 说明 |
|---|---|---|
| schemaVersion | string | JSON 数据结构版本，当前 `1.0.0` |
| registryId | string | 固定注册表标识，默认 `personal-project-hub` |
| revision | integer | 每次成功写入递增 |
| updatedAt | date-time | 最近一次成功写入时间 |
| numbering.nextApp | integer | 下一个 APP 序号 |
| numbering.nextGame | integer | 下一个 GAME 序号 |
| projects | array | 项目记录数组 |

### 5.3 Project 字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---:|---|
| id | string | 是 | 永久 ID，如 `ooooApp01` |
| type | enum | 是 | `app` / `game` |
| name | string | 是 | 可编辑显示名称，默认等于 id |
| description | string | 否 | 项目简介 |
| status | enum | 是 | 第 3 节状态 |
| repository | object/null | 是 | 仓库关联；尚未关联时为 null |
| techStack | string[] | 是 | 技术栈标签 |
| tags | string[] | 是 | 自定义标签 |
| priority | enum | 是 | `low` / `normal` / `high` |
| createdAt | date-time | 是 | 创建时间 |
| updatedAt | date-time | 是 | 修改时间 |
| notes | string | 是 | 备注 |

所有项目必须满足：
- id 唯一且与 type 前缀一致；
- createdAt 不晚于 updatedAt；
- repository 为 monorepo 时 projectPath 非空；
- repository 为 standalone 时 projectPath 为空；
- 同一共享仓库的 projectPath 不重复；
- numbering 的 next 值大于当前对应类别所有已登记编号；
- 项目归档不删除记录，不回收编号。

Schema 采用 JSON Schema Draft 2020-12。页面导入必须先通过 Schema 校验，再进行跨记录业务校验；两层均通过后才允许写入。

## 6. 目标目录结构

以下为 Project Hub 的目录结构；优先复用现有页面样式、主题和语言服务，不改变 Planner 核心模块结构。

```text
daily_weekly_planner/
├── index.html                              # 页面上方的“项目管理中心”入口
├── project-hub.html                        # Project Hub 独立页面
└── src/
    └── project-hub/
        ├── project-hub-page.js              # 页面入口
        ├── project-hub-list.js              # 列表与筛选
        ├── project-hub-editor.js            # 新建和编辑窗口
        ├── project-hub-files.js             # 导入导出
        ├── project-hub-text.js              # 三种语言的文字
        ├── project-hub-errors.js            # 错误提示
        ├── project-hub-service.js            # 注册表业务操作
        ├── project-hub-storage.js            # LocalStorage adapter
        ├── project-hub-validation.js         # Schema/业务规则校验
        └── project-hub.css                   # 页面样式

design/project-hub/                          # 设计书、Schema 与示例，仅作规范资料
```

小文件可以合并，但不得把所有业务、存储、校验和页面逻辑堆在单一超大文件中。页面只调用模块 service；storage adapter 不操作 DOM；validation 不写入存储。

## 7. 页面与交互结构

Project Hub 是慢慢计划个人入口中的独立页面，与现有计划、工作、外语等功能并列；不是管理员专属页面，也不是新的服务端权限角色。为避免侵入 Planner Core 的固定 MODULE_KEYS、状态缓存和既有存储切换流程，本期采用独立页面路由，而不是注册为 Planner Core 内部数据模块。

### 7.1 页面区块

1. **页面头部**
   - 标题 Project Hub / 项目中心。
   - 新建项目按钮。
   - JSON 导入、JSON 导出入口。
2. **概览卡片**
   - 全部项目数。
   - 开发中数量。
   - 规划中数量。
   - 已归档数量。
3. **筛选与搜索**
   - 类型：全部 / APP / GAME。
   - 状态筛选。
   - 仓库模式：未关联 / 独立仓库 / 共享仓库。
   - 关键词搜索：ID、名称、简介、标签。
   - 排序：最近更新、创建时间、ID、优先级。
4. **项目列表**
   - 显示 ID、名称、类型、状态、优先级、仓库模式、更新时间。
   - 点击项目进入详情。
   - 提供编辑、归档和恢复操作。
5. **项目详情**
   - 基本资料、状态、优先级、技术栈、标签、备注。
   - 仓库关联信息和打开 GitHub 按钮。
   - 共享仓库额外显示 projectPath。
   - 显示创建和更新时间。
6. **新建/编辑表单**
   - 新建时先选 APP 或 GAME，再生成下一个 ID。
   - ID 只读；名称默认等于 ID，可编辑。
   - 仓库可选择“暂不关联 / 独立仓库 / 共享仓库”。
   - 共享仓库表单要求仓库 URL 与项目目录。
7. **JSON 数据管理**
   - 导出当前完整注册表 JSON。
   - 导入时显示文件信息、项目数量、ID 冲突、schema 错误和业务校验错误。
   - 导入默认采用“整体替换”，必须二次确认；写入前要求用户先导出现有数据备份。
   - 导入失败不修改当前数据。
   - 本期不实现自动合并和云端同步。

### 7.2 页面导航与模块接入

- `index.html` 页面上方的“项目管理中心”按钮是唯一入口，在新标签页打开同源的 `./project-hub.html`；模块栏有意不放“项目中心”按钮（所有者 2026-12-26 决定）。
- 新增独立页面 `project-hub.html`，提供返回慢慢计划的入口；项目中心可通过 URL 直接打开。
- 页面加载 `src/project-hub/project-hub-page.js`（它引入 `src/platform/i18n.js`）；页面结构写在 `project-hub.html` 的 `<main class="ph-shell">` 中，没有单独的入口文件。
- 不把 Project Hub 注册到现有 Module Registry，不修改 Planner Core 的 MODULE_KEYS、moduleCache、switchModule 或 Cloud partitions。
- 不扩展现有 workspace enum，不修改 registry、ctx、auth、workspace 或全局 API 契约。
- 项目中心页面只操作自身 DOM；通过同源 LocalStorage 与慢慢计划其他页面共享浏览器存储空间，但使用完全独立的专属 Key。
- 不把项目中心挂到管理员入口；它是个人项目管理页面。现有入口登录和权限行为保持不变；前端入口隐藏不构成数据安全边界。
- 页面必须支持中文、英文、日文和深色/浅色主题；实现时优先复用现有 i18n/主题能力，但不得为此改变既有全局契约。

## 8. 数据持久化方案

### 8.1 第一阶段：浏览器 LocalStorage

- 唯一 Key：`planner:project-hub:registry:v1`。
- 存储完整 JSON registry，不拆分成多个互不一致的 Key。
- 每次变更先在内存中生成候选 registry，执行 schema + 业务校验，再一次性 JSON.stringify 并写入。
- 写入成功后才更新页面状态；写入失败时保留旧数据并明确提示。
- revision 每次成功写入加 1；updatedAt 更新为当前时间。
- 页面启动时读取并校验；损坏数据不得静默覆盖，显示恢复提示并允许导出/人工恢复。
- 首次访问且无数据时创建空注册表：两个 next number 均为 1，projects 为空。
- 不将真实凭据、Token 或 Secret 写入注册表。

### 8.2 已知限制

- LocalStorage 只在当前浏览器配置文件中持久化，不自动跨设备同步。
- 清理浏览器站点数据可能导致数据丢失；用户应定期导出 JSON 备份。
- 本期不写 GitHub 仓库中的 JSON 文件；GitHub Pages 静态网页没有安全的仓库写权限。
- 本期不把项目中心数据写入 Planner 现有存储域，不复用或改变 Planner 既有 Key。
- 本期不接入 Supabase，不新增 API/RPC/Edge Function，不更改 B1/B2。

### 8.3 后续扩展门槛

跨设备同步可以在未来单独设计为服务端持久化，但必须另行批准数据 owner、认证、权限、冲突策略、备份、迁移和安全方案。GitHub 自动建仓功能必须通过可信服务端或受控连接器执行，禁止把 GitHub Token 放在浏览器代码、LocalStorage、JSON 或日志中。

## 9. 模块接口建议

模块内部接口建议：

- `createProject(input)`：生成 ID、创建项目。
- `updateProject(id, patch)`：更新可编辑字段，禁止修改 id/type/createdAt。
- `archiveProject(id)`：归档。
- `restoreProject(id)`：恢复归档项目。
- `getProject(id)`：读取单项。
- `listProjects(filters)`：筛选、搜索和排序。
- `exportRegistry()`：生成完整 JSON。
- `validateImport(payload)`：Schema + 业务校验，返回结构化错误。
- `replaceRegistry(payload)`：仅在校验通过并经用户确认后整体替换。
- `getRegistrySummary()`：返回概览统计。

这些是模块内部 service 的建议接口，不是新增全局 API 或跨模块 API。页面不得直接修改 registry 对象。

## 10. 错误处理与安全

- JSON 文件格式错误、schema 错误、ID 重复、类别前缀不匹配、仓库路径冲突均应显示可定位错误。
- LocalStorage 不可用、配额不足或写入异常时，不清空现有数据。
- 外部 GitHub 链接使用 HTTPS；新窗口打开时设置 noopener/noreferrer。
- 不允许把用户输入直接拼接为 HTML；动态内容使用安全 DOM 文本写入。
- 不保存 GitHub Token、密码、API Secret 或其他凭据。
- 归档替代物理删除；本期不提供批量清空。
- 导入整体替换必须先备份并二次确认；导入失败保持原 registry 不变。

## 11. 验收标准

### A. 编号与注册

- [ ] 新建第一个 APP 得到 `ooooApp01`。
- [ ] 再建 APP 得到 `ooooApp02`；新建第一个 GAME 得到 `ooooGame01`。
- [ ] APP 与 GAME 序列独立递增。
- [ ] 序号 99 后得到 100，不截断。
- [ ] ID 不可编辑；归档后编号不复用。
- [ ] 新建项目时不要求填写仓库地址。

### B. 两种仓库模式

- [ ] 独立仓库可关联一个 GitHub URL，projectPath 为空。
- [ ] 共享仓库可关联同一个仓库 URL，但每个项目 projectPath 不同。
- [ ] 同一仓库目录不能被两个项目重复占用。
- [ ] repository 为 null 的空项目可正常保存和展示。
- [ ] GitHub 链接可打开；系统不伪称已验证仓库权限或存在性。

### C. 页面功能

- [ ] 项目列表、详情、新建、编辑、归档、恢复正常。
- [ ] 类型、状态、仓库模式、关键词筛选正常。
- [ ] 概览统计与当前 registry 一致。
- [ ] 手机宽度、桌面宽度、深色/浅色和 zh/en/ja 显示正常。
- [ ] 从项目中心切换到其他 Planner 模块，再切回时状态和页面行为正确。

### D. JSON 与持久化

- [ ] 首次访问创建合法空 registry。
- [ ] 页面刷新后项目数据仍存在。
- [ ] 导出 JSON 可通过所附 Schema 校验。
- [ ] 合法 JSON 导入成功；无效 JSON 导入被拒绝。
- [ ] 重复 ID、错误前缀、编号倒退、共享目录冲突均被拒绝。
- [ ] 导入前有备份提示和二次确认。
- [ ] 导入失败、写入失败或数据损坏时不静默覆盖旧数据。
- [ ] LocalStorage Key 与 Planner 既有 Key 完全隔离。

### E. 架构与保护边界

- [ ] 模块位于 `src/project-hub/`，独立页面为根目录 `project-hub.html`。
- [ ] `index.html` 仅增加个人工作区入口；既有 Planner 业务逻辑和存储契约不变。
- [ ] 不新增 Supabase/API/RPC/Edge Function 或认证权限变更。
- [ ] 不引入 GitHub Token 或任何长期凭据。
- [ ] 不改变现有 workspace enum、ctx 契约和其他模块业务行为。
- [ ] 未执行的测试、构建、部署必须如实标记为未执行。

## 12. 实施批次

| 批次 | 内容 | 产物 |
|---|---|---|
| PH-01 | 目录、模块入口、数据模型、校验和本地存储 | Project Hub 基础模块 |
| PH-02 | 项目列表、筛选、概览和详情 | 可浏览项目 |
| PH-03 | 新建、编辑、归档、恢复 | 项目生命周期管理 |
| PH-04 | JSON 导入、导出和恢复提示 | 数据迁移与备份 |
| PH-05 | 个人入口接入、i18n、主题和响应式完善 | 可操作功能 |

开发遵循“优先开发、集中测试”的既有工作方式；本设计书的验收清单是最终集中验收标准，不表示当前已测试。功能代码写在仓库根目录。

## 13. 设计决策记录

| 编号 | 决策 | 结果 |
|---|---|---|
| ADR-PH-01 | 项目编号 | `ooooApp01` / `ooooGame01`，大小写固定，类别独立计数 |
| ADR-PH-02 | 仓库组织 | 独立仓库与共享仓库目录并存 |
| ADR-PH-03 | 空项目 | 允许 repository=null，先登记后建仓 |
| ADR-PH-04 | 首期数据持久化 | LocalStorage + JSON 导入导出 |
| ADR-PH-05 | 云同步与自动建仓 | 不在首期范围，另行设计批准 |
| ADR-PH-06 | 代码隔离 | 新增 Project Hub；既有 Planner 核心逻辑与数据契约保持不变 |
