# 开发日记

## 实现文件
`src/diary/`：`diary.js`（入口）、`diary-api.js`、`diary-rules.js`、`diary-date.js`、`diary-view.js`、`diary-texts.js`、`diary.css`。

日记记录已经发生的活动；计划和任务用于未来安排。每件事独立成条，不设置完成状态或截止日期。

## 数据与认证
- 数据表：public.diary_entries；user_id 为现有 planner_credentials.username（text），与当前自定义账号体系一致。
- 字段：date、title、content、category、tags text[]、duration_min、created_at、updated_at。
- 分类：tech / invest / language / life / other；最多5个标签。
- 当前应用使用 planner_login 用户名/密码 RPC，并非 Supabase Auth。每个 planner_diary_* RPC 都调用 planner_check_password，并按验证后的 p_username 限定 CRUD。
- 表启用 RLS，普通客户端角色没有直接表权限；只能调用经账号密码验证的 RPC。密码只在运行会话内存中使用，不写入 LocalStorage。

## V1
日/周视图、完整七天周回顾、空白日、周导航、回到本周、补记、编辑、删除、标题/详情/标签历史搜索（最多50条）、固定分类筛选、三语、深色和移动端。

## 数据隔离
日记不进入计划 JSON 备份或云端快照；不修改 plans/tasks/company_records、天气或股票模块。日记请求失败只影响日记区域。

## V2 暂缓
月视图、统计、标签管理、导出、全文搜索和任务关联。


## 生产迁移记录
- Migration file: `supabase/migrations/20261121000357_development_diary_v1.sql`。
- Production project: `kopvznygsqsheibsjjvv`。
- The migration was already applied in production on 2026-11-21; migration history and `public.diary_entries` plus all six `planner_diary_*` RPCs were verified. When integrating this feature into `main`, commit the migration file for repository reproducibility, but **do not execute it again**.
- V1 uses the existing custom planner login and does not use Supabase Auth. Do not store passwords in browser persistent storage.
