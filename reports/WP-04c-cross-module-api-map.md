# WP-04c｜跨模块全局 API 与兼容调用映射报告

- 日期：2026-12-25（JST）
- 工作包：WP-04 主页面整合 / WP-00 盘点补充
- 状态：静态源码映射完成；不属于运行验证

## 目标

明确 Planner Core 与 Platform、业务模块之间仍存在的 window 全局依赖和兼容调用，避免在后续 ES Module 化或 ctx 注入时误删消费者仍在使用的接口。

## 读取范围

- dev/src/planner/planner-core.js
- dev/src/platform/module-registry.js
- dev/src/platform/workspace-shell.js
- dev/src/platform/auth-context.js
- dev/src/platform/entry-flow.js
- dev/src/platform/role-control.js
- Weather、Diary、Learning Meetings、Language Learning、Company 等入口

## 结论

- Planner Core 直接读取 8 类全局能力：PlannerDomain、PlannerI18n、PlannerAuth、AppLogger、PlannerLearningMeetings、PlannerCredentialFields、PlannerHealthCheck、PlannerModules。
- Planner Core 注册为 planner，mount=#app-shell，startNow=true。
- Learning Meetings 暴露 PlannerLearningMeetings，Planner Core 在模块切换时调用 closeWorkspace。
- Language Learning 暴露 LanguageWorkspace 只读 helper；Company 暴露 customers/business/records 三个 part 对象。
- Platform registry 依赖 PlannerWorkspace、PlannerAuth、PlannerCompanyContext、PlannerI18n、AppLogger 组装 ctx；entry-flow 依赖 PlannerCredentialFields 与 PlannerRole。
- 已记录 workspace、language、auth 与 bootstrap 状态事件。

## 实施

新增：
- dev/cross-module-api-map.md

更新：
- dev/module-integration-map.md（补充 Planner 主模块注册信息）
- HANDOFF.md
- tasks/README.md
- tasks/V2-full-development-plan.md
- reports/README.md

## 未执行与限制

- 未做全仓自动化消费者扫描，当前结论只覆盖明确读取的源码范围。
- 未删除或更改任何 window API、事件、认证、权限、数据契约或模块启动逻辑。
- 未运行测试、构建、浏览器验证或发布。
- 不能据此认定跨模块依赖已解耦。

## 下一步

完成全仓消费者扫描与 Planner Core 宿主 DOM 查询清单；根据消费者证据再制定渐进迁移方案。
