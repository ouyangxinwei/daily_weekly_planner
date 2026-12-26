# WP-04b｜业务模块注册、挂载与生命周期映射报告

- 日期：2026-12-25（JST）
- 工作包：WP-04 主页面整合 / WP-00 盘点补充
- 状态：静态源码映射完成；不属于运行验证

## 本轮目标

根据当前 Recode 开发工作区源码，建立模块注册 id、挂载 selector、workspace 绑定、生命周期 hook、ctx 能力与 bootstrap 顺序的单一索引。避免后续主页面整合依赖猜测，也避免为了统一而改变现有模块行为。

## 读取范围

- dev/src/platform/module-registry.js
- dev/src/platform/workspace-shell.js
- dev/src/platform/shared/workspaces.js
- dev/src/platform/app-bootstrap.js
- dev/index.html
- Weather、Stock、Diary、Repository Management、Agent、AI Management、Learning Meetings、Language Learning、Company 各入口文件
- Company shared/company-context.js

## 关键结论

1. Registry 的 ctx 当前由 id、root、i18n、logger、workspace、auth、reportError 构成；list() 不暴露 ctx。
2. Workspace 集合为 plan、language、company、ai。只有 Weather、Stock、AI Management、Language Learning、Company 在注册时声明 workspace。
3. Diary、Repository Management、Learning Meetings、Agent 没有声明 workspace；其当前显示/关闭由各自页面按钮、dialog、内部事件和兼容调用控制。不能把“未声明”直接当成遗漏。
4. Weather 仍是 IIFE，具备 registry 注册路径与 DOMReady/立即启动的 legacy fallback；其他已读取入口采用 ES Module。
5. Company 通过单一入口按 customers → business → records 顺序初始化，并将 ctx 放入 company-context，保持 parts 间共享。
6. Learning Meetings 继续向 window 暴露 PlannerLearningMeetings.closeWorkspace，Planner Core 存在跨模块兼容依赖；替换前须完整梳理调用者。
7. Bootstrap 顺序已登记，但未在真实浏览器验证动态 import、挂载节点、事件时序和重复监听。

## 本轮变更

新增：
- dev/module-integration-map.md：模块注册、挂载、workspace、ctx、bootstrap 和风险清单。

更新：
- dev/src/platform/README.md：链接模块整合映射。
- HANDOFF.md：记录 WP-04b 当前结论与下一批入口。
- tasks/README.md：登记 WP-04b。
- tasks/V2-full-development-plan.md：补充 WP-04b 进度。
- reports/README.md：登记本报告。

## 未执行

- 未修改业务模块代码或注册定义。
- 未修改正式源码、正式入口、Service Worker、构建或部署配置。
- 未运行测试、构建、页面或浏览器验证。
- 未访问数据库、Supabase、真实业务数据或远程 API。
- 不代表模块接入或主页面整合已完成。

## 后续建议

先建立 Planner Core 跨模块全局调用清单和模块宿主 DOM 查询清单；在此基础上继续完成不改变业务行为的独立重构。Workspace hook 补齐、Weather IIFE 转换以及 dialog 生命周期行为均留待单独审查和后续集中测试。
