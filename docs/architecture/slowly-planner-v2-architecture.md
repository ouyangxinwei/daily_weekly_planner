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

**模块化单体平台（Modular Monolith）+ 模块独立运行能力 + 跨技术栈接入能力。**

必须同时满足：

1. 完整应用模式：用户从统一入口进入，平台加载并协调各模块。
2. 独立模块模式：模块可单独开发、启动、测试和运行，不要求先启动 Main，也不依赖 Main 的业务 DOM。
3. 跨技术栈模式：模块可采用原生 JS、React、Vue、其他 Web 技术，未来也可由独立客户端实现；通过稳定公开契约接入，而非共享内部对象。
4. 渐进迁移：保留现有应用、URL、用户数据、备份和云端同步能力，逐模块替换内部实现。
5. 数据归属清晰：每个业务域明确唯一数据所有者；平台只提供通用能力，不越权读取或改写模块私有数据。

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
| Company | `src/company/*` | Company API、业务表、Storage | Personal/Management 待产品确认；内部作为一个业务域 |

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

## 5. 模块独立性标准

一个模块只有同时满足以下条件，才可标记为“V2 独立运行就绪”：

1. **独立入口**：有独立 URL/启动入口；不要求 Main 页面先加载。
2. **独立页面**：页面 DOM 和样式由模块拥有，不从 Main 移动节点或依赖固定外部 DOM ID。
3. **独立依赖**：仅依赖公开平台 SDK/契约；不读取其他模块内部全局对象或文件。
4. **独立数据边界**：拥有自己的数据模型、存储适配器、schema 版本和迁移策略。
5. **服务依赖显式化**：认证、日志、配置、i18n 等通过能力接口注入；独立模式可使用本地/测试适配器。
6. **可独立测试**：可单独执行单元/集成/页面测试，不必启动整个 Main。
7. **可集成**：通过 Manifest 被完整应用发现并加载，不能因独立运行而复制一套业务实现。
8. **可替换**：内部实现可换技术栈，外部契约和数据兼容策略不随实现语言改变。

“独立运行”不意味着完全离线或没有外部服务；若模块依赖登录或云端 API，必须清楚声明并提供独立登录/认证适配方式。

## 6. 模块契约设计

### 6.1 Module Manifest

每个模块提供机器可读 Manifest，建议字段：

```json
{
  "id": "language-learning",
  "name": "Language Learning",
  "version": "1.0.0",
  "contractVersion": "1",
  "domain": "personal",
  "entry": "/modules/language-learning/",
  "standalone": true,
  "integration": ["app-shell"],
  "capabilities": ["auth.optional", "storage.local", "i18n"],
  "dataSchemas": ["language-learning.v2"],
  "permissions": ["language-learning.read", "language-learning.write"]
}
```

字段为概念示例，正式 JSON Schema、必填/可选字段和兼容策略在 R1 产出前不得视为冻结接口。Manifest 不得包含密码、Token 或密钥。

### 6.2 生命周期接口

统一生命周期建议：

- `register(manifest)`：登记模块元数据。
- `createContext(services)`：创建模块运行上下文。
- `mount(root, context)`：挂载到指定根节点。
- `activate(context)` / `deactivate(context)`：可选的激活与停用。
- `unmount(context)`：仅在确认资源释放、安全和现有模块兼容后启用；不能假设当前所有模块已支持销毁。

每个生命周期方法必须定义输入、输出、超时、失败处理和重复调用语义。模块初始化失败不得静默吞掉，也不得阻断其他无关模块。

### 6.3 能力接口与依赖注入

模块只请求它声明需要的能力，例如：

- `auth.getSession()`：获取不含密码的会话身份/短期访问凭据。
- `auth.hasPermission(permission)`：查询授权结果；最终授权必须由后端再次验证。
- `storage.createAdapter(namespace, schema)`：创建模块自己的存储适配器。
- `api.request(contract, input)`：访问明确的 API 契约。
- `events.publish/subscribe(eventType, payload)`：跨模块事件。
- `logger.info/warn/error(event)`：结构化脱敏日志。
- `i18n.t(key, params)`、`config.get(key)`：平台基础能力。

模块不得接收或保存真实账号密码、Supabase service_role、服务端密钥或长期 Token。当前认证上下文存在密码暴露面，需作为独立安全工作处理；V2 不以简单改名或包装全局对象视为解决。

