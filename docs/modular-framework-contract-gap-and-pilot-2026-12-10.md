# 模块注册契约差异表与独立性试点方案（2026-12-10）

- 依据：[项目整体交接](./project-management/project-overall-handoff-2026-12-10.md) §2.4 第 2～3 项；契约原文见[基线与契约](./modular-framework-baseline-and-contract-2026-12-10.md) §5。
- 核对基准：`main` @ `2e8cc4b`，只读核对源代码，**本文不改代码**。
- 性质：差异盘点 + 试点建议。试点实施须用户批准后另行分批。
- 前置状态（编写时）：Planner 11b 与 Domain 第 6～10 批页面验收仍待用户完成（2026-12-10 已由用户确认通过）；11c 按用户决定不做。P-014 新 E2E 工作流 Run #219 全部通过（smoke 回归 105 passed，含 Weather、Stock 专用 spec）。

## 1. 当前契约（`module-registry.js`）实际提供什么

| 契约点 | 现状 |
|---|---|
| 注册 | `PlannerModules.register({id,name,owner,mount,init,startNow?})`；id、mount、init 必填，重复 id 抛错 |
| 启动 | DOM 就绪后、mount 存在时调用一次 `init(ctx)`；`startNow` 仅 Planner 使用 |
| ctx | `id`、`root`、`i18n`、`logger`、`workspace`、`auth{getAuth,isSignedIn}`、`reportError` |
| 错误隔离 | 只捕获 `init` **同步**抛出的异常，状态记为 `failed` 并写 AppLogger |
| 查询 | `PlannerModules.list()` 返回 id/name/owner/mount/status |

## 2. 各模块差异表

“回退全局”指 ctx 缺失时仍读 `window.*`，为兼容保留，不算缺陷。

| 模块 | mount | 实际使用的 ctx 字段 | 仍直接使用的全局 | reportError / logger | 认证 | 专用 E2E |
|---|---|---|---|---|---|---|
| planner | `#app-shell`（startNow） | 无（`startPlanner(ctx)` 传入，`boot()` 不接收） | `PlannerI18n`×48、`AppLogger`×22、`PlannerAuth`×7、`PlannerDomain` 等 | 未用（自带 AppLogger 追踪） | `PlannerAuth` | 有（多个） |
| company | `#company-workspace-root` | auth、i18n、workspace（经 `company-context.js`） | 仅作回退；内部 `window.Company*` 按设计保留 | 未用 | `ctx.auth.getAuth()`（含明文密码） | 有（5 个） |
| language-learning | `#language-workspace-root` | workspace | `PlannerWorkspace`（回退）；CSS 由 JS 注入（D4） | 未用 | 无 | 有 |
| learning-meetings | `#learning-meetings-workspace` | i18n | `PlannerLearningMeetings` 自身导出 | 未用 | 无 | 有（含冒烟） |
| diary | `#development-diary` | i18n、auth | `PlannerCompanyContext`（回退） | 未用 | `getAuth()` → RPC 传 `p_username/p_password` | 有 |
| repository-management | `#repository-management-dialog` | i18n、auth | `PlannerCompanyContext`（回退） | 未用 | `getAuth()` → Basic 认证头 | 有 |
| ai-management | `#aiwm-app` | i18n、workspace | 回退全局 | 未用 | 无（仅 LocalStorage） | 有 |
| stock | `#stock-dashboard` | i18n | 回退 `PlannerI18n` | 未用 | 无（公开 Edge Function） | 有（`stock-dashboard.spec.js`） |
| weather | `#weather-dashboard` | root、reportError（§9 推广后；原为 `init:()=>init()`，ctx 被丢弃） | 无；界面文字硬编码中文（D5） | 未用 | 无（Open-Meteo 公开 API） | 有（`weather-dashboard.spec.js`） |
| agent | `#agent-workspace-dialog` | 无（设计如此：独立 agent-api 账号） | — | 未用 | 自有 Basic 认证 | **无** |

共同点：
- **10 个模块都没有使用 `ctx.reportError` 和 `ctx.logger`。**（核对时状态；§7、§9 之后 Stock 和 Weather 已使用 `ctx.root` 与 `ctx.reportError`。）
- `ctx.root` 也无人使用：各模块仍用 `getElementById` 自己查找挂载点。
- 所有 `owner` 均为空字符串。

