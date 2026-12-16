# 慢慢计划 V2 总体架构设计书

- 版本：V2.0-Draft（架构基线）
- 日期：2026-12-16
- 状态：**总体目标与路线已形成；具体接口和每阶段实现须经 R0/R1 核验后冻结**
- 适用范围：`daily_weekly_planner` Web/PWA 主应用、个人工作区、管理工作区、平台公共能力及后端接口
- 当前代码基线：`main`，审查时 HEAD 为 `fb687af2c9c0292d33cf3c054811996993ca3a70`
- 配套任务书：[V2 重构实施任务书](../implementation/slowly-planner-v2-refactoring-taskbook.md)

> 本文定义目标架构，不代表当前代码已经达到该架构。本文中的模块清单、数据键和接口为静态代码审查所得基线；数据库清单包含历史快照。实施前必须按任务书 R0 重新核验，发现差异先更新基线，不得把推断写成事实。

## 1. 背景与目标

慢慢计划已从计划清单发展为包含计划、外语学习、开发日记、学习会议、AI 工作管理、公司业务、仓库管理、Agent、天气和行情等能力的综合工作区。当前已具备模块注册、工作区入口、部分独立样式/脚本和独立数据分区，但 Main 页面、全局对象、DOM、Planner Core、认证上下文和事件仍形成跨模块依赖。

V2 的目标不是简单把文件搬入不同文件夹，也不是立即微服务化，而是建立：

**模块化单体平台（Modular Monolith）+ 现有模块边界逐步清晰化 + 必要时支持跨技术栈接入。**

必须同时满足：

1. 完整应用模式：用户从统一入口进入，平台加载并协调各模块。
2. 模块边界清晰：逐步明确模块的页面、数据和职责归属，优先沿用现有模块注册表、生命周期和 ctx，不为架构形式而重写。
3. 保持现有应用、URL、用户数据、备份和云端同步能力，逐模块整理内部实现，尽量不改变用户可见行为。
4. 跨技术栈接入作为长期能力：只有出现真实需求时，才定义相应公开契约和技术适配，不预先建设通用 SDK/RPC。
5. 数据归属清晰：每个业务域明确唯一数据所有者；平台只提供现有共享基础能力，不越权读取或改写模块私有数据。

## 2. 非目标与约束

- 不在 V2 起步阶段拆成微服务或要求每个模块独立部署。
- 不要求每个模块独立 Git 仓库；可继续在同一仓库按模块维护。
- 不一次性重写所有模块，不因架构整洁而改变用户可见业务行为。
- 不以 iframe 作为默认模块隔离手段；独立 URL/路由优先，iframe 仅作为可选嵌入适配器。
- 不在未经数据迁移设计、备份验证和用户授权时修改生产数据库、RLS、认证或现有云端数据。
- 不把当前原生 HTML/CSS/JS 技术选型作为未来模块的强制要求。
- 不让模块直接依赖 Main 的 DOM、其他模块的 LocalStorage Key、内部 JS 全局变量或内部文件路径。

现有 `main` 为日常开发分支；永久备份分支 `Code_Refactoring_BK261209` 和 `Code_Refactoring_BK261210` 只读且不得删除或移动。遵循 [Git 分支规则](../git-branching-workflow.md)。

## 3. 当前基线概览

### 3.1 当前业务模块

当前注册表及代码盘点识别出以下十个模块（模块名称和目录以代码为准）：

| 模块 | 主要实现入口 | 当前数据/服务特征 | V2 归属建议 |
|---|---|---|---|
| Planner | `src/planner/*` | 七分区、本地存储、云端快照、备份与跨分区操作 | Personal |
| 外语学习 | `src/language-learning/*` | 独立 LocalStorage、独立 JSON schema | Personal |
| 开发日记 | `src/diary/*` | 云端 RPC、无业务本地持久化 | Personal |
| 学习会议 | `src/learning-meetings/*` | 本地会议数据、JSON/ICS 导入导出；云端路由为预留/需复核 | Personal |
| AI 工作管理 | `src/ai-management/*` | 独立 LocalStorage、JSON 备份；云端快照需按当前实现核验 | Personal |
| 仓库管理 | `src/repository-management/*` | Company API / 独立云端数据 | Management（建议） |
| Agent | `src/agent/*` | Agent API、任务/运行/步骤数据 | Management |
| Weather | `src/weather/*` | 独立缓存、Open-Meteo | Personal |
| Stock | `src/stock/*` | 独立缓存、行情 Edge Function | Personal |
| Company | `src/company/*` | Company API、业务表、Storage | Personal；内部作为一个业务域 |

