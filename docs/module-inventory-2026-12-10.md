# 现有业务模块盘点与独立开发准备度（2026-12-10）

- 盘点分支：`main`
- 盘点提交：`2fa37b469e894f94b68ab50a8c8c88f28d3fa450`
- 范围：目录树、`index.html`、`package.json`、各模块主要入口文件、部分公共脚本、测试目录和现有项目文档。
- 性质：**静态代码与目录盘点**。没有运行应用或测试，也没有对所有调用路径、数据库 RLS 和每个 SQL/RPC 逐项做运行时验证。

## 1. 盘点结论

当前仓库已经有按业务划分的 `src/` 目录，但还不是完全独立的模块化结构：

- 业务代码已经分布在 10 个模块目录中。
- 各模块的页面、CSS 和主要逻辑大多可以在自己的目录找到。
- 但 `index.html` 仍然承担大量页面结构、内嵌 CSS、入口逻辑和脚本加载顺序管理。
- 模块仍依赖主页面 DOM ID、全局对象、浏览器事件、公共登录上下文和 LocalStorage。
- 测试主要集中在根目录的 `tests/e2e/`，并未普遍放在各模块目录内。
- 公司模块已有较明显的内部文件拆分；Planner、Diary 等模块仍存在较强的页面/全局环境依赖。
- 根目录文件并非全部是公共代码，其中混合了系统入口、公共能力、业务功能、部署配置、脚本和测试工具。

**总体判断：目前是“按业务目录组织的单体前端应用”，具备逐步独立模块的基础，但还需要明确模块入口、公共资源清单和数据/接口边界。**

## 2. 当前模块清单

| 模块 | 当前主要文件 | 当前职责（按代码和现有文档判断） | 独立开发准备度 |
|---|---|---|---|
| Planner | `src/planner/planner-core.js`、`planner-domain.js` | 计划、工作、语言学习记录、整理、成绩、未来目标、备忘等个人工作区；Domain 文件承载部分分类、周期和数据规则 | 中低：已有 Domain 拆分，但主页面 DOM、全局状态、LocalStorage 和云端请求耦合较多 |
| Diary | `src/diary/diary.js`、`diary.css` | 开发日记的查询、编辑、分类、标签和保存 | 中：代码集中在模块目录，但依赖主系统认证上下文、多语言、页面 DOM 和后端 RPC |
| Language Learning | `src/language-learning/language-workspace.js`、`language-workspace.css` | 外语学习工作区、数据维护、筛选和导入/导出等 | 中：模块代码和样式相对集中；仍使用主系统多语言、工作区状态和浏览器本地存储 |
| Learning Meetings | `src/learning-meetings/learning-meetings.js`、`learning-meetings.css` | 学习会议记录与管理 | 中：模块注释说明其独立存储；仍依赖主系统语言、工作区切换和登录事件 |
| Company | `src/company/` 下多个 JS/CSS | 公司网站、客户、项目、业务概览、待办、趋势、决策、贡献分析、客户健康、交付分析、记录与附件等 | 中：内部拆分最明显，部分文件通过 ES Module import 组织；仍共享认证上下文、主页面 DOM 和统一云端 API |
| Repository Management | `src/repository-management/repository-management.js`、CSS | GitHub 仓库资料的云端管理、搜索、导入导出和清理 | 中：功能集中；依赖 CompanyContext 认证、Supabase Edge Function 和主页面入口 |
| AI Management | `src/ai-management/ai-management-workspace.js`、CSS | AI 工具资料和工作管理 | 中：模块代码集中；依赖主系统多语言、工作区事件和 LocalStorage |
| Agent | `src/agent/agent-workspace.js`、CSS | Agent 任务、Run、执行步骤、暂停/恢复和报告查看 | 中：自身 API 调用和交互相对集中；依赖主页面 DOM 与独立 Agent API |
| Stock | `src/stock/stock-dashboard.js`、CSS | 股票信息展示、刷新和本地缓存 | 中高：模块文件较集中，依赖较少；仍依赖主系统多语言和主页面 DOM 容器 |
| Weather | `src/weather/weather-dashboard.js`、CSS | 天气预报展示、刷新和缓存 | 中高：模块文件较集中；仍依赖主页面 DOM 容器和浏览器本地缓存 |

