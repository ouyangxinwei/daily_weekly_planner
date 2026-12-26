# 06-01 云端接口与外部请求

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `8c6b319`（2026-12-26）
- 依据：前端调用代码、`supabase/functions/`、仓库 SQL。**线上部署未核验**；提到线上时，均指 [2026-12-23 快照](../../docs/architecture/architecture-baseline-2026-12-23.md)
- 本文只记录现有接口，不授权修改或部署后端

## 1. 总览

| 接口 | 使用模块 | 认证 |
|---|---|---|
| Planner / Diary RPC | Planner、健康检查、Diary | 账号和密码放在请求体 |
| `company-api` | Company、Repository Management | Basic |
| `agent-api` | Agent | Basic，单独登录 |
| `stock-market-api` | Stock | 无 |
| `ai-work-management-api` | 网页不使用 | Basic |
| Open-Meteo | Weather | 无 |
| GitHub 公开接口 | 版本窗口、自动化测试窗口、健康检查 | 无 |

四个 Edge Function 都设为 `verify_jwt = false`；除行情外，由函数代码自行验证账号。除行情外，请求来源带 `Origin` 时必须在函数的允许名单内。

## 2. RPC

`POST {url}/rest/v1/rpc/{名称}`，请求头带 `apikey`，请求体带 `p_username`、`p_password`。

| RPC | 其他参数 | 返回 |
|---|---|---|
| `planner_login` | — | boolean |
| `planner_get_data` | — | 快照或 `null` |
| `planner_put_data` | `p_data` | `true` |
| `planner_diary_create` | `p_date`、`p_title`、`p_content`、`p_category`、`p_tags`、`p_duration_min` | 日记 |
| `planner_diary_update` | 同上，加 `p_id` | 日记 |
| `planner_diary_delete` | `p_id` | boolean |
| `planner_diary_list_day` | `p_date` | 日记列表 |
| `planner_diary_list_week` | `p_week_start`、`p_week_end` | 日记列表 |
| `planner_diary_search` | `p_keyword`、`p_category` | 最多 50 条 |

- `planner_put_data` 直接覆盖，没有版本检查，见[同步](../05-data/02-planner-data-and-sync.md)。
- `planner_get_data` 重新生成 `_syncMeta`，不含备忘分区的时间。

## 3. company-api

成功返回 `{ data, request_id }`（三个创建接口 `POST /files`、`/customers`、`/records` 返回 201，响应体只有 `{ data }`，请求号在响应头 `X-Request-Id`），失败返回 `{ error, request_id }`。列表统一返回 `{ items, total, limit, offset }`。

| 路径 | 方法 | 用途 |
|---|---|---|
| `/auth/verify` | POST | 验证账号 |
| `/customers`、`/customers/:id` | GET POST / GET PATCH DELETE | 客户 |
| `/records`、`/records/:id` | GET POST / GET PATCH DELETE | 其他记录；不能改类型 |
| `/projects/:id/tasks` | GET | 项目任务；网页不调用 |
| `/status-history`、`/activity-history` | GET | 状态和活动历史 |
| `/files/upload-url`、`/files`、`/files/abort` | POST | 上传三步，见下 |
| `/files`、`/files/:id/download-url` | GET | 附件列表、下载地址（300 秒有效） |
| `/files/:id` | DELETE | 删除附件 |
| `/repositories` | GET PUT | 仓库清单，整份替换，≤1000 条、≤1 MB；没有版本检查。没有保存过时 `GET` 返回 `null`，否则返回 `{ repositories, updated_at }` |
| `/learning-meetings` | GET PUT | 网页不使用；线上 v10 没有该路由 |

### 上传附件

1. `POST /files/upload-url` 取得签名地址。
2. 浏览器用 `PUT` 直接上传到 Storage。
3. `POST /files` 登记，服务端核对大小、类型和文件头。

登记失败时调用 `/files/abort` 清理。签名地址等同于短期凭据，不得保存或写入日志。

### 错误码