## 3. 契约本身的缺口

1. **挂载点缺失时静默。** mount 不存在时只把状态记为 `missing-mount`，不报错、不写日志。
   - 实例：`#agent-workspace-dialog` 标记在 `5d6fca0` 中被误删，到 `015b246` 才恢复。这期间 Agent 一直没有启动，只有 E2E 能发现。
2. **异步失败不可见。** `init` 返回的 Promise 不被等待，异步失败时状态仍是 `started`。Company（ES module）、Stock、Weather 的首次加载都是异步的。
3. **没有生命周期的后半段。** 只有 `init`，没有 `destroy`，也没有处理重复进入。
   - 模块切换靠各模块自己监听 `PlannerWorkspace` 事件或 CSS 类，阶段 5 的“重复进入”验收无契约可依。
   - 2026-12-10：设计已批准，L1（注册表钩子）和 L2（AI 工作管理试点）已实施，见[模块生命周期设计](modular-framework-lifecycle-design-2026-12-10.md) §9。
4. **认证面过宽（P-015）。** `ctx.auth.getAuth()` 向所有模块返回明文用户名和密码，但只有 company、diary、repository-management 需要。处理边界见 P-015，本文不提出修改。
5. **owner 机制未落地。** 字段存在但全部为空，需要用户指定负责人（可写“用户本人”或 AI 接手角色）。
   - 用户决定（2026-12-10）：owner 为空不影响运行，**暂时保持为空**，以后优化时再填。代码和校验都不要求 owner 有值。

## 4. 试点模块比较：Weather vs Stock

| 维度 | Weather | Stock |
|---|---|---|
| 代码量 | 14 行（压缩写法，单行很长） | 210 行，可读 |
| 外部依赖 | Open-Meteo 公开 API，无认证 | 本项目 Supabase Edge Function `stock-market-api`，无认证 |
| ctx 现状 | 完全未用 | 已用 i18n |
| i18n | 无，硬编码中文 | 已接入 |
| 数据 | LocalStorage `planner:weather-dashboard:v2`（10 分钟缓存） | LocalStorage 缓存 |
| 测试 | 专用 E2E + validate-v10.39 等静态校验 | 专用 E2E（`npm run test:e2e:smoke` 含此 spec，P-014 Run #219 通过） |
| 改动风险 | 低，但压缩代码的 diff 不易审阅 | 低，代码清晰 |

**推荐：Stock 作为独立性试点。**

理由：
- Stock 已有 ctx 基础和 i18n，代码可读，试点改动能清楚展示“完整契约”长什么样。
- 新写的 E2E 已在 P-014 中通过，有回归基线（Run #219）。
- Weather 的差距主要是“没传 ctx”和“没有 i18n”，属于补齐，不是验证契约；它可以作为试点之后的第一个推广对象。

## 5. Stock 最小试点方案（待批准）

试点目标是证明一个模块可以只通过 ctx 获取宿主能力，并且可以被单独验证。

**拟改文件：**
- `src/stock/stock-dashboard.js`
- `src/stock/README.md`
- `scripts/validate-module-registry.mjs`
- `sw.js`（只升 CACHE_NAME）
- 视方案 B 决定是否改 `module-registry.js`

**方案 A（只改模块，推荐先做）：**
1. 挂载点改用 `ctx.root`（现为 `getElementById`）；全局只保留 `PlannerI18n` 回退和 `planner-language-change` 事件监听。
2. 请求失败时，除了界面提示，再调用 `ctx.reportError(error)`，让失败进入 AppLogger。
3. 在 README 写明模块的输入（ctx 字段）、输出（无全局导出）、数据（LocalStorage key、Edge Function）和测试入口，作为独立交付说明的样板。
4. validator 增加断言：Stock 不读取 `window.Planner*`（回退除外）、使用 `ctx.root` 和 `ctx.reportError`。

**方案 B（契约补强，影响全部模块，需单独批准）：**
- `missing-mount` 时调用 `reportError`，写一条日志。
- 若 `init` 返回 Promise，失败时把状态改为 `failed` 并上报。
- 两项都不改变模块代码；但会让日志里出现以前静默的问题，需要用户接受这一行为变化。

