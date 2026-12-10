# Planner Domain 重构过程记录：第 7～10 批（2026-12-10）


> **更新（2026-12-10）：** 第 6～10 批页面验收：用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果）。下文“待验收”的描述保留为当时的记录。
> **用途：** 记录从接手 [Planner Domain 重构专项交接](planner-domain-refactoring-handoff-2026-12-10.md) 开始，到第 7～10 批完成、统一测试和推送为止的完整流程，供后续维护者和验收人员参考。
>
> **结论：** 第 7～10 批已完成并直接提交 `main`。Playwright 规划器测试文件 34 项全部通过；CI 静态校验与重构前基线结果完全一致，没有新增失败项。**真实页面验收（第 6～10 批）尚未进行，等待用户手动验收。**

## 1. 任务来源与工作方式

- 用户要求：打开交接文档继续 Planner 代码整体重构；过程中忽略测试步骤，全部重构完成后再统一测试；最后生成从接手开始的重构流程文档。有重要问题先确认。
- 执行者：Claude Code（交互式会话），直接在 `main` 开发。
- 依据文档：交接文档、[深度重构评估报告](deep-refactoring-assessment-2026-12-09.md)、现有 `src/planner/planner-domain.js`、`src/planner/planner-core.js`、`tests/e2e/planner-category-normalization.spec.js`。

## 2. 执行前确认（用户已回答）

| 问题 | 用户选择 |
|---|---|
| 本次重构范围 | **第 7～10 批**：统计与进度和分页、优先级/星标摘要与定位、全局搜索排序与匹配、当前标签批量清理/随机计划过期/分类使用数。存储、云端、备份校验、DOM 不动 |
| 最后测试方式 | 由 Claude 在本机运行 Playwright 规划器测试文件和 CI 静态校验，并给出真实结果；页面手动验收由用户完成 |
| 提交方式 | 每批一个提交，最后统一推送；`sw.js` 缓存名在最后统一更新一次 |
| 流程文档位置 | 新建本文件，并在交接文档中更新状态、加链接 |

交接文档要求“先完成第六批验收再开始第七批”。用户要求忽略中间测试、最后统一测试，因此第 6 批与第 7～10 批一起在最后验证。

## 3. 基线核对

| 项目 | 结果 |
|---|---|
| 接手时 `main` HEAD | `bd90a54`（docs: index planner domain refactoring handoff）。交接文档所列 `4114651` 之后只有两个文档提交，代码无差异 |
| 备份分支 `Code_Refactoring_BK261209` | 远程仍指向 `15db8568865113c6a4d1167640c058dd8c578992`，与基准一致；只读核对，未做任何写操作 |
| 交接文档 5.3 节重复导出 `completionKey,    completionKey,` | 确认存在，来源为第 5 批提交 `dcf0f0b`。属格式问题（重复属性无运行影响），在第 7 批中删除重复项，未重排导出对象 |
| 既有静态校验 | 在基线上已有 24 个 `validate-*.mjs` 失败（见第 7 节），与本次无关 |

## 4. 各批次内容

所有新函数都是纯函数：不访问 DOM、LocalStorage、Supabase、事件或全局状态。“是否已完成”由 Core 以 `isDone(plan)` 或 `keyForPlan(plan)` 传入，Domain 不感知当前模块。Core 只保留参数组装、DOM 和流程。

### 第 7 批：统计与进度、分页（`8c005ed`）

| Domain 新增 | 说明 |
|---|---|
| `getProgressStats({ allPeriodPlans, plans, isDone })` | 返回 `total / done / percent / periodTotal / periodDone / canClearPeriod / canClearCompleted`。进度按**筛选后的列表**计算；“清空当前周期 / 清空已完成”按钮按**当前周期全部未归档计划**判断，与原实现一致 |
| `getPagination({ total, page, pageSize })` | 页码夹取（无效或超出时回到有效范围）、切片起止、“第 x–y 条”、五个页码按钮窗口 |

Core：`render()` 与 `renderPagination()` 改为调用以上函数；删除导出对象中的重复 `completionKey`。

### 第 8 批：优先级 / 星标摘要与定位（`1b432db`，测试修正 `4913fa7`）

