> V10.73.20 起，学习会议使用页面内工作区；点击其他模块或工作区入口可离开。原有本地存储、JSON 备份和会议管理功能保持不变。
>
> Playwright 最小冒烟测试：`npm run test:e2e:learning-meetings-smoke`。该测试只检查页面加载、学习会议工作区入口与显示状态，并生成关键截图和 HTML 报告；不代表 CRUD、云端同步或生产验收通过。详见 [旧交接快照](archive/old-handoffs/current-handoff.md) 的 Playwright 试点记录。

# 学习会议

## 实现文件
- `src/learning-meetings/learning-meetings.js`
- `src/learning-meetings/learning-meetings.css` — V10.71

记录想参加的学习会议、讲座、研讨会和展会，支持手动录入、AI 解析助手批量导入，以及导出 `.ics` 加入 Google 日历等。独立模块，不与计划模块、备份或云端快照打通。

> **当前状态（V10.71 修订）：本地手动维护。** 云端部署后 company-api 仍返回 `NOT_FOUND`（原因待查），因此前端暂时绕过 company-api：数据保存在当前浏览器，换设备用 JSON 导出/导入。第 3 节的云端方案保留在仓库中，暂不使用。

## 1. 入口与功能

- 第一排「学习会议」按钮切换到页面内工作区，不再打开 Popup（个人用户 / 管理员两种界面模式都显示）。需要先登录。
- 列表：按开始时间排序，分「即将举行」「已结束」（按结束日或开始日与今天的日本日期比较，状态不存储）。
- 新增 / 编辑 / 删除（无需联网）；每条可单独导出 `.ics`，「导出全部 .ics」导出即将举行的会议（没有时导出全部）。
- AI 解析助手（按指定月份）：
  1. 选择**筛选月份**（`<input type="month">`，默认本月），把活动文本粘贴到独立的「活动信息」输入框（与说明文字分开，避免误粘贴）。
  2. 点「复制提示词」：提示词已包含所选月份（如 2026-12-01～2026-12-31）、日本时间说明和活动文本，发给 Claude 等 AI。可展开「查看完整提示词」确认。
  3. 把 AI 返回的 JSON 数组粘贴回来 → 预览 → 导入。预览显示「可导入 X 条；Y 条不在所选月份已忽略；跳过 Z 条」。与所选月份有重叠的多日活动（如 11/29–12/2）算在该月内。缺少名称或开始日期、或与已有会议同名同日的条目会被跳过。
  - 网页本身不调用 AI（无云端、无 API Key），「解析」由用户把提示词交给外部 AI 完成。原提示词中「模糊日期不输出」一句已删除；没有明确日期的活动 AI 无法填写开始日期，会在预览时被跳过。
- 错误提示：JSON 格式错误（含「请检查引号、逗号和括号是否完整匹配」）只在 AI 解析助手粘贴框下方显示，切换到列表或表单时清除；浏览器里保存的数据损坏时不弹提示，按空列表处理并在控制台记录。
- 清空：工具栏「🗑️ 清空已导入」一次删除全部会议，旁边显示「当前共 N 条会议记录」。清空前二次确认（提示不可撤销、建议先导出 JSON 备份）；没有数据时提示「当前没有可清空的数据」。
- 列表筛选：形式（全部 / 线上 / 线下）、费用（全部 / 无料 / 有料）、地域（全部 / 东京 / 横滨），多条件同时生效（AND），只改变显示、不改数据，并显示「显示 N / 总 M 条」。线上 = 线上直播、录播、线上线下；线下 = 线下、线上线下。费用为「未注明」的会议只在「全部」中显示。导出全部 .ics 按当前筛选结果导出。

## 2. 数据

**保存位置（当前）：** 浏览器 localStorage，键名 `planner:learning_meetings`，值为会议对象的 JSON 数组。只在当前浏览器、当前设备有效，不随账号切换；清除浏览器数据会丢失。

**手动维护方法：**
- 「导出 JSON 备份」：下载 `learning-meetings-<日期>.json`（会议数组）。建议定期导出，换设备或清理浏览器前必须导出。
- 「导入 JSON 文件」：选择上述文件（或任何符合下表字段的 JSON 数组），进入预览后导入；与已有会议同名同日的条目跳过，所以重复导入是安全的。
- 也可以把 JSON 直接粘贴到 AI 解析助手里导入。

字段（云端方案中为每人一行 JSON 快照，字段相同）：

| 字段 | 说明 |
|---|---|
| `id` | `lm-…` 唯一 ID |
| `title` | 名称（必填，≤300） |
| `startDate` | 开始日期 `YYYY-MM-DD`（必填，日本日期） |
| `startTime` | `HH:MM`，空字符串 = 全天活动 |
| `endDate` | 结束日期，空 = 当天结束；不能早于开始日期 |
| `endTime` | `HH:MM`，有结束时间时必须有开始时间 |
| `location` / `cost` / `description` / `url` | 地点（会场名称和地址）、费用金额、简介、网址（http/https） |
| `feeType` | `free`（无料）/ `paid`（有料）/ `unknown`（未注明）。导入或保存时若不是 free/paid，按 `cost` 文字自动判断：含「無料 / 免费 / free / 0円」→ free；含「有料 / 円 / ¥ / 数字」→ paid；否则 unknown |
| `region` | `tokyo` / `yokohama` / `online` / `other` |
| `format` | `offline`（线下）/ `live`（线上直播）/ `recorded`（录播）/ `hybrid`（线上线下） |
| `reminderMinutes` | 提前提醒分钟数，0–10080，默认 15 |
| `createdAt` / `updatedAt` | ISO 时间 |