> 准备度是对“能否交给一个负责人在自己目录内完成”的初步判断，不代表代码质量评分，也不代表模块已经可以脱离主系统单独运行。

## 3. 主入口与公共能力现状

### `index.html`

当前约 551 行；包含：

- 主页面和多个工作区的 HTML 结构；
- 6 个内嵌 `<style>` 区块；
- 3 个内嵌脚本区块（启动工作区状态、管理员导航和管理员子工作区逻辑）；
- 多个业务模块 CSS 引用；
- 20 个外部脚本引用，其中包含模块脚本和公共脚本。

因此，`index.html` 目前不只是“入口和模块调用器”，还承载了不少主系统与业务页面内容。未来可逐步把模块自己的 HTML/样式/初始化逻辑归入模块目录，但不应一次性大规模搬动。

### 根目录文件分类

| 文件/目录 | 当前角色 | 是否可直接视为公共功能 |
|---|---|---|
| `i18n.js` | 多语言字典与语言切换 | 是，属于公共能力 |
| `logger.js`、`runtime-logs.js` | 日志基础能力与日志管理界面 | 基础日志可公共化；日志管理界面属于系统功能 |
| `credential-fields.js` | 登录/同步凭据表单处理 | 主系统入口能力 |
| `role-control.js` | 用户角色状态管理 | 主系统能力 |
| `entry-flow.js`、`entry-flow.css` | 登录、入口和工作区进入流程 | 主系统能力 |
| `health-check.js` | 系统健康检查 | 系统管理能力，不是所有模块都需要调用 |
| `workspace-header.css` | 工作区公共头部样式 | 公共样式候选 |
| `sw.js`、`manifest.webmanifest`、`icon.svg` | PWA、缓存与应用元数据 | 应用级基础设施 |
| `package.json`、`playwright.config.js` | 依赖、脚本和测试配置 | 项目级配置 |
| `scripts/`、`tests/` | 校验脚本与系统测试 | 项目级开发工具 |
| `supabase/` | 数据库、Edge Functions 等后端资源 | 后端/基础设施，不是前端公共组件 |
| `docs/` | 产品、技术、项目和历史文档 | 项目级文档 |

结论：根目录应按“主系统、公共能力、项目工具、后端资源、文档”理解，不应简单地把所有 `src/` 外文件都归为共通文件。

## 4. 当前主要耦合点

| 耦合类型 | 代码中观察到的情况 | 对独立开发的影响 |
|---|---|---|
| 页面 DOM | 多个模块通过固定 ID 或主页面容器查找元素 | 模块页面结构和主入口尚未完全分开 |
| 全局对象 | 使用 `window.PlannerI18n`、`window.PlannerCompanyContext`、`window.PlannerWorkspace`、`window.CompanyBusiness` 等 | 模块启动和功能调用依赖全局约定 |
| 浏览器事件 | 使用 `planner-language-change`、`planner-auth-change`、`planner-workspace-change` 等事件 | 需要明确事件名称、触发时机和数据格式 |
| 数据存储 | 多模块各自使用 LocalStorage；部分模块使用共享认证上下文访问 Supabase | 数据所有权、Key、备份和迁移需逐模块记录 |
| 脚本加载 | `index.html` 集中决定脚本加载顺序；部分脚本是普通 script，部分是 module/defer | 模块不能完全自行控制启动过程 |
| 后端调用 | Company、Diary、Repository Management 等调用 Supabase RPC/Edge Function；Agent、Stock 等使用各自 API | 接口和认证方式需要有模块级说明 |
| 样式 | 多数模块 CSS 已在各自目录，但主页面仍有大量内嵌样式 | 模块专用样式与系统公共样式边界尚未完全明确 |

