# 07-02 已知问题汇总

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `3241660`（2026-12-25）
- 本文是索引，用来决定先做什么。原因和建议写在各模块文档中，**修改时以模块文档为准，并同时更新本文**
- 除特别注明外，第 2 节以后的问题两版都有

“实测”表示用假数据或模拟接口复现过，“代码”表示只核对了代码。

## 1. 已修复，待验收

2026-12-25 在两版修复（Company 的重构版更早就已修正；Project Hub 只有正式版）。

| 问题 | 模块 | 验收方法 |
|---|---|---|
| 移动计划时丢失数据（B1～B3） | [Planner](../05-data/02-planner-data-and-sync.md) | 把计划移动到各分区，确认两边数据正确。**通过后才能拆分存储部分** |
| 编辑跟进时时间提前 9 小时 | [Company](../04-modules/02-company.md) | 只改备注并保存，时间不变 |
| 旧页面覆盖其他页面的数据 | [Language Learning](../04-modules/05-language-learning.md) | 开两个页面，一边新增，另一边切换标签 |
| 导入旧备份后误删 | [Learning Meetings](../04-modules/04-learning-meetings.md) | 改名后导入旧备份，删除其中一条 |
| 覆盖整份云端清单 | [Repository Management](../04-modules/09-repository-management.md) | 断网后打开，不能新增 |
| 连点保存新增两条日记（A1） | [Diary](../04-modules/03-diary.md) | 新增时快速连点保存，只出现一条 |
| 检查失败时清空表单（A2） | [Learning Meetings](../04-modules/04-learning-meetings.md) | 不填名称直接保存，其他内容还在 |
| 其他语言变成“英语”（A3） | [Language Learning](../04-modules/05-language-learning.md) | 导入“法语”内容，编辑后仍是“法语” |
| 编辑窗口被其他页面关闭（A4） | [AI Management](../04-modules/06-ai-management.md) | 一边填写，在另一个页面保存，窗口和内容还在 |
| 重复使用项目编号（A5） | [Project Hub](../04-modules/11-project-hub.md) | 先导出，新建一个项目，再导入旧文件；下一个编号不重复 |
| 自动刷新丢失输入（A6） | [Project Hub](../04-modules/11-project-hub.md) | 一边填写，在另一个页面保存，内容还在 |
| 快速翻周时显示空白（C2） | [Diary](../04-modules/03-diary.md) | 快速连续翻周，有记录的一周正常显示 |
| 行情状态不正确（C3） | [Stock](../04-modules/08-stock.md) | 断网后刷新，再切换语言，仍显示历史缓存 |
| 缺少数据时显示好天气（C4） | [Weather](../04-modules/07-weather.md) | 正常显示没有变化；缺少数据时显示“数据不完整”，平时难以遇到 |

以下各项 2026-12-25 只在**正式版**修复，重构版在切换该模块前补上（Project Hub 只有正式版）。

| 问题 | 模块 | 验收方法 |
|---|---|---|
| 恢复数据覆盖损坏的原文（A7） | [Learning Meetings](../04-modules/04-learning-meetings.md) | 只在数据损坏时出现，平时不必验收 |
| 结束时间早于开始时间（C6） | 同上 | 填 15:00 开始、14:00 结束，保存时提示 |
| 切换语言时丢失输入 | 同上 | 填写表单时切换语言，内容还在 |
| 导入时丢弃笔记没有提示（A8） | [Language Learning](../04-modules/05-language-learning.md) | 正常备份导入时没有多余提示 |
| 新增交易的默认日期（A11） | [Company](../04-modules/02-company.md) | 早上 9 点前新增交易，日期是今天 |
| 客户筛选被忽略等 4 项 | 同上 | 加载中连续更改筛选，结果与最后的条件一致 |
| 再次打开不更新、标签被丢弃 | [Diary](../04-modules/03-diary.md) | 输入 6 个标签，保存时提示 |
| 恢复后仍为只读 | [AI Management](../04-modules/06-ai-management.md) | 只在数据损坏时出现，平时不必验收 |
| 离线时显示过去的日期 | [Weather](../04-modules/07-weather.md) | 正常显示没有变化 |
| 关闭后编辑内容仍在 | [Repository Management](../04-modules/09-repository-management.md) | 点新增后关闭，再打开时没有表单 |
| 中断后的说明等 3 项（C7） | [Agent](../04-modules/10-agent.md) | 连接、执行、暂停、恢复正常 |
| 类型、筛选和错误提示 | [Project Hub](../04-modules/11-project-hub.md) | 输入名称后更改类型，名称不变 |

## 2. 未修复：可能丢失或弄错数据

| 编号 | 问题 | 模块 | 依据 |
|---|---|---|---|
| A9 | 两个页面同时编辑，后保存的覆盖先保存的 | [Planner、学习会议](../05-data/01-storage-map.md) | 代码 |
| A10 | 两处同时编辑云端数据，后保存的覆盖先保存的 | [Planner 同步](../05-data/02-planner-data-and-sync.md)、[仓库管理](../04-modules/09-repository-management.md) | Planner：代码；仓库管理：实测 |

## 3. 未修复：显示错误或容易误解

| 编号 | 问题 | 模块 | 依据 |
|---|---|---|---|
| C1 | 交付分析始终显示资料不全 | [Company](../04-modules/02-company.md) | 代码 |
| C5 | 从 Project Hub 返回后看起来已登录，实际未登录。仅正式版 | [登录与入口](../03-platform/02-auth-and-entry.md) | 实测 |
| C8 | 云端请求没有超时，可能一直等待 | [云端接口](../06-interfaces/01-cloud-apis.md) | 代码 |

其余影响较小的问题见各模块文档。

## 4. 需要项目所有者决定

| 问题 | 说明 |
|---|---|
| 测试的时间 | 2026-12-23 决定“全部开发完成后集中测试”。逐个切换则需要每切换一个模块前先测试该模块。建议 9 个业务模块改为逐个测试、逐个切换 |
| 从 Project Hub 返回的方式 | 建议改为在新标签页打开，见[登录与入口](../03-platform/02-auth-and-entry.md)。**决定后才能切换平台** |
| 整理分区的完成状态每天重置 | 是否有意如此，见 [Planner](../04-modules/01-planner.md) |
| 只提醒当前分区 | 是否改为检查全部分区，见 [Planner](../04-modules/01-planner.md) |
| “未来 7 天”的范围 | 两种算法，统一为哪一种，见 [Company](../04-modules/02-company.md) |
| 外语学习和 Agent 是否支持三种语言 | 目前只有中文 |
| `supabase/` 是否纳入重构 | 目前不在范围内 |
| 作废的代码是否删除 | `dev/project-hub.html`、`dev/src/project-hub/`、`dev/src/platform/bootstrap.js` |

## 5. 需要核对线上环境

需要授权后才能查看。

| 事项 | 为什么重要 |
|---|---|
| 登录失败次数是否有限制 | 页面写“连续输错 5 次暂停 10 分钟”，但仓库中的 SQL 已移除。如果线上也没有限制，**密码可以被无限次尝试** |
| 线上函数是否与仓库一致 | 文档只核对了源码 |
| 三个函数是否共用请求额度 | 影响 Company 和 Agent 的使用 |

## 6. 建议顺序

1. 验收第 1 节的修复。
2. 核对登录失败次数限制。
3. 修复 C1（交付分析）。会改变显示结果，须先批准。
4. 完成一个模块的测试后，从 Weather 开始切换，见[切换与回滚](01-cutover-and-rollback.md)。
