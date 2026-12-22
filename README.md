# 慢慢计划

个人计划与工作管理 PWA，持续演进为包含学习、资料整理和个人公司业务管理的综合工作区。

- **当前仓库版本：** `10.73.35`（以根目录 `VERSION` 为准）
- **在线入口：** https://ouyangxinwei.github.io/daily_weekly_planner/
- **主要技术形态：** 静态 HTML / CSS / JavaScript，部署到 GitHub Pages，支持 PWA。
- **日常开发分支：** `main`（唯一日常维护分支）。
- **`development`：** 暂停维护、暂时保留；不再用于日常开发、测试或同步流程。

> 在线入口可用于访问应用；某个提交是否已部署，以 GitHub Actions 中 GitHub Pages 的实际部署结果为准。

## 从这里开始
> **AI 编码前第一步：** 阅读 [AI 编码行为七项基本规定](docs/ai-coding-behavior-standard.md) 和 [AI 通用协作与编码执行规范](docs/ai-collaboration-standard.md)，再按任务阅读项目专项权威文档。

| 想了解 | 文档 |
|---|---|
| 全部项目文档、专题资料与文档职责 | [文档中心](docs/README.md) |
| 当前项目定位、组成模块和数据边界 | [项目总览](docs/project-overview.md) |
| **V2 总体架构目标与渐进重构路线** | [V2 架构设计书](docs/architecture/slowly-planner-v2-architecture.md) · [V2 实施任务书](docs/implementation/slowly-planner-v2-refactoring-taskbook.md) · [R0 真实代码基线报告](docs/architecture/architecture-baseline-2026-12-23.md) |
| 当前各模块功能和使用行为 | [功能与系统说明](docs/feature_and_system_guide.md) |
| 版本需求、设计、验收和交付历史 | [开发历史与历史交付档案](docs/development-history.md) |
| 技术架构、数据结构和关键实现 | [技术手册](docs/technical_manual.md) |
| 部署、更新和故障排查 | [部署与故障排查](docs/deployment_and_troubleshooting.md) |
| 跨仓库统一代码审查标准 | [REVIEW.md](REVIEW.md) |
| 日常开发规则（只使用 main） | [Git 分支与日常开发规则](docs/git-branching-workflow.md) |
| **AI 协作、授权、恢复与 Agent 执行规范** | [AI 通用协作与编码执行规范](docs/ai-collaboration-standard.md) |
| 仓库管理模块 | [仓库管理说明](docs/repository-management.md) |
| 五个 Planner 参考仓库迁移评估、未执行原因与安全风险 | [迁移与安全审查记录](docs/repository-migration-and-security-review.md) |
| 当前开发状态与未完成事项 | [未完成事项索引](docs/project-management/pending-work.md) · [Planner Domain 重构专项交接](docs/planner-domain-refactoring-handoff-2026-12-10.md) |
| 既有模块化框架重构交接（历史实施批次） | [总方案与接手步骤](docs/modular-framework-refactoring-handoff-2026-12-10.md) |
| 项目目录结构调查、模块归位和 2026-12-02 暂停点（已归档） | [项目结构评估与整理状态](docs/archive/historical-design/project-structure-assessment.md) · [旧交接快照](docs/archive/old-handoffs/current-handoff.md) |
| 共同规范库关联机制（L0/L1/L2、映射、双向同步与反馈） | [工程规范治理](docs/engineering/standards-governance.md) · [基线审查记录](docs/engineering/ai-coding-standard-audit.md) |
| Agent 自动化工作流（PLAN.md + run-plan.ps1） | [Agent 工作流实施指南](docs/agent-workflow.md) |
| AI Agent 管理、独立调度与文档审查系统（2026-11-28 起暂停；agent-api 与 3 张表已部署） | [AI Agent 系统设计](docs/ai-agent-system.md) |
| 个人公司网站的设计、数据库、API 和阶段记录 | [公司网站开发文档](docs/company-website/README.md) |

## 未来规划

- **ooooMac 浏览器控制中心：** 规划在未来提供页面入口，用于连接个人 Mac mini 上的受控浏览器；当前仅作文档登记，未实现入口、API 对接或认证/网络配置。待 ooooMac 浏览器服务开发并验收后再启动集成。详见[浏览器控制入口未来规划](docs/browser-integration-roadmap.md)。

## 独立项目

- **像素勇者：英语大冒险（Pixel Hero: English Adventure）：** 独立的像素风动作游戏项目，V1.0 策划已确认，尚未开始编码。项目设计、聊天决策记录、未来源码、素材和测试统一保存在 [88WordGame/](88WordGame/README.md)。当前通过个人页面的 `aiTool` 入口进入 AI Tool Guide Japan，再从游戏项目卡片打开[游戏介绍页](88WordGame/index.html)。

## 当前功能概览

