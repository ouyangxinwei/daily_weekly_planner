# 01ReCode 报告与证据索引
未来重构批次的审核、测试、迁移和验收报告可在本目录建立索引。报告须标注目标提交、环境、执行时间、证据来源和未覆盖项。

当前 R0 权威报告仍保留在既有路径，避免重复维护：
- [R0 真实代码基线报告](../../docs/architecture/architecture-baseline-2026-12-23.md)
- [R0 G0 剩余核验计划](../../docs/architecture/r0-g0-completion-plan-2026-12-23.md)
- [模块依赖与耦合矩阵](../../docs/architecture/appendices/module-dependency-matrix.md)
- [数据所有权与存储清单](../../docs/architecture/appendices/data-ownership-inventory.md)
- [API/RPC/Edge Function 与事件清单](../../docs/architecture/appendices/module-api-inventory.md)

不复制上述报告全文；新增报告保持唯一权威文件，并在此链接。

## 重构交接报告
- [WP00 全项目代码重构交接报告](2026-12-25-refactor-handoff-WP00.md)：只读盘点、规范评估与下一步（2026-12-25）。
- [WP00 仓库全量结构与范围清单](WP00-repository-scope-inventory.md)：基于完整 Git tree 的 552 个文件结构统计与初步边界分类；不代表逐文件语义审核已完成。

## 核验进度报告
- [R0-G0-001 进度报告 01](R0-G0-001-progress-01.md)：首轮静态定位（历史）。
- [R0-G0-001 进度报告 02](R0-G0-001-progress-02.md)：源码台账、设计对照、剩余缺口与 G0 判断（当前）。

- [WP-01c：独立 Recode 开发宿主页与 Planner Core 迁入](WP-01c-recode-host-and-planner-core.md)

- [WP-06b：Planner Domain 职责拆分](WP-06b-planner-domain-split.md)

- [WP-04a：Recode 宿主启动生命周期可观测性](WP-04a-recode-bootstrap-observability.md)

- [WP-06c：Planner 日期格式化纯函数抽离](WP-06c-planner-formatters.md)

- [WP-03d / WP-06d：模块生命周期诊断与 Planner HTML 转义复用](WP-03d-06d-module-lifecycle-and-html-reuse.md)

- [WP-03e：共享 DOM 构造复用](WP-03e-shared-dom-construction.md)

- [WP-06e：Planner 本地日期格式化纯函数](WP-06e-planner-local-date-formatter.md)

- [WP-06f：Planner 日期显示与版本号纯函数](WP-06f-planner-display-formatters.md)

- [WP-04b：业务模块注册、挂载与生命周期映射](WP-04b-module-integration-map.md)

- [WP-04c：跨模块全局 API 与兼容调用映射](WP-04c-cross-module-api-map.md)

- [WP-06g：Planner 版本履历解析与问候文案纯函数抽离](WP-06g-planner-release-and-greeting-formatters.md)

- [WP-06h：Planner 模块显示名称抽离](WP-06h-planner-module-display-labels.md)

- [WP-06i：Planner 模块文案替换规则抽离](WP-06i-planner-module-copy-formatter.md)

- [WP-06j：Planner 同步时间显示格式化抽离](WP-06j-planner-sync-timestamp-formatter.md)

- [WP-03f：Repository Management 卡片 DOM 构造复用](WP-03f-repository-card-dom-reuse.md)

- [WP-03g：Diary 日期显示格式化抽离](WP-03g-diary-date-display-formatter.md)

- [WP-03h：Stock View 共享 DOM 构造器复用](WP-03h-stock-view-shared-dom-reuse.md)

- [WP-03i：Company 共享 DOM 工厂复用](WP-03i-company-shared-dom-factory-reuse.md)

- [WP-02c：运行日志面板复用共享 DOM 工厂](WP-02c-runtime-log-viewer-shared-dom-reuse.md)

- [WP-02d：健康检查面板复用共享 DOM 工厂](WP-02d-health-check-shared-dom-reuse.md)
