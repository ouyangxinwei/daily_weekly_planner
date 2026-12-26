# 03-03 多语言、日志、健康检查与公共函数

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `8c6b319`（2026-12-26）
- 代码：`src/platform/` 下的 `i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js`、`release-info.js`、`shared/`

## 1. 多语言

支持中文（`zh`，默认）、英文（`en`）、日文（`ja`）。

| 接口 `window.PlannerI18n` | 说明 |
|---|---|
| `getLanguage()`、`setLanguage(lang)` | 读取、切换；保存到 `personal-planner:language:v1` |
| `locale()` | 用于日期和数字格式 |
| `t(text)` | 以**中文原文**为键查找译文，找不到时返回原文 |
| `addTexts(texts)` | 模块登记自己的译文：`{ 中文: [英文, 日文] }`，已有的键保留原值 |

切换时发出 `planner-language-change`，`detail` 为 `{ language, locale }`。初始化时也会发出一次。

### 工作方式

1. 遍历页面，把文字以及 `placeholder`、`aria-label`、`title` 等属性替换成译文。
2. 用 `MutationObserver` 监听整个页面，自动翻译后来加入的内容。
3. 包装 `window.confirm`，使确认框也能翻译。

用户内容按 class 排除，例如 `.task-title`、`.task-note` 和 `data-user-category`。

### 两种文案方式

| 方式 | 使用模块 |
|---|---|
| 写中文，由平台自动翻译 | Planner、宿主页面等 |
| 模块自带文案，监听事件后重新显示 | Stock、Company、Learning Meetings 等 |

**规则：** 新代码用第二种。模块显示用户输入的内容时，要确认不会被自动翻译误改：只要内容恰好等于词典中的一条，就会被替换。

自己处理全部文字的页面或区域加上 `data-no-translate`，自动翻译会跳过它和它里面的内容。目前用于 Project Hub、Company、Diary、Agent、AI Management、Language Learning、Learning Meetings、Repository Management、Stock 和运行日志。

两条规则：文字已经是当前语言时原样保留；反向词典在文件末尾生成，**直接写进词典的新词条必须放在它前面**。

### 已知问题

- 词典约 140 KB，包含多个模块的文案，归属不清。
- 改动中文原文会使译文失效，而且没有提示。
- 监听整个页面，大量更新时有额外开销，影响未测量。
- 目标：各模块带自己的文案，平台词典只保留公共部分，按模块逐步迁移。

## 2. 运行日志

`window.AppLogger`。日志只存在当前设备，不上传。

| 项目 | 内容 |
|---|---|
| 存储 | IndexedDB `manman-planner-runtime-logs`，表 `entries`，版本 1 |
| 保留 | 30 天，最多 10000 条；超出时先删 DEBUG，再删 INFO、WARN、ERROR，同级先删旧的 |
| 不可用时 | 改用内存，最多 200 条，不影响业务 |
| 设置 | `personal-planner:runtime-log-settings:v1`，只保存是否记录 DEBUG |

| 接口 | 用途 |
|---|---|
| `info`、`warn`、`error`、`debug` | 记录单条 |
| `start`、`end`、`fail`、`cancel` | 记录一次操作的开始、结果和耗时，可以关联上级操作 |
| `list`、`clear`、`cleanup` | 查询、清空、清理 |
| `init`、`setDebug`、`getStatus` | 初始化、设置、状态 |

日志还会自动记录未捕获的错误和 Promise 失败。

**脱敏：** 名称包含 password、token、secret、session 等的字段会替换为 `[REDACTED]`；文本中的 Bearer 令牌和带参数的网址也会被替换；过长内容会截断。脱敏只是最后一道保护，业务代码仍不得主动传入密码、令牌、请求正文或完整业务数据。

**使用规则：** 业务模块报告错误用 `ctx.reportError(error, action)`，`action` 写明哪一步失败。

日志页面（`runtime-logs.js`）提供筛选、详情、关联查看、JSON / CSV 导出和清空。

日志中的 `Basic …` 认证内容和 JSON 文字中的密码也会替换。日志页面的记录文字按原样显示，不自动翻译。数据库不可用时，清空只清内存中的记录。

## 3. 健康检查

`window.PlannerHealthCheck`，由 Planner 启动时传入检查所需的内容。

| 检查 | 方式 |
|---|---|
| 初始化 | 显示应用版本 |
| 本地数据 | 逐个读取 Planner 七个分区，检查基本结构，**不修改** |
| 日志存储 | 写入一条测试日志再读回 |
| PWA | 是否注册 Service Worker |
| Supabase | 已登录时调用 `planner_get_data`；未登录则跳过 |
| 部署 | 通过 GitHub 公开接口比较 `main` 最新提交和 Pages 部署 |

结果分为正常、警告、异常和未检查，并写入日志。

已知问题：只检查 Planner 的数据，不含其他模块；仓库地址写死在代码中。目标是由各模块提供自己的检查函数，平台只负责汇总。

## 4. 公共函数

| 文件 | 导出 | 用途 | 使用方 |
|---|---|---|---|
| `dom.js` | `createElement(tag, attrs, children)` | 创建元素，`text` 用 `textContent` 写入 | Planner、Company、Repository、Learning Meetings、Stock、Project Hub、日志、健康检查 |
| `html.js` | `escapeHtml(value)` | 拼接 HTML 前转义 | Diary、Language、Agent、AI Management |
| `basic-auth.js` | `basicToken(user, password)` | 生成 Basic 认证内容 | Company、Repository、Agent |
| `project.js` | `PROJECT_URL`、`functionUrl(name)` | Supabase 项目地址 | Company、Repository、Agent、Stock、平台登录表单 |
| `workspaces.js` | `WORKSPACES` | 工作区清单 | 注册表、工作区切换 |

规则：

- 优先用 `createElement` 生成页面。必须拼接 HTML 时，所有变量都要经过 `escapeHtml`。
- `createElement` 会跳过值为 `null`、`undefined` 和 `false` 的属性。
- 只收纯函数和常量，不放业务规则，也不保存状态。
- `PROJECT_URL` 是公开地址，不是密钥；`service_role` 等密钥不得进入前端。

## 5. 主题

`platform/theme.js` 读写 `personal-planner:theme:v1`，并设置 `<html data-theme>`。Project Hub 是独立页面，仍有自己的实现，可以考虑合并，优先级低。

## 6. 版本号与版本窗口

`release-info.js` 显示版本号和“版本与更新记录”窗口（`#release-dialog`）：

- 版本号先用代码中的 `APP_VERSION`，再读取根目录 `VERSION`；每 5 分钟和回到页面时重新读取。
- 打开窗口时读取 `releases.json`，按当前语言显示；并用 `github.js` 查询 `main` 最新提交的 Pages 部署状态。

`releases.json` 是数组，新版本在前。每项有 `version`、`date`、`title`（`zh`、`en`、`ja`）和 `changes`；每条变化有 `type`（`added`、`improved`、`fixed`）和三种语言的文字。11.0.0 之前的项目没有 `changes`，按语言保存在 `notes` 中。编写和发布规则见[版本管理](../../docs/git-branching-workflow.md)第 8 节；格式和版本号一致性由[规则测试](../../tests/platform/releases.test.mjs)检查。

“自动化测试”窗口（`automation-status.js`）读取 `nightly-e2e.yml` 的最近一次运行。该工作流只运行规则测试，窗口中的说明文字与此一致；修改工作流时一并修改。
