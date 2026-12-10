# 设计文档与代码差异清单

- 整理日期：2026-12-05
- 核对对象：仓库 `ouyangxinwei/daily_weekly_planner`（main）
- **历史审计基准**：commit `ae6fe5e`（`VERSION` 10.73.25）。当时 main 随后升至 V10.73.26（commit `9c3c3db`，仅改测试画面导航和版本值）；原审计差异曾在该提交上复核，确认未受影响。第 A 节版本对照表保留的是这一历史核对截面，不代表当前版本。
- **当前代码状态（2026-12-05 补记）**：main 已更新至 V10.73.35，VERSION 与 package.json 均为 10.73.35。最新 main 提交 `840859b8a2d093f9cb6e756a40dfabb065b1a41e` 对应 GitHub Pages 部署 run `47058333006` 于 2026-12-03 成功。原始 28 项差异仍以 V10.73.26 为历史审计基准；V10.73.27～V10.73.35 尚未完成全量逐项复核，不能据此断言所有原差异在当前版本仍成立或均已解决。
- 核对方法：逐条对照 `index.html`、各模块 `.js`、`supabase/functions/*`、`supabase/migrations/*`、`docs/*.sql`；第 3 批另通过 Supabase 管理接口只读检查生产 Edge Function、迁移历史、数据库目录。未执行写入 SQL 或 Migration；未运行完整 Playwright 或 `scripts/validate-*.mjs`。Pages 部署状态已通过 GitHub Actions 核实，但不等于真实浏览器验收。
- 事项登记：[P-010](./pending-work.md)（最高优先级）。
- **文档职责**：本文件是 P-010 的审计证据与逐项差异专题档案；当前状态、优先级、恢复条件和下一步统一由[未完成事项索引](./pending-work.md)管理。若两处摘要出现时间差，以索引中的当前状态为入口，并以本文件对应章节作为审计证据。
- 状态：**第 1、2 批文档与版本一致性修正，以及第 3 批生产只读核查和三项决策对应的文档同步，均已提交并复核；本轮未修改业务功能代码、数据库或 Supabase。V10.73.35 Pages 部署已确认成功；原始 28 项仍未完成当前版本全量复核，真实浏览器验收未完成。**

严重程度：高 = 文档说有而代码没有（或相反），会误导判断；中 = 版本、状态已过期；低 = 编号、遗漏、历史描述。

共 28 项差异（B 7 项、C 17 项、D 4 项），另有一组版本号不一致（A）。


## 当前批次执行记录（2026-12-02）

以下为在历史审计基准之外完成的文档/元数据修正，不改写 A 节的 V10.73.26 历史对照表：

- **第 1 批文档同步：** commit d889e695（6 个文件），修订产品规格、功能说明、项目总览、技术手册、历史数据库认证文档说明和文档索引。
- **第 2 批模块与阶段说明：** commit d55fabf（6 个文件），补充开发日记、学习会议、美股看板、Agent 工作流、管理员工作台、独立测试画面，以及 Phase 3-B-B 至 3-D-A 的业务阶段内容。
- **版本统一：** commit de832bee，将 VERSION、package.json、index.html 版本回退值/静态初始文字、sw.js 缓存标识和三语 CHANGELOG 对齐到 V10.73.34。
- **提交后残余校正：** commit c8698897，修正功能说明中的旧版本示例，并更新公司业务路线图中仍保留的旧阶段接续说明、旧 company-api 版本描述。
- **第 3 批只读核查（2026-12-02）：** 已确认生产 `company-api` 为 ACTIVE、部署版本 10，更新时间 2026-11-26；但生产代码没有 main 中的 `/learning-meetings` 路由。生产数据库存在 `learning_meetings_data` 表及对应 GET/PUT RPC，但生产迁移历史未见 `20261127090000_learning_meetings_cloud.sql`。生产 `planner_credentials`、`planner_cloud_data` 表及 `planner_check_password`、`planner_login`、`planner_get_data`、`planner_put_data` 函数均存在；迁移目录未包含初始 planner RPC 创建迁移，初始化定义保存在 `docs/supabase-setup.sql`，覆盖保护更新保存在 `docs/migration_V10.25_sync_overwrite_protection.sql`。这些证据不代表迁移历史完整，也不能推断学习会议路由已部署。AI 同步、分支/测试规范、README V10.69 历史说明仍待用户决定。

## 第 3 批只读核查记录（2026-12-02）

本轮已按原边界完成线上只读核查，并经用户同意先记录结论。没有修改业务代码、数据库、Edge Function 或部署配置。

- **company-api：** 生产 Supabase 中函数状态为 ACTIVE、部署版本为 10，最后更新时间 2026-11-26。对生产函数代码与 main 的 `supabase/functions/company-api/index.ts` 对照后，生产代码不包含 main 已有的 `/learning-meetings` 路由。因此“V10 已部署”只能证明部署版本元数据，不能证明 main 当前路由均已部署。
- **学习会议：** 生产数据库存在 `learning_meetings_data`、`learning_meetings_get_data`、`learning_meetings_put_data`；但生产迁移历史中未见 `20261127090000_learning_meetings_cloud.sql`。表和 RPC 存在不等于该迁移已登记或 Edge Function 路由已部署；对象来源尚不能由现有证据确定。
- **planner 认证与同步：** 生产数据库存在 `planner_credentials`、`planner_cloud_data`，以及 `planner_check_password`、`planner_login`、`planner_get_data`、`planner_put_data`。`supabase/migrations/` 缺少这些 planner RPC 的初始创建迁移；初始化 SQL 在 `docs/supabase-setup.sql`，V10.25 覆盖保护更新在 `docs/migration_V10.25_sync_overwrite_protection.sql`。生产对象存在已得到确认，但新环境重建步骤仍需按初始化 SQL 与后续更新脚本执行，不能只依赖 migrations 目录。
- **第 3 批决策状态（2026-12-02）：** 用户已裁定 AI 工作管理仅保留 LocalStorage + JSON 文件备份/恢复，不实施云端同步；日常分支统一为 `main`，测试按风险选择并如实报告；README 的 V10.69 登录后身份选择说明由 V10.73.33 最外层入口分流流程取代。对应 D3/C12/C16、D1/D2、C13 的现状文档同步按本次决定处理；原始差异表仍保留为审计基线。
- **执行边界：** 仅读取 Supabase 项目元数据、Edge Function 已部署文件、迁移历史及 PostgreSQL 系统目录；没有执行数据读取/导出、写入 SQL、Migration、Edge Function 部署或 GitHub Actions。
## 第 3 批决策落实记录（2026-12-02）