### 6.4 跨技术栈通信

- 默认使用同源 HTTP(S) JSON API，接口以 OpenAPI 描述。
- 数据交换使用 JSON Schema 定义版本、必填字段、枚举、约束和迁移。
- 事件采用版本化 envelope，例如 `{type, version, eventId, occurredAt, producer, payload}`。
- API 错误使用稳定的 `code`、`message`、`retryable`、`details` 字段；不得把内部堆栈或密钥返回前端。
- 不跨模块直接调用内部 JS 方法，不共享对方 LocalStorage Key，不通过 DOM 事件传递未定义对象。
- iframe + `postMessage` 只作为隔离嵌入选项；必须验证 origin、消息 schema、请求关联 ID 和权限，不能作为默认模块 API。

正式契约应先从现有实际使用场景抽取最小集合，不为“未来可能性”设计过度复杂的 RPC 框架。

## 7. 数据所有权与存储策略

- 每个模块拥有自己的业务实体、schema 版本、迁移和备份规则。
- 平台可提供 Storage Adapter、认证和 API 客户端，但不得把业务数据集中到 Main。
- LocalStorage、IndexedDB、REST/Supabase 均属于可替换 Adapter；模块业务层不直接绑定具体存储 SDK。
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

虽然数据 Key 分开，Planner Core 仍承担七分区搜索、记录移动、备忘迁移、整体备份和云端同步协调。V2 应按以下职责拆分，而非先拆文件名：

1. Domain：实体、分类、周期/完成规则、归档/回收站规则。
2. Application：用户用例与事务协调。
3. Repository：七分区存储读写与版本迁移。
4. Backup/Restore：单模块和整体备份格式、校验、预览、恢复。
5. Sync：云端分区读写、时间戳和覆盖保护。
6. Search：跨分区索引与查询接口。
7. Navigation/Presentation：模块入口、列表、表单和 UI 状态。
8. Platform Adapter：认证、日志、健康检查、i18n 等外部能力适配。

必须保留旧数据 Key、schemaVersion、分类、完成记录、回收站、归档、周期行为、计划移动、全局搜索、单模块 JSON 备份、整体备份、云端分区和冲突保护。每一步都先加兼容层，再逐步迁移；禁止先删旧 Core 再重写。

## 9. 安全与权限

- Personal/Management 只是产品分组，服务端授权必须按 permission/resource/action 检查。
- Main 的入口隐藏和客户端角色字段仅用于界面，不构成安全控制。
- 模块只能获得最小必要能力；权限声明不等于授权通过。
- API、RPC、Edge Function 必须在服务端验证会话和资源权限。
- 禁止把真实密码、service_role、长期 Token 或签名 URL 放入 LocalStorage、日志、URL、备份或 Git。
- 认证重构独立评估；未完成服务端兼容验证前不得更换登录协议或批量修改认证上下文。
- 事件、日志和错误信息必须脱敏。

## 10. 渐进迁移策略

采用 R0～R7 阶段路线，详细任务、交付物和门禁见[实施任务书](../implementation/slowly-planner-v2-refactoring-taskbook.md)。

- R0：基线核验与风险冻结。
- R1：模块 Manifest、生命周期、API、数据、事件和错误契约。
- R2：Main 瘦身，成为真正 App Shell。
- R3：Weather 独立运行试点。
- R4：低耦合模块逐个迁移。
- R5：Planner Core 分层并逐步拆分七分区。
- R6：跨技术栈模块试点（建议外语学习）。
- R7：全系统兼容、权限、PWA、测试、回滚和验收。

阶段不要求连续无停顿执行；每阶段可在用户审阅、开发者技术意见和验收门禁处暂停。

## 11. 架构决策记录

| ID | 决策 | 理由/限制 |
|---|---|---|
| ADR-01 | 采用模块化单体，不直接微服务化 | 控制部署、运维和数据迁移成本 |
| ADR-02 | Main 只做 App Shell | 避免 Main 变成业务耦合中心 |
| ADR-03 | 模块独立 URL 优先，iframe 非默认 | 易调试、易测试、跨技术栈更自然 |
| ADR-04 | API/JSON Schema/OpenAPI 作为跨栈契约 | 不依赖 JS 对象和框架 |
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