**验证：**
- `node --check`，全部 `validate-*.mjs` / `test-*.mjs`，`validate-v10.13.yml` 的本地命令。
- `stock-dashboard.spec.js` 由用户在 GitHub Actions 手动工作流中运行；本地不跑浏览器 E2E。
- 页面验收：美股卡片显示、刷新、切换语言、断网时的提示，以及控制台的 AppLogger 记录。

**不做：**
- 不改 Edge Function、Supabase 或 LocalStorage key/格式。
- 不加 destroy 生命周期（等阶段 5 场景清单确定后再设计）。
- 不动其他模块。

## 6. 需要用户确认（第 1 项已定）

1. ~~试点模块选 Stock 还是 Weather？~~ **用户确认选 Stock（2026-12-10）。**
2. ~~先做方案 A，方案 B 之后单独批？~~ **方案 A 先做；用户随后批准方案 B（2026-12-10），见 §8。**
3. 模块 owner 怎么填（2026-12-10 用户决定：暂时保持空，以后优化）：统一写仓库所有者、写 AI 接手角色，还是暂时保持空并在文档注明？
4. 试点开始前，是否要先完成 Planner 11b 和 Domain 第 6～10 批页面验收（交接文档 §2.4 建议先验收）？

## 7. 实施记录：Stock 试点方案 A

| 项目 | 内容 |
|---|---|
| 状态 | 已实施，**用户页面验收通过（2026-12-10）** |
| 改动文件 | `src/stock/stock-dashboard.js`、`scripts/validate-module-registry.mjs`、`src/stock/README.md`、`sw.js`（CACHE_NAME → `v10-73-58-stock-pilot`） |
| 代码改动 | ① 挂载点优先用 `ctx.root`，`getElementById` 只在没有注册表时使用；② 保存 `ctx.reportError`，行情请求失败时上报一次，界面行为不变；③ 没有注册表时的回退启动方式不变 |
| 未改动 | LocalStorage key、Edge Function、界面文案、注册表、其他模块；方案 B 未做 |
| 静态检查 | 见提交说明；E2E **未执行**（本地不跑浏览器测试，`stock-dashboard.spec.js` 3 个用例由 GitHub Actions 手动工作流覆盖） |
| 已知限制 | 方案 A 时注册表把函数名固定写成 `init`；方案 B 已改为由模块传入动作名，Stock 记为 `refresh`（§8） |

页面验收清单：
1. 首页美股卡片显示 7 张，刷新按钮可用。
2. 切换中文 / English / 日本語，标题和卡片文案跟着变。
3. 浏览器开发者工具里设为离线后点刷新：显示“网络请求失败，正在显示历史缓存”（有缓存时）或失败提示（无缓存时）。
4. 离线刷新后，在控制台执行 `await AppLogger.list({ module: 'Module:stock' })`，能看到一条 ERROR 记录（方案 B 后函数名为 `refresh`）。
5. 控制台执行 `PlannerModules.list()`，`stock` 的状态为 `started`。

## 8. 实施记录：方案 B（注册表错误可见化）

| 项目 | 内容 |
|---|---|
| 状态 | 已实施，**用户页面验收通过（2026-12-10）** |
| 改动文件 | `module-registry.js`、`src/stock/stock-dashboard.js`（传入动作名 `refresh`）、`scripts/validate-module-registry.mjs`、`sw.js`（CACHE_NAME → `v10-73-59-registry-error-reporting`）、契约文档 §5.5、Stock README |
| 行为变化 | ① 挂载点缺失时写一条 ERROR（`Module:<id> / mount`），状态仍为 `missing-mount`；② `init` 返回的 Promise 被拒绝时，状态改为 `failed` 并写 ERROR；③ `ctx.reportError(error, action)` 支持动作名，默认 `init` |
| 影响范围 | 当前 10 个模块的 `init` 都不返回 Promise，②暂不改变它们的行为；挂载点在当前页面上都存在，正常情况下①不会产生日志。日志只写 IndexedDB（无 AppLogger 时写 console.error），不显示在界面上 |
| 未改动 | 模块启动顺序、`startNow`、ctx 字段、其他模块代码 |
| 解决的缺口 | §3 第 1、2 项；第 3～5 项（无销毁、认证面、owner）不在本次范围 |
| 检查 | 新增静态检查：10 个挂载点在 `index.html` 中各出现一次（防止再出现 Agent 弹窗标记被误删）；注册表行为测试新增：动作名记录、缺失挂载点上报、Promise 拒绝改为 failed、Promise 成功保持 started、有 AppLogger 时不写 console；E2E **未执行** |

