# WP00｜仓库全量结构与范围清单（第一版）

- 基准分支：main
- 基准提交：65727d4a5f0996dbd4fdd9c24107bf873825848f
- Git tree：递归读取完整，truncated=false
- 文件条目：552
- 状态：结构盘点已完成；语义审查与重构归类仍在进行
- 原正式源码只读；本文件只记录仓库证据，不构成代码实施授权。

## 1. 文件类型统计

| 类型 | 数量 |
|---|---:|
| Markdown | 215 |
| JavaScript | 176 |
| MJS | 37 |
| CSS | 28 |
| HTML | 27 |
| SQL | 21 |
| gitkeep | 16 |
| CJS | 6 |
| TypeScript | 6 |
| YAML workflow | 5 |
| PNG | 4 |
| PowerShell | 3 |
| JSON | 2 |
| 其他（gitignore、无扩展名、SVG、webmanifest、TOML、Python） | 6 |
| **合计** | **552** |

## 2. 顶层范围与初步分类

| 路径 | 文件数 | 范围判断 | 处理原则 |
|---|---:|---|---|
| 01ReCode/ | 120 | 当前重构工作区，含设计、规范、任务、报告及 9 个模块候选实现 | 需要逐文件审核；可在此写入 |
| docs/ | 120 | 产品、架构、技术、历史与项目文档 | 作为规则/事实依据；区分现行与历史 |
| 88WordGame/ | 84 | 独立像素游戏项目，已有独立设计、代码、素材、测试 | 纳入仓库盘点；不并入 Planner V2.1 架构，修改须遵循游戏自身规则和明确批次范围 |
| src/ | 46 | 当前正式运行的 9 个业务模块源码 | 只读基线；重构产物写入 01ReCode |
| scripts/ | 38 | 静态校验、迁移逻辑测试、辅助脚本和远程 API 冒烟脚本 | 纳入盘点；先区分纯本地脚本与会写远程数据的脚本 |
| testnisa-lab/ | 38 | 独立技术预研/测试演练区，含 API、IndexedDB、备份、安全、请求治理等页面 | 纳入盘点；确认与正式应用的数据隔离，不将实验代码直接并入生产模块 |
| tests/ | 28 | 主要为 Playwright E2E 场景 | 纳入盘点；本阶段不执行测试 |
| supabase/ | 25 | Edge Functions、SQL migrations 和配置 | 只做仓库源码静态盘点；生产环境/数据库访问、部署、写入均需单独授权 |
| 99aiweb/ | 9 | AI Tool Guide Japan 独立静态站点 | 纳入仓库盘点；按其 README 保持站点自身页面/数据/样式/脚本在本目录，不把站点业务代码并入 Planner |
| 08exchange/ | 4 | V2 设计评审、交接与沟通准则 | 作为历史评审材料，需与当前冻结设计对照，不直接覆盖现行决策 |
| 99studyStatus/ | 4 | JSON 数据接口、UI 演示及知识库同步机制资料 | 纳入资料清点；逐项确认当前是否有效、是否有代码消费者 |
| tools/ | 1 | TOEIC 听力文本整理与 JSON 生成 Python 工具 | 纳入工具清点；独立于 Web 运行时，不自动迁入前端代码 |
| .github/ | 5 | Actions 工作流 | 只读盘点触发条件、执行命令、权限和远程副作用；不改发布流程 |
| 根目录其余文件 | 44 | 正式 HTML、平台 JS/CSS、PWA、版本、配置、README、Agent 工作流等 | 是 Planner 主应用重构重点；逐个登记运行入口、依赖、DOM、数据和缓存关系 |

## 3. 产品/代码边界判断

### 3.1 Planner 主应用
包括根目录入口与平台脚本、src/ 正式模块、PWA/Service Worker、样式、配置，以及其当前 Supabase 代码接口。它是本次全项目重构的核心对象。所有新实现只进入 01ReCode/。

### 3.2 支持性工程资产
tests/、scripts/、.github/、tools/ 与 docs/ 是主应用的测试、开发、发布、辅助或知识资产，不等同于浏览器运行时模块；仍须盘点维护状态、风险和可复用性。

特别注意：scripts/agent-api-smoke-test.ps1 会调用远程 Agent API 并创建真实测试任务，不是纯静态脚本。本阶段不运行它。

### 3.3 同仓库独立项目
- 88WordGame/：README 明确称为独立游戏项目，具有独立游戏设计、代码、素材与测试。仅登记仓库边界，不将其业务规则、架构或游戏循环混入 Planner。
- 99aiweb/：README 明确称为独立 AI Tool Guide Japan 站点，根应用只保留 aiTool 入口；站点自身代码留在 99aiweb/。
- testnisa-lab/：技术预研实验室；入口说明不连接真实券商、不执行真实交易、不输入账户凭据或私人投资数据，并通过独立演练区组织实验。
- 99studyStatus/：当前只有资料/演示文档，尚未证明是运行时模块。

这些目录属于同一 Git 仓库的资产范围，但是否在同一代码重构批次实施，必须按各自现行规则、依赖和所有者边界确定；不能因“全项目”一词而把独立项目强行统一架构。

## 4. 当前已知技术形态

- 主应用：原生 HTML/CSS/JavaScript，package.json 标记 type=module，Playwright 1.56.1 为开发依赖。
- Supabase：仓库包含 4 个 Edge Function 目录（agent-api、ai-work-management-api、company-api、stock-market-api）及 migrations；仓库存在不代表线上部署与源码一致。
- 测试：tests/ 主要为 Playwright E2E；scripts/ 包含静态源码校验和本地迁移函数测试；二者不能互相替代。
- PWA：根目录 manifest 与 sw.js；资源路径和缓存清单需与入口、模块加载共同核对。
- 运行版本：package.json 与 README 记录 10.73.35；正式版本权威仍按根目录 VERSION 和 Git 规则核对。本轮未执行版本发布。

## 5. WP00 仍未完成

本清单只证明 Git tree 结构与目录边界已登记，不证明 552 个文件已逐一阅读。后续继续：
1. 逐文件审阅根目录平台脚本、src/ 各模块和 index.html，记录入口、DOM、调用、存储/API、全局对象与规范差距。
2. 对 scripts/、tests/、testnisa-lab/、99aiweb/、88WordGame/、tools/ 和 99studyStatus/ 补齐实际依赖、运行方式、维护状态与风险。
3. 对 supabase/ 做静态源码审查，并明确所有生产事实为待核验。
4. 把每个候选对象标为保留、调整、合并、重写、仅登记不纳入当前批次或待决定。
5. 生成后续工作包的依赖图与首批候选任务卡；具体代码批次须项目所有者单独确认。

## 6. 授权边界（D1-A）

项目所有者 2026-12-25 选择 D1-A：G0 未通过不阻塞仅依赖仓库源码、且不改变业务行为或数据契约的独立源码重构。每个具体开发批次仍须单独确认。此决定不代表 G0 通过，也不授权生产/数据库访问、真实业务数据读取、认证/权限改造、数据迁移、API/RPC/Edge Function 变更、Key/schema 或备份格式变更、冻结架构变更、正式入口接入、测试、构建、部署或发布。
