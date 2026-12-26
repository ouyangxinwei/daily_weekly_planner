# 05-03 其他模块数据

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `eea5ffa`（2026-12-25）
- Key 的完整列表见[存储总表](01-storage-map.md)，Planner 见 [Planner 数据与同步](02-planner-data-and-sync.md)

## 1. 对比

| 模块 | 存放位置 | 导入方式 | 数据损坏时 |
|---|---|---|---|
| 外语学习 | 本地 | 整份替换，≤5 MB | 只读，可导出原文；重构版导入恢复前自动下载原文 |
| AI 管理 | 本地 | 按 id 合并，≤5 MB | 只读，可用备份整份恢复；重构版恢复前自动下载原文 |
| 学习会议 | 本地 | 追加，按标题和开始日期去重 | 禁止保存，可导入恢复 |
| Project Hub | 本地 | 整份替换 | 禁止编辑，可导入恢复，恢复前自动下载原文 |
| Diary、Company、Repository Management、Agent | 云端 | 见模块设计 | 不适用 |
| Weather、Stock | 本地缓存 | 无 | 忽略缓存，重新请求 |

## 2. 外语学习

代码：正式版 `src/language-learning/language-workspace.js`；重构版 `language-store.js`、`language-model.js`。

顶层：`schemaVersion: 2`、`items`、`records`、`notes`、`settings { activeTab, toeic? }`。

| 对象 | 字段 |
|---|---|
| item | `id`、`title`（≤160）、`language`（≤30）、`type`、`category`（≤60）、`unit`（≤60）、`level`（≤30）、`prompt`、`answer`、`options[]`、`notes`、`status`、`lastStudiedAt`、`createdAt`、`updatedAt`、`exam?` |
| record | `id`、`itemId`、`title`、`language`、`type`、`action`、`status`、`at` |
| note | `id`、`itemId`、`text`（≤3000）、`createdAt`、`updatedAt` |

- `type`：`vocabulary`、`grammar`、`reading`、`listening`、`question`、`other`。
- `status`：`not_started`、`learning`、`completed`、`review`、`mastered`。
- item 和 record 保留未识别的字段。无效的 item 或 record 使整份被拒绝；无效的 note 会被丢弃，导入时先提示数量，确认后才写入。
- 从版本 1 升级时，先把原文存到 `…:pre-v2-backup` 再写入；写入失败则进入只读。
- 备份带有 `moduleType: 'language-workspace'`；导入时没有这一项也可以，是其他值则拒绝。
- 重构版读取时，重复的 `id` 改用新编号，数字时间改为文字格式（2026-12-26）。

## 3. AI 管理

代码：正式版 `src/ai-management/ai-management-workspace.js`；重构版 `ai-management-workspace.js`、`ai-data.js`。

顶层：`schemaVersion: 2`、`updatedAt`、`categories`、`tools`。

tool：`id`、`shortName`、`fullName`、`url`、`primaryFunction`、`category`、`voiceSupport`（`yes` / `no` / `pending`）、`note`、`rating`（`null` 或 1～5）、`visible`、`clickCount`、`lastClickedAt`、`createdAt`、`updatedAt`。

- 没有数据时，页面加载就会写入 10 条预设工具。
- 备份：`{ format: 'planner-ai-work-management-backup', formatVersion: 1, exportedAt, data }`。
- 从版本 1 升级时删除 `accounts` 并直接覆盖，**没有保存原文**，与总表的规则不符。
- 监听 `storage`，其他标签页保存后会更新显示。重构版另外在每次操作前采用最新数据（2026-12-26）。
- 重构版读取时，重复的 `id` 改用新编号（`a` → `a-2`），整数 `id` 和数字时间改为文字格式（2026-12-26）。字段和格式没有变化。

## 4. 学习会议

代码：正式版 `src/learning-meetings/learning-meetings.js`；重构版 `learning-meetings.js`、`meetings-model.js`。

数据是**没有外层结构和版本号的数组**，JSON 备份也是同样的数组。