页面验收清单（在 §7 的 1～5 项之外）：
1. 正常打开首页，执行 `(await AppLogger.list({ query: 'Mount element not found' })).length`，结果为 0（所有挂载点都存在）。
2. 执行 `PlannerModules.list().filter(m => m.status !== 'started')`，结果为空数组。
3. 个人入口、管理员入口、各模块切换照常可用。

## 9. 实施记录：推广到 Weather

用户在 Stock 方案 A、B 页面验收通过后，决定把同样的做法推广到 Weather（2026-12-10）。

| 项目 | 内容 |
|---|---|
| 状态 | 已实施，**用户页面验收通过（2026-12-10）** |
| 改动文件 | `src/weather/weather-dashboard.js`、`src/weather/README.md`、`scripts/validate-module-registry.mjs`、`sw.js`（CACHE_NAME → `v10-73-60-weather-ctx`） |
| 代码改动 | ① 注册时直接传 `init`（原来是 `init:()=>init()`，ctx 被丢弃）；② 挂载点优先用 `ctx.root`；③ 天气请求失败时调用 `ctx.reportError(e, 'refresh')`；④ 没有注册表时的回退启动改为 `()=>init()`，避免把 DOM 事件当作 ctx 传入 |
| 未改动 | LocalStorage key、Open-Meteo 请求、界面文字和行为；多语言（D5）不在本次范围 |
| 检查 | 新增静态检查和假 DOM 行为测试（通过注册表启动时不按 id 查找挂载点；请求失败上报一次、动作名为 `refresh`；界面仍显示失败提示）；E2E **未执行** |

页面验收清单：
1. 首页天气卡片显示东京、横滨 7 天天气，“立即刷新”可用。
2. 断网后点刷新：有缓存时显示“网络请求失败，已使用历史数据”，没缓存时显示“天气暂时无法获取，请稍后重试”。
3. 断网刷新后，在控制台执行 `await AppLogger.list({ module: 'Module:weather' })`，能看到一条函数名为 `refresh` 的 ERROR。
4. 执行 `PlannerModules.list().find(m => m.id === 'weather').status`，结果为 `started`。

## 10. 其余模块迁移计划（用户批准，2026-12-10）

Stock 试点（方案 A、B）和 Weather 推广都已通过页面验收。按[项目整体交接](./project-management/project-overall-handoff-2026-12-10.md) §2.4 第 4 项，先制定其余模块的迁移计划，用户已批准按计划执行：顺序 R1 → R2 → R3 → R4，Agent 不纳入，Planner 暂不纳入，采用 §10.1 的上报规则（2026-12-10）。

### 10.1 每个模块要做的事（与 Stock、Weather 相同）

1. **挂载点：** 通过注册表启动时用 `ctx.root`，按 id 查找只留给没有注册表的旧启动方式。
2. **错误上报：** 在“意外失败”处调用 `ctx.reportError(error, '<步骤名>')`，界面提示保持不变。
3. **检查：** 在 `validate-module-registry.mjs` 加静态检查。代码小、依赖少的模块再加假 DOM 行为测试，其余靠模块已有的专用 E2E（由 GitHub Actions 手动工作流运行）。
4. **收尾：** 更新模块 README、升 `sw.js` CACHE_NAME、在本文追加实施记录。

**上报范围规则：**
- **上报：** 本地存储读写失败、云端或网络请求失败、已保存数据无法解析。
- **不上报：** 用户输入或用户选择的文件不合格（例如导入的 JSON 无效、超过大小），以及按设计的空状态。这类情况只给界面提示。
- 只上报 `error` 本身（注册表只记录 message 和模块 id），不把认证信息、请求参数或用户数据放进日志。

### 10.2 分批建议

