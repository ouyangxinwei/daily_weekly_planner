# 99aiweb 阶段 A 调查与交接

## 1. 仓库基线

- 仓库：`ouyangxinwei/daily_weekly_planner`
- 当前默认分支：`main`
- 本次调查时 main HEAD：`e8dd3b16413b4773b687f3d25ae859370dff76f0`
- 当前应用版本文件：`VERSION = 10.73.35`
- 当前应用形态：原生 HTML/CSS/JavaScript，GitHub Pages 发布；仓库也使用 npm/Playwright 执行部分自动化测试。
- 仓库协作规则：日常开发直接在 `main`；纯文档变更不升级应用 VERSION；部署状态必须依据 Pages 实际部署记录判断。

## 2. 现有工作区导航调查

当前个人页面共享工作区导航位于根目录 `index.html`：
- 容器：`#shared-workspace-navigation`
- 工作区切换组：`#workspace-switch`
- 四个现有按钮 ID：`workspace-plan`、`workspace-language`、`workspace-company`、`workspace-ai`
- 当前顺序：计划工作区、外语学习工作区、个人公司网站、AI 工作管理。
- 退出登录按钮位于该导航中，但不属于四个工作区状态。

切换行为由根目录 `workspace-shell.js` 管理：
- 当前工作区状态只接受 `plan`、`language`、`company`、`ai` 四种值；
- 写入 `<html data-workspace>` 和 LocalStorage `personal-planner:active-workspace:v1`；
- 为四个现有按钮同步 `aria-pressed`；
- 切换时派发 `planner-workspace-change` 事件。

**设计约束：** `aiTool` 是指向外部独立网站的链接，不是第五个工作区状态。实施时应使用语义正确的链接元素，视觉上放在现有四个入口之后；不要把它加入 `WORKSPACES` 数组，不要改变 `PlannerWorkspace.current()/set()`、LocalStorage key、事件或现有按钮行为。它只应出现在个人页面，不出现在管理员入口或其他页面。外部网站 URL 应在部署后填入；新标签页/当前标签页行为待确认或按现有交互约定决定。

## 3. 项目与数据边界

- `99aiweb/` 是仓库内独立网站项目目录。
- 现有「AI 工作管理」是个人 AI 工具资料库，使用 LocalStorage + JSON 备份；它与 99aiweb 的日本市场内容网站是两个不同产品，不复用其业务数据。
- 现有「个人公司网站」是客户、项目、跟进、交易、文档等业务管理工作区；不与 99aiweb 混用。
- 99aiweb 首版不依赖慢慢计划登录态、Supabase 表、公司 API 或现有个人数据。
- 慢慢计划只在个人页面提供唯一的 aiTool 入口；网站内部导航属于 99aiweb 自身，不算慢慢计划的额外入口。

## 4. 独立部署建议

建议先继续共用同一 GitHub 仓库，但由 Cloudflare Pages 建立单独的网站项目：
- Git 仓库：`ouyangxinwei/daily_weekly_planner`；
- Pages 项目的根目录指向 `99aiweb`；
- 首版静态站点可直接发布静态文件；若后续采用 Astro 等生成器，再设置对应构建命令和输出目录；
- 慢慢计划继续使用 GitHub Pages，发布流程与 99aiweb 分开；
- Pages 默认域名可先用独立的 `*.pages.dev` 地址；
- 部署成功并确认最终 URL 后，再把该 URL 配置到慢慢计划的 aiTool 链接。

具体 Cloudflare 构建设置需在技术栈确定后核对，不在阶段 A 提前创建项目或配置服务。

## 5. 阶段 A 文件范围

本阶段计划新增：
- `99aiweb/README.md`：项目入口、定位、边界、目录规划和阶段状态；
- `99aiweb/docs/requirements.md`：初步产品需求；
- `99aiweb/docs/phase-a-handoff.md`：现状调查、入口契约和部署建议；
- 更新 `docs/README.md`：登记新项目文档入口。

不修改 `index.html`、`workspace-shell.js`、`sw.js`、`VERSION`、CHANGELOG、现有业务模块或 Supabase 资源。

## 6. 阶段 A 验证与未完成事项

- [x] 确认仓库、默认分支和当前应用版本。
- [x] 确认四个工作区入口及工作区切换机制。
- [x] 确认 99aiweb 与现有 AI 工作管理、个人公司网站的数据和职责边界。
- [x] 形成独立部署建议。
- [x] 建立项目 README、初步需求和阶段交接文档。
- [ ] 关键词需求与搜索竞争调研。
- [ ] 确定首批用户问题、内容栏目和文章选题。
- [ ] 确定视觉设计与技术栈。
- [ ] 开发、测试和独立部署网站。
- [ ] 在部署 URL 确认后增加慢慢计划 aiTool 链接。

本阶段未开发网站、未配置 Cloudflare、未运行网站构建或浏览器测试；未修改慢慢计划的个人页面入口。

## 7. MVP 实施记录（2026-12-17）

- 在 `99aiweb/` 新增 `index.html`、`style.css`、`script.js`，建立日语静态首页、响应式布局和移动端导航。
- 新增 `coming-soon.html`，供慢慢计划入口在独立部署前使用。
- 慢慢计划根目录 `index.html` 在现有四个工作区入口之后新增语义化链接 `#workspace-aitool`，并使用 `data-personal-only` 限定个人入口可见。
- 更新 `workspace-header.css` 以容纳该独立链接；未修改 `workspace-shell.js`，未加入工作区状态、LocalStorage 或切换事件。
- 未修改 `sw.js`、`VERSION`、`package.json`、登录/数据/API/数据库功能；未配置 Cloudflare。
- 临时入口当前地址：`./99aiweb/coming-soon.html`。这是同一 GitHub Pages 站点中的临时页面，不是独立部署地址。
- 后续待办：日本市场关键词调研、补充真实文章内容、完善隐私/广告披露、独立部署并将入口切换至正式 URL。
- 验证说明：本轮通过 GitHub 文件写入完成；需要在 GitHub Pages 实际部署后做浏览器检查和四工作区回归。未将未执行的浏览器测试标记为通过。