用户已确认以下裁定，后续文档以此为准：

1. **AI 工作管理：** 仅保留独立 LocalStorage 与 JSON 导入/导出；不实施 Supabase 云端同步。历史 `ai_work_management_data` 表、`ai-work-management-api` Edge Function 和迁移文件继续作为历史资源记录，不因此删除或部署。
2. **分支与测试：** `main` 是唯一日常开发分支；`development` 暂停维护并保留；测试按变更风险和实际需要选择，不要求每次运行完整测试或 Actions，未执行项目必须明确说明。`CLAUDE.md` 与权威分支规则文档已按此对齐。
3. **README 身份说明：** V10.69 登录后选择身份的旧说明由 V10.73.33 启动入口页的个人/管理员/测试画面三入口流程取代；README 保留现行流程，不再重复旧流程。

以上仅同步文档与规则，没有删除历史云端资源，没有修改业务代码、数据库、Supabase 或部署配置。

## V10.73.34 剩余结构项复核（2026-12-02）

本次按原始清单第 1 批第 6 项的范围，对当前 main 重新检查章节结构、脚本清单和文档索引。以下为本轮发现并修正的残余，不改写上方原始 28 项历史审计基线：

- **C2（技术手册文件清单）：** §1 补充当前已存在的 `diary.js`、`learning-meetings.js`、`entry-flow.js`、`role-control.js`、`stock-dashboard.js`、`agent-workspace.js` 和 `workspace-header.css`；AI 工作管理与仓库管理脚本已分别在 §10、§11 列明。
- **C3（Service Worker 缓存说明）：** 将仍指向 V10.68 的当前态描述改为版本化缓存规则，并记录当前 main 的 `sw.js` 缓存名 `daily-weekly-planner-v10-73-34-docs-alignment`。
- **C9（功能说明章节编号）：** 将 AI 工作管理、文档维护规则、GitHub 仓库管理依次编号为 §9、§10、§11，消除未编号标题及后续编号冲突。
- **C14（文档中心索引）：** 补充 `project-management/pending-work.md` 的入口链接；其余五个原清单要求的链接已存在。

本轮仅修改 Markdown 文档，不改业务代码、版本号、数据库、Supabase、Edge Function 或部署配置。

## V10.73.34 生产部署文档补充核对（2026-12-02）

- **C5（planner RPC 初始化与迁移缺口）：** 技术手册 §3 已明确初始 SQL 位于 `docs/supabase-setup.sql`，V10.25 覆盖保护更新位于 `docs/migration_V10.25_sync_overwrite_protection.sql`，并说明 `supabase/migrations/` 缺少 planner RPC 初始创建迁移。生产表和 RPC 存在已由只读核查确认；不执行 SQL。
- **B6、D4（company-api 部署版本与路由差异）：** 产品规格 §2 增加当前生产 v10 ACTIVE 的核对信息，并明确 V10.56 阶段 v6 是历史验收记录；生产部署源码缺少 main 当前已有的 `/learning-meetings` 路由。该差异仅记录，不部署 Edge Function。

本轮仍只修改文档；不执行数据库迁移、Edge Function 部署或 Pages 发布。

## A. 版本号不一致

| 位置 | 文件 | 实际值（10.73.26 提交） | 说明 |
| --- | --- | --- | --- |
| 发布版本 | `VERSION`、`package.json` | 10.73.26 | 与最新 CHANGELOG 一致 |
| Service Worker 缓存名 | `sw.js` | `v10-73-26-preserve-test-navigation` | 一致 |
| 应用内版本常量 | `index.html` 的 `APP_VERSION` | `V10.73.24_admin_inline_subworkspaces` | 落后两版；写入 JSON 备份的 `appVersion`、运行日志、健康检查都用它 |
| 左下角初始显示 | `index.html` 的 `#runtime-version` | V10.73.26 | 已更新；运行时还会读 `VERSION` 覆盖 |
| 版本窗口初始显示 | `index.html` 的 `#release-current-version` | V10.73.24 | 未更新 |
| 当前仓库版本 | `README.md` | 10.73.21 | 落后五版 |
| 页面通用元素示例 | `docs/feature_and_system_guide.md` | V10.73.21 | 示例文字 |
| 当前仓库版本 | `docs/project-overview.md` | 10.67.0 | 落后最多 |
| 数据表清单版本 | `docs/supabase-data-table-management-inventory.md` | 10.73.17 | 历史快照，不应改 |
| 决策记录 | `docs/project-management/pending-work.md` P-009 | 保留 10.73.21 | 决策记录，不应改 |