Personal/Management 是平台导航与授权域，不是数据表名，也不是安全边界本身。页面上隐藏入口不等于服务端授权。Company 是否对个人入口或管理入口开放，应由产品权限决策单独确定。

当前还存在管理工作台、账号/角色、系统维护、日志、健康检查、版本/测试等平台或管理能力；它们不应为了凑齐“十个模块”而强行视作独立业务模块。完整依赖矩阵见[附件 A](appendices/module-dependency-matrix.md)。

### 3.2 当前主要耦合

- Planner Core 同时承担业务逻辑、跨分区协调、搜索/移动、备份/同步和应用级协调，并直接调用学习会议关闭、凭据字段清理、健康检查、日志及认证配置等外部能力。
- Company 内部 Website、Business、Records 通过全局对象和自定义事件交互，部分组件存在启动顺序依赖。
- 多个模块仍可回退到 `window` 全局对象，例如 i18n、认证、日志、工作区和模块注册表；注入的 ctx 并未完全成为唯一依赖入口。
- 多个模块通过全局 `document.querySelector/getElementById` 操作 DOM；`ctx.root` 尚未形成强制边界。
- Main 的 `index.html` 承载业务 DOM、管理员 DOM、弹窗、样式和脚本入口；管理员子工作区还会搬移页面节点。
- 全局 CustomEvent 缺少统一版本化 payload、发布者/订阅者和兼容规则。
- 当前注册表提供模块化接入基础，但生命周期、能力声明、错误处理、权限和独立启动约束仍不完整。

以上是架构风险归纳，不代表每条耦合都必须通过同一种技术消除。逐项位置和优先级见附件 A。

## 4. V2 目标逻辑架构

```text
Application
├── Main / App Shell
│   ├── Landing & Navigation
│   ├── Workspace Selector
│   └── Module Launcher
├── Platform
│   ├── Module Host / Registry / Lifecycle
│   ├── Authentication & Authorization
│   ├── Configuration
│   ├── Logging & Diagnostics
│   ├── i18n / Theme
│   ├── Event Bus / Contract Validator
│   └── Shared UI primitives (optional)
├── Modules
│   ├── Personal
│   │   ├── Planner
│   │   ├── Language Learning
│   │   ├── Diary
│   │   ├── Learning Meetings
│   │   ├── AI Work Management
│   │   ├── Company (pending product boundary)
│   │   ├── Weather
│   │   └── Stock
│   └── Management
│       ├── Repository Management
│       ├── Agent Management
│       └── System / Operations modules (as separately justified)
├── Contracts
│   ├── Module Manifest & Lifecycle
│   ├── API (OpenAPI)
│   ├── Data Schemas (JSON Schema)
│   ├── Events
│   └── Error Model
├── Backend Adapters / APIs
├── Infrastructure (PWA, deployment, observability)
└── Tests & Documentation
```

这是逻辑职责图，不是要求立即按此目录移动现有文件。先建立边界和契约，再按风险逐步归位。Main 只负责整体介绍、导航、工作区入口、模块发现和启动，不承载业务页面、业务规则、模块数据访问或模块间业务协调。

## 5. 模块边界整理标准

当前阶段不要求业务模块具备独立 URL、独立部署或脱离 Main 单独运行。模块整理以现有应用可以稳定运行、职责和依赖清晰为目标。

一个模块达到本阶段的“边界整理就绪”标准，应满足：

1. **页面归属明确**：模块页面结构、样式和脚本的归属清楚；不为搬迁而改变现有 DOM 结构和用户流程。
2. **依赖可追踪**：优先通过现有注册表、生命周期和 ctx 获取共享能力；遗留全局对象逐步记录和收敛，不一次性替换。
3. **数据边界明确**：模块数据的 owner、存储 Key、schema、导入导出和同步行为有记录。
4. **跨模块调用可解释**：明确调用方、接收方和数据；优先使用已有接口或事件，不另建 Event Bus。
5. **可单独验证**：每批整理均有针对该模块的手动操作清单和必要的自动化辅助检查。
6. **集成行为不变**：仍由当前 Main 和注册表正常加载，现有 URL、入口和用户操作保持兼容。

