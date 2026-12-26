# 02-02 启动与导航

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `eea5ffa`（2026-12-25）
- 证据：代码核对，加上 2026-12-25 在本地临时副本中各加载一次两版页面（未登录）

## 1. 正式版启动顺序

`index.html` 混用普通脚本、`defer` 脚本和 ES 模块，所以**模块的启动顺序和脚本的书写顺序不同**。实测如下：

| 时机 | 启动内容 |
|---|---|
| 解析页面时 | 平台脚本执行；Planner 因 `startNow` 立即启动 |
| 解析完成后 | Repository Management → Agent → AI Management → Language Learning → Company |
| `DOMContentLoaded` | 多语言初始化并发出 `planner-language-change` → Weather → Stock → Diary → Learning Meetings |

因此前两组模块启动时，保存的语言还没有恢复，要靠随后的 `planner-language-change` 重新显示文字。

## 2. 重构版启动顺序

宿主页面只加载 `src/platform/app-bootstrap.js`，由它逐个加载，前一个完成后才开始下一个：

1. 平台：i18n → logger → runtime-logs → health-check → module-registry → workspace-shell → auth-context
2. Weather → Stock
3. credential-fields
4. Planner Domain → Planner Core
5. Diary → Repository Management
6. role-control → entry-flow
7. Learning Meetings → Agent → AI Management → Language Learning → Company

此时页面已解析完，每个模块一注册就启动，所以书写顺序就是启动顺序。

### 与正式版的差异

| 差异 | 影响 |
|---|---|
| 多语言最先初始化 | 模块首次显示就能使用保存的语言 |
| Weather、Stock 早于 Planner 启动 | 正式版在 Planner 之后；两者目前不依赖 Planner |
| 全部模块在脚本陆续加载后启动 | 页面可能先显示骨架，再出现内容 |
| 不注册 Service Worker | 开发页没有离线能力 |
| 任一步加载失败就停止 | 正式版某个脚本失败时，后面的脚本仍会执行 |

最后一项是可靠性差异：非关键模块（例如 Stock）加载失败，会让后面的 Planner 也无法启动。**建议**切换前改为只有平台和 Planner 失败才停止，其他模块失败时记录错误并继续。此项待确认。

### 启动诊断

`window.PlannerRecodeBootstrap.getStatus()` 返回整体状态（`pending`、`loading`、`ready`、`failed`）和每一步的结果，状态变化时发出 `recode-bootstrap-state`。失败时页面顶部会显示提示。

### 已确认的加载结果

2026-12-25 的加载检查中，21 个步骤全部完成，10 个模块均为 `started`，没有脚本错误。行情请求被 CORS 拒绝，因为接口只允许正式站点访问；正式版在本地同样如此。

这只说明**页面能加载**。登录、数据读写和各项功能仍未测试。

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
| `project-hub.html` | 个人导航链接，在新标签页打开 | 共用语言和主题设置；返回时关闭标签页 |
| `test-screens.html` | 入口页链接 | 测试画面 |
| `99aiweb/`、`88WordGame/` | 新标签页 | 独立项目 |

进入独立页面后，主应用的内存会被清空，其中包括登录状态。返回时的处理见[登录与入口](../03-platform/02-auth-and-entry.md)第 4 节。

## 6. 离线缓存

`sw.js` 采用网络优先：在线时取最新文件并更新缓存，离线时才用缓存。只处理同源 GET 请求，不拦截 Supabase。

- `APP_FILES` 是手写清单。已核对：清单中没有不存在的文件，`src/` 下的 JS 和 CSS 都已列入。
- 清单文件或内容变化时要更新 `CACHE_NAME`。
- 重构版的 `01ReCode/dev/sw.js` 做法相同，**尚未注册**。与正式版的差异：
  - 缓存名以 `slowly-planner-recode-` 开头，只删除自己的旧缓存。
  - 离线打开带参数的地址（例如 `?entry=admin`）时显示对应页面，不一律回到首页。
  - 清单由[规则测试](../../dev/tests/platform/sw.test.mjs)自动核对，漏写 `src/` 下的文件时测试失败。
- 上线时的做法见[上线与回滚](../07-migration/01-cutover-and-rollback.md)。