- **计划与工作管理：** 周期计划、工作事项、优先级、搜索筛选、分类、归档、回收站、撤销和分页。
- **外语与学习：** 外语任务管理，以及独立的外语学习工作区；学习工作区的数据管理和学习流程见对应文档。
- **整理：** 独立资料列表，用于管理书籍、电子产品、软件/APP、网站等资料。
- **成绩与未来：** 独立工作区入口，承载相应的个人记录与规划功能。
- **个人公司网站：** 客户、项目、任务、业务跟进、业务工作台、经营分析与交付分析，以及交易收支、业务文档和私有附件；业务数据经 `company-api` 保存，附件在私有 Storage，与计划模块数据分离。详见 [公司网站开发文档](docs/company-website/README.md)。
- **AI 工作管理（schema v2）：** 独立 AI 工具资料库，只使用浏览器 LocalStorage 和 JSON 文件备份/恢复，不提供云端同步。详见 [AI 工作管理设计](docs/ai-work-management.md)。
- **开发日记：** 按天记录已经发生的活动、按周回顾；复用现有账号认证，数据独立于计划备份和云端快照。详见 [开发日记](docs/development-diary.md)。
- **仓库管理：** 独立维护 GitHub 仓库清单（Supabase 独立私有表），支持 JSON 预览合并导入/导出；删除或清空只影响管理资料，不删除 GitHub 仓库。部署和验收状态见 [仓库管理说明](docs/repository-management.md)。
- **首页天气看板与美股七巨头行情：** 东京、横滨天气，以及最近交易周的七只美股行情。
- **学习会议：** 页面内管理想参加的学习会议、讲座和展会，支持 AI 解析导入、筛选和 `.ics` 导出；当前只保存在浏览器本地，用 JSON 在设备间迁移，云端方案暂不使用。
- **启动入口与界面模式：** 启动页只有「个人入口」「管理员入口」两张主卡片；「测试画面」是右下角的辅助链接，直接打开 `test-screens.html`（当前只有 [testNisa 演练区](docs/testnisa-lab-preview.md)；新增测试画面时追加到 `TEST_SCREENS` 列表）。个人/管理员选择只调整界面，不授予服务端权限。
- **运行日志与健康检查：** 在当前设备查看诊断信息；日志不作为业务数据上传云端。

天气、股票、学习会议和入口模式的细节见[功能与系统说明](docs/feature_and_system_guide.md)。

## 数据与安全边界

各工作区的数据分区、备份范围和隔离规则见[项目总览：核心数据边界](docs/project-overview.md#核心数据边界)。另外两条提醒：

- 不要把 Supabase `service_role` 密钥、真实密码或 Token 提交到仓库。
- 重要操作前建议先导出 JSON 备份；云端上传/下载行为及覆盖边界以应用提示和技术文档为准。

## 版本记录

简要版本变化分别维护在 [中文 CHANGELOG](CHANGELOG.md)、[English CHANGELOG](CHANGELOG.en.md) 和 [日本語 CHANGELOG](CHANGELOG.ja.md)。完整历史需求、影响分析、验收记录和交付说明集中在 [development-history.md](docs/development-history.md)，不再为每个版本重复创建多份 Markdown 文件。

## Playwright 快速测试

- 学习会议最小冒烟测试：`npm run test:e2e:learning-meetings-smoke`，只运行一个真实浏览器场景，不运行完整 E2E 套件。
- 本地先执行 `npm install` 和 `npx playwright install chromium`；测试会启动本地静态服务器，并生成 `playwright-report/` HTML 报告及 `test-results/` 截图/JSON/失败 Trace。
- GitHub Actions 会在相关文件推送到 `main` 后运行同一测试，并上传 `learning-meetings-smoke-*` 报告制品。报告和截图是本次运行生成的证据，不提交到仓库。
- 当前试点验证页面加载、学习会议工作区显示、非 Popup 结构、导航选中状态及页面错误；不覆盖会议 CRUD、云端同步、生产登录或部署后验收。

## 开发协作

**日常开发直接在 `main` 进行**，不要求功能分支或 PR；`development` 暂停维护。**Claude（包括 Claude Code 会话）所做的代码和文档修改同样直接提交并推送到 `main`**（2026-12-10 用户确认）；旧的 `claude/update-plan` 分支不再作为 Claude 的提交目标。修改后优先在真实页面验证，本地测试和 GitHub Actions 按风险决定，未执行的验证必须如实标记；只有确认目标提交对应的 GitHub Pages 部署成功，才能报告已部署。版本号、CHANGELOG、Release 和缓存版本继续按版本规范维护。详见 [Git 分支与日常开发规则](docs/git-branching-workflow.md)。

> [!WARNING]
> **Agent 测试分支 `feat/agent-plan-steps` 必须保留。**
> 该分支保存了 Agent 工作流（`run-plan.ps1` + Claude Code）首次真实执行 PLAN.md Step 1～5 的结果，用于 Agent 测试和验证留档（提交 `9295d0b`…`54c058c`，见 [Agent 工作流实施指南](docs/agent-workflow.md) 第 15、16 节）。
> - 没有特殊需求不要删除该分支，包括本地和远程；合并到 `main` 后也不按常规自动清理。
> - 确需删除时，必须先获得仓库所有者的明确确认；AI 助手不得自行删除。

> [!CAUTION]
> **永久重构备份分支：`Code_Refactoring_BK261209` 和 `Code_Refactoring_BK261210` 均禁止删除或修改。**
> 两个分支分别保存不同时间点的完整恢复基线；新备份不替代旧备份。重构出现问题时应从备份读取或以其创建新的恢复分支，不得移动、重置或覆盖备份分支。具体提交 SHA、保留规则及 GitHub 服务端保护状态见 [Git 分支与日常开发规则](docs/git-branching-workflow.md)。