独立 URL、独立部署、跨技术栈实现属于未来可选能力。只有出现明确产品需求、且单独评估收益和迁移成本后，才另行立项。

## 6. 模块契约设计

### 6.1 Module Manifest

如现有注册表需要补充机器可读 Manifest，应以当前实际 module-registry.js、ctx 和模块入口为基础，先记录最小必要字段。Manifest 不是本轮必须新增的通用框架；示例中的入口使用相对路径，不要求独立 URL。

```json
{
  "id": "language-learning",
  "name": "Language Learning",
  "version": "1.0.0",
  "contractVersion": "1",
  "domain": "personal",
  "entry": "./language-learning.js",
  "integration": ["existing-app"],
  "capabilities": ["auth.optional", "storage.local", "i18n"],
  "dataSchemas": ["language-learning.v2"],
  "permissions": ["language-learning.read", "language-learning.write"]
}
```

字段为概念示例，正式 JSON Schema、必填/可选字段和兼容策略在 R1 产出前不得视为冻结接口。Manifest 不得包含密码、Token 或密钥。

### 6.2 生命周期接口

当前以 module-registry.js 已有的 init/activate/deactivate、ctx 和错误隔离为基准。先把现有输入、输出、调用时机、重复调用和失败行为记录清楚；不另造 register/createContext/mount/unmount 生命周期体系。只有现有机制确实无法支持某个已批准需求时，才提出最小扩展。

### 6.3 能力接口与依赖注入

优先沿用现有 ctx 已提供的能力及其真实调用方式。平台共享范围暂定为模块注册/生命周期、认证上下文、日志、多语言和工作区切换；主题等已有能力按现状记录，不借本次重构扩张 Platform。暂不新增通用 Storage SDK、API SDK、Event Bus 或配置框架。认证改造另行评估，本轮不改变登录协议。

模块不得接收或保存真实账号密码、Supabase service_role、服务端密钥或长期 Token。当前认证上下文存在密码暴露面，需作为独立安全工作处理；V2 不以简单改名或包装全局对象视为解决。

### 6.4 跨技术栈通信

- 当前 Company API 等服务调用可能跨域，不能笼统描述为“同源 API”；以实际 endpoint、origin 和调用方式为准。
- 现阶段只盘点真实使用的 HTTP/RPC/Edge Function 接口，不要求统一改造成 OpenAPI。
- 现有 CustomEvent 仅 6 个，先维护事件台账（名称、发布者、接收者、payload）；不建设 Event Bus 或通用 envelope。
- 现有跨模块调用优先保持兼容，逐批明确边界；不以禁止所有全局调用为由一次性大规模改写。
- 不引入 iframe 通信、通用 RPC 或 SDK，除非未来存在已批准的跨技术栈集成需求。

正式契约只从现有实际调用中提取最小必要内容，不为“未来可能性”过度设计。

## 7. 数据所有权与存储策略

- 每个模块拥有自己的业务实体、schema 版本、迁移和备份规则。
- 平台可提供 Storage Adapter、认证和 API 客户端，但不得把业务数据集中到 Main。
- LocalStorage、IndexedDB、REST/Supabase 的当前使用方式先按模块记录，不要求本轮全部抽象成可替换 Adapter。
- 当前未监听 storage 事件的模块在多标签页下可能出现整块数据覆盖；在解决前，避免同一数据域同时在多个标签页编辑，并在存储层拆分前复核风险。
- 模块间共享数据必须通过 API/事件或明确的只读投影；写入权始终归数据所有者。
- 跨模块搜索/报表通过平台查询服务或各模块公开查询 API 聚合，不由 Planner Core 私自遍历所有模块的私有存储。
- 导入/导出必须声明 format、schemaVersion、模块 ID、导出时间和校验规则；导入必须支持预览、冲突处理和失败回滚。
- 迁移采用 expand → migrate → verify → switch → contract；旧 Key 和旧格式至少保留到回滚窗口结束。
- 不把历史数据库快照当作当前生产数据库事实。生产表、RPC、RLS、Edge Function 与 Storage 的状态必须在相应实施阶段只读核验。

当前数据 Key、schema 和备份差异见[附件 B](appendices/data-ownership-inventory.md)。

## 8. Planner 专项目标

Planner 是风险最高、历史兼容面最大的业务域。当前七分区为：