| 批次 | 模块 | 主要上报点（行号为核对时的 main @ `41ed1f6`） | 风险 | 理由 |
|---|---|---|---|---|
| R1 | ai-management | 本地数据加载、保存、导出失败（现在写 `console.error`，第 16、17、19 行）；导入文件无效不报 | 低 | 只用 LocalStorage，代码短；顺带把 4 处 `console.error` 收进 AppLogger |
| R1 | language-learning | 本地数据读取、保存失败（第 157、176、186 行）；导入无效 JSON 不报 | 低 | 只用 LocalStorage；挂载点由 `ROOT` 常量查找，改动集中 |
| R2 | diary | 日记加载、保存、删除失败（第 24、27、28 行） | 中 | 用云端 RPC 和 `getAuth()`；只上报错误消息，不碰认证（P-015） |
| R2 | repository-management | 云端连接、加载、删除、清空、导入失败（第 53、76、146、151、172、178 行）；第 144、170 行是输入校验，不报 | 中 | 同上，走 `company-api` Edge Function |
| R3 | learning-meetings | 本地存储失败（第 241、261 行，现有 `console.warn`）；导入无效不报 | 低 | 有冒烟和完整 spec 覆盖；放在 R1/R2 验收后，避免同时改动太多页面 |
| R4 | company（三部分） | 在 `company-context.js` 增加 `reportError(error, action)`，三部分的云端加载、保存失败经它上报 | 中高 | 代码最大（`company-business.js` 1351 行），5 个 spec；单独一批 |
| 可选 | agent | Agent API 请求失败（第 43～66 行），登录失败（用户名或密码错误）不报 | 低 | 认证模型独立；是否纳入由用户决定，且 Agent 仍没有专用 E2E |
| 不纳入 | planner | — | — | 已有 AppLogger 动作追踪（23 个函数），再接 `reportError` 会重复记录；启动方式（`startNow`）特殊。等 Planner 11b、Domain 6～10 批验收后再评估 |

每批完成后由用户做页面验收，通过后再进入下一批。

### 10.3 明确不做

- 不改 LocalStorage key、数据格式、云端 RPC/Edge Function 和认证（P-015 单独立项）。
- 不改界面文字和提示方式，不加多语言。
- 不加销毁或重复进入的生命周期（§3 第 3 项，等阶段 5 场景清单）。
- 不填 owner（§6 第 3 项仍待用户决定）。

### 10.4 需要用户确认

1. 分批顺序是否按 R1 → R2 → R3 → R4？
2. Agent 是否纳入（可选批）？
3. Planner 暂不纳入是否同意？
4. §10.1 的“上报 / 不上报”规则是否同意？

## 11. 实施记录：迁移 R1（ai-management、language-learning）

| 项目 | 内容 |
|---|---|
| 状态 | 已实施，**用户页面验收通过（2026-12-10）** |
| 改动文件 | `src/ai-management/ai-management-workspace.js`、`src/language-learning/language-workspace.js`、两个模块的 README、`scripts/validate-module-registry.mjs`、`sw.js`（CACHE_NAME → `v10-73-61-rollout-r1`） |
| ai-management | 根元素改用 `ctx.root`；加载（含已保存数据无法解析）、保存、导出失败经 `ctx.reportError` 上报，动作名 `load` / `save` / `export`；没有注册表时仍写 `console.error`。导入文件不合格不上报，保持原来的 `console.error` |
| language-learning | 新增 `rootEl()`，所有按 id 查找根元素的地方（初始化、滚动、聚焦、点击范围判断）改为优先 `ctx.root`；本地读取失败、已保存数据无法识别（`load`）、V1 迁移写回失败（`migrate`）、保存失败（`save`）上报；导入无效 JSON 不上报 |
| 未改动 | LocalStorage key 和数据格式、界面文字和提示、导入导出逻辑、`index.html` 中的 `?v=2.1.2` 参数 |
| 检查 | 静态检查和两个假 DOM 行为测试（已保存数据损坏 / 存储被禁用时各上报一次，并渲染到 `ctx.root`）；E2E **未执行**（`ai-management`、`language-workspace`、`toeic-workspace` 等 spec 由 GitHub Actions 手动工作流覆盖） |

