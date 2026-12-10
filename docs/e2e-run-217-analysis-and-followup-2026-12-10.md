# E2E Run #217 失败分析与后续验证记录（2026-12-10）

## 1. 文档用途与结论

记录 2026-12-10 的 Nightly Playwright E2E 运行 #217、失败归因、获批准的三项测试脚本修正，以及后续 Run #218 的初始状态。

**当前结论：**
- Run #217 未完成完整回归：83 passed、6 failed、17 did not run，另有 2 项报告错误；Playwright 全局超时为 25 分钟。
- 失败项不能全部归因为业务代码回归。三个问题已确认属于测试脚本/测试流程问题，并已只修改测试脚本。
- AI Management 排序、Development Diary 新建入口、Repository Management 批量清空相关失败仍需进一步核实，暂不修改业务代码。
- Run #218 已启动；本记录写入时，前置步骤和 Company Navigation 专项测试通过，完整浏览器回归仍在运行。
- 稳定性测试是否实际执行，必须以 Run #218 最终报告和稳定性摘要为准。Run #217 因完整 E2E 阶段触发全局超时，不能认定稳定性验证通过。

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

## 4. Run #218 当前复测

- Workflow：[Run #218](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/48502558086)
- Run ID：`48502558086`
- Commit：`57c116f41f11083f2f2eac00032df902bb443fab`
- 本记录写入时状态：`in_progress`。
- 已完成并通过：Checkout、Node.js 设置、Playwright 安装、Chromium 安装、Company Navigation 专项测试。
- 正在执行：`npm run test:e2e`（完整浏览器回归及其配置中的测试）。
- 尚未完成：最终结果、未运行数量、稳定性摘要和报告制品。
- 后续应在 Run #218 完成后补录最终结论；不得把当前运行状态写成通过。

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
最后更新：2026-12-10（Run #218 进行中）
