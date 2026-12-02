# 项目总览

## 项目定位

慢慢计划是一个以个人计划和工作管理为核心的综合 Web/PWA 工作区。项目由多个职责和数据边界清晰的工作区组成，并扩展了个人公司业务管理、AI 工具资料库和 GitHub 仓库管理能力。

- 仓库：`ouyangxinwei/daily_weekly_planner`
- 当前仓库版本：`10.73.33`（以根目录 `VERSION` 为准）
- GitHub Pages 入口：https://ouyangxinwei.github.io/daily_weekly_planner/
- 日常开发分支：`main`（唯一日常开发分支）
- `development`：历史分支，暂停维护，不作为日常开发或合并前置条件
- Agent 特别保留分支：`feat/agent-plan-steps`
- 当前参考实现：原生 HTML、CSS、JavaScript；部署于 GitHub Pages。

## 产品工作区

1. **计划工作区**：计划、工作、外语任务、整理、成绩、未来和备忘七个独立模块，支持列表管理、分类、搜索筛选、归档、回收站及 JSON 备份；整体 JSON 备份覆盖七个模块。
2. **外语学习工作区**：独立学习内容、练习、错题、学习记录和数据管理，不属于计划工作区七模块整体备份。
3. **AI 工作管理**：AI 工具资料库，维护工具信息、分类、语音支持、综合评分、显示状态、备注及点击统计；当前 schema v2，支持 JSON 导入/导出。
4. **GitHub 仓库管理**：独立维护仓库清单，使用独立云端表和 company-api 接口，不进入计划工作区七模块整体备份。
5. **成绩与未来**：计划工作区中的两个独立模块，用于个人成果记录与未来规划；专门业务实体仍待确认。
6. **个人公司网站**：客户、项目、任务、业务跟进、业务工作台，以及交易收支、业务文档和私有附件。
7. **首页天气看板**：东京与横滨天气信息。
8. **系统工具**：账号与同步、主题/语言设置、运行日志、系统健康检查、Agent 工作流及自动化测试等。

## 产品规范与文档边界

[产品功能与业务规范](product-specification.md)是跨语言的产品基线，记录产品目标、各工作区职责、业务规则、核心概念、数据生命周期、数据隔离和功能状态。未来更换开发语言时，应以该规范保持业务行为一致。

其他文档按职责维护：
- [功能与系统说明](feature_and_system_guide.md)：当前功能摘要。
- [技术手册](technical_manual.md)：当前 JavaScript/Supabase 参考实现的技术细节。
- [开发历史与历史交付档案](development-history.md)：历史需求、影响分析、验收和交付记录。
- [专项文档](company-website/README.md)：独立子系统的详细设计与阶段记录。

当前功能状态以产品规范和对应专项文档为准；代码合并、自动化测试、真实浏览器验证和线上部署是不同的状态，不能相互替代。

## GitHub 仓库管理

仓库管理使用独立云端表 `public.repository_cloud_data`，由 `company-api` 的 `GET/PUT /repositories` 接口读写，并复用现有账号认证。该数据不使用仓库专用 LocalStorage，不参与计划工作区七模块整体 JSON 备份或 `planner_cloud_data` 快照。删除管理条目不会删除 GitHub 上的真实仓库。

当前 `main` 包含管理界面、云端访问代码及相应 migration 文件。生产数据库迁移、Edge Function 和 Pages 部署状态应分别核对对应部署记录；真实浏览器登录、导入、刷新读取和 CRUD 验收仍需单独确认。

## 核心数据边界

- 计划工作区七个模块分别保存：计划、工作、外语任务、整理、成绩、未来、备忘；单模块备份/同步不得覆盖其他模块。
- 独立外语学习工作区不与计划内外语任务混用，也不参与计划工作区七模块整体备份和云端快照。
- AI 工具资料库使用独立 LocalStorage 数据分区和 JSON 备份，不进入计划模块 JSON 快照。
- GitHub 仓库管理使用独立云端数据表，不进入计划工作区七模块备份或 `planner_cloud_data` 快照。
- 公司客户、项目、任务、跟进、交易、文档和附件独立于计划工作区数据；附件内容保存在私有 Storage。
- 天气缓存独立于业务数据。
- 运行日志仅用于当前设备诊断，不上传业务云端。

## 当前参考实现与外部服务

- **GitHub Pages / GitHub Actions**：代码托管、按需自动化检查和静态站点发布。
- **Supabase**：计划模块账号校验与云端快照，以及公司网站业务记录、仓库管理数据和 Edge Function。
- **Open-Meteo**：首页天气数据接口。

这些是当前实现的技术选型，不构成未来其他语言必须沿用的架构约束。

## 重要边界

- 不要把 Supabase `service_role` 密钥、真实密码或 Token 写入仓库。
- 不要把公司业务记录、AI 工具资料或 GitHub 仓库清单混入计划模块七模块快照。
- 不要把运行日志、天气缓存或独立外语学习工作区数据误认为七模块云端快照的一部分。
- GitHub 提交或构建成功不等于已部署；部署结论必须以对应 Actions / Pages deployment 成功记录为准。

## 主要文档

- [产品功能与业务规范](product-specification.md)
- [功能与系统说明](feature_and_system_guide.md)
- [技术手册](technical_manual.md)
- [部署与故障排查](deployment_and_troubleshooting.md)
- [公司网站阶段文档](company-website/README.md)
- [Git 分支工作流](git-branching-workflow.md)