页面验收清单：
1. AI 工作管理：列表显示、评分、隐藏、新增和编辑工具、导出 JSON、导入 JSON 都正常。
2. 外语学习区：各标签页切换、新增和编辑内容、练习、托业题库、导入导出都正常；切换标签后页面回到顶部。
3. 正常使用后，在控制台执行 `await AppLogger.list({ module: 'Module:ai-management' })` 和 `await AppLogger.list({ module: 'Module:language-learning' })`，结果都是空数组。
4. （可选）在 AI 工作管理中导入一个无效 JSON：界面提示文件无效，`AppLogger.list({ module: 'Module:ai-management' })` 仍为空。

## 12. 实施记录：迁移 R2（diary、repository-management）

| 项目 | 内容 |
|---|---|
| 状态 | 已实施，**用户页面验收通过（2026-12-10）** |
| 改动文件 | `src/diary/diary.js`、`src/repository-management/repository-management.js`、两个模块的 README、`scripts/validate-module-registry.mjs`、`sw.js`（CACHE_NAME → `v10-73-62-rollout-r2`） |
| 做法调整 | §10.2 列的是各个 catch 位置；实施时改为在**发出云端请求的一处**统一上报（diary 的 `rpc()`、仓库管理的 `cloudRequest()`），这样每次失败只记一条，不会因为多个 catch 重复记录 |
| diary | 根元素改用 `ctx.root`；网络失败和服务返回错误上报，动作名是 RPC 名（如 `planner_diary_list_week`）；返回数据格式不对（`load`）、保存结果为空（`save`）上报；未登录不上报 |
| repository-management | 弹窗元素改用 `ctx.root`；网络失败、限流、其他服务错误上报（`cloud-get` / `cloud-put`）；云端数据无法识别上报 `load`。未登录、项目不匹配、`AUTHENTICATION_FAILED`、`VALIDATION_ERROR` 不上报 |
| 安全 | 只上报错误对象；注册表只记录 message 和模块 id，不含账号、密码、请求参数或用户数据。认证方式未改（P-015） |
| 未改动 | RPC 和 Edge Function 调用、认证、数据格式、界面提示文字 |
| 检查 | 静态检查和两个假 DOM 行为测试：服务错误、网络失败各上报一次；未登录、`AUTHENTICATION_FAILED` 不上报；云端数据无法识别记为 `load`；内容渲染到 `ctx.root`。E2E **未执行**（日记、仓库管理的 spec 由 GitHub Actions 手动工作流覆盖） |

页面验收清单：
1. 开发日记：登录后周视图、日视图、搜索、新增、编辑、删除都正常。
2. 仓库管理：打开、新增、编辑、删除、导入预览和确认、导出、清空都正常。
3. 正常使用后，在控制台执行 `await AppLogger.list({ module: 'Module:diary' })` 和 `await AppLogger.list({ module: 'Module:repository-management' })`，结果都是空数组。
4. 未登录时打开开发日记和仓库管理：界面提示请先登录，第 3 项的查询结果仍为空。
5. （可选）断网后在日记点“今天”或打开仓库管理：界面提示网络失败，日志里各有一条 ERROR（日记的函数名是 RPC 名，仓库管理是 `cloud-get`）。

## 13. 实施记录：迁移 R3（learning-meetings）

| 项目 | 内容 |
|---|---|
| 状态 | 已实施，**用户页面验收通过（2026-12-10）** |
| 改动文件 | `src/learning-meetings/learning-meetings.js`、`src/learning-meetings/README.md`、`scripts/validate-module-registry.mjs`、`sw.js`（CACHE_NAME → `v10-73-63-rollout-r3`） |
| 代码改动 | 工作区元素改用 `ctx.root`（打开、关闭、语言切换时判断是否可见，以及 Planner 调用的公开 `closeWorkspace()`）；本地数据无法读取（`load`）、保存失败（`save`）经 `ctx.reportError` 上报；没有注册表时读取失败仍写 `console.warn` |
| 不上报 | 导入无效 JSON、表单校验错误、网址解析失败（用户输入） |
| 未改动 | LocalStorage key `planner:learning_meetings`、数据格式、.ics 导出、公开 API、界面提示 |
| 检查 | 静态检查和假 DOM 行为测试（已保存数据损坏时上报一次且不再写 `console.warn`；打开和公开 `closeWorkspace()` 都作用在 `ctx.root` 上）；E2E **未执行**（学习会议冒烟 spec 在相关文件变更推送后由 GitHub Actions 自动运行，完整 spec 由手动工作流覆盖） |

