# 慢慢计划

个人计划与工作管理 PWA，持续演进为包含学习、资料整理和个人公司业务管理的综合工作区。

- **当前仓库版本：** `10.73.35`（以根目录 `VERSION` 为准）
- **在线入口：** https://ouyangxinwei.github.io/daily_weekly_planner/
- **主要技术形态：** 静态 HTML / CSS / JavaScript，部署到 GitHub Pages，支持 PWA。
- **日常开发分支：** `main`（唯一日常维护分支）。
- **`development`：** 暂停维护、暂时保留；不再用于日常开发、测试或同步流程。

> 在线入口可用于访问应用；某个提交是否已部署，以 GitHub Actions 中 GitHub Pages 的实际部署结果为准。

## 从这里开始
| 编码前第一步 | [AI 编码行为七项基本规定](docs/ai-coding-behavior-standard.md)（每次编码前必读） |

| 想了解 | 文档 |
|---|---|
| 全部项目文档、专题资料与文档职责 | [文档中心](docs/README.md) |
| 当前项目定位、组成模块和数据边界 | [项目总览](docs/project-overview.md) |
| 当前各模块功能和使用行为 | [功能与系统说明](docs/feature_and_system_guide.md) |
| 版本需求、设计、验收和交付历史 | [开发历史与历史交付档案](docs/development-history.md) |
| 技术架构、数据结构和关键实现 | [技术手册](docs/technical_manual.md) |
| 部署、更新和故障排查 | [部署与故障排查](docs/deployment_and_troubleshooting.md) |
| AI 编码行为（编码前必读） | [AI 编码行为七项基本规定](docs/ai-coding-behavior-standard.md) |
| AI 协作开发约定 | [AI 编码行为七项基本规定](docs/ai-coding-behavior-standard.md)（含项目协作、数据安全和交付验证约定） |
| 跨仓库统一代码审查标准 | [REVIEW.md](REVIEW.md) |
| 日常开发规则（只使用 main） | [Git 分支与日常开发规则](docs/git-branching-workflow.md) |
| 仓库管理模块 | [仓库管理说明](docs/repository-management.md) |
| 当前开发状态 | [未完成事项索引](docs/project-management/pending-work.md) · [Planner Domain 重构专项交接](docs/planner-domain-refactoring-handoff-2026-12-10.md) |
| 项目目录结构调查、模块归位和 2026-12-02 暂停点（已归档） | [项目结构评估与整理状态](docs/archive/historical-design/project-structure-assessment.md) · [旧交接快照](docs/archive/old-handoffs/current-handoff.md) |
| 未完成事项总表 | [未完成事项与恢复入口](docs/project-management/pending-work.md) |
| 共同规范库关联机制（L0/L1/L2、映射、双向同步与反馈） | [工程规范治理](docs/engineering/standards-governance.md) · [基线审查记录](docs/engineering/ai-coding-standard-audit.md) |
| Agent 自动化工作流（PLAN.md + run-plan.ps1） | [Agent 工作流实施指南](docs/agent-workflow.md) |
| AI Agent 管理、独立调度与文档审查系统设计 | [AI Agent 系统设计](docs/ai-agent-system.md) |
| 个人公司网站的设计、数据库、API 和阶段记录 | [公司网站开发文档](docs/company-website/README.md) |

## 当前功能概览

