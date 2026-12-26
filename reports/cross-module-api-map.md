# WP-04c｜跨模块全局 API 与兼容调用映射

- 日期：2026-12-25（JST）
- 范围：Planner Core、Platform 与业务模块入口
- 状态：静态源码映射完成；未测试、未构建、未运行页面

## 1. Planner Core 直接读取的全局能力

| 全局对象 | 提供方 | Planner Core 用途 | 后续处理 |
|---|---|---|---|
| window.PlannerDomain | planner-domain.js 由 app-bootstrap 赋值 | 纯规则函数集合 | 保留兼容桥；后续评估改为直接 ES import |
| window.PlannerI18n | platform/i18n.js | 翻译、locale、语言 | 属于 Platform 宿主适配；暂不改 |
| window.PlannerAuth | platform/auth-context.js | 登录态、会话、登录/登出与事件 | 涉及认证语义，保护边界 |
| window.AppLogger | platform/logger.js | 运行日志、启动追踪与错误记录 | 可后续评估 ctx 注入，但需覆盖 Core 全部调用点 |
| window.PlannerLearningMeetings | learning-meetings.js | switchModule 时调用 closeWorkspace() | 当前明确跨模块兼容调用；替换前先设计调用契约 |
| window.PlannerCredentialFields | platform/credential-fields.js | 清理同步密码输入框 | Platform DOM 兼容能力 |
| window.PlannerHealthCheck | platform/health-check.js | 启动健康检查并注入只读检查回调 | 依赖 Core 当前云端会话与请求函数 |
| window.PlannerModules | platform/module-registry.js | 注册 planner 主模块 | 当前 startNow=true，mount=#app-shell |

## 2. 业务模块向外暴露的全局对象

| 全局对象 | 提供模块 | 暴露成员/用途 | 当前观察 |
|---|---|---|---|
| window.PlannerLearningMeetings | Learning Meetings | closeWorkspace、toIcs、normalize、aiPrompt、parseImport | Planner Core 明确调用 closeWorkspace；其余成员可能供历史测试或外部调用 |
| window.LanguageWorkspace | Language Learning | version、schemaVersion、upgrade | 源码注释标记为现有迁移测试读取的只读 helper |
| window.CompanyWebsite | Company | customers part 对象 | Company 初始化后暴露 |
| window.CompanyBusiness | Company | business part 对象 | Company 初始化后暴露 |
| window.CompanyRecords | Company | records part 对象 | Company 初始化后暴露 |

## 3. Platform 内部全局依赖

- entry-flow.js 读取 PlannerCredentialFields 与 PlannerRole。
- module-registry.js 从 PlannerWorkspace、PlannerAuth、PlannerCompanyContext、PlannerI18n、AppLogger 构造 ctx。
- auth-context.js 提供 PlannerAuth，并建立 PlannerCompanyContext 兼容别名。
- workspace-shell.js 提供 PlannerWorkspace，并派发 planner-workspace-change。
- role-control.js 提供 PlannerRole。

这些全局对象构成当前 Platform 模块初始化契约。不能仅根据“ES Module”形式就认为全局耦合已经消失。

## 4. 已确认的跨模块事件

| 事件 | 触发/监听事实 | 说明 |
|---|---|---|
| planner-workspace-change | workspace-shell 派发；module-registry 监听 | 驱动已声明 workspace 的 activate/deactivate |
| planner-language-change | 多个模块与 Planner Core 监听 | 语言变化时刷新文本/视图 |
| planner-auth-change | Diary、Learning Meetings、Repository Management 等监听 | 登录态变化时清理或重新读取状态 |
| recode-bootstrap-state | app-bootstrap 派发 | 开发宿主启动诊断快照 |

## 5. 重要结论与待办

1. Planner Core 仍直接依赖多个 Platform 全局对象；这不等于可以立即全部替换为 ctx，因为 Planner Core 通过 registry startNow 注册，其 init 才接收 ctx，且大量函数在模块级闭包内直接读取 window。
2. Learning Meetings 的 closeWorkspace 是可定位的 Planner → 业务模块直接调用。优先考虑以稳定事件/宿主协调器替代，但必须保留原调用行为和切换顺序，并在集中测试验证。
3. LanguageWorkspace 与 Company 三个全局 part 对象可能服务于历史自动化测试或兼容入口；在明确消费者之前不得删除。
4. Platform 全局依赖属于当前宿主契约。下一阶段可先将只读诊断和非敏感能力以 ctx 方式渐进注入；认证与权限不在本批重构范围。
5. 所有 globalThis/window bridge 的移除均需先有完整仓库级消费者检索与替代路径，不能只改提供方。

## 6. 本批边界

本报告只记录从当前已读取源码中可证明的全局引用、提供方和调用关系；不声称已完成仓库全量消费者扫描。没有修改任何全局 API、事件、模块入口、认证或数据契约。