页面验收清单：
1. 打开学习会议：列表显示正常；新增、编辑、删除、导出 .ics、AI 解析助手和导入都正常。
2. 从学习会议切换到计划、日记或其他工作区，学习会议界面正常关闭。
3. 正常使用后，在控制台执行 `await AppLogger.list({ module: 'Module:learning-meetings' })`，结果为空数组。
4. （可选）导入一个无效 JSON：界面提示错误，第 3 项的查询结果仍为空。

## 14. 实施记录：迁移 R4（company）

| 项目 | 内容 |
|---|---|
| 状态 | 已实施，**用户页面验收通过（2026-12-10）** |
| 改动文件 | `src/company/company-context.js`、`company-website.js`、`company-business.js`、`company-records-workspace.js`、`src/company/README.md`、`scripts/validate-module-registry.mjs`、`sw.js`（CACHE_NAME → `v10-73-64-rollout-r4`） |
| company-context.js | 新增 `root()`（优先 `ctx.root`，否则按 id 查找静态挂载点）、`reportError(error, action)`（没有注册表时不做任何事）、`reportApiError(error, action, code)`（按错误码判断是否上报） |
| 三个部分 | 按 id 查找根元素的 3 处改为 `root()`；各自的请求函数在网络失败和服务返回错误时上报一次，动作名 `website-<method>` / `business-<method>` / `records-<method>`；文件直传失败上报 `records-upload`（文件过大 413 不报）。动作名不含请求路径，因为路径里可能有搜索词 |
| 不上报的错误码 | `AUTHENTICATION_FAILED`、`VALIDATION_ERROR`、`INVALID_JSON`、`REQUEST_TOO_LARGE`、`RECORD_NOT_FOUND`、`RECORD_IN_USE_OR_INVALID_RELATION`、`FILE_TOO_LARGE`、`FILE_TYPE_NOT_ALLOWED`、`INVALID_FILE_NAME`、`FILE_CONTENT_MISMATCH`、`INVALID_TRANSACTION_AMOUNT`；限流、数据库或存储不可用、服务器错误、未知错误码都上报 |
| 未覆盖 | 分页读取时客户端发现条数不一致（“数据不完整”）的检查点没有单独上报；服务端返回 `LIST_INCOMPLETE` 时会上报。未登录、项目不匹配在发请求前就返回，不上报 |
| 未改动 | `company-api` 调用、认证、数据格式、内部全局对象和事件、界面提示 |
| 检查 | 静态检查；`company-context.js` 的行为测试（`root()` 优先 `ctx.root`、没有 ctx 时回退；服务错误上报、账号和输入类错误码不报）；Company 模块加载冒烟（注册到 `#company-workspace-root`，三个全局对象存在）。三个部分代码较大，未做假 DOM 行为测试，靠 5 个 Company E2E spec（GitHub Actions 手动工作流）覆盖；E2E **未执行** |

页面验收清单：
1. 进入个人公司：客户列表、搜索、筛选、新增、编辑、删除正常。
2. 业务标签（项目、跟进、任务、概览、决策中心等）切换和增删改正常。
3. 记录标签（交易、文件、现金流）正常；上传一个小文件，再删除。
4. 正常使用后，在控制台执行 `await AppLogger.list({ module: 'Module:company' })`，结果为空数组。
5. （可选）删除一个仍被项目关联的客户：界面提示不能删除，第 4 项的查询结果仍为空。
6. （可选）断网后点客户页的“刷新”：界面提示网络失败，日志里有 `website-get` 的 ERROR（若业务标签同时刷新，也会有 `business-get`）。

## 15. 迁移计划完成情况与下一步

- R1～R4 都已实施并通过用户页面验收（2026-12-10）。除 Agent（按计划不纳入）和 Planner（暂不纳入）外，其余 8 个模块都通过 `ctx.root` 取得挂载点，并按 §10.1 的规则上报失败。
- §3 的契约缺口：第 1、2 项已由方案 B 解决；第 3 项（销毁和重复进入）、第 4 项（认证面，P-015）、第 5 项（owner）仍未处理。
- 下一步是阶段 5 系统集成验收，场景清单和测试数据规则见 [模块化框架阶段 5 系统集成验收场景](modular-framework-stage5-integration-acceptance-2026-12-10.md)，执行前需用户确认其中第 6 节。

