# 03-03 多语言、日志、健康检查与公共函数

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `eea5ffa`（2026-12-25）
- 代码：`i18n.js`、`logger.js`、`runtime-logs.js`、`health-check.js`；重构版另有 `platform/shared/`

重构版与正式版的差异：i18n 见下面“切回中文”一项；logger 和日志页面见第 2 节；健康检查只把创建元素改为公共函数。

## 1. 多语言

支持中文（`zh`，默认）、英文（`en`）、日文（`ja`）。

| 接口 `window.PlannerI18n` | 说明 |
|---|---|
| `getLanguage()`、`setLanguage(lang)` | 读取、切换；保存到 `personal-planner:language:v1` |
| `locale()` | 用于日期和数字格式 |
| `t(text)` | 以**中文原文**为键查找译文，找不到时返回原文 |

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

重构版中，自己处理全部文字的页面或区域可以加上 `data-no-translate`，自动翻译会跳过它和它里面的内容（2026-12-26 增加，目前用于 Project Hub、Company、AI Management、Language Learning、Learning Meetings、Repository Management 和 Stock）。

### 已知问题

- 词典约 142 KB，包含多个模块的文案，归属不清。
- 改动中文原文会使译文失效，而且没有提示。
- 监听整个页面，大量更新时有额外开销，影响未测量。
- 目标：各模块带自己的文案，平台词典只保留公共部分，按模块逐步迁移。

### 已修复：外文被换回中文

模块自己输出英文或日文，而文字恰好是词典中的译文时（如“Refresh”），`trimTranslate()` 会把它换回中文（“刷新”）。影响计划、日记、天气、行情等多个模块的按钮和标签。

2026-12-26 两版都已修正，**待所有者验收**：文字已经是当前语言时原样返回。`validate-module-registry.mjs` 会检查这一点。

### 已修复：切回中文后仍显示外文

2026-12-26 只在重构版修正。切换到英文或日文后再切回中文，一部分文字仍是外文，例如“个人入口”显示“Personal Entry”。原因是反向词典 `reverse` 在后面几批词条加入之前就已生成；现在移到文件末尾生成，**新增词条必须写在它前面**。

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

### 只在重构版修正（2026-12-26，测试发现）

| 问题 | 现在的做法 |
|---|---|
| `Basic …` 认证内容和 JSON 文字中的密码没有被替换（**正式版仍有**） | 一并替换 |
| 日志内容在英文、日文界面中被自动翻译 | 记录中的文字按原样显示 |
| 重新打开日志页面时，上次的详情还显示着 | 打开时关闭详情 |
| 数据库不可用时点清空，提示无法清空（内存中的记录其实已删除，页面仍显示） | 清空并刷新页面 |

## 3. 健康检查

`window.PlannerHealthCheck`，由 Planner 启动时传入检查所需的内容。

| 检查 | 方式 |
|---|---|
| 初始化 | 显示应用版本 |
| 本地数据 | 逐个读取 Planner 七个分区，检查基本结构，**不修改** |
| 日志存储 | 写入一条测试日志再读回 |
| PWA | 是否注册 Service Worker |
| Supabase | 已登录时调用 `planner_get_data`；未登录则跳过 |
| 部署 | 通过 GitHub 公开接口比较最新提交和 Pages 部署 |

结果分为正常、警告、异常和未检查，并写入日志。

已知问题：只检查 Planner 的数据，不含其他模块；仓库地址写死在代码中。目标是由各模块提供自己的检查函数，平台只负责汇总。

## 4. 公共函数（重构版新增）

| 文件 | 导出 | 用途 | 使用方 |
|---|---|---|---|
| `dom.js` | `createElement(tag, attrs, children)` | 创建元素，文字用 `textContent` 写入 | Stock、Repository、Learning Meetings、Company、日志、健康检查 |
| `html.js` | `escapeHtml(value)` | 拼接 HTML 前转义 | Planner、Diary、Language、Agent、AI Management |
| `basic-auth.js` | `basicToken(user, password)` | 生成 Basic 认证内容 | Company、Repository、Agent |
| `project.js` | `PROJECT_URL`、`functionUrl(name)` | Supabase 项目地址 | Company、Repository、Agent、Stock、登录表单 |
| `workspaces.js` | `WORKSPACES` | 工作区清单 | 注册表、工作区切换 |

规则：

- 优先用 `createElement` 生成页面。必须拼接 HTML 时，所有变量都要经过 `escapeHtml`。
- `createElement` 会跳过值为 `null`、`undefined` 和 `false` 的属性，替换旧代码时要确认效果一致。
- 只收纯函数和常量，不放业务规则，也不保存状态。
- `PROJECT_URL` 是公开地址，不是密钥；`service_role` 等密钥不得进入前端。

## 5. 主题

重构版由 `platform/theme.js` 读写 `personal-planner:theme:v1`，并设置 `<html data-theme>`。Project Hub 是独立页面，仍有自己的实现，可以考虑合并，优先级低。
