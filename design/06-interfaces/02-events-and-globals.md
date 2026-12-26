# 06-02 事件、全局对象与模块间调用

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `8c6b319`（2026-12-26）
- 注册和生命周期见[模块注册与工作区](../03-platform/01-registry-and-workspace.md)

## 1. 选择哪种方式

| 需要 | 使用 |
|---|---|
| 使用平台能力 | `ctx` |
| 告知其他部分“某事已发生” | 已有的事件 |
| 同一模块内部 | `import` / `export` |
| 业务模块之间直接调用 | 原则上不允许，现有例外见第 4 节 |

不新增通用的事件总线、RPC 层或 SDK。

## 2. 事件

都是 `window` 上的 `CustomEvent`，同步触发。

| 事件 | 发出 | 接收 | `detail` |
|---|---|---|---|
| `planner-cloud-authenticated` | 入口页登录成功 | 入口流程、Company、Diary | 无 |
| `planner-auth-change` | **仅登出** | 入口流程、Company、Diary、学习会议、仓库管理、AI 管理、Agent | 无 |
| `planner-language-change` | 初始化、切换语言 | Planner、健康检查、多数业务模块 | `{ language, locale }` |
| `planner-workspace-change` | 切换工作区 | 模块注册表 | 无 |
| `planner-workspace-entry` | 进入工作区 | 无 | `{ role }` |
| `company-business-tab-change` | Company 切换标签 | Company 记录部分 | `{ tab }` |
| `recode-bootstrap-state` | [启动过程](../02-architecture/02-startup-and-navigation.md) | 无 | 启动状态 |

规则：

- 业务模块不监听 `planner-workspace-change`，改用 `activate`。
- `planner-auth-change` 名称像“登录状态变化”，实际只表示登出。登录成功没有覆盖所有登录方式的通知：在“账号与同步”窗口登录时不发事件。
- 事件名和 `detail` 视为接口，修改前要查清全部接收方。

浏览器的 `storage` 事件只有 AI 管理和 Project Hub 使用，见[存储总表](../05-data/01-storage-map.md)。

## 3. 全局对象

### 平台

| 对象 | 用途 | 模块应使用 |
|---|---|---|
| `PlannerModules` | 注册模块 | 直接调用 `register` |
| `PlannerWorkspace` | 当前工作区 | `ctx.workspace` |
| `PlannerI18n` | 多语言 | `ctx.i18n` |
| `AppLogger` | 日志 | `ctx.reportError`、`ctx.logger` |
| `PlannerAuth` | 登录状态 | `ctx.auth` |
| `PlannerCompanyContext` | `getAuth` 的兼容别名 | 不直接使用；`ctx.auth` 依赖它，**不能删除** |
| `PlannerRole`、`PlannerCredentialFields` | 界面模式、密码框 | 仅入口和 Planner 使用 |
| `PlannerHealthCheck` | 健康检查 | 仅 Planner 启动 |
| `PlannerRecodeBootstrap` | 启动状态 | 仅诊断使用 |

平台还替换了 `window.confirm`，使确认文字先翻译再显示。

### 业务模块

| 对象 | 使用方 |
|---|---|
| `PlannerDomain` | Planner（由启动程序设置） |
| `PlannerLearningMeetings` | Planner、页面测试 |
| `CompanyWebsite`、`CompanyBusiness`、`CompanyRecords` | 页面测试使用 `CompanyBusiness`；模块内部用 `company-parts.js` |
| `LanguageWorkspace` | 目前没有使用方 |

新代码不再增加业务全局对象。

## 4. 跨模块依赖

| 依赖 | 说明 | 目标 |
|---|---|---|
| Planner → 学习会议 | 切换分区时调用 `PlannerLearningMeetings.closeWorkspace()` | 改由宿主导航处理，见 [Planner](../04-modules/01-planner.md) |
| 学习会议 → 宿主导航和日记按钮 | 直接监听挂载点外的 `[id^="workspace-"]` 按钮和 `#module-diary`，并设置后者的 `aria-pressed` | 改由宿主导航处理 |
| 云端模块 → Planner | `getAuth()` 每次都通过 Planner 读取连接配置 | 见下 |
| 健康检查 → Planner | 由 Planner 传入 Key 名和请求函数 | 各模块自行提供检查 |

### `getAuth()` 的隐藏依赖

Company、Diary、Repository Management 取得账号时，实际过程是：

```text
ctx.auth.getAuth() → PlannerCompanyContext → PlannerAuth
  → Planner 的 getCloudConfig()
     → 读取页面输入框 #sync-url、#sync-key
     → 不合格则抛出错误
     → 合格则写入 personal-planner:supabase-config:v1
```

一次读取会依赖 Planner 的页面元素，并且**每次都写一次存储**。用户在同步窗口中改了地址但没有保存，也会立即生效。

目标是由平台保存连接配置，读取时没有副作用。这涉及认证和配置，须单独批准；在此之前保持现状，不能删除 `#sync-url` 和 `#sync-key`。

## 5. 接口变更规则

1. 先搜索代码、测试和脚本中的全部使用方。
2. 只增加字段时，保持旧使用方可用；改名或删除时，新旧并存到使用方全部更新。
3. 前端隐藏入口不是权限控制，服务端必须自行验证。
4. 源码中的接口与线上部署分别核对，不能互相代替。
5. 需要逐项登记时，使用[数据与接口契约模板](../templates/data-interface-contract-template.md)。
