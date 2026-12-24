# 01ReCode｜慢慢计划重构工作区
- 状态：工作区已建立；仅文档与目录约定，不代表代码重构已获批。
- 当前正式源码仍在仓库现有路径；目标工作区为 `dev/src/`，当前不复制、不迁移正式源码。

## 目的
组织后续重构设计、实现、规范、任务和证据。目标遵循 V2.1：保持现有产品行为、数据兼容和安全边界，渐进整理模块化单体。

## 目录职责
| 路径 | 职责 |
|---|---|
| `design/` | 实施架构、模块、数据、接口与迁移设计 |
| `dev/src/` | 经批准批次的新实现源码；不自动成为运行时入口 |
| `standards/` | 重构工作区的工程、架构、测试、AI、安全规范 |
| `tasks/` | 获批任务、依赖、状态和交接 |
| `reports/` | 审核、测试、迁移和验收证据索引 |

Git 不跟踪空目录；`dev/src/` 在首个获批实现文件进入时自然建立。不得复制整个 `src/` 作为备份。Git 提交和受保护备份分支才是恢复依据。

## 权威来源
- [V2.1 总体架构](../docs/architecture/slowly-planner-v2-architecture.md)
- [V2.1 实施任务书](../docs/implementation/slowly-planner-v2-refactoring-taskbook.md)
- [R0 基线报告](../docs/architecture/architecture-baseline-2026-12-23.md)
- [R0 G0 剩余核验计划](../docs/architecture/r0-g0-completion-plan-2026-12-23.md)
- [Owner 登记](../docs/architecture/ownership-register.md)
- [项目级 AI 指令](../CLAUDE.md)、[AI 行为规范](../docs/ai-coding-behavior-standard.md)、[AI 协作规范](../docs/ai-collaboration-standard.md)

本目录只补充实施设计，不复制上述权威文档。发生冲突时以项目所有者最新决定和现有权威文件为准。

## 源码双轨原则
1. 现有正式源码继续在原路径维护；dev/src 不接入运行时。
2. 每个迁移批次说明旧/新实现、入口切换、数据兼容、回滚点和验收证据。
3. 未获批不得接入生产入口、构建流程、PWA 缓存或部署。
4. 并存期间必须明确唯一生效实现，禁止双写或形成两个无主正式实现。

## 当前门禁
- V2.1 设计基线保持 Frozen。
- R0 G0 尚未通过；DOM/global/调用方向及字段级数据/API 契约仍待补齐。
- B1/B2 必须独立修复、验证并经项目所有者手动验收，之后才可讨论 Planner 存储层拆分。
- `dev/src/` 模块代码整理已获 2026-12-23 专项授权；该授权不等于 R1–R7 全阶段获批。R1–R7 各阶段仍须按任务书另行明确授权。
- 2026-12-23 项目所有者授权：重构代码可直接在 `dev/src/` 开发，优先开发、集中测试；截至 2026-12-25，9 个模块代码整理完成、尚未完成集中测试；Planner 未开始。正式代码不动，切换正式系统另行批准。规则与进度见 [dev/README.md](dev/README.md)。
- 不得擅改业务规则、数据 Key/schema、备份、接口、认证、权限、RLS、RPC、Edge Function 或生产数据。

## 版本治理
规范初始版本 v0.1。纯文字澄清可修订当前版本；改变强制义务或验收门槛须发布新版本并保留旧版。任务卡记录设计与规范版本。