## 16. 实施记录：D3 缓存清单检查、D5 Weather 多语言

| 项目 | 内容 |
|---|---|
| 状态 | 已实施；用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果） |
| 改动文件 | `src/weather/weather-dashboard.js`、`src/weather/README.md`、`scripts/validate-module-registry.mjs`、`sw.js`（CACHE_NAME → `v10-73-65-weather-i18n`）、基线文档 D3/D5 行 |
| D3 | 不改 `sw.js` 的做法，加一条检查：`index.html` 引入的本地文件、它们的 ES 模块导入、模块运行时插入的样式表，都必须在 `APP_FILES` 中；`APP_FILES` 中的文件也必须存在。当前清单完整 |
| D5 | Weather 新增 zh/en/ja 文案表（与 Stock 相同做法）；标题、`aria-label`、状态、按钮、城市名、天气描述、出行建议、日期格式都随语言变化；切换语言时按最后一次的数据和状态重新渲染。中文文字与原来完全相同 |
| 未改动 | 天气请求、缓存 key、排序规则、错误上报 |
| 检查 | D3 检查用“删掉一个文件”的方式验证过能报错；Weather 行为测试覆盖英文、日文、切回中文和默认中文；E2E **未执行** |

页面验收清单（已计入 P-016）：
1. 切换 English / 日本語 / 中文，天气卡片的标题、按钮、状态、城市名、天气描述、出行建议和日期都跟着变。
2. 刷新后语言保持，天气数据正常。

## 17. 实施记录：D4 外语学习样式静态引入

| 项目 | 内容 |
|---|---|
| 状态 | 已实施；用户确认通过（2026-12-10，用户决定标记为已完成，包括 E2E；本次未记录逐项执行结果） |
| 改动 | `index.html` 在 `<head>` 末尾加 `<link … language-workspace.css data-lw-style>`（就是原来 JS 插入的位置，层叠顺序不变）；`language-workspace.js` 删除插入代码；README、基线文档 D4 行；`sw.js` CACHE_NAME → `v10-73-66-language-css-static` |
| 检查 | `validate-module-registry.mjs` 新增：样式表只引入一次、位于 `</head>` 前、模块不再插入；D3 检查继续确认它在 `APP_FILES` 中。E2E **未执行** |
| 页面验收 | 打开外语学习，样式与之前一致（卡片、按钮、移动端布局） |

## 18. 实施记录：Planner 接入 ctx.root / ctx.reportError

| 项目 | 内容 |
|---|---|
| 状态 | 已实施（2026-12-10，用户要求）；**用户页面验收通过（2026-12-10）**，用户标记为已完成；E2E 本地未执行 |
| 改动 | `planner-core.js`：`startPlanner` 先保存 `ctx.root` 和 `ctx.reportError`；退出登录时隐藏的主界面改为 `ctx.root`（没有 ctx 时按 id 查找）；本地存储 5 处失败调用 `report()`：`load`（读取失败、数据无法识别，各 2 处）、`save`（写入失败 1 处）。`sw.js` CACHE_NAME → `v10-73-70-planner-ctx` |
| 不上报 | 云端上传 / 下载失败：已各自写入 `AppLogger.error('Cloud', …)`，按“只报一次”规则不再重复；登录失败、导入文件无效属于用户操作，不报 |
| 未改动 | 其他 `document.getElementById` 查找（登录框、对话框等在 `#app-shell` 之外，换成 `ctx.root` 没有意义）；`PlannerI18n`、`AppLogger` 的直接使用（即 11c，未做）；LocalStorage key、云端 RPC |
| 检查 | `validate-module-registry.mjs` 增加静态检查：`startPlanner` 第一行保存 ctx、主界面改用 `ctx.root`、5 处上报的位置和步骤名、4 个云端日志保持原样。故意删掉 `save` 上报、或把主界面改回只按 id 查找，均被发现。Planner 代码与页面耦合较深，没有做假 DOM 行为测试 |

页面验收清单：
1. 正常登录、切换各子模块、退出登录，界面正常。
2. （可选）在控制台把 `personal-planner:v1` 改成无效 JSON 后刷新：页面提示数据无法读取；运行日志里出现 `Module:planner` / `load` 一条。

最后核对日期：2026-12-10