| Domain 新增 | 说明 |
|---|---|
| `sortPlans(plans, sort, isDone, { tolerateMissingCreatedAt })` | 统一排序规则（默认、优先级、标题、创建时间升序/降序，同值保持输入顺序）。`getPlanList` 和优先级定位共用；全局搜索使用 `tolerateMissingCreatedAt: true` 保留其“缺少 createdAt 视为空字符串”的原有行为，列表保持原来的严格比较 |
| `buildPrioritySummary` | 从 Core 原样迁移：未完成、未归档计划按 1～5 星计数 |
| `getPriorityDistribution(plans, completions, keyForPlan, allowedPeriods)` | 星标摘要 5→1 星的数量和百分比；Plan 模块限定七个列表周期 |
| `findFirstPriorityTarget` / `findFirstPriorityPeriod` | 从 Core 迁移：按排序找到某星级第一个未完成计划及其所在周期 |

Core：删除三个函数定义；`renderStarSummary()` 改为遍历 `getPriorityDistribution()` 的结果，按钮、点击定位逻辑不变。

### 第 9 批：全局搜索（`8ffe109`，测试修正 `a551bd1`）

| Domain 新增 | 说明 |
|---|---|
| `GLOBAL_SEARCH_MODULES` | 计划之外的检索顺序：工作、外语、整理、成绩、未来、备忘 |
| `planMatchesGlobalQuery(plan, query)` | 标题、备注、参考 URL 匹配（缺失字段按空字符串） |
| `getGlobalSearchCandidates(module, state, period, sort, date)` | 原 Core `orderedGlobalSearchPlans`：排除归档；Plan 模块只取指定周期并排除已过期的随机周期计划；按当前排序 |
| `findGlobalSearchMatch({ snapshots, query, sort, date })` | 先按七个计划周期顺序，再按其他模块顺序，返回第一个匹配 `{ module, period, plan }` 或 `null` |

Core：删除 `orderedGlobalSearchPlans`；`globalSearch()` 仍负责读取各模块快照（含 LocalStorage）、切换模块、渲染和滚动定位，只把匹配查找交给 Domain。

### 第 10 批：当前标签批量清理、随机计划过期、分类使用数（`5787457`）

| Domain 新增 | 说明 |
|---|---|
| `getActiveTabPlans(plans, module, period)` | 当前标签的未归档计划（Plan 模块按周期，其他模块全部）。`getPlanList` 的 `allPeriodPlans` 也改用它 |
| `getCompletedTabPlans(plans, module, period, isDone)` | “清空已完成”的目标 |
| `getExpiredRandomPlans(plans, date)` | 随机周期计划中周期键已过期的记录 |
| `countCategoryUsage(plans, trash, category)` | 计划 + 回收站中仍使用该分类的数量（用于禁止删除使用中的分类） |

Core：`clearCurrentTab`、`clearCompletedInCurrentTab`、`expireRandomPlans`、`categoryUsageCount` 改为委托；确认对话框、移入回收站、提交状态逻辑不变。

### 收尾（`464f6ae`、`cc4ac16`）

- `sw.js` 缓存名：`daily-weekly-planner-v10-73-42-planner-domain-archive-filter-1` → `daily-weekly-planner-v10-73-43-planner-domain-batches-7-10`。缓存资源列表、`index.html` 脚本顺序未变（未新增或改名文件）。
- 修正第 6 批测试的一个错误期望值（见第 6 节）。

## 5. 新增测试

`tests/e2e/planner-category-normalization.spec.js` 由 25 项增至 **34 项**（新增 9 项，均直接调用 `window.PlannerDomain`）：

| 批次 | 测试 |
|---|---|
| 7 | 进度统计与清空按钮可用性（含 0 条、全未完成、四舍五入 67%）；分页夹取与五按钮窗口（空列表、超出页码、缺省页码、中间页、末尾页） |
| 8 | 星标分布（排除已完成/归档、无效优先级回落 1 星、周期限定）；按周期顺序定位第一个未完成星级计划；`sortPlans` 严格/宽松 createdAt 处理且不修改输入数组 |
| 9 | 搜索候选（排除归档和过期随机计划、已完成排后、缺少 createdAt 排序）；跨周期与跨模块的匹配顺序、无匹配返回 null、缺失字段不匹配 “undefined” |
| 10 | 当前标签/已完成标签选择（Plan 与其他模块、非数组输入）；过期随机计划识别与分类使用数（含回收站） |

编写过程中修正了两处测试自身问题（未改产品代码）：标题排序改用 ASCII 标题以避免依赖中文排序规则；比较器调用顺序相关的严格 createdAt 用例改为必然触发的数据；Domain `completionKey` 要求合法 `period`，测试数据补上 `period`。

## 6. 统一测试（全部重构完成后）