## B. product-specification.md 与代码

这份文档自称是“未来用其他语言重建产品的业务基线”，偏差影响最大。

| # | 规格书位置 | 规格书说法 | 实际情况 | 级别 |
| --- | --- | --- | --- | --- |
| B1 | §2 状态表“GitHub 仓库管理”；追加的 3.6 节 | 部分实现（development），迁移和 company-api 未部署，未合并 main；数据只在浏览器 LocalStorage | 已在 main（README：V10.70.0）；`repository-management.js` 通过 company-api `/repositories` 读写云端表 `repository_cloud_data`；迁移 `20261126100000_repository_management_cloud.sql` 已在仓库中 | 高 |
| B2 | 追加的 3.10“AI 工作管理” | 一个工具多个账号，含限流状态、恢复时间、账号筛选；状态写 V10.73.0/V10.73.10 | `docs/ai-work-management.md` 记录账号数据已整体移除，改为 schema v2 加 1～5 星综合评分；`ai-management-workspace.js` 表头只有名称、功能、语音、评分、备注、点击、操作。§2 状态表同一模块的行（只有 JSON 备份、无云端按钮）反而与代码一致，规格书自身前后矛盾 | 高 |
| B3 | 全文 | 未出现 | 代码中已有但规格书完全没有的功能：开发日记（`diary.js`、6 个 `planner_diary_*` RPC）、学习会议（`learning-meetings.js`）、启动入口分流和管理员工作台（`entry-flow.js`、`role-control.js`）、美股行情看板（`stock-dashboard.js`、`stock-market-api`）、Agent 管理（`agent-workspace.js`、`agent-api`）、测试画面（`test-screens.html`、`testnisa-lab/`）。“备忘”只在 3.6 节的一句里出现 | 高 |
| B4 | §3.1、§5.1、§5.2、§5.3 | 计划、工作、外语任务、整理“四模块”整体备份和云端快照 | `index.html`：`ALL_MODULES` 为 6 个来源模块加 `memo`，整体备份和上传提示文字都是“七个模块”（计划、工作、外语任务、整理、成绩、未来、备忘） | 高 |
| B5 | §3.7 个人公司业务；§11 | 内容到交易、文档、附件（V10.56）；称“阶段 1-H（V10.45.0）已交付，后续按反馈” | 代码和 `docs/company-website/` 已有状态历史、业务活动审计、月度收支、经营决策中心、客户/项目收支贡献、客户关系健康、项目交付分析（Phase 3-B-C 到 3-D-A，V10.66） | 中 |
| B6 | §2 状态表第 50、51 行 | company-api v6 已部署 | 生产 Supabase 查询确认 `company-api` 为 ACTIVE、部署版本 10（更新时间 2026-11-26）；但生产已部署代码不含 main 中的 `/learning-meetings` 路由。版本号 10 不等于 main 最新代码已部署 | 中 |
| B7 | 文档结构 | 第 3 节按 3.1–3.9 排列 | “3.6 GitHub 仓库管理”和“3.10 AI 工作管理”被追加在第 12 节之后；3.6 编号与“成绩与未来”重复 | 低 |

## C. 其他文档与代码