- `personal-planner:v1`
- `personal-work:v1`
- `personal-language:v1`
- `personal-organizer:v1`
- `personal-results:v1`
- `personal-future:v1`
- `personal-memo:v1`

虽然数据 Key 分开，Planner Core 仍承担七分区搜索、记录移动、备忘迁移、整体备份和云端同步协调。**七个分区仍属于同一个 Planner 业务域**，不能把“七个 Key”误判成“七个独立模块”。Planner Domain 已在 `src/planner/planner-domain.js` 拆出，本轮不重复拆分 Domain。

Planner 后续只按必要职责逐步整理：存储读写、备份导出/单分区导入、云端同步、跨分区搜索和界面协调。保留现有七个 Key、schema、业务规则和跨分区能力；不拆成七个独立模块，不增加整体备份导入。

## 9. 安全与权限

- Personal/Management 只是产品分组，服务端授权必须按 permission/resource/action 检查。
- Main 的入口隐藏和客户端角色字段仅用于界面，不构成安全控制。
- 模块只能获得最小必要能力；权限声明不等于授权通过。
- API、RPC、Edge Function 必须在服务端验证会话和资源权限。
- 禁止把真实密码、service_role、长期 Token 或签名 URL 放入 LocalStorage、日志、URL、备份或 Git。
- 认证重构独立评估；未完成服务端兼容验证前不得更换登录协议或批量修改认证上下文。
- 事件、日志和错误信息必须脱敏。

## 10. 渐进迁移策略

采用修订后的 R0～R7 阶段路线，详细任务、交付物和门禁见[实施任务书](../implementation/slowly-planner-v2-refactoring-taskbook.md)。

- R0：按最新 main 核验基线、备份/导入导出、模块 owner、事件和数据 Key。
- R1：记录并校准现有 ctx、注册表、生命周期、6 个事件和 Planner 数据格式；不建设通用契约框架。
- R2：取消独立阶段；Main 随模块整理逐步减少业务 DOM，不做一次性瘦身。
- R3：Weather 内部结构归位试点，不增加独立 URL。
- R4：低耦合模块逐个内部整理，先 Stock、AI 工作管理、学习会议和外语学习，再处理其他模块。
- R5：B1/B2 独立修复完成后，Planner 再按存储、备份、同步等职责渐进拆分；七分区保持一个业务域。
- R6：只整理 Planner 与 iOS 的共享数据格式契约，不以新框架重写外语学习。
- R7：各批次持续手动验收，最后进行一次全流程回归和文档交付。

阶段不要求连续无停顿执行；每阶段可在用户审阅、开发者技术意见和验收门禁处暂停。

## 11. 架构决策记录

| ID | 决策 | 理由/限制 |
|---|---|---|
| ADR-01 | 采用模块化单体，不直接微服务化 | 控制部署、运维和数据迁移成本 |
| ADR-02 | Main 随模块整理逐步减少业务 DOM | 避免一次性大规模迁移风险 |
| ADR-03 | 当前不要求模块独立 URL | 独立运行是未来可选能力，不扩大本轮范围 |
| ADR-04 | 先记录现有接口和数据格式 | 只有真实跨栈需求出现后再确定 OpenAPI/JSON Schema 范围 |
| ADR-05 | 数据所有权归模块 | 防止共享存储造成隐性耦合 |
| ADR-06 | Planner 渐进拆分 | 保护现有数据与业务行为 |
| ADR-07 | 服务端授权优先于 UI 角色 | 防止客户端越权 |
| ADR-08 | R0/R1 完成前不冻结具体接口 | 先用现有代码和真实调用校准契约 |

## 12. 现行文档关系与维护规则

- 本文是 V2 总体目标架构的主文档。
- [V2 重构实施任务书](../implementation/slowly-planner-v2-refactoring-taskbook.md)是阶段顺序、交付物和验收门禁的权威入口。
- 三份附件分别记录模块依赖、数据归属、API/RPC/Edge Function 盘点。
- 既有 `modular-framework-*`、`planner-domain-*` 文档保留为已实施批次、历史决策和代码交接证据；其中与 V2 目标不一致的部分，不再单独作为未来最终架构标准。实际完成状态以代码和验收证据为准。
- 任何修改先检查代码与真实数据状态；文档不替代代码审查、生产只读核验或用户授权。