- **计划与工作管理：** 周期计划、工作事项、优先级、搜索筛选、分类、归档、回收站、撤销和分页。
- **外语与学习：** 外语任务管理，以及独立的外语学习工作区；学习工作区的数据管理和学习流程见对应文档。
- **整理：** 独立资料列表，用于管理书籍、电子产品、软件/APP、网站等资料。
- **成绩与未来：** 独立工作区入口，承载相应的个人记录与规划功能。
- **个人公司网站：** 客户、项目、任务和业务跟进管理，业务总览/待办/概况/趋势、经营决策、收支贡献、客户关系健康和项目交付分析工作台，以及交易收支、业务文档和私有附件（Phase 3-B-A V10.59.0 已合并；当前新增 Phase 3-D-A 项目交付分析 V10.66.0）；业务数据通过 `company-api` 保存到 Supabase 的 `company_records`，附件保存在私有 Storage，与计划模块数据分离。
- **AI 工作管理（schema v2）：** 独立 AI 工具资料库，支持工具资料、1～5 星综合评分、搜索筛选、官网点击计数和 JSON 导入/导出；按当前决定仅使用浏览器 LocalStorage 与 JSON 文件进行备份/恢复，不提供 Supabase 云端同步。仓库中保留的旧云端表/API 仅为历史遗留，不属于当前功能路径。详见 [AI 工作管理设计](docs/ai-work-management.md)。
- **开发日记：** 独立记录已经发生的活动，支持日/周浏览、空白日回顾、历史补记、编辑、删除、标题/详情/标签搜索（最多 50 条）和固定分类筛选；复用现有账号认证，日记数据独立于计划 JSON 备份和云端快照。详细设计与生产迁移记录见 [开发日记 V1](docs/development-diary.md)。
- **仓库管理（V10.70.0）：** 独立维护 GitHub 仓库清单，支持手动 CRUD、分类/状态/优先级/特殊标记/备注、筛选统计、JSON 预览合并导入/导出、一键清空云端清单（二次确认，不删除 GitHub 仓库或原始备份），以及 GitHub 全量提取提示词。数据保存在 Supabase 独立私有表；本次复用既有 API，无新增 migration 或 Edge Function 部署。详见 [仓库管理说明](docs/repository-management.md)。
- **首页天气看板：** 东京与横滨天气信息，细节见[功能与系统说明](docs/feature_and_system_guide.md)中的天气看板详细说明。
- **学习会议（V10.73.20）：** 第一排「学习会议」作为正式模块入口，点击后在页面主体内切换显示，不再弹出 Popup；记录想参加的学习会议、讲座和展会；支持手动录入、AI 解析助手（选择月份并粘贴活动信息 → 复制提示词给 AI → 粘贴返回的 JSON，只导入所选月份内的活动）、按形式/费用/地域筛选和导出 `.ics`（加入 Google 日历等，时间按日本时间）。**当前为本地手动维护：** 数据保存在当前浏览器（localStorage），通过「导出 JSON 备份」「导入 JSON 文件」在设备间迁移，不经过 company-api、不进入计划备份或云端快照。云端方案（Supabase 表 `learning_meetings_data` + company-api `/learning-meetings`）保留在仓库中暂不使用。 详见[功能与系统说明](docs/feature_and_system_guide.md)中的学习会议详细说明。
- **启动入口与界面模式（V10.73.35）：** 启动页以「个人入口」「管理员入口」两张主卡片作为正式入口；测试画面降为页面右下角的简短辅助链接，直接打开 `test-screens.html`，无需登录，不属于管理员模块。个人/管理员身份在登录前选择，随后均使用现有数据库账号登录；管理员工作台包含数据管理、账号与同步、Agent 管理、系统维护、版本信息五个模块。个人/管理员选择只调整界面显示，不授予服务端权限。详见[功能与系统说明](docs/feature_and_system_guide.md)中的入口模式详细说明。
- **测试画面：** 从启动入口页右下角的「测试画面」辅助链接进入测试画面列表（`test-screens.html`），无需登录或先进入管理员工作台；当前只有 `testNisa`（演练区，见 [testNisa 演练区说明](docs/testnisa-lab-preview.md)）。后续新增测试画面直接往 `test-screens.html` 的 `TEST_SCREENS` 列表配置里追加即可。
- **运行日志与健康检查：** 在当前设备查看诊断信息；日志不作为业务数据上传云端。

## 数据与安全边界

- 计划、工作、外语任务、整理、成绩、未来和备忘七个模块使用各自独立的数据分区；整体 JSON 备份覆盖七个模块，单模块备份/同步按模块边界处理。
- 外语学习工作区使用独立本地数据，不与计划模块外语任务或公司业务数据混用。
- 公司客户、项目、任务、跟进、交易和文档数据由独立 API 保存，附件文件保存在私有 Storage；均不写入计划模块本地数据或云端快照。
- 开发日记使用独立 diary_entries 表和经现有账号密码 RPC 验证的 planner_diary_* 接口；不写入计划 JSON 备份或云端快照。
- 学习会议当前使用浏览器本地存储和 JSON/ICS 文件，不参与计划七模块备份；云端方案暂不使用。
- testNisa 演练区使用独立 IndexedDB，与个人计划、账号资料及公司业务数据隔离。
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

**日常开发统一直接在 `main` 分支进行。** 不要求为日常工作创建开发分支或 PR；`development` 暂停维护、暂时保留，不作为开发、测试、合并或同步前置条件。修改后优先在真实页面验证；本地测试按实际需要进行，GitHub Actions 不作为每次开发的前置条件。GitHub Pages 仍以 `main` 为正式发布来源；只有确认目标提交对应的实际部署成功后，才能报告已部署。版本号、VERSION、CHANGELOG、Release 和 Service Worker 缓存等继续遵守现有版本管理规范。具体约定见 [Git 分支与日常开发规则](docs/git-branching-workflow.md)。

**开发验证原则：** 优先完成用户需要的功能，并在真实页面验证；根据风险和实际情况决定是否运行本地测试或 Actions。未执行的验证必须如实标记。部署状态仍须依据 GitHub Pages 的实际结果确认。

> [!WARNING]
> **Agent 测试分支 `feat/agent-plan-steps` 必须保留。**
> 该分支保存了 Agent 工作流（`run-plan.ps1` + Claude Code）首次真实执行 PLAN.md Step 1～5 的结果，用于 Agent 测试和验证留档（提交 `9295d0b`…`54c058c`，见 [Agent 工作流实施指南](docs/agent-workflow.md) 第 15、16 节）。
> - 没有特殊需求不要删除该分支，包括本地和远程；合并到 `main` 后也不按常规自动清理。
> - 确需删除时，必须先获得仓库所有者的明确确认；AI 助手不得自行删除。

- **美股七巨头行情：** 天气预报下方展示最近交易周的七只美股行情，细节见[功能与系统说明](docs/feature_and_system_guide.md)中的股票看板详细说明。

## GitHub 仓库管理状态

仓库管理的云端表、company-api 路由和前端代码已进入当前 main。生产数据库、Edge Function 与 Pages 部署状态应按各自部署记录核实；真实浏览器登录、导入、刷新读取和 CRUD 验收仍需单独确认。详见 [仓库管理说明](docs/repository-management.md)。