| # | 文档与位置 | 文档说法 | 实际情况（代码依据） | 级别 |
| --- | --- | --- | --- | --- |
| C1 | `docs/technical_manual.md` §2 | 列出 6 个模块的 LocalStorage 键 | `index.html` 另有第 7 个 `personal-memo:v1`（`MEMO_KEY`）和迁移标记 `personal-planner:memo-migration:v1`，文档未列 | 中 |
| C2 | `docs/technical_manual.md` §1 | 应用结构与脚本清单 | 未提及 `diary.js`、`agent-workspace.js`、`ai-management-workspace.js`、`learning-meetings.js`、`entry-flow.js`、`role-control.js`、`stock-dashboard.js`、`workspace-header.css`（`repository-management.js` 只在后面的 §7 出现） | 低 |
| C3 | `docs/technical_manual.md` 目录 | 有两个“## 7”（运行日志、GitHub 仓库管理）；仓库管理一节写“Service Worker 缓存名升级至 V10.68” | `sw.js` 现为 `v10-73-26-…`；该句是历史描述 | 低 |
| C4 | `docs/technical_manual.md` §5 | company-api 接口说明 | `supabase/functions/company-api/index.ts` 另有 `/auth/verify`、`/files/abort`、`/learning-meetings`（V10.71），文档未列 | 中 |
| C5 | `docs/technical_manual.md` §3 | 初始化 SQL 为 `supabase-setup.sql` | 生产只读核查确认 `planner_credentials`、`planner_cloud_data` 两张表及 `planner_check_password`、`planner_login`、`planner_get_data`、`planner_put_data` 四个函数均存在。`supabase/migrations/` 未包含这些 planner RPC 的初始创建迁移；初始定义位于 `docs/supabase-setup.sql`，`planner_get_data` 覆盖保护更新位于 `docs/migration_V10.25_sync_overwrite_protection.sql`。因此生产对象存在，但仅靠 migrations 目录重建仍缺初始定义；不能把“缺迁移文件”误写成“生产 RPC 不存在” | 中 |
| C6 | `docs/feature_and_system_guide.md` §1.1、§8 | “四模块整体 JSON 导出”；数据边界表只列计划、工作、外语任务、整理 | 代码是七个模块；表中没有成绩、未来、备忘（`exportFullBackup`、`uploadAllCloudState`） | 中 |
| C7 | `docs/feature_and_system_guide.md` 第二个“## 5” | 仓库管理代码在 development，迁移和 company-api 未部署；从顶部“仓库管理”入口打开窗口 | README、`docs/repository-management.md`、`docs/technical_manual.md` 都写迁移和 company-api 已部署；同文档的管理员工作台表把它放在“数据管理”下，页面内显示 | 高 |
| C8 | `docs/feature_and_system_guide.md` | 按模块列功能 | 开发日记、学习会议、美股看板、入口分流、测试画面没有独立章节（导航里只出现名字）；公司业务只写到 V10.58，缺 Phase 3-B-C 之后的功能 | 中 |
| C9 | `docs/feature_and_system_guide.md` 结构 | 章节编号 | 有两个“## 5”；“AI 工作管理”无编号，夹在 §8 与 §9 之间 | 低 |
| C10 | `docs/project-overview.md` “仓库管理” | 数据用 LocalStorage `planner-repositories:v1`，不参与云端 | 已改为云端表 `repository_cloud_data` 加 company-api `/repositories`，前端不再使用该本地键 | 高 |
| C11 | `docs/project-overview.md` “产品工作区”“核心数据边界” | 6 类工作区；计划工作区为“四模块” | 缺备忘、开发日记、学习会议、AI 工作管理、仓库管理、美股看板、入口分流；计划类模块实际是七个 | 中 |
| C12 | `README.md` “AI 工作管理” | “支持……Supabase 手动同步” | `ai-management-workspace.js` 界面提示“暂不提供云端同步”，没有上传/下载按钮，也不调用 `ai-work-management-api`；只有 Edge Function 和表保留 | 高 |
| C13 | `README.md` | 同时有“启动入口与界面模式（V10.73.0）”和“界面模式 / 使用身份（V10.69.0，登录后选择身份）”两段 | 在 `index.html`、`role-control.js`、`entry-flow.js` 中未找到“登录后选择使用身份”的文案；当前行为是 V10.73 的启动入口分流（`docs/user-role-mode.md`）。V10.69 段落是否已被取代需确认 | 中 |
| C14 | `docs/README.md`（文档中心） | 文档索引 | 没有链接 `development-diary.md`、`learning-meetings.md`、`user-role-mode.md`、`supabase-data-table-management-inventory.md`、`project-management/pending-work.md`、`testnisa-lab-preview.md` | 低 |
| C15 | `docs/README.md` | 描述 `ai-work-management.md` 为“AI 工具/账号资料库……后续单 JSONB 快照云端手动同步方案” | 该文档已记录账号数据整体移除，且云端同步入口尚未启用 | 低 |
| C16 | `docs/ai-work-management.md` §2、§4 | “Supabase 手动上传/下载；比较最后修改时间；上传并发条件更新” | 同 C12：前端未接入。接口 `supabase/functions/ai-work-management-api/index.ts` 的 `/snapshot` GET/POST 和三个迁移文件存在 | 高 |
| C17 | `docs/database_auth_design_document.md` | 标题“V9”；开头写“无需账号与服务器……不包含云同步、登录”；优先级“1、2、3 星”；V8 访问码、V7 的 `planner_sync` 表 | 同一文档后半又写 Supabase 登录和 RPC，自相矛盾；代码是 1–5 星；代码中没有访问码页，也不再使用 `planner_sync` 表。仓库里没有该表的建表脚本，但 `supabase-data-table-management-inventory.md` 记录生产库中它有 1 行。其余“用户名固定 oooo、V10.2 起不锁定”与 SQL 一致 | 中 |

## D. 文档之间互相矛盾

| # | 主题 | 说法一 | 说法二 | 级别 |
| --- | --- | --- | --- | --- |
| D1 | 开发分支 | `docs/project-overview.md`：日常开发在 `development`，`main` 是稳定与部署分支；`docs/deployment_and_troubleshooting.md`：分支 → PR → `main`；`docs/repository-management.md`：开发分支 development | `CLAUDE.md`、`README.md`、`docs/git-branching-workflow.md`、`docs/ai_collaboration_guide.md`：`main` 是唯一日常开发分支，不要求 PR。另外 `CLAUDE.md` 称远程长期分支只有 main、development、feat/agent-plan-steps，但远程还有 `claude/update-plan` | 高 |
| D2 | 测试要求 | `CLAUDE.md`：所有功能必须附带自动测试脚本，修改后必须运行并给出真实输出 | `docs/git-branching-workflow.md` §3、`README.md`：测试按风险和需要进行，不是前置条件，未执行的标“未执行” | 中 |
| D3 | AI 工作管理云端同步 | `README.md`、`docs/ai-work-management.md`、`product-specification.md` §3.10、`pending-work.md` P-007（称前端已加入手动上传/下载）：支持 Supabase 手动同步 | `docs/feature_and_system_guide.md`、`product-specification.md` §2 状态表、`ai-management-workspace.js`：界面无云端同步，仅 JSON | 高 |
| D4 | company-api 版本 | `docs/feature_and_system_guide.md`、`product-specification.md`：v6 已部署 | 生产 Supabase 部署记录确认版本 10、状态 ACTIVE（2026-11-26 更新）；只读检查生产已部署源码发现没有 `/learning-meetings` 路由，而 main 源码已有该路由。故部署版本号已核实，但路由代码与 main 不一致；不得把版本号 10 等同于 V10.71 路由已上线 | 中 |

## E. 已核对且一致的部分，及未核对范围

**已核对且一致：**