| HTTP | 错误码 |
|---|---|
| 400 | `VALIDATION_ERROR`、各种 `INVALID_*`、`TASK_PROJECT_REQUIRED`、`TASK_PROJECT_INVALID`、`FILE_ENDPOINT_REQUIRED`、`FILE_TYPE_NOT_ALLOWED`、`FILE_VERIFICATION_FAILED`、`FILE_CONTENT_MISMATCH`、`AUTOMATIC_PROGRESS_IS_READ_ONLY` |
| 401 | `AUTHENTICATION_FAILED` |
| 403 | `ORIGIN_NOT_ALLOWED` |
| 404 | `RECORD_NOT_FOUND`、`NOT_FOUND`、`FILE_OBJECT_MISSING` |
| 405 | `METHOD_NOT_ALLOWED` |
| 409 | `RECORD_IN_USE_OR_INVALID_RELATION`、`FILE_NOT_UPLOADED`、`FILE_METADATA_INVALID` |
| 413、415 | `REQUEST_TOO_LARGE`、`FILE_TOO_LARGE`、`UNSUPPORTED_MEDIA_TYPE` |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL_ERROR` |
| 502、503 | `STORAGE_SIGN_FAILED`、`DATABASE_UNAVAILABLE`、`LIST_INCOMPLETE` 等 |

### 限流

每个 IP 每 60 秒 30 次，先计数再验证账号。`company-api`、`agent-api`、`ai-work-management-api` 用同样的算法和同一个计数函数；如果线上使用同一服务密钥，**三者共用额度**（待核验）。因此 Company 必须合并重复读取并使用短期缓存。

## 4. agent-api

| 路径 | 方法 | 用途 |
|---|---|---|
| `/agent/tasks` | GET POST | 任务列表、新建 |
| `/agent/tasks/:id` | GET | 任务和运行记录 |
| `/agent/tasks/:id/runs` | POST | 新建运行 |
| `/agent/runs/:id` | GET | 运行和步骤 |
| `/agent/runs/:id/execute` | POST | 执行一步 |
| `/agent/runs/:id/pause`、`/resume` | POST | 暂停、继续 |

## 5. 其他接口

| 接口 | 超时 | 失败时 |
|---|---|---|
| `stock-market-api` | 20 秒 | 显示缓存 |
| `api.open-meteo.com/v1/forecast` | 10 秒 | 显示缓存 |
| GitHub 提交和工作流 | 无 | 显示失败 |
| 同源 `VERSION`、`releases.json` | 无 | 显示失败 |

- 行情接口只允许正式站点跨域访问，本地打开时请求会失败，属正常现象。
- `ai-work-management-api` 提供 `/snapshot` 的读取和带版本检查的保存。源码传给 RPC 的参数名（`username`）与 SQL（`p_username`）不一致，推断调用会失败，待核验。是否有网页以外的调用方未知，不得擅自删除。

## 6. 前端封装

| 项目 | 位置 |
|---|---|
| company-api 请求 | Company 用 `company/shared/company-api.js`，仓库管理用 `repository-api.js` |
| RPC 请求 | `planner-core.js`、`diary-api.js` |
| Basic 编码 | `platform/shared/basic-auth.js` |
| 项目地址 | Edge Function 用 `platform/shared/project.js`；登录页和同步窗口另有默认值 |

规则：

- 页面代码不直接调用 `fetch`，由模块的 `*-api.js` 负责。Planner、健康检查、版本信息、Weather 和 Stock（请求在 `stock-data.js`）尚未做到。
- 错误在请求层记录一次。未登录、账号错误等属于用户状态，不记为程序错误。
- 日志不写请求正文、密码或签名地址。
- 写请求不自动重试，因为接口没有防重复机制，重试可能产生重复记录。

暂不合并剩余的请求封装：各处的错误文案和响应检查不同，合并收益小。

## 7. 已知问题

| 问题 | 说明 |
|---|---|
| **登录锁定提示与 SQL 不符** | 登录页写“连续输错 5 次会暂停登录 10 分钟”，但仓库中的 V10.2 SQL 已移除该机制。如果线上已执行该 SQL，密码接口就没有错误次数限制。需要先核对线上，再决定改文案还是恢复限制 |
| 云端请求没有超时 | Planner、Diary、Company、Repository 和 Agent 都没有，网络停滞时页面一直等待 |
| 学习会议的字段不一致 | 服务端不接受 `feeType`，直接接通云端会返回 400 |
| 每次请求都发送明文密码 | 依靠 HTTPS 保护；改为令牌需要后端配合并单独批准 |
| Supabase 地址不统一 | Planner 和 Diary 用用户配置的地址，其他模块只接受固定项目 |

建议先为只读请求统一加上超时；写请求超时后结果不明，需要提示用户刷新确认。这会改变用户可见的行为，实施前须批准。
