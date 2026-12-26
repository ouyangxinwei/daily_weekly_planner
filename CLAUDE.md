# 慢慢计划项目级 AI 指令

> 本文件是 AI / Agent 接手本仓库时的强制入口与规则索引。具体执行细则以链接的权威文档为准，不在此复制维护第二套完整规范。

## 1. 开始任何任务前

1. 阅读 [AI 编码行为七项基本规定](docs/ai-coding-behavior-standard.md)，并遵守其中链接的共同规范库 L0 权威正文。
2. 阅读 [AI 通用协作与编码执行规范](docs/ai-collaboration-standard.md)，确认任务分级、授权边界、验证、交付和中断恢复要求。
3. 根据任务读取对应的产品、架构、技术、数据、安全和模块专项文档；不得仅凭聊天摘要或历史交接推断当前实现。
4. 检查最新 main、当前分支、工作区、目标文件和依赖；遵循 [Git 分支与日常开发规则](docs/git-branching-workflow.md)。
5. 明确本次目标、非目标、允许修改范围和完成标准。发现重要歧义或高风险事项时先询问，不猜测授权。

## 2. 项目最高约束

- 用户明确决定和当前批准的权威文档优先；历史记录、提案和 AI 建议不能自动成为当前要求。
- **V2.1 架构设计基线保持冻结。** 规范升级不代表架构开发授权；R0～R7、B1/B2 及其他开发批次均须项目所有者另行批准。
- **原地替换（2026-12-26）。** 根目录是重构版代码，旧代码只在备份分支 `Code_Refactoring_BK261226`。推送 `main` 即上线，所有者批准前不推送。完整规定见 [重构总览](docs/rebuild/README.md)。
- 不得擅自改变业务规则、模块边界、数据所有权、LocalStorage / IndexedDB Key、schema、备份格式、接口、认证或权限含义。
- 不得擅自写入生产数据库、修改 RLS / RPC / Edge Function、部署后端、修改密钥或执行可能破坏真实数据的操作。
- 优先复用现有代码、配置、数据和公共能力；只做任务要求的最小必要修改。
- 不修改 .env、真实凭据或与本次任务无关的用户文件；不删除未知用途的文件和辅助脚本。
- 用户没有回复不等于授权。高风险、不可逆、付费或对外操作必须先取得明确批准。

## 3. 开发与验证

- 修改前先简述计划；范围清楚且用户已明确授权直接执行时，可小步实施，不重复请求确认。
- 先调查、必要时复现，再修改；发现范围扩大或设计冲突时暂停受影响部分。
- 按变更风险选择验证，不要求每次都运行完整测试。低风险文档修改通常检查 Diff、Markdown 和链接即可。
- 页面和交互变更按项目规则优先进行真实页面/手动验证；测试未运行必须标记“未执行”，失败必须保留真实结果。
- 审核实际 Diff 和证据，不以 Agent 自述代替；区分测试通过、审核通过、用户验收和部署成功。
- 报告修改文件、文档/行为变化、验证证据、未验证事项、风险及下一步。

## 4. Git、发布和 Agent 实验

- 日常文档、代码、修复和版本维护直接在最新 main 进行；不自行创建日常功能分支或 PR。
- 永久备份分支及受保护的 Agent 实验分支按 [Git 分支与日常开发规则](docs/git-branching-workflow.md) 保留，禁止清理或重置。
- commit / push 不等于部署；只有核实目标提交对应的 Pages 部署成功，才能报告已部署。
- PLAN 五步实验仅在用户明确要求执行该实验时启动；普通开发、修复、重构和文档任务不得自动运行脚本或套用实验流程。
- PLAN 实验的命令、Worker 权限、脚本约束、恢复和实验分支规则，以 [Agent 工作流实施指南](docs/agent-workflow.md) 为唯一详细依据。
- Master / Worker 的通用拆分、隔离、Diff 审查和最小权限要求，以 [AI 通用协作与编码执行规范](docs/ai-collaboration-standard.md) 为准。

## 5. 规范入口

| 主题 | 权威文档 |
|---|---|
| L0 核心行为 | [AI 编码行为七项基本规定](docs/ai-coding-behavior-standard.md) |
| 项目级协作、授权、Agent、恢复和交付 | [AI 通用协作与编码执行规范](docs/ai-collaboration-standard.md) |
| 分支、验证、Actions、部署和版本 | [Git 分支与日常开发规则](docs/git-branching-workflow.md) |
| PLAN 五步 Agent 实验 | [Agent 工作流实施指南](docs/agent-workflow.md) |
| 规范映射与跨仓库同步 | [工程规范治理](docs/engineering/standards-governance.md) |
| V2.1 架构基线 | [V2 总体架构设计书](docs/architecture/slowly-planner-v2-architecture.md) · [V2.1 实施任务书](docs/implementation/slowly-planner-v2-refactoring-taskbook.md) |
| **设计与重构记录** | [重构总览](docs/rebuild/README.md) · [设计索引](design/README.md) · [工程规范](standards/README.md) · [测试说明](tests/README.md) |