- 数据表：`supabase/migrations/*` 和 `docs/*.sql` 建的、至今仍存在的 13 张表，与 `docs/supabase-data-table-management-inventory.md` 的清单一致。清单另有旧表 `planner_sync`（生产库 1 行），仓库里没有它的建表脚本，代码也不再使用（见 C17）。
- 账号：用户名固定 `oooo`、不限制失败次数，与 `docs/supabase-setup.sql` 一致。
- 备份：单文件 2 MB、最多 5000 条计划，与 `index.html` 一致。
- 开发日记：5 个分类、最多 5 个标签、标题 1–200 字、搜索最多 50 条、6 个 RPC，与 `diary.js` 和迁移文件一致。
- 天气和股票：东京/横滨坐标、7 天预报、7 只股票，与代码一致。
- 公司业务：记录类型、币种 JPY/CNY/USD、附件 10 MB、签名链接 300 秒，与 `company-api/index.ts` 一致。
- 学习会议：本地保存键 `planner:learning_meetings`，与 `docs/learning-meetings.md` 一致。
- 版本号：`VERSION`、`package.json`、`sw.js` 缓存名、三语 CHANGELOG 首条、`docs/current-handoff.md` 首条一致。

**没有核对（需要时再做）：**

- `docs/company-website/` 各阶段文档的字段级细节，只核对了表名、RPC 名和接口路径。
- `docs/language-learning-workspace*.md` 与 `language-workspace.js`、`docs/runtime-logging.md` 与 `logger.js`、`docs/ai-agent-system.md` 与 `agent-api`、`docs/agent-workflow.md` 与 `run-plan.ps1`。
- 三语文案（`i18n.js`）的覆盖范围。
- 其他迁移是否已应用到远程数据库、Pages 是否已部署：本轮只核对了学习会议迁移及相关 planner/company-api 对象；其余迁移和 Pages 部署仍需分别确认。
- Playwright 和 `scripts/validate-*.mjs` 的实际运行结果。

## G. 修改顺序（按优先级、难度、确定性）

28 项分成三批：15 项现在就能改，4 项确定但要先定一个小问题或工作量大，9 项在用户决定或线上核实之前不要动。

### 第 1 批：现在可改（只改文档，事实已被代码确认，难度低）

| 顺序 | 项目 | 改什么 | 难度 | 依据 |
| --- | --- | --- | --- | --- |
| 1 | B1、C7、C10 | 仓库管理：改为已进 main、数据在云端表 `repository_cloud_data`、入口在管理员“数据管理”；删除“未部署”和本地存储键 `planner-repositories:v1`。“真实浏览器验收待完成”保留 | 低 | `repository-management.js`、company-api `/repositories`、迁移文件都在代码里 |
| 2 | B4、C6、C1 | “四模块”改“七个模块”；补备忘和 `personal-memo:v1` | 低 | `index.html` 的 `ALL_MODULES`、整体备份文字 |
| 3 | B2、C15 | AI 工作管理：删除多账号和限流描述，改为 schema v2 加 1～5 星评分；索引里的“账号资料库”同步。关于云端同步的句子先不动（见第 3 批） | 低 | `docs/ai-work-management.md` 自己的记录、`ai-management-workspace.js` |
| 4 | C4 | 技术手册补 `/auth/verify`、`/files/abort`、`/learning-meetings` | 低 | `company-api/index.ts` |
| 5 | C17 | `database_auth_design_document.md` 顶部注明“含历史版本”，优先级改为 1–5 星，注明 `planner_sync` 只是旧表 | 低到中 | 代码是 1–5 星；该文档只是历史描述混在一起 |
| 6 | B7、C3、C9、C2、C14 | 章节编号和重复编号；技术手册补文件清单；文档中心补 6 个缺失链接 | 低 | 纯结构，不涉及事实判断 |

### 第 2 批：确定要改，但要先定一个小问题，或工作量大

| 顺序 | 项目 | 改什么 | 难度 | 卡点 |
| --- | --- | --- | --- | --- |
| 7 | A | 版本号统一：先把 `index.html` 的 `APP_VERSION` 和 `#release-current-version` 改到最新，再改 README、功能说明、项目总览 | 中 | 这是唯一的代码改动，算一次应用修改：要用户确认是否再升一个版本，并同步三语 CHANGELOG、`sw.js` 缓存名；不升版本则只能改成当前的 10.73.26 |
| 8 | B3、C8、C11 | 在规格书、功能说明、项目总览补写开发日记、学习会议、入口分流/管理员工作台、美股看板、Agent 管理、测试画面、备忘 | 高（篇幅大） | 事实都有专项文档可摘，不需要决策，只是工作量最大；建议规格书先补，其余两份跟进 |
| 9 | B5 | 规格书和功能说明补公司业务 Phase 3-B-C 到 3-D-A（状态历史、业务活动、月度收支、决策中心、贡献分析、客户健康、交付分析） | 中 | 来源是 `docs/company-website/` 各阶段文档，需逐阶段摘要 |

### 第 3 批：暂时不改（不确定，改错代价高）

| 项目 | 为什么先不动 | 解除条件 |
| --- | --- | --- |
| D3、C12、C16 | AI 工作管理云端同步：文档说有，界面没有。现在改文档可能改错方向（也许要恢复入口） | 用户决定恢复入口，还是改文档为“仅 JSON” |
| D1、D2 | 分支和测试规则：`CLAUDE.md` 是项目规则文件，也要求“修改前先确认”；远程多出的 `claude/update-plan` 分支不能由 AI 处理 | 用户明确以哪份文档为准，并同意改 `CLAUDE.md` |
| C13 | README 里 V10.69 的“登录后选择使用身份”：代码里没找到，但不能确认是否仍有意保留 | 用户确认 V10.69 已被 V10.73 取代 |
| C5、D4、B6 | company-api 实际部署版本、`planner_*` RPC 的迁移缺口：仓库里无法证明线上状态 | 先在 Supabase 做只读核对（P-009 也要求先只读核查，不执行迁移） |