### 6.1 Playwright

命令（本机临时配置，未提交）：

```bash
npx playwright test -c playwright.local-chromium.config.mjs tests/e2e/planner-category-normalization.spec.js
```

- **环境问题：** 本机 Playwright 1.56.1 对应的浏览器（`chromium_headless_shell-1194`、`chromium-1194`）未安装或不完整，直接运行 `npm run test:e2e` 会因找不到浏览器而 34 项全部失败（与代码无关）。未下载浏览器，改用临时配置 `playwright.local-chromium.config.mjs`：继承项目 `playwright.config.js`，仅设置 `channel: 'chrome'` 使用本机已安装的 Google Chrome。该文件只在测试期间存在，已删除，未提交。
- **第一次运行：** 33 通过、1 失败。失败项为第 6 批测试“preserves stable ordering for every supported plan-list sort mode”的标题排序断言：期望 `甲, 乙, 丙`，实际 `丙, 甲, 乙`。
- **原因：** `localeCompare(..., 'zh-CN')` 按拼音排序（丙 bǐng < 甲 jiǎ < 乙 yǐ）。把 Domain 换回重构前基线 `bd90a54` 的版本运行同一测试也同样失败，说明是第 6 批测试期望值写错，不是行为变化。产品排序规则未改；测试期望改为 `c, a, b` 并加注释（`cc4ac16`）。
- **最终运行（2026-12-10）：34 passed（47.5s），0 failed，0 skipped。**

### 6.2 CI 静态校验

对 `.github/workflows/validate-v10.13.yml` 中的 83 条 `node --check` / `node scripts/validate-*.mjs` 命令，在当前代码和基线 `bd90a54`（临时 worktree，已删除）上各运行一次：

| | 通过 | 失败 |
|---|---|---|
| 基线 `bd90a54` | 59 | 24 |
| 重构后 | 59 | 24 |

两边逐条结果完全一致，**本次没有新增失败**。24 个既有失败：`validate-v10.14 / 25 / 26 / 27 / 29 / 33 / 34 / 35 / 36 / 37 / 38 / 53 / 54 / 56 / 58 / 59 / 60 / 61 / 62 / 63 / 64 / 65 / 66 / 70`。抽样原因：文件迁入 `src/` 后旧脚本仍查找旧位置的字符串、版本号/缓存名格式与旧正则不符（例如 v10.70 要求缓存名含 `src-repository-migration-3`）。

### 6.4 后续：24 个旧静态校验的整理（2026-12-10，同日完成）

用户随后要求整理这 24 个失败项。原则：**不删除有效检查、不放宽到“只要能通过”**；每个失败都先找到功能在当前代码中的真实位置，再更新断言。

| 原因类别 | 涉及脚本 | 处理 |
|---|---|---|
| 版本号写死成列表（新版本发布后必然失败）：APP_VERSION、`sw.js` 缓存名、`VERSION`/`package.json` | 33～38、56、58～66、70 | 新增 `scripts/lib/release-contract.mjs`，改为“格式正确 + 不低于引入该功能的版本”（如 v10.63 → 至少 10.63）。不再需要每次发版都往旧脚本里追加版本号 |
| 只读 `index.html`，但运行代码已迁到 `src/planner/planner-core.js` / `planner-domain.js` | 14、25、26、27、29、35、36 | 改为同时读取这些文件 |
| 模块已迁入 `src/` 的导入路径 | 34、35（外语工作区）、53、54（公司模块） | 改为新路径 |
| 代码已重写成等价的新形式 | 33（模块按钮事件改名 `moduleName`）、35（外语按钮文字改为“外语”、启动脚本新增 `ai` 工作区）、14（移动计划改用 `updateCompletion`） | 改为匹配当前写法，检查意图不变 |
| 校验自身缺陷 | 36（`extract()` 循环读错变量）、33（以 `validPriority` 作切片终点，该函数迁到 Domain 后切片失效） | 修正脚本逻辑 |
| 检查的规则已迁入 Planner Domain（含本次第 7～9 批） | 14、27、29 | 新增 `scripts/lib/planner-domain.mjs`，在 VM 中加载真实 Domain，改为**行为断言**：七模块默认分类、完成记录键、全局搜索周期顺序与匹配字段、排除归档/过期随机计划、星标统计、优先级定位、分页切片。比原来的源码文本搜索更严格 |

