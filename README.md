# 慢慢计划

个人计划与工作管理 PWA，持续演进为包含学习、资料整理和个人公司业务管理的综合工作区。

- **当前仓库版本：** 10.73.35（以根目录 VERSION 为准）
- **在线入口：** https://ouyangxinwei.github.io/daily_weekly_planner/
- **主要技术形态：** 静态 HTML / CSS / JavaScript，部署到 GitHub Pages，支持 PWA。
- **日常开发分支：** main（唯一日常维护分支）。
- **development：** 暂停维护、暂时保留；不再用于日常开发、测试或同步流程。

> 在线入口可用于访问应用；某个提交是否已部署，以 GitHub Actions 中 GitHub Pages 的实际部署结果为准。

## 从这里开始
> **AI 编码前第一步：** 阅读 [AI 编码行为七项基本规定](docs/ai-coding-behavior-standard.md) 和 [AI 通用协作与编码执行规范](docs/ai-collaboration-standard.md)，再按任务阅读项目专项权威文档。

| 想了解 | 文档 |
|---|---|
| 全部项目文档、专题资料与文档职责 | [文档中心](docs/README.md) |
| 当前项目定位、组成模块和数据边界 | [项目总览](docs/project-overview.md) |
| V2 总体架构目标与渐进重构路线 | [V2 架构设计书](docs/architecture/slowly-planner-v2-architecture.md) · [V2 实施任务书](docs/implementation/slowly-planner-v2-refactoring-taskbook.md) |
| 当前各模块功能和使用行为 | [功能与系统说明](docs/feature_and_system_guide.md) |
| 技术架构、数据结构和关键实现 | [技术手册](docs/technical_manual.md) |
| 部署、更新和故障排查 | [部署与故障排查](docs/deployment_and_troubleshooting.md) |
| 版本需求、设计、验收和交付历史 | [开发历史与历史交付档案](docs/development-history.md) |
| 跨仓库统一代码审查标准 | [REVIEW.md](REVIEW.md) |
| 日常开发规则（只使用 main） | [Git 分支与日常开发规则](docs/git-branching-workflow.md) |
| AI 协作、授权、恢复与 Agent 执行规范 | [AI 通用协作与编码执行规范](docs/ai-collaboration-standard.md) |
| 共同规范库关联机制（L0/L1/L2） | [工程规范治理](docs/engineering/standards-governance.md) |
| Agent 自动化工作流（PLAN.md + run-plan.ps1） | [Agent 工作流实施指南](docs/agent-workflow.md) |
| 当前开发状态与未完成事项 | [未完成事项索引](docs/project-management/pending-work.md) |

## 数据与安全边界

各工作区的数据分区、备份范围和隔离规则见 [项目总览](docs/project-overview.md)。不要把 Supabase service_role 密钥、真实密码或 Token 提交到仓库。

## 版本记录

版本变化维护在中文、English 和日本語 CHANGELOG；完整历史需求、影响分析、验收记录和交付说明集中在 development-history.md。

## 开发协作

日常开发直接在 main 进行，不要求功能分支或 PR；development 暂停维护。修改后按风险验证，未执行的检查必须如实标记。只有确认目标提交对应的 GitHub Pages 部署成功，才能报告已部署。详见 [Git 分支与日常开发规则](docs/git-branching-workflow.md)。