**不应该改的内容（历史记录）：** `docs/development-history.md`、三语 CHANGELOG 的旧条目、`supabase-data-table-management-inventory.md` 里 10.73.17 的观察快照、`pending-work.md` 的 P-009 决策记录、`learning-meetings.md` 里的历史注记。这些记录的是“当时的事实”，和现状不同是正常的。

## 需要用户决定的事项

1. AI 工作管理的云端同步：恢复界面入口，还是把文档改成“仅 JSON”。
2. 分支和测试规则：以 `CLAUDE.md` 还是 `docs/git-branching-workflow.md` 为准，以及是否同意修改 `CLAUDE.md`。
3. README 里 V10.69 的“登录后选择使用身份”是否已被 V10.73 取代。
4. 版本号统一时，是否再升一个版本。

## H. 原始 28 项终态核对表（V10.73.34 / main，2026-12-02）

本节是在保留 A～G 历史审计基线与原始差异描述的前提下，对原始 B1～B7、C1～C17、D1～D4 共 28 项逐条复核后的终态。分类只描述本次文档与当前代码/已知生产证据之间的关系，不把代码存在、文档修正、数据库对象存在、自动化测试、浏览器验收和线上部署互相推定。

**分类统计：**

- **已修正并与当前代码一致：25 项**
- **已记录并暂缓处理（当前功能无影响）：2 项**
- **保留待验证（干净环境迁移重建）：1 项**

| 原编号 | 终态分类 | 终态说明与依据 |
|---|---|---|
| B1 | 已修正并与当前代码一致 | 产品规格已改为仓库管理代码进入 main、使用独立云端表/API，不再描述为 development 未合并或仅 LocalStorage；生产部署和真实浏览器验收仍按独立证据确认。 |
| B2 | 已修正并与当前代码一致 | 产品规格与 AI 工作管理专项文档统一为 schema v2、单工具 1～5 星评分；账号、多账号、套餐、模型关联、限流与恢复时间均标明已移除。 |
| B3 | 已修正并与当前代码一致 | 产品规格已补充开发日记、学习会议、入口分流、管理员工作台、美股看板、Agent 工作流、测试画面及备忘等当前能力，并区分已实现与部分实现。 |
| B4 | 已修正并与当前代码一致 | 产品规格、技术手册及 README 均按计划、工作、外语任务、整理、成绩、未来、备忘七模块描述；整体 JSON 备份与当前模块清单一致。 |
| B5 | 已修正并与当前代码一致 | 产品规格与功能说明已补充 Phase 3-B-B 至 3-D-A 的公司业务分析和交付功能，并保留各阶段部署/验收分别核实的说明。 |
| B6 | 已记录并暂缓处理（当前功能无影响） | 生产 company-api 为 ACTIVE、部署元数据 v10（2026-11-26 更新），生产源码缺少 main 中的 /learning-meetings 路由。但当前 learning-meetings.js 使用 LocalStorage + JSON，不调用该云端路由，因此这是保留的历史/未启用接口差异，不构成当前功能故障；暂不部署。 |
| B7 | 已修正并与当前代码一致 | 产品规格第三节的业务章节编号已整理，GitHub 仓库管理和 AI 工作管理使用连续的 3.10、3.11 编号，不再与成绩/未来章节重复或被追加到文档末尾。 |
| C1 | 已修正并与当前代码一致 | 技术手册已列出七个模块的 LocalStorage 键，并补充 personal-planner:memo-migration:v1 是迁移完成标记、不是独立业务数据分区；与 index.html 一致。 |
| C2 | 已修正并与当前代码一致 | 技术手册应用结构已补充 diary.js、learning-meetings.js、entry-flow.js、role-control.js、stock-dashboard.js、agent-workspace.js、workspace-header.css；AI 管理和仓库管理脚本另在对应章节列明。 |
| C3 | 已修正并与当前代码一致 | 技术手册已改为版本化 Service Worker 缓存策略，并记录当前 sw.js 缓存名 daily-weekly-planner-v10-73-34-docs-alignment；重复章节编号已整理。 |
| C4 | 已修正并与当前代码一致 | 技术手册已补充当前 company-api 源码中的 /auth/verify、/files/abort、/learning-meetings 路由，并明确源码存在不等于生产部署完成。 |
| C5 | 保留待验证（干净环境迁移重建） | planner 初始 RPC 定义在 docs/supabase-setup.sql，V10.25 覆盖保护更新在独立 SQL 文件，supabase/migrations/ 缺少初始创建迁移。生产表/RPC 已只读确认存在；但尚未在干净的新环境验证完整重建流程。当前仅保留该验证任务，尚未创建测试项目或执行 SQL；恢复时先确认目标环境、成本和授权。 |
| C6 | 已修正并与当前代码一致 | 功能说明的数据边界表已明确列出七个计划模块，并说明各自独立分区及整体 JSON 备份覆盖七模块；不再只列四模块。 |
| C7 | 已修正并与当前代码一致 | 功能说明已将仓库管理放在管理员工作台“数据管理”范围内，并按 main 当前云端表/API 代码描述；不再写成 development 未部署或顶部旧入口。 |
| C8 | 已修正并与当前代码一致 | 功能说明已为开发日记、学习会议、美股行情、Agent 管理、测试画面增加独立说明，并补充公司业务 Phase 3-B-C 至 3-D-A。 |
| C9 | 已修正并与当前代码一致 | 功能说明章节编号已整理，AI 工作管理、文档维护规则、GitHub 仓库管理分别编号为 9、10、11，不再存在未编号插入和重复编号。 |
| C10 | 已修正并与当前代码一致 | 项目总览已改为仓库清单使用 repository_cloud_data 与 company-api /repositories，明确不使用旧的 planner-repositories:v1 LocalStorage 键。 |
| C11 | 已修正并与当前代码一致 | 项目总览已补充备忘、开发日记、学习会议、AI 工作管理、仓库管理、美股行情、管理员工作台/测试画面和 Agent 工作流，并列明各自边界。 |
| C12 | 已修正并与当前代码一致 | README 已将 AI 工作管理描述为 LocalStorage + JSON 备份/恢复，不再声称支持 Supabase 手动同步；历史后端资源标明不属于当前功能路径。 |
| C13 | 已修正并与当前代码一致 | README 已用 V10.73.33 最外层个人/管理员/测试三入口流程取代 V10.69 登录后选择身份的旧说明。 |
| C14 | 已修正并与当前代码一致 | 文档中心已补齐开发日记、学习会议、入口分流、Supabase 数据表盘点、未完成事项索引及 testNisa 演练区六个入口链接。 |
| C15 | 已修正并与当前代码一致 | 文档中心对 AI 工作管理的描述已更新为 schema v2、本地数据与 JSON 备份/恢复，不再称为 AI 工具/账号资料库或计划云端同步方案。 |
| C16 | 已修正并与当前代码一致 | AI 工作管理专项文档已裁定仅 LocalStorage + JSON；当前前端代码提供 JSON 导入/导出且不调用 AI 快照 API。历史 Supabase 表、函数和迁移仅作为遗留资源保留。 |
| C17 | 已修正并与当前代码一致 | 数据库认证设计文档已明确标为 V1～V9 历史档案，解释 V3 的 1～3 星和 V7 planner_sync 均为历史规则；当前优先级为 1～5 星，旧表不代表当前实现。 |
| D1 | 已修正并与当前代码一致 | README、CLAUDE、项目总览、分支规则、部署指南和仓库管理专项文档均已统一为日常只在 main；development 暂停维护。Agent 专用测试分支/PR 记录仅适用于该特殊工作流，不构成日常开发要求。 |
| D2 | 已修正并与当前代码一致 | CLAUDE 与分支规则已统一为按变更风险选择测试；不要求每次运行完整自动化测试或 Actions，未执行的验证必须如实标注。 |
| D3 | 已修正并与当前代码一致 | README、AI 工作管理专项文档、产品规格和功能说明均统一为仅本地 LocalStorage + JSON，不实施云端同步；前端无云端按钮/API 调用。 |
| D4 | 已记录并暂缓处理（当前功能无影响） | 生产 company-api v10 ACTIVE，但生产源码缺少 main 已有的 /learning-meetings 路由。当前前端使用 LocalStorage + JSON，未调用该接口；暂不部署，待未来重新启用学习会议云端同步时再评估是否需要补齐。 |