需求文档中的建议结构（`date` / `timeStart` / `address` / `feeAmount` 等）未另建新结构，而是映射到现有字段：`date`→`startDate`，`timeStart/timeEnd`→`startTime/endTime`，`address` 合并进 `location`，`feeAmount`→`cost`，`format` 的 online/offline 用筛选分组表示；旧数据无需迁移。

AI 返回的 snake_case 字段（`start_date`、`fee_type` 等）和原方案的中文分类（`线下-东京`、`线上直播` 等）在导入时自动换算。

## 3. 云端后端（保留，暂不使用）

| 内容 | 文件 |
|---|---|
| 表 `learning_meetings_data`（按用户名一行，RLS 开启，禁止 anon/authenticated 直接访问，最多 1000 条）与函数 `learning_meetings_get_data` / `learning_meetings_put_data`（再次校验现有账号密码，只授权 service_role） | `supabase/migrations/20261127090000_learning_meetings_cloud.sql` |
| `GET /learning-meetings`、`PUT /learning-meetings`（请求体 `{ "meetings": [...] }`，服务端逐字段校验） | `supabase/functions/company-api/index.ts` |

**上线步骤（由负责部署的人执行）：**
1. 在生产 Supabase 执行上述 migration。
2. 重新部署 `company-api` Edge Function。
3. 实际情况（2026-11-27）：执行上述步骤后仍返回 `NOT_FOUND`，说明线上 company-api 不含 `/learning-meetings` 路由。**未完成**，原因待查，建议检查：部署的函数名是否为 `company-api`、项目是否为 `kopvznygsqsheibsjjvv`、部署的是否为 main 最新的 `index.ts`（Dashboard 的函数代码中应能搜到 `/learning-meetings`）。
4. 恢复云端：确认路由可用后，把 `learning-meetings.js` 的「local storage」段换回提交 `7d91d81` 中的 `cloudRequest` / `load` / `persist`，并先用「导出 JSON 备份」把本地数据导入云端。

## 4. `.ics` 导出规则

- 有开始时间：按日本时间换算成 UTC（`DTSTART:20261214T010000Z`），所有日历软件都能正确识别；没有结束时间时默认 1 小时，跨多天时在简介中注明「至 结束日」。
- 全天活动：`DTSTART;VALUE=DATE`，`DTEND` 为最后一天的**下一天**（规范规定结束日不计入）；起止同一天也会自动变成长度一天。
- 包含 `DTSTAMP`、稳定的 `UID`（`<id>@daily-weekly-planner`）、文本转义、按 75 字节折行（不拆分多字节字符）。
- 提醒：写入 `VALARM`。**Google 日历导入 `.ics` 时会忽略提醒**，页面上有提示；Apple 日历等会保留。
- 文件名：单条 `meeting-<名称>-<日期>.ics`，全部 `learning-meetings-<日期>.ics`。

## 5. 待测试清单（本版未执行）

本版按「优先开发、不做测试」要求，只做了语法检查、CI 静态校验和一次 `.ics` 输出的人工核对。以下内容待测试：

1. 打开「学习会议」→ 显示空列表，无报错。
2. 新增 / 编辑 / 删除，刷新重新登录后数据仍在。
2a. 导出 JSON 备份 → 在另一浏览器导入 JSON 文件 → 预览数量正确、导入后内容一致；再次导入全部跳过。
3. 表单校验：缺名称、缺开始日期、结束日期早于开始日期、只填结束时间。
4. AI 解析助手：选择月份、粘贴活动信息 → 复制提示词（内容含月份和活动文本；活动信息为空时提示）；粘贴示例 JSON（含 ```json 包裹、snake_case、中文分类、所选月份外的活动、跨月活动）→ 预览的可导入 / 忽略 / 跳过数量正确 → 导入；重复导入被跳过。
4b. JSON 错误：粘贴错误 JSON → 预览 → 粘贴框下方显示错误；点「返回列表」后列表不再显示该错误；导入 JSON 文件格式错误时同样只在解析助手页面显示。
4c. 清空：有数据时确认框显示正确条数，取消不删除，确认后列表为空、条数为 0；无数据时提示没有可清空的数据。
4a. 筛选：形式 / 费用 / 地域各选项及组合结果正确，计数正确，切换语言后筛选保持；表单里手动设置费用类型后筛选结果随之变化。
5. 导出 `.ics`：在 Google 日历导入，确认时间（日本时间）、全天活动、跨多天展会、同日活动、长标题、日文地点显示正确；再用 Apple 日历确认提醒。
6. 退出登录再登录后本地数据仍在（本地模式不随账号区分）。
7. 中英日界面切换、深色 / 浅色主题、手机宽度。
8. 退出登录后对话框关闭。
9. 离线（PWA）时可以正常打开和编辑。

建议补充的自动化测试：`.ics` 生成与导入换算的单元测试、company-api 校验函数测试、对话框的 Playwright 用例。


## 本次快速冒烟测试结果（2026-11-30）

- 状态：PASS；1 passed / 0 failed / 0 skipped。
- 实际浏览器：Chromium（Playwright 1.56.1，GitHub Actions Ubuntu 24.04）。
- 测试场景耗时约 1.03 秒；工作流总耗时约 62 秒（含依赖与浏览器安装）。
- 两张截图已附加到 HTML 报告：应用初始状态、学习会议页面内工作区。
- 报告/截图/JSON 结果制品：`learning-meetings-smoke-6`，在 [Actions Run #46343555732](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/46343555732) 页面下载，保留 14 天（至 2026-12-14）。
- 此结果只覆盖本试点入口流程；不代表会议 CRUD、真实登录、云端同步、Pages 部署后验收或完整回归通过。
