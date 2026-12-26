# WP-04a｜Recode 宿主启动生命周期可观测性

- 日期：2026-12-25（JST）
- 工作区：`01ReCode/dev/`
- 状态：代码已写入；未测试、未构建、未运行页面。
- 本批目的：在不改变既有模块加载顺序和业务模块行为的前提下，为独立 Recode 宿主提供可读取的启动状态、逐模块加载记录和失败定位信息。

## 修改

- 更新 `dev/src/platform/app-bootstrap.js`。
- 保留既有启动顺序：i18n、logger、runtime logs、health check、module registry、workspace shell、auth context、Weather、Stock、credential fields、Planner Domain、Planner Core、Diary、Repository Management、role control、entry flow、Learning Meetings、Agent、AI Management、Language Learning、Company。
- 每个导入步骤通过统一的 `loadStep()` 记录模块标识、状态、开始/结束时间、耗时和失败消息。
- 增加只读全局诊断接口 `window.PlannerRecodeBootstrap.getStatus()` / `getSteps()`。
- 增加 `recode-bootstrap-state` 自定义事件，状态快照及步骤数组均冻结，避免消费者直接修改内部记录。
- 顶层状态区分 `pending`、`loading`、`ready`、`failed`；失败时记录错误名称和消息，保留原有控制台错误与页面提示。
- 不改变模块导入路径、模块注册 API、业务模块初始化参数、数据访问、认证、存储或接口契约。

## 兼容与边界

- Planner Domain 仍在加载后赋值给 `window.PlannerDomain`，再加载 Planner Core。
- 不引入新的外部依赖，不访问网络、数据库或真实业务数据。
- 未修改正式 `index.html`、`src/`、Service Worker、缓存清单、构建或部署配置。
- 诊断接口属于 Recode 开发宿主，不应被视为正式应用 API。
- 本批仅增加诊断信息；ES Module 实际执行、DOM 时序、事件订阅者行为均未验证。

## 后续

1. 静态梳理九个业务模块的注册入口、挂载点和 ctx 使用，建立可追溯映射。
2. 在不改变业务流程的前提下补齐宿主导航与模块生命周期交接。
3. Planner Core 继续只读识别可抽离的纯展示/格式化逻辑；存储、同步、认证、备份和迁移仍排除。
4. 集中测试仍按后置计划执行，本批没有运行测试、构建或发布。
