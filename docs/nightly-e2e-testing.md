# Manual Playwright Regression and Stability Testing

## Purpose

This project is a static HTML application. The browser suite verifies real user-visible behavior without changing the production application or its data format.

## Safety boundary

- Every test uses a fresh Playwright browser context and its isolated LocalStorage.
- The test intercepts the Supabase login RPC and returns a synthetic success response.
- Every other request under `/rest/v1/` is blocked by Playwright.
- No real Supabase account, password, snapshot, upload, or download is used.
- The tests do not open cloud-sync dialogs or invoke cloud synchronization.
- Test records exist only in the temporary browser context created by the test runner.

## Test coverage

- All nine plan module navigation buttons (shared dimensions and distinct color themes).
- Independent LocalStorage partitions for the seven planner modules: Plan, Work, Language, Organize, Results, Future, and Memo.
- The other workspace specs under `tests/e2e/` (company, repository management, language, TOEIC, AI management, learning meetings, diary, weather, entry flow); `npm run test:e2e:smoke` runs every normal `*.spec.js` while excluding `@stability`.
- Create/save behavior in each module.
- Persistence after a browser reload.
- Plan completion-state persistence.
- Long-running repeated module navigation and LocalStorage JSON/schema audits (duration set by the manual run input, default 10 minutes).
- Uncaught browser JavaScript errors.
- Failure-only screenshots and retained-on-failure Playwright traces, uploaded with the HTML/JSON reports and stability summary.

## Run locally

> **Not run locally by default.** Local browser runs first require downloading the Chromium build that matches the installed Playwright version (`npx playwright install chromium`), which is slow and often stalls on a missing or mismatched browser. Day-to-day local checks use the Node static validators instead; run the browser suite only when the user explicitly asks, preferably through the manually triggered GitHub Actions workflows. Report browser tests that were not run as "not run". See [Git branching and daily development rules](git-branching-workflow.md) §3.

Requirements: Node.js 24, Python 3, and npm.

```bash
npm install
npx playwright install chromium
npm run test:e2e
```

Run only the normal browser regression tests:

```bash
npm run test:e2e:smoke
```

Run a shorter stability test while developing:

```bash
STABILITY_DURATION_MINUTES=2 npm run test:stability
```

## GitHub Actions workflow operations

### Current operating decision

- **Manual only.** The automatic schedule has been removed from the workflow YAML to conserve Actions minutes; `.github/workflows/nightly-e2e.yml` now defines only `workflow_dispatch`. It does not run on a schedule, on pushes, or on pull requests. It previously ran daily at 02:00 JST (`0 17 * * *` UTC); restoring that requires adding a `schedule` trigger back to the YAML, which is a workflow change that needs explicit approval.
- A manual run creates two independent jobs: `browser-regression` and `stability`.
- The regression job runs the focused Company Navigation spec and `npm run test:e2e:smoke`; the smoke command excludes tests tagged `@stability`.
- The stability job runs only `npm run test:stability`. Its duration is selected through the `stability_minutes` input (1, 5, 10, 30, or 60 minutes; default 10).
- The two jobs have no dependency on each other. A failed or timed-out regression job does not skip the stability job; each job uploads its own reports and diagnostics.
- Playwright global timeout is configured separately for the regression job (60 minutes) and stability job (75 minutes); the Actions job timeouts are 75 and 90 minutes respectively.
- Separately, GitHub Actions can also disable a workflow in its settings; that state is not a Git commit. Other workflows are unaffected by either setting.
- Disabling a workflow does **not** reliably cancel a run that is already in progress. Open that run and use **Cancel workflow** separately if it should stop.
- Do not treat the disabled state as evidence that browser tests passed. Report browser validation as not run unless a specific run has completed successfully.

### Disable Nightly Playwright

1. Open the repository on GitHub and select **Actions**.
2. In the workflow list, select **Manual Playwright regression and stability**.
3. Open the workflow's `...` menu and select **Disable workflow**.
4. Confirm the disabled state on the workflow page.
5. If a run is already active, open its run page and select **Cancel workflow** separately.

### Re-enable Nightly Playwright

1. Open **Actions** in the repository.
2. Select **Manual Playwright regression and stability**.
3. Open the workflow's `...` menu and select **Enable workflow**.
4. Enabling only makes manual runs available again; it does not add a schedule, because the YAML has no `schedule` trigger. Ordinary pushes and pull requests do not start this suite.

### Run manually when needed

1. Re-enable the workflow first if GitHub does not offer the manual run action while it is disabled.
2. Open **Actions → Manual Playwright regression and stability → Run workflow**.
3. Select the branch and stability duration, then start the run.
4. Inspect the `browser-regression` and `stability` jobs separately. Confirm both jobs completed; a green regression job alone does not establish stability-test success.


## Interpreting results

A green workflow means the browser scenarios and the configured soak duration completed without detected failures. It is not a proof that every possible application state is defect-free. A failed run should be inspected through the HTML report and any attached screenshot/trace.


## Unified MVP testing principles

Use these principles as the default for new feature development and module coverage:

1. Reuse one shared mocked-auth Playwright Fixture.
2. For each new module, begin with the most basic user-operation test.
3. Prioritize create, edit, complete, reload, and data-retention behavior where those operations apply.
4. Avoid large numbers of repetitive tests for simple features; reuse existing helpers and smoke coverage.
5. Isolate cloud requests by default. Tests must not access or modify production data.
6. Add dedicated tests only when a feature has complex business rules or a relevant history of defects.

### Authentication and cloud boundary

The shared Fixture simulates a successful frontend login for browser-flow testing. It is not a verification of real Supabase authentication, authorization, or RLS policies. The login RPC is mocked and other Supabase REST requests are blocked. Real backend authentication and cloud-permission checks, when needed, must be handled separately in a dedicated non-production test environment.

### Default development workflow

For a routine module or feature change, add the smallest useful Playwright scenario using the shared Fixture, run the relevant validation workflow, and report exactly which checks ran. Expand coverage only when risk or observed failures justify it.


## 2026-12-10 运行记录与专项分析

- [Run #217 失败分析与后续验证记录](e2e-run-217-analysis-and-followup-2026-12-10.md)：记录 Run #217、Run #218 的失败归因及本轮三类修复。
- Run #217 未完成完整 E2E；Run #218 也在 25 分钟 Playwright 全局超时前未完成全套回归。未运行的测试不得计为通过。
- Run #218 最终结果：84 passed、7 failed、15 did not run；Company Navigation 专项通过。稳定性测试当时与常规 E2E 同一进程执行，不能证明它在回归失败后仍会独立执行。
- 本轮已将回归与稳定性拆成两个无依赖的 Actions jobs；需由用户手动启动新工作流验证两者是否按预期独立执行。
- **Run #219 验收通过**：[GitHub Actions Run #219](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/48511276768)，Commit `210dd66f91f7094f23ff2755ec8fafd446b2b726`。`browser-regression` Job 成功：Company Navigation 专项 2 passed，完整 smoke 回归 105 passed；`stability` Job 独立成功：10 分钟稳定性测试 1 passed（实际约 10.1 分钟）。两个 Job 均成功上传独立报告与诊断制品。该结果确认本次修复和工作流拆分通过此次配置的浏览器回归/稳定性验收，但不等同于所有真实后端权限、生产数据或所有可能场景均已验证。