## 5. 测试现状

当前测试主要集中在 `tests/e2e/`，例如：

- Planner：`planner.spec.js`、`planner-category-normalization.spec.js`、`plan-user-journey.spec.js`
- Diary：`development-diary.spec.js`
- Language Learning：`language-workspace.spec.js`
- Learning Meetings：`learning-meetings.spec.js`、`learning-meetings-smoke.spec.js`
- Company：`company-website.spec.js`、`company-business.spec.js`、`company-records.spec.js`、`company-navigation.spec.js`、`company-task-due-date.spec.js`
- Repository Management：`repository-management-navigation.spec.js`、`repository-management-bulk-clear.spec.js`
- AI Management：`ai-management-workspace.spec.js`
- Agent：当前测试目录中未发现以 Agent 模块命名的专用 E2E 文件
- Stock：当前有无独立专用 E2E 需进一步确认；当前清单未发现明确命名的 stock 测试
- Weather：`weather-dashboard.spec.js`

目前还没有形成“每个模块都在自己的目录内自带测试并可独立运行”的统一模式。短期不必移动现有测试；先在模块 API/README 中标明现有测试位置和运行方式即可。

## 6. 当前结构与目标结构的差距

| 项目 | 当前情况 | 建议下一步 |
|---|---|---|
| 模块归属 | 已按业务放在 `src/` | 暂时保留现有目录，不急于移动 |
| 模块说明 | 有部分专项文档，但没有统一的模块 README/SPEC/API 模板 | 先为试点模块补齐简明说明 |
| 模块入口 | 入口由 `index.html` 和各模块脚本共同承担 | 先定义最小模块注册/启动约定 |
| 公共资源 | 有多语言、日志、认证、公共样式等，但没有集中清单 | 建立公共资源清单，说明用途和调用方式 |
| CSS | 多数模块有自己的 CSS；主页面仍有大量内嵌样式 | 新开发优先将模块样式放模块目录；旧样式按模块逐步整理 |
| 数据边界 | 部分 LocalStorage Key 和后端接口可识别，完整数据所有权清单尚缺 | 每个模块记录自己的 Key、表、RPC、Edge Function 和备份格式 |
| 测试 | E2E 集中在根目录 | 先实现按模块选择测试，后续再决定是否移动 |
| Kotlin/Go 迁移 | 当前前端仍以 JavaScript 为主；Go/Kotlin 目标尚未在此处形成完整模块代码结构 | 先稳定业务定义和 API/数据契约，再按模块试点迁移 |

## 7. 建议目标目录（仅作为未来方向）

不要求马上创建或迁移到此目录。重点是让每个模块的东西放在一起：

```text
project/
├── index.html                 # 主系统入口和整合
├── shared/                    # 经确认可复用的公共能力
├── modules/
│   ├── planner/               # 模块自己的页面、逻辑、CSS、资源、测试和说明
│   ├── diary/
│   ├── language-learning/
│   ├── learning-meetings/
│   ├── company/
│   ├── repository-management/
│   ├── ai-management/
│   ├── agent/
│   ├── stock/
│   └── weather/
├── backend/                   # Go 后端（未来目标）
├── tests/                     # 跨模块系统级测试
└── docs/                      # 全局规范与项目说明
```

说明：这是逻辑归属示意。未来采用 Kotlin + Compose Multiplatform、Android 和 Go 后端时，实际源码目录可以按构建工具调整；模块独立负责的原则不变。

## 8. 推荐实施顺序

1. 先采用 [主系统与独立业务模块开发规范](module-development-standard.md)，不改现有代码。
2. 选择 Planner 做试点，补充模块说明、对外接口、数据边界、公共资源调用方式和测试说明。
3. 验证一个负责人能否只依据模块文档完成一个功能，并通过主系统接入。
4. 试点成功后，再选择 Stock 或 Weather 这类相对简单模块，验证规范是否适用。
5. 再逐步整理其他模块；Company 等较大模块可由一个负责人整体负责，不必为了形式拆给多人。
6. 最后再根据 Kotlin + Go 迁移计划，确定各模块的客户端、后端 API 和数据契约。