| 字段 | 约束 |
|---|---|
| `id`、`title`、`startDate` | 必填；`title` ≤300 |
| `startTime`、`endDate`、`endTime` | 可空 |
| `location`、`cost`、`description`、`url` | ≤500、≤200、≤5000、≤2000 |
| `feeType` | `unknown`、`free`、`paid` |
| `region` | `tokyo`、`yokohama`、`online`、`other` |
| `format` | `offline`、`live`、`recorded`、`hybrid` |
| `reminderMinutes` | 0～10080，默认 15 |
| `createdAt`、`updatedAt` | ISO 时间 |

任一条无效则取消整个导入。日历文件（ICS）只能导出。

重构版读取时，重复的 `id` 改用新编号（`a` → `a-2`），数字时间改为文字格式（2026-12-26）。字段和格式没有变化。

## 5. Project Hub

代码：`src/project-hub/`，两版路径相同。结构以 [JSON Schema](../project-hub/schemas/project-registry.schema.json) 和[设计书](../project-hub/project-hub-design-v1.0.md)为准。

- 顶层：`schemaVersion: '1.0.0'`、`registryId`、`revision`、`updatedAt`、`numbering { nextApp, nextGame }`、`projects`。
- **不允许未知字段**，加字段必须升级版本。
- 每次保存前校验整份数据，`revision` 加 1。它只是计数，不用于检查冲突。
- 编号应只增不减；`numbering` 必须大于已有的最大编号。导入时计数取本地和文件中较大的值。
- 导入前自动下载当前数据。
- 其他标签页保存后，本页会自动刷新；编辑窗口打开时不刷新，保留正在填写的内容。

## 6. 云端模块

| 数据 | 主要字段 |
|---|---|
| `diary_entries` | `id`、`date`、`title`（1～200）、`content`、`category`、`tags[]`、`duration_min`、时间 |
| `repository_cloud_data` | 每个账号一份 `repositories` 数组，≤1000 条，整份替换；字段限制见[模块设计](../04-modules/09-repository-management.md) |
| `agent_tasks` → `agent_task_runs` → `agent_run_steps` | 任务、运行、步骤三级 |

### 公司记录

所有类型存在同一张 `company_records` 表。公共字段：`id`、`record_type`、`business_type`、`title`（1～300）、`status`、`parent_record_id`、`related_record_ids[]`、`amount`、`currency`、`record_date`、`due_date`、`schema_version`、时间。

`data` 按类型不同：

| `record_type` | `data` |
|---|---|
| `customer` | `contact_name`、`email`、`phone`、`website`、`address`、`notes` |
| `project` | `description`、`progress_mode`、`progress_percent`、`manual_progress_percent` |
| `task` | `description` |
| `follow_up` | `customer_id`、`project_id`、`project_title`、`method`、`outcome`、`next_follow_up_date`、`notes` |
| `transaction` | `customer_id`、`project_id`、`project_title`、`direction`、`category`、`notes` |
| `document` | `customer_id`、`project_id`、`project_title`、`document_type`、`document_number`、`notes` |
| `file` | `file { bucket, path, fileName, mimeType, fileSize, uploadedAt }` |

文件本体在 `company-documents`，路径为 `父记录 id/随机 UUID`，表中只存信息。

## 7. 缓存

| 模块 | 结构 | 有效期 |
|---|---|---|
| Weather | `{ fetchedAt, data: [两个城市] }` | 10 分钟 |
| Stock | 行情响应加 `fetchedAt` | 15 分钟 |

请求失败时可显示过期缓存。Company 另有内存缓存：打开页面时 15 秒，筛选和选择时 60 秒，写入后清空。

## 8. 已知问题

| 问题 | 建议 |
|---|---|
| AI 管理升级前不保存原文 | 仍有版本 1 数据时才有影响；2026-12-25 决定不补 |
| 日记时长：页面限制 0～1440 分钟，数据库只要求 ≥0 | 以页面规则为准；修改数据库须另行批准 |
