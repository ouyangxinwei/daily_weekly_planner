# 模块与平台公共能力责任归属登记表

- 登记日期：2026-12-23
- 适用仓库：`ouyangxinwei/daily_weekly_planner`
- 责任归属：**项目所有者**
- 状态：已由项目所有者确认，作为当前统一责任登记。

## 1. 责任原则

本项目当前采用单一项目责任归属：所有业务模块和平台公共能力的最终责任人统一登记为“项目所有者”。

这表示项目所有者对范围、优先级、设计决策、风险接受、验收和发布承担最终责任；不表示每个模块必须由同一个人亲自完成全部编码。具体执行工作可以在明确任务和授权后交由 AI Agent、开发者或其他协作者完成。

这里的 `owner` 是模块维护责任归属，不是业务数据 owner、数据库记录的 `owner_username`、登录账号或服务端权限。不得将此登记解释为认证或授权规则变化。

## 2. 十个业务模块

| 模块 ID | 模块 | 代码入口 | Owner |
|---|---|---|---|
| `planner` | 慢慢计划 | `src/planner/planner-core.js` | 项目所有者 |
| `weather` | 天气 | `src/weather/weather-dashboard.js` | 项目所有者 |
| `stock` | 股票行情 | `src/stock/stock-dashboard.js` | 项目所有者 |
| `diary` | 开发日记 | `src/diary/diary.js` | 项目所有者 |
| `learning-meetings` | 学习会议 | `src/learning-meetings/learning-meetings.js` | 项目所有者 |
| `language-learning` | 外语学习 | `src/language-learning/language-workspace.js` | 项目所有者 |
| `ai-management` | AI 工作管理 | `src/ai-management/ai-management-workspace.js` | 项目所有者 |
| `company` | 个人公司 | `src/company/company-module.js` | 项目所有者 |
| `repository-management` | 仓库管理 | `src/repository-management/repository-management.js` | 项目所有者 |
| `agent` | Agent 管理 | `src/agent/agent-workspace.js` | 项目所有者 |

以上十个注册调用的 `owner` 字段和对应模块 README 的负责人字段保持一致。

## 3. 平台公共能力

| 平台能力 | 覆盖范围（非穷尽） | Owner |
|---|---|---|
| Main / 页面宿主 | `index.html`、全局 DOM、页面入口、脚本加载顺序 | 项目所有者 |
| 模块注册与生命周期 | `module-registry.js`、注册契约、init/activate/deactivate、ctx 注入 | 项目所有者 |
| Workspace / 导航 | 工作区状态、切换事件、导航容器 | 项目所有者 |
| 认证与会话上下文 | `auth-context.js`、客户端认证上下文、登录/退出事件 | 项目所有者 |
| 国际化 | `i18n.js`、语言状态与语言变更事件 | 项目所有者 |
| 日志与运行诊断 | `logger.js`、运行日志、IndexedDB 日志存储 | 项目所有者 |
| 健康检查与错误报告 | `health-check.js`、模块错误隔离与 reportError | 项目所有者 |
| PWA / 离线能力 | `sw.js`、缓存清单、安装与离线行为 | 项目所有者 |
| 数据备份基础设施 | Planner 备份/恢复入口、通用导入导出边界 | 项目所有者 |
| 服务端集成边界 | Supabase 客户端配置、RPC、Edge Function、Storage 接入契约 | 项目所有者 |
| 工程验证与交付 | 静态校验、Playwright、CI、版本、Pages 发布证据 | 项目所有者 |

## 4. 维护规则

1. 新增模块或平台公共能力时，必须在注册元数据（适用时）、本表和对应模块文档中登记 Owner。
2. 当前统一值为 `项目所有者`。若未来要拆分责任人，必须由项目所有者明确决定，并同步更新代码元数据、模块 README 和本表。
3. Owner 登记不改变模块功能边界、数据所有权、存储 Key/schema、API 契约、数据库权限、认证协议或部署状态。
4. 不得仅因 Owner 相同而推断模块之间可以直接访问彼此 DOM、内部状态或存储。
5. 本表是当前责任归属主记录；其他文档只引用本表，不另行维护冲突名单。

## 5. G0 门禁说明

“所有模块及平台能力有明确 Owner”这一项，在本次登记后可标记为已满足。R0 G0 的整体状态仍不是通过：DOM/global/跨模块调用台账及字段级数据/API 契约仍有待补齐。B1/B2 仍是独立前置缺陷，R5 Planner 存储层拆分继续保持阻塞。