**终态结论与边界：**

1. 原始 28 项中，25 项已修正并与当前 main 代码/文档一致；B6、D4 保留为生产与 main 的历史/未启用接口差异。当前学习会议前端使用 LocalStorage + JSON，不调用 /learning-meetings，因此暂不部署且不视为当前功能故障；若未来恢复云端同步，再重新评估。
2. C5 保留为干净 Supabase 环境迁移重建验证任务；尚未创建测试项目、执行 SQL 或迁移。恢复验证前需确认目标项目、可能费用及明确授权。
3. 本表不表示 V10.73.34 对应 GitHub Pages 已部署，也不表示真实浏览器验收、完整 Playwright、所有数据库 migration 或所有公司业务集成测试已完成。
4. 当前没有执行数据库写入、Migration、Edge Function 部署或 Pages 部署；没有修改业务功能代码。
4. 原始 A 项版本对照属于 28 项之外的版本核对项，不计入上述 28 项统计；当前版本仍为 V10.73.34。



## I. V10.73.35 静态复核结果（2026-12-05）

本节是在保留 A～H 历史审计记录的前提下，对原始 28 项 B1～B7、C1～C17、D1～D4 按当前 main（V10.73.35）进行的静态复核。复核范围为仓库内当前文档、前端源码、配置和迁移文件；不代表生产环境或真实页面状态。

**复核边界：**

- 只读取 GitHub main 中的文件并进行文档/源码对照。
- 未打开应用页面、未点击或填写页面、未进行真实浏览器验收。
- 未运行 Playwright、scripts/validate-*.mjs、构建或 GitHub Actions。
- 未查询 Supabase，也未执行 SQL、Migration、Edge Function 部署或 Pages 部署。
- 生产部署状态、数据库迁移是否应用、真实用户交互均不由静态代码存在推定。

**原始 28 项逐项复核：**

