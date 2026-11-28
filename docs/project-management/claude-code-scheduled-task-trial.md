# Claude Code 云端定时任务试点记录

- **状态**：暂停，待重新决策
- **所属范围**：外部工具试点（Claude / GitHub）；试点仓库为 `ouyangxinwei/daily_weekly_planner`
- **记录日期**：2026-11-29
- **目标**：验证 Claude Code 云端 Scheduled Task / Routine 能否定时读取 GitHub 已推送代码和项目文档；首轮只读，不修改仓库内容。

## 1. 已确认的目标与边界

- 首轮只读取 `main` 分支的 `docs/project-management/pending-work.md`，整理未完成事项。
- 目标是审计 GitHub 已推送内容，不要求访问用户本机未提交文件。
- 首轮任务应只读；不需要授予其他仓库访问权限。
- 未来可能把部分代码开发工作交给 Claude Code，因此定时审计任务的只读范围不应被误解为永久取消 Claude Code 的代码修改能力。
- 本轮暂不研究本地常驻 Agent、Mac mini 调度或复杂自动化架构。

## 2. 已完成的验证

1. Claude 普通会话曾通过临时克隆读取目标仓库的 `pending-work.md`，并整理出 P-001 至 P-004。
2. 临时克隆信息曾报告为 Commit `fb3bcb8a3c71294b238e2da1923fa6920ae6d938`，当时 `VERSION` 为 `10.73.9`。该临时环境不等同于云端 Routine 的仓库授权。
3. 普通会话成功读取文件，只能证明该会话当时具备读取能力，不能证明 Scheduled Task 已获得仓库访问权限。
4. 原 Scheduled Task 的两次运行均遇到 HTTP 403：`GitHub access to this repository is not enabled for this session`。
5. 尝试创建替代 Routine 时遇到 HTTP 401 `github_token_missing`，服务端提示需要先连接 Claude 账号与 GitHub。
6. 目前没有证据证明新 Routine 已创建或成功运行。

## 3. 当前资源与状态

- **旧 Routine**：`mvp-read-pending-work`，ID `trig_01Ct2PTCM4WtUsYgyYqB4Bcb`。最近一次确认时仍启用，未被修改；由于未附加仓库，预计继续触发 403。是否已由用户手动暂停，待下次恢复时核实。
- **新 Routine**：未创建。
- **云端环境**：`Default`，ID `env_01WSADVqYQVr1rhLkdYiXLWw`。创建后为空；可保留，不是当前阻塞点。
- **GitHub 连接**：尚未确认 Claude 账号已完成 GitHub OAuth 连接。仅安装/配置 GitHub App 与在 claude.ai 完成账号授权是两个步骤，需分别确认。
- **授权范围建议**：若后续连接，选择 Only select repositories，仅选择 `ouyangxinwei/daily_weekly_planner`。不要为了本次只读试验而扩大到全部仓库。
- **权限边界**：Routine 的只读任务设置与 GitHub App 整体仓库授权是不同层次；若授权流程要求修改/重新安装 GitHub App 或调整整体写权限，应先查看具体界面，不要未经确认就撤销未来开发所需权限。

## 4. 尚未解决的问题

### 4.1 GitHub 账号连接

需要在与当前 Claude Code 会话对应的同一个 claude.ai 账号中打开：

https://claude.ai/connect-github

确认账号身份，并完成 GitHub 登录及 Authorize。确认 GitHub 用户为 `ouyangxinwei`，且目标仓库在 GitHub App 的 Repository access 范围内。

### 4.2 Chat 模式与 Code 模式的 Task 区别

用户观察到 Claude Code 的聊天模式可以指定 Task，而编码模式似乎不能指定 Task；用户担心两种模式的差异可能导致任务无法运行。

该问题尚未厘清。恢复时需要先确认用户所说的 Task 是：
- Scheduled Task / Routine（定时任务）；
- Claude Code 内部后台任务/任务列表；
- 聊天界面中的仓库或项目选择。

不能仅凭聊天模式和编码模式的界面差异推断 Routine 失败原因。当前已知的 403 和 401 错误指向仓库访问授权及 GitHub OAuth 连接问题，不能归因于自动承认设置或单纯的聊天/编码模式差异。

## 5. 恢复后的建议步骤

用户明确决定继续后，按以下顺序进行：

1. 先确认旧 Routine 是否仍启用；如仍启用且持续失败，可由用户暂停，暂不删除。
2. 在同一浏览器确认 claude.ai 登录账号，并完成 GitHub OAuth 授权。
3. 确认 GitHub App 只允许访问 `ouyangxinwei/daily_weekly_planner`；不要擅自缩减或扩大其他既有权限。
4. 在云端创建替代 Routine，保留原任务名称和只读提示词，附加目标仓库。
5. 使用原计划的每日 07:53 日本时间（22:53 UTC）排程；模型暂按 Claude 提议的 Sonnet 5.5，环境使用现有 `Default`。创建前核对界面实际显示值。
6. 立即执行一次测试，检查运行日志，确认能从 GitHub 读取 `docs/project-management/pending-work.md` 并生成报告。
7. 只有新 Routine 测试成功后，才停用旧 Routine；不删除旧任务，除非用户另行决定。

若 GitHub OAuth 已显示连接但创建仍报 `github_token_missing`，暂停重试并核对 Claude 账号是否一致、授权是否完成及服务端连接状态。

## 6. 本轮结论

本试点尚未完成。已验证的是普通 Claude 会话可以在其临时环境读取目标文档；尚未验证的是云端 Scheduled Task 能否附加 GitHub 仓库并成功读取。用户决定暂时停止继续研究，保留本记录，待以后明确要求恢复时从第 5 节继续。

