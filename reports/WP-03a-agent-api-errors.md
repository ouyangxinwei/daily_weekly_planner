# WP-03a｜Agent API 错误处理整理

- 日期：2026-12-25（JST）
- 状态：代码已调整；未测试、未访问远程服务
- 修改范围：仅 `01ReCode/dev/src/agent/agent-api.js`

## 调整内容

1. 网络请求异常：写入不包含 URL、账号、密码和请求体的错误日志，然后原样抛出原始异常。
2. HTTP 非成功响应：记录 HTTP 状态码和有限的服务端错误代码；继续使用原有中文错误提示映射。
3. HTTP 成功但响应不是有效 JSON 对象：明确提示响应格式无效并记录状态码，不再静默返回 `undefined`。
4. 日志写入失败不会覆盖或替代原始请求错误；日志消息和元数据均不包含认证头、Basic Token、请求体、响应正文或任务/Run ID。

## 保持不变

- Agent 仍使用独立账号；凭据仅存于模块内存，disconnect 后清空。
- Basic 认证、API URL、HTTP 方法、请求路径、请求体、`cache: no-store` 不变。
- `AUTHENTICATION_FAILED`、`RATE_LIMITED`、`RUN_ALREADY_OPEN` 的既有提示不变。
- 成功响应仍返回 `payload.data`。
- 未修改 Edge Function、API/RPC、数据库、认证协议、权限或正式源码。

## 未执行

- 未运行 Agent API smoke test（该脚本会创建远程真实任务）。
- 未运行测试、构建或浏览器页面验证。
- 未连接 Agent API、Supabase 或生产环境。

## 后续

继续评估 Planner 非存储域的纯逻辑重构；Planner 的存储、同步、备份、迁移和数据读写路径仍受 B1/B2 与单独授权边界约束。
