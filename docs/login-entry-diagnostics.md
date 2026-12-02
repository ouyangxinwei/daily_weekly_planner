# 登录入口诊断说明（V10.73.28）

## 目的

临时定位个人入口和管理员入口登录后立即返回入口选择页的问题。此版本只增加浏览器控制台诊断，不改变认证或页面导航行为。

## 日志内容

控制台使用统一前缀：

`[Planner Entry Diagnostic]`

记录内容包括：
- 入口选择和登录表单显示事件；
- 登录表单是否实际提交、提交事件是否来自真实用户操作；
- 登录 RPC 开始、成功或失败（失败只记录错误类型，不记录账号或配置）；
- `planner-cloud-authenticated` 是否触发，以及是否执行工作区进入；
- `sync-logout` 是否被点击、点击是否来自真实用户操作、触发目标控件；
- `planner-auth-change` 是否触发，以及触发时各界面的显示状态。

不会记录用户名、密码、Supabase URL、客户端 Key、请求正文或会话内容。日志仅输出到当前页面的浏览器控制台，不写入数据库或计划数据。

## 复现与反馈步骤

1. 打开已部署的慢慢计划网页。
2. 按 F12 打开浏览器开发者工具，选择 **Console（控制台）**。
3. 确认能看到以 `[Planner Entry Diagnostic]` 开头的记录。
4. 先复现个人入口登录一次；如果仍返回入口页，再复现管理员入口登录一次。
5. 将这两次复现期间的全部 `[Planner Entry Diagnostic]` 记录复制给开发人员。不要发送密码、Supabase URL 或 Key。
6. 若控制台出现红色 JavaScript 错误，也请一并提供错误文字和堆栈；不要提供任何账号密码。

## 日志判断方向

- 有 `login-rpc-success`，但没有 `cloud-authenticated-received`：检查认证成功事件的分发／监听。
- 有 `cloud-authenticated-received`，但没有 `workspace-entry-complete`：检查角色设置或工作区进入函数。
- 出现 `logout-click`：检查 `isTrusted`、`targetId` 和此前的 `forward-existing-click`，判断退出处理器是否被意外调用。
- 出现 `auth-change-received`：检查该事件发生前的页面状态，确认是谁触发了退出状态切换。
- 登录 RPC 失败：根据页面显示的登录错误及 `login-rpc-failed` 的错误类型继续排查。

以上只是定位线索，不应仅凭单条日志就认定根因。

## 后续清理

确认根因并完成正式修复后，应移除临时诊断日志和本说明，或将必要的状态监控改为正式、受控的日志机制。
