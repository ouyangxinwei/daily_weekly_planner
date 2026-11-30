# AI 工作管理模块设计

- 文档状态：**V10.73.21：AI 工具综合评分与默认评分降序排列已进入 main；真实浏览器验收和 Pages 部署需按本次提交单独确认。**
- 产品定位：个人 AI 工具资料库，不管理 AI 服务账号。
- 当前数据 schema：`schemaVersion: 2`。

## 1. 模块用途

集中管理常用 AI 工具的资料、用途、官网、分类、语音支持、综合评分和备注，方便比较、查找及快速打开官网。

每个 AI 工具只维护一个 **1～5 星综合评分**，不按免费/付费账号或不同模型拆分评分。新工具默认为未评价（`rating: null`），可在列表中直接点星评分，也可在编辑窗口修改或清除评分。

## 2. 当前功能

- AI 工具新增、编辑、删除、隐藏/显示。
- 工具官网入口、点击次数、最近点击时间。
- 工具分类、主要功能、语音支持和备注。
- 1～5 星综合评分；未评价状态；星级筛选和按评分排序。 默认列表按 5 星到 1 星降序排列，未评价工具在最后；评分列头仍可切换方向。
- 工具数量、已评价数量、平均评分、未评价数量统计。
- JSON 完整导入/导出。
- Supabase 手动上传/下载；比较本地与云端数据最后修改时间；覆盖前确认；确认后重新读取云端；上传并发条件更新；下载前检查本地快照；失败时保留原数据。

**已整体移除：** AI 工具资料库内部的用户名/账号、多个账号、套餐/账号类型、模型账号关联、账号状态、限流/恢复时间、账号优先级、账号列表/弹窗/CRUD、账号统计与账号状态筛选。删除工具不再受关联账号限制。

应用本身的 planner 登录用户名/密码及 Supabase 会话验证完全保留，不属于本次删除范围。

## 3. 数据模型与兼容策略

- LocalStorage 键仍为 `planner:ai-work-management:v1`，避免改变存储位置。
- `schemaVersion` 升级为 `2`。
- 顶层结构为 `{ schemaVersion, updatedAt, categories, tools }`，不再包含 `accounts`。
- 每个工具新增 `rating`：整数 1～5 或 `null`。
- 旧本地 schema v1 自动迁移：保留工具、分类、点击统计及原 `updatedAt`；新增空评分；删除旧账号数据；写入 schema v2。
- 迁移写入失败或原数据无法解析时，不覆盖原始 LocalStorage 数据，进入只读恢复流程。
- 新 JSON 导出仅包含 schema v2 工具数据，不包含账号字段。
- 旧 JSON schema v1 仍可导入：工具与分类保留，评分默认为未评价，旧账号数据忽略；按工具 ID 合并，保留本地独有工具。
- 云端旧 schema v1 快照仍可下载并转换为 schema v2；新上传只接受 schema v2。
- `formatVersion: 1` 的 JSON 外层格式保持不变，降低文件层面兼容成本。

## 4. 本地数据与云端同步

**AI 工作管理以浏览器 LocalStorage 为日常数据源，通过手动操作备份到 Supabase 快照；不会自动实时同步。**

- 表：`public.ai_work_management_data`；每个 planner 用户一行，业务内容保存在单个 `payload jsonb` 字段。
- Edge Function：`ai-work-management-api`，API：`GET/POST /functions/v1/ai-work-management-api/snapshot`。
- Edge Function 每次请求重新验证现有 planner 凭据；表启用 RLS，anon/authenticated 无直接访问权限。
- 新云端快照必须是 schema v2，且不允许出现 `accounts`；每个工具的 `rating` 必须为 null 或 1～5 的整数。
- 本地 `updatedAt` 与云端 `payload.updatedAt` 是业务数据最后修改时间；数据库行 `updated_at` 只作为并发保护令牌。
- 上传/下载前显示双方修改时间及新旧判断；覆盖前要求用户确认。确认后重新读取云端；上传使用 `expected_updated_at` 条件更新；下载前检查本地快照未变化。
- 同步不会把业务 `updatedAt` 改成同步时间；下载保留云端原始时间。网络、验证、并发或本地保存失败时保留原数据。
- 不拆分业务明细表，不改用 Supabase Auth 身份映射。

## 5. 完成标准与验证边界

- [x] 旧账号管理代码与界面移除。
- [x] 工具综合评分、未评价状态、星级筛选、评分排序和统计。
- [x] 旧 LocalStorage schema v1 迁移到 v2。
- [x] 旧 JSON schema v1 导入兼容。
- [x] 旧云端 schema v1 下载兼容；新上传 schema v2。
- [x] Supabase Edge Function 与数据库写入校验更新。
- [ ] Playwright 自动化回归执行。
- [ ] 真实用户浏览器验收（评分维护、JSON、云端上传/下载、覆盖取消、并发与失败保护）。
- [ ] 当前 main 对应 GitHub Pages build/deploy 确认。

静态代码检查、自动化测试、真实浏览器验收和 Pages 部署必须分别记录，不能互相替代。
