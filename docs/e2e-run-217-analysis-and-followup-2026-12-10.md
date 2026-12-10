# E2E Run #217 失败分析与后续验证记录（2026-12-10）

## 1. 文档用途与结论

记录 2026-12-10 的 Playwright E2E Run #217、Run #218、失败归因，以及用户批准的一次性三类修复批次。

**当前结论：**
- Run #217 未完成完整回归：83 passed、6 failed、17 did not run，另有 2 项报告错误；Playwright 全局超时为 25 分钟。
- 失败项不能全部归因为业务代码回归。三个问题已确认属于测试脚本/测试流程问题，并已只修改测试脚本。
- AI Management 排序、Development Diary 新建入口、Repository Management 批量清空相关失败仍需进一步核实，暂不修改业务代码。
- Run #218 最终结果：84 passed、7 failed、15 did not run；Company Navigation 专项通过；Playwright 在 25 分钟全局超时后终止。
- Run #218 的稳定性测试与普通 E2E 在同一个 Playwright 进程内，无法满足“回归失败时仍独立执行稳定性测试”的要求，因此本轮将其拆为独立 Actions job。

## 2. Run #217 基本信息

- Workflow：Nightly Playwright E2E and Stability
- Run：[Run #217](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/48496685805)
- Run ID：`48496685805`
- Commit：`e987358ad9af15e4720d59914b18e84068111c94`（Planner 11b）
- 结果：83 passed、6 failed、17 did not run，另有 2 项报告错误。
- Playwright 配置：全局超时 1,500,000 ms（25 分钟）；单项测试超时 360,000 ms；workers=1、fullyParallel=false、retries=0。
- 完整 E2E 阶段达到全局超时，因此剩余 17 项未运行。不能把该次运行称为完整回归通过。
- 报告制品包含 HTML 报告、results.json、截图、error-context 和 Trace。

### 2.1 失败项分类

| 范围 | 观察到的问题 | 当前判断 | 后续处理 |
|---|---|---|---|
| Admin workspace navigation | `[data-admin-module="data"]` 匹配导航按钮及隐藏子工作区中的同名元素，触发 strict mode violation | 测试选择器范围过宽；快照中数据管理区域本身可见 | 已改为限定在 `#admin-module-nav` 内 |
| Language workspace | 测试期望按钮文本“外语任务”，当前页面按钮实际为“外语” | 断言使用旧文案 | 已更新测试期望 |
| Planner admin-only automation panel | 通用登录辅助函数会选择个人入口；测试随后等待管理员入口，最终停留在个人工作区 | 测试登录流程与目标角色冲突 | 已在该测试中直接访问管理员入口并独立登录 |
| AI Management sorting | 排序方向切换后的行顺序断言失败；快照显示当前排序标题为升序，需结合测试动作与实现复核 | 尚不能判定为测试断言错误或业务排序缺陷 | 暂不修改，先检查排序交互和实际行顺序 |
| Development Diary | 测试等待旧的新增按钮选择器；失败快照可见“＋ 记一笔”入口 | 可能是选择器/DOM 契约过时；尚未验证点击后表单是否正常打开 | 先核实新增流程，再决定是否只改测试 |
| Repository Management bulk clear | 失败快照显示 Company 页面出现“请求的功能不存在”，仓库管理入口未显示；Trace 中出现 404 请求 | 可能是测试 Mock 路径、实际 API 路径或测试工作区进入流程不一致；根因未确认 | 核对请求 URL、Mock 规则和入口流程，不先改业务代码 |

上述表格按问题组归纳；失败测试用例数量与涉及的 spec 文件数量不是同一个统计口径。

### 2.2 环境/基础设施观察

- Stock Supabase Edge Function 请求出现 CORS 拒绝：本地测试来源为 `http://127.0.0.1:4173`，响应允许来源为正式 Pages 域名 `https://ouyangxinwei.github.io`。这说明测试环境来源与 Edge Function CORS 配置不匹配，但目前没有证据证明它直接导致上述每个失败项。
- Playwright 环境中出现 Service Worker 注册受阻提示；应与业务断言失败分开记录。
- Repository Management Trace 中出现 404；需要检查具体请求 URL 与测试 Mock 是否一致。

### 2.3 稳定性验证边界

Run #217 的完整 E2E 阶段在 25 分钟全局超时处终止。未运行的测试不得记为通过；没有稳定性摘要也不能声称稳定性检查完成。工作流 Job 的 60 分钟超时并不会覆盖 Playwright 自身的 25 分钟全局超时。

## 3. 已批准并实施的三项测试脚本修正

用户明确批准：**只处理第一批三个测试脚本问题，不碰业务代码。**

| 文件 | 修正 | 提交 |
|---|---|---|
| [tests/e2e/admin-workspace-navigation.spec.js](https://github.com/ouyangxinwei/daily_weekly_planner/blob/main/tests/e2e/admin-workspace-navigation.spec.js) | 管理员模块按钮定位限定到 `#admin-module-nav`，避免隐藏子工作区元素造成严格模式冲突 | [7abd517](https://github.com/ouyangxinwei/daily_weekly_planner/commit/7abd51712e680b3d9ba0f6960addeea1e04dd7e7) |
| [tests/e2e/language-workspace.spec.js](https://github.com/ouyangxinwei/daily_weekly_planner/blob/main/tests/e2e/language-workspace.spec.js) | 将旧文案断言“外语任务”改为当前界面文案“外语” | [ca7c925](https://github.com/ouyangxinwei/daily_weekly_planner/commit/ca7c925e558a7db76848a167f705869739dacf3a) |
| [tests/e2e/planner.spec.js](https://github.com/ouyangxinwei/daily_weekly_planner/blob/main/tests/e2e/planner.spec.js) | 管理员专属用例直接访问 `/?entry=admin` 并完成管理员登录，不再使用个人工作区登录结果 | [57c116f](https://github.com/ouyangxinwei/daily_weekly_planner/commit/57c116f41f11083f2f2eac00032df902bb443fab) |

实施范围：
- 只改以上三个测试脚本。
- 未修改业务代码。
- 未修改共享测试辅助文件 `tests/e2e/helpers.js`。
- 未修改 AI Management、Diary、Repository Management、Stock 或其他测试。
- 以上修改已通过 GitHub 回读确认；提交本身不等于 Playwright 测试通过。

## 4. Run #218 最终结果与失败归因

- Workflow：[Run #218](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/48502558086)
- Run ID：`48502558086`
- Commit：`57c116f41f11083f2f2eac00032df902bb443fab`
- 结果：84 passed、7 failed、15 did not run；Company Navigation 专项测试通过。
- Playwright 全局超时仍为 25 分钟；完整 E2E 未完成。
- 失败项：
  1. Admin workspace navigation：测试要求打开 `#agent-workspace-dialog`，页面中实际缺少该 HTML 容器，属于源代码缺陷。
  2. AI Management 排序：默认已按评分降序；第一次点击会切换为升序。测试却在第一次点击后仍期待降序，属于测试动作/断言顺序错误。
  3. Development Diary：测试使用旧的 `[data-add]` 选择器；实际新增入口为 `#diary-new-entry`，属于测试选择器过时。
  4. Planner 管理员自动化面板：`[data-admin-module="system"]` 同时匹配导航标签和三个隐藏子页面，属于测试选择器范围过宽。
  5. Repository Management 两项批量清空测试及一项导航测试：页面当前把仓库管理入口放在管理员“数据管理”子工作区，测试仍从 Company 工作区寻找入口，属于测试工作区流程过时。
- 这七项中，只有 Agent 工作区容器缺失明确需要修复业务页面源代码；其余六项按当前真实页面行为修正测试。

## 5. 后续处理顺序

1. 等待 Run #218 完成，保存最终摘要、失败列表、HTML 报告和 Trace。
2. 首先确认本次修复的三个问题是否消失。
3. 对仍失败项按“测试断言/选择器问题、测试环境或 Mock 问题、真实业务问题”分类。
4. 只有证据确认是测试脚本问题时，才提出测试脚本最小修正；若确认是业务缺陷，先单独报告影响和修复方案，等待用户授权。
5. 若完整 E2E 再次触发全局超时，单独评估超时预算、测试分组和稳定性测试是否能独立执行；不得通过删除断言或跳过失败用例换取绿色结果。
6. Stock CORS 应作为测试环境/服务端允许来源配置问题单独处理，避免将正式域名配置和本地测试来源混为一谈。

## 6. 关联文档

- [夜间 E2E 测试说明](nightly-e2e-testing.md)：工作流操作和通用测试原则。
- [Planner Domain 重构专项交接](planner-domain-refactoring-handoff-2026-12-10.md)：Planner 11b 和页面验收状态。
- [模块化框架重构总方案与交接](modular-framework-refactoring-handoff-2026-12-10.md)：整体模块化目标和系统集成验收要求。
- [认证上下文密码暴露面分析](auth-context-credential-exposure-2026-12-10.md)：与本次 E2E 修复分离的安全技术债。

---
最后更新：2026-12-10（Run #218 结果已归档；新修复等待手动 Actions 验收）


## 7. Run #218 后的一次性修复批次（2026-12-10）

用户批准将测试代码、Agent 页面源代码和 Actions 工作流三类修正一次完成，并直接更新 `main`。实施按三个逻辑独立提交完成：

1. **测试代码修正**：[657afc5](https://github.com/ouyangxinwei/daily_weekly_planner/commit/657afc531aeb70f8ed7d6e97b9555284f6a03f7b)
   - AI Management：先验证默认降序，再验证点击切换升序、再次点击恢复降序。
   - Development Diary：使用当前页面真实入口 `#diary-new-entry`。
   - Planner：把管理员模块选择器限定在 `#admin-module-nav`。
   - Repository Management：新增管理员测试登录辅助函数，三项测试统一从管理员“数据管理”入口进入。
2. **Agent 源代码修正**：[015b246](https://github.com/ouyangxinwei/daily_weekly_planner/commit/015b24611265321f5ee83e3d76ad88b5d9bec9b0)
   - 在 `index.html` 补齐 Agent 对话框及脚本依赖的全部 DOM ID：登录区、任务创建/列表、Run 步骤、执行报告和操作按钮。
   - 对照 Agent 脚本的所有 `getElementById` 引用，静态核对缺失 ID 为 0。
3. **工作流修正**：[be76d94](https://github.com/ouyangxinwei/daily_weekly_planner/commit/be76d943624b343b5dec96921eda058baa38abd4)
   - `browser-regression` 执行 Company Navigation 专项及 `npm run test:e2e:smoke`。
   - `stability` 独立执行 `npm run test:stability`。
   - 两个 job 无依赖关系；回归失败不会跳过稳定性测试。
   - 稳定性时长可选 1/5/10/30/60 分钟，默认 10 分钟；两类 job 分别上传报告和诊断制品。
   - Playwright 全局超时改为可由环境变量分别配置，回归 60 分钟、稳定性 75 分钟。

**验收边界：** 已通过 GitHub 回读核对 main 当前为三个提交、九个文件变更；Agent 脚本引用的 DOM ID 均已存在；工作流定义了两个独立 job，并分别调用 smoke 与 stability 命令。当前尚未执行新工作流，因此 Playwright 修复是否通过仍未确认。由于仓库没有可用的工作流手动 dispatch 操作，本次未擅自声称测试已启动；需要在 GitHub Actions 页面手动运行 **Manual Playwright regression and stability**。


## 8. Run #219 最终验收结果（2026-12-10）

- Workflow：[Run #219](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/48511276768)
- Run ID：`48511276768`
- Branch：`main`
- Commit：`210dd66f91f7094f23ff2755ec8fafd446b2b726`
- 总体结论：两个独立 Job 均成功（`browser-regression`、`stability`）。

### 8.1 Browser regression

- Company Navigation focused tests：2 passed。
- 完整常规浏览器回归（排除 `@stability`）：105 passed。
- 报告与诊断制品：`nightly-playwright-regression-219`（Artifact ID `16386142688`）。

### 8.2 Stability

- 输入时长：10 分钟。
- 稳定性测试：1 passed，实际约 10.1 分钟。
- 报告与诊断制品：`nightly-playwright-stability-219`（Artifact ID `16386552279`）。

### 8.3 验收结论与边界

本次运行确认本轮 AI Management 排序、Diary 入口、Planner 管理员定位器、Repository Management 测试进入流程、Agent 工作区 HTML 补齐，以及回归/稳定性 Job 解耦后的浏览器自动化验收通过。两个 Job 分别完成并成功上传制品。

该结果仅覆盖本次 GitHub Actions 环境和已配置的 Playwright 场景，不代表生产 Supabase/RLS、真实云端账号、生产数据读写、所有模块的完整系统集成或所有浏览器环境均已验收。此前记录的认证上下文凭据暴露面、模块独立性和阶段 5 系统集成等工作仍按各自事项跟踪。

- P-014：本轮 E2E 定向修复与自动化验收完成，可关闭该事项。
- 其余项目遗留工作由用户另行安排其他维护者接手；本次验收不自动批准或启动其他重构/技术债事项。