## 9. 本次盘点限制与待确认事项

- 本次没有运行页面、单元测试、E2E 或数据库查询。
- 没有逐个解析所有模块全部函数调用，因此耦合点是已检查代码中的代表性证据，不是完整调用图。
- 没有验证 Supabase 生产环境当前表结构、RLS、RPC 和 Edge Function 的实时状态；相关数据边界仍需按模块继续核对。
- 没有检查当前是否存在未列入 `src/` 的隐藏或动态加载模块。
- 在进行任何文件移动、接口改造或公共代码抽取前，需要由用户确认具体实施批次。

## 10. 模块化框架完成后的现状（2026-12-10 更新）

上文是 `2fa37b4` 时的盘点，保留为当时的记录。本节记录模块化框架各批（第 1～11b 批、方案 B、迁移 R1～R4、生命周期 L1～L4、D3～D6）完成后的状态。页面验收和 E2E 由用户确认通过（2026-12-10，用户决定标记为已完成；本次未记录逐项执行结果）。

| 模块 | 注册表 | `ctx.root` / `ctx.reportError` | 生命周期（`workspace` / `activate`） | 多语言 | 专用 E2E |
|---|---|---|---|---|---|
| Planner | 已接入（`startNow`） | 未接入（下一步候选） | 无 | 有 | `planner`、`planner-category-normalization`、`plan-user-journey` |
| Weather | 已接入 | 已接入 | `plan`，切回时 `refresh(false)`（10 分钟缓存） | 中 / 英 / 日（D5） | `weather-dashboard` |
| Stock | 已接入 | 已接入 | `plan`，切回时 `refresh(false)`（15 分钟缓存） | 中 / 英 / 日 | `stock-dashboard` |
| AI 工作管理 | 已接入 | 已接入（R1） | `ai`，切回时重绘 | 有 | `ai-management-workspace` |
| 外语学习 | 已接入 | 已接入（R1） | `language`，切回时重绘 | 无（界面固定中文） | `language-workspace`、`toeic-workspace` |
| 日记 | 已接入 | 已接入（R2） | 无（计划工作区内的区块） | 有 | `development-diary` |
| 仓库管理 | 已接入 | 已接入（R2） | 无（对话框，打开时自行刷新） | 有 | `repository-management-navigation`、`repository-management-bulk-clear` |
| 学习会议 | 已接入 | 已接入（R3） | 无（自己的打开 / 关闭） | 有 | `learning-meetings`、`learning-meetings-smoke` |
| 公司 | 已接入（`company-module.js` 单入口） | 已接入（R4） | `company`，切回时 website 重新加载客户、business 刷新当前标签页 | 有（website） | 5 个 `company-*` |
| Agent | 已接入 | 不纳入（用户决定） | 无（对话框） | 无 | `agent-workspace`（D6） |

公共部分：

- 工作区切换（`workspace-shell.js`）、认证上下文（`auth-context.js`）、模块注册表（`module-registry.js`）已从业务模块移到主系统。
- 离线缓存清单 `sw.js` 仍手动维护，但由 `validate-module-registry.mjs` 检查是否完整（D3）。
- 所有模块的样式表都由 `index.html` 静态引入（D4）。
- 每个模块目录都有 README，写明入口、数据、公共能力和测试。

仍未处理（均为用户决定保持现状或以后再做）：

- 认证方式：密码随每次请求发送、Planner / 日记 RPC 无限流（P-015，保持现状）。
- 模块 owner 字段全部为空（保持现状）。
- 没有 `destroy`：模块生命周期等于页面生命周期（见[模块生命周期设计](modular-framework-lifecycle-design-2026-12-10.md) §1）。
- Planner 尚未接入 `ctx.root` / `ctx.reportError`。

---
最后更新：2026-12-10