| 编号 | V10.73.35 静态复核结论 | 说明 |
|---|---|---|
| B1 | 已与当前代码/规格对齐 | 仓库管理当前 main 已包含独立云端表/API 与管理代码；生产部署和真实浏览器验收仍需独立证据。 |
| B2 | 已对齐 | AI 工作管理为 schema v2、单工具 1～5 星评分；账号、多账号、限流等不属于当前范围。 |
| B3 | 已对齐 | 产品规格已列出开发日记、学习会议、入口分流、管理员工作台、美股看板、Agent 和测试画面等能力。 |
| B4 | 已对齐 | 七模块及备忘数据分区已写入当前产品/技术文档。 |
| B5 | 已对齐 | 公司业务分析与交付辅助已覆盖 Phase 3-B-B 至 3-D-A；阶段部署和验收仍分别核实。 |
| B6 | 暂缓，不作部署变更 | 生产 company-api 缺少 main 的 /learning-meetings 路由；当前学习会议前端使用 LocalStorage + JSON，不调用该路由。 |
| B7 | 已对齐 | 产品规格业务章节编号连续，GitHub 仓库管理和 AI 工作管理分别为 3.10、3.11。 |
| C1 | 已对齐 | 技术手册列出七个 LocalStorage 业务键，并说明备忘迁移标记。 |
| C2 | 已对齐 | 技术手册列出新增模块脚本；AI 管理和仓库管理实现文件分别在 §10、§11 说明。 |
| C3 | 已对齐 | sw.js 当前缓存名为 daily-weekly-planner-v10-73-35-credential-fields-2；技术手册已按版本化缓存策略描述。 |
| C4 | 已对齐 | 技术手册已列出 /auth/verify、/files/abort、/learning-meetings 等当前源码路由，并注明源码存在不等于生产部署。 |
| C5 | 保留待验证 | planner RPC 初始 SQL 与 V10.25 覆盖保护脚本仍不在 migrations 完整初始化链中；干净环境重建验证未做，须另行确认环境、成本和授权。 |
| C6 | 已对齐 | 功能说明的数据边界表列明七个计划模块，整体 JSON 备份范围一致。 |
| C7 | 已对齐 | 功能说明将仓库管理列入管理员工作台数据管理，并按云端表/API 结构描述；生产部署状态仍需单独核实。 |
| C8 | 已对齐 | 功能说明已分别介绍开发日记、学习会议、美股行情、Agent/测试画面及公司业务后续阶段。 |
| C9 | 已对齐 | 功能说明现有章节编号无重复的二级章节编号；AI 管理和仓库管理分别为 §9、§11。 |
| C10 | 已对齐 | 项目总览描述 repository_cloud_data 与 /repositories，不再称使用旧 LocalStorage 键。 |
| C11 | 已对齐 | 项目总览已补齐备忘、开发日记、学习会议、AI 管理、仓库管理、美股、管理员工作台和 Agent 等工作区。 |
| C12 | 已对齐 | README 明确 AI 工作管理仅 LocalStorage + JSON，不提供 Supabase 云端同步。 |
| C13 | 已对齐 | README 当前入口说明为 V10.73.35；未发现 V10.69 登录后选择身份的旧流程残留。 |
| C14 | 已对齐 | 文档中心包含开发日记、学习会议、入口分流、数据表盘点、未完成事项索引和 testNisa 演练区入口。 |
| C15 | 已对齐 | 文档中心将 AI 工作管理描述为本地工具资料库与 JSON 备份/恢复，不再称账号资料库。 |
| C16 | 已对齐 | AI 工作管理专项文档明确当前不调用云端快照 API；历史云端兼容描述已标注为遗留内容，不属于当前功能。 |
| C17 | 已对齐 | 数据库认证设计文档已标注为 V1～V9 历史档案，并区分历史星级、访问码及 planner_sync 方案。 |
| D1 | 已对齐 | CLAUDE、README、项目总览、Git 工作流、部署指南及仓库管理文档均以 main 为唯一日常开发分支。 |
| D2 | 已对齐 | CLAUDE 与 Git 工作流采用风险分级验证；未执行的测试必须如实标记，不要求每次完整测试。 |
| D3 | 已对齐 | README、产品规格、功能说明、AI 工作管理专项文档及 P-007 当前数据策略一致：仅本地 JSON，不实施云端同步。 |
| D4 | 暂缓，不作部署变更 | 生产 company-api 部署元数据为 v10，但生产源码缺少 main 的 /learning-meetings 路由；当前前端不使用该路由。 |

**统计：** 25 项在静态文档/代码层面已对齐；B6、D4 继续按用户既定决定暂缓；C5 保留干净环境迁移重建验证。此统计不代表 25 项都完成了真实页面验收或生产部署验证。

**版本项 A 的补充核对：** 当前 VERSION、package.json、运行时 APP_VERSION、版本窗口初始值、README 和 Service Worker 缓存标识均对应 V10.73.35；中、英、日 CHANGELOG 最新条目也均为 V10.73.35。历史版本表仍按历史快照保留，不回写。

**本轮额外发现并已修正的文档问题：**

1. docs/company-website/README.md 仍显示 V10.73.34，已更新为 V10.73.35。
2. docs/technical_manual.md 的 AI 工作管理章节仍称云端同步差异待 P-010 裁定，已改为当前仅 LocalStorage + JSON、历史云端资源不属于当前功能路径。
3. docs/ai-work-management.md 将旧云端 schema v1 兼容描述成当前可用能力，已明确标为历史后端兼容，不再作为当前功能或验收目标。
4. docs/repository-management.md 将 V10.68 阶段部署记录写成无时间限定的当前状态，已明确其为历史交付记录，不代表 V10.73.35 当前生产部署已重新核实。
5. CLAUDE.md 的 Agent Worker 说明仍引用一条已不存在的“所有功能必须附带测试脚本”旧规则，已移除该过时引用。
6. `docs/feature_and_system_guide.md` 的仓库管理入口仍写成顶部入口，与管理员工作台结构不一致，已改为管理员工作台「数据管理」中的入口。

本轮只修改文档，没有修改业务功能代码、版本号、数据库或部署配置。所有页面交互、自动化测试和生产环境验证均未执行；页面相关事项统一记录为“稍后再做”。