结果：CI 中 83 条命令 **83 通过、0 失败**。不在 CI 中的 `validate-v10.13.mjs`（同类文本迁移问题）和 `validate-v10.67.mjs`（缺少 `data/repositories.seed.json`）当时仍失败，记录在 `scripts/README.md`。

随后（同日）按用户要求整理 `validate-v10.13.mjs`：备份导入检查改为当前通用的“非计划模块只接受本模块备份”守卫；云端分区改为 `CLOUD_PARTITIONS` 中的 `organize:'organizer'`；“上传时保留整理模块云端数据”改为当前按分区循环保留的写法；整理模块默认分类和“整理模块不按周期过滤”改为通过 `loadPlannerDomain()` 做行为断言；缓存名改用 `assertCacheNameAtLeast(10, 13)`。现在 `scripts/` 下全部 `validate-v*.mjs` 中只剩 `validate-v10.67.mjs`（缺数据文件）失败。

### 6.3 未执行

- 真实页面验收（第 6～10 批），见第 8 节清单。
- 其他 Playwright 测试文件（本次只运行规划器 Domain 测试文件）。
- GitHub Actions / Pages 部署结果：推送后由负责部署的人确认，提交成功不等于部署成功。

## 7. 兼容性约束核对

| 约束 | 结果 |
|---|---|
| LocalStorage key、七个模块数据分区 | 未改 |
| 计划 / 完成记录 / 回收站 / 归档字段、JSON 备份格式 | 未改 |
| 分类默认值、周期、优先级、状态、日期、搜索字段、排序规则 | 未改（排序与搜索的严格/宽松差异按原样保留） |
| 完成记录键与计划 ID 关联、回收站 30 天保留 | 未改 |
| 云端同步、认证、RPC、数据库 | 未触及 |
| 新框架、构建系统、TypeScript | 未引入 |
| Domain 中的副作用 | 无；新增函数均为纯函数 |
| 永久备份分支 | 只读核对，未修改 |

## 8. 待用户页面验收

第 6 批清单见交接文档第 6 节。第 7～10 批补充：

- [ ] 进度条、“x / y 完成”在筛选、搜索、切换周期后正确。
- [ ] “清空当前周期”“清空已完成”按钮的可用状态正确；执行后只移入当前标签的对应计划，30 天内可恢复。
- [ ] 分页：超过 10 条时出现分页，页码窗口最多 5 个，翻页、跳页、“第 x–y 条，共 n 条”正确；删除使当前页消失时自动回到有效页。
- [ ] 星标摘要：各星级数量和百分比正确；Plan 模块点击星级跳到第一个含该星级未完成计划的周期和页码并高亮；其他模块同样定位。
- [ ] 全局搜索：先按七个计划周期、再按工作→外语→整理→成绩→未来→备忘查找；不命中归档和过期随机计划；命中后切换模块/周期并高亮。
- [ ] 随机周期计划跨天/周/月后自动清除。
- [ ] 分类仍被计划或回收站使用时不能删除。

## 9. 提交记录

| 提交 | 说明 |
|---|---|
| `8c005ed` | 第 7 批：进度统计与分页；删除重复导出 |
| `1b432db` | 第 8 批：星标摘要与优先级定位，新增 `sortPlans` |
| `4913fa7` | 第 8 批测试：去除排序规则和比较器顺序依赖 |
| `8ffe109` | 第 9 批：全局搜索排序与匹配 |
| `a551bd1` | 第 9 批测试：补充合法 period |
| `5787457` | 第 10 批：当前标签清理、随机过期、分类使用数 |
| `464f6ae` | `sw.js` 缓存名更新 |
| `cc4ac16` | 修正第 6 批标题排序测试期望值 |
| （本文件所在提交） | 过程记录与交接文档状态更新 |

## 10. 建议的下一步

1. 用户完成第 6～10 批页面验收；通过后在交接文档中记为“用户确认通过”。
2. ~~单独一批处理 24 个既有失败的旧静态校验~~ 已完成（见 6.4），CI 静态校验 83/83 通过。`validate-v10.13` 也已整理通过；剩余 `validate-v10.67`（缺少 `data/repositories.seed.json`）待处理。
3. 本机执行 `npx playwright install chromium` 安装与 1.56.1 匹配的浏览器，之后可直接使用 `npm run test:e2e`（需用户同意下载）。
4. Core 剩余职责以存储、云端同步、备份导入导出、渲染和事件为主，副作用较多。若继续拆分，建议先单独评估“备份 / 快照校验”这类纯校验逻辑，并先确认 JSON 备份格式的兼容测试点。
