# 02-02 启动与导航

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `8c6b319`（2026-12-26）
- 证据：代码核对

## 1. 启动顺序

宿主页面只加载 `src/platform/app-bootstrap.js`。它等页面解析完后逐个加载，前一个完成后才开始下一个：

1. 平台：i18n → logger → runtime-logs → health-check → module-registry → workspace-shell → theme → release-info → automation-status → auth-context
2. Weather → Stock
3. credential-fields
4. Planner Domain → Planner Core
5. Diary → Repository Management
6. role-control → entry-flow
7. Learning Meetings → Agent → AI Management → Language Learning → Company

每个模块一注册就启动，所以书写顺序就是启动顺序。多语言最先初始化，模块首次显示就能使用保存的语言。启动完成后注册 `sw.js`。

## 2. 启动失败与诊断

步骤清单在 `app-bootstrap.js` 的 `STEPS`，执行规则在 `startup-steps.js`。

- 带 `label`（功能名）的步骤可以缺少：加载失败时记下来，后面的步骤照常执行。启动完成后页面顶部列出没有加载成功的功能，并写入运行日志。模块启动时出错也列在这里。
- 不带 `label` 的步骤是登录和使用计划所必需的：i18n、module-registry、workspace-shell、auth-context、credential-fields、Planner Domain、Planner Core、role-control、entry-flow。任一步失败就停止启动，页面顶部显示“应用启动失败”。

新增模块时给它加 `label`，并在 `NOTICE_TEXTS` 或模块文字里提供英文和日文。

`window.PlannerRecodeBootstrap.getStatus()` 返回整体状态（`pending`、`loading`、`ready`、`failed`；缺少可选功能时仍是 `ready`）和每一步的结果，状态变化时发出 `recode-bootstrap-state`。

行情接口只允许正式站点访问，本地打开时请求会被 CORS 拒绝。

## 3. 进入应用

```text
打开页面 → 选择入口（个人 / 管理员）→ 登录 → 进入工作区
```

- 地址带 `?entry=admin` 时直接显示管理员登录。
- 登录成功后发出 `planner-cloud-authenticated`，入口流程随即显示工作区。
- 细节见[登录与入口](../03-platform/02-auth-and-entry.md)。

## 4. 三层导航

| 层 | 内容 | 控制方 |
|---|---|---|
| 界面模式 | 个人 / 管理员 | `role-control.js`，写入 `<html data-role>` |
| 工作区 | 计划、外语、公司、AI | `workspace-shell.js`，写入 `<html data-workspace>` |
| 模块 | 计划工作区内的七个分区、日记、学习会议 | Planner、Diary、Learning Meetings 各自处理 |

页面显示主要由 CSS 根据这两个属性控制。首屏前有一小段内联脚本先恢复它们，避免闪烁。

第三层没有统一负责人：Diary 会监听名称以 `module-`、`workspace-` 开头的按钮，Planner 切换分区时会主动关闭学习会议。目标是由平台统一管理，时间未定。

### 管理员页面

管理员界面分五个标签：数据管理、账号与同步、Agent 管理、系统维护、版本信息。内联脚本把 10 个 `<dialog>` 移进管理面板，并改写它们的 `showModal()` 和 `close()`，使弹窗显示为页面内容。

因此，使用这些弹窗的模块**必须通过 `showModal()` 和 `close()` 开关**，不能依赖原生弹窗的遮罩或焦点行为。

## 5. 独立页面

| 页面 | 进入方式 | 与主应用的关系 |
|---|---|---|
| `project-hub.html` | 页面上方的“项目管理中心”按钮（唯一入口，模块栏没有），在新标签页打开 | 共用语言和主题设置；返回时关闭标签页 |
| `test-screens.html` | 页面上的“测试画面”链接 | 测试画面 |

进入独立页面后，主应用的内存会被清空，其中包括登录状态。返回时的处理见[登录与入口](../03-platform/02-auth-and-entry.md)第 4 节。

## 6. 离线缓存

`sw.js` 在主应用启动成功后注册（`file:` 地址除外）。它采用网络优先：在线时取最新文件并更新缓存，离线时才用缓存。只处理同源 GET 请求，不拦截 Supabase。

- `APP_FILES` 是手写清单，由[规则测试](../../tests/platform/sw.test.mjs)核对，漏写 `src/` 下的文件时测试失败。
- 清单中的文件删除或改名时，要更新 `CACHE_NAME` 的编号。
- 缓存名以 `slowly-planner-recode-` 开头。启用新版本时删除本应用的旧缓存，也删除重构前应用留下的 `daily-weekly-planner-` 缓存；同源其他页面的缓存不动。
- 离线打开带参数的地址（例如 `?entry=admin`）时显示对应页面，未缓存的页面显示主应用。
