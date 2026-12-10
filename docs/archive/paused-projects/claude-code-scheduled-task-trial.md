# Claude Code 云端定时任务试点记录

> **已归档至暂停项目（2026-12-10）**：本文件按[文档瘦身盘点](../../document-cleanup-inventory-2026-12-10.md)移入 `docs/archive/paused-projects/`。项目当前仍为暂停状态，并非已完成项目；恢复前请以[未完成事项索引](../../project-management/pending-work.md)中的状态为准。

- **状态**：暂停，待重新决策
- **所属范围**：外部工具试点（Claude / GitHub）；试点仓库为 `ouyangxinwei/daily_weekly_planner`
- **记录日期**：2026-11-29
- **目标**：验证 Claude Code 云端 Scheduled Task / Routine 能否定时读取 GitHub 已推送代码和项目文档；首轮只读，不修改仓库内容。

> **最新状态说明（2026-12-01）**：本文第 7 节记录了后续代码修改型 Routine 的实际调查结果，并优先于前文旧计划。此前关于直接打开 `claude.ai/connect-github`、OAuth 状态和创建只读 Routine 的建议尚未得到验证，不应当作当前可执行步骤。当前结论是云端定时任务尚未实现，试点暂停。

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



## 7. 2026-12-01 后续调查：代码修改型 Routine 未能实现

本节记录后来将任务从只读审计调整为“修改注释”的调查结果。若本节与前文的旧计划步骤或旧错误摘要不一致，以本节的最新调查结果为准；前文保留作为历史记录。

### 7.1 试点目标与实际结果

- 目标任务：Claude Code Scheduled Task / Routine「修改注释」，每天 15:15（日本时间）运行。
- 目标仓库：仅 `ouyangxinwei/daily_weekly_planner`。
- 预期行为：读取 main 最新代码，只选择一个源代码文件增加注释，不改业务逻辑；检查 Diff 后提交并推送到 main，失败时如实报告。
- 旧任务 ID：`trig_016wrL4etn4KTu8fEWLs79XZ`，由 Cowork 创建。
- 调查确认：旧任务的 authorized repository set（本次运行允许访问的仓库集合）为空，没有包含目标仓库。
- 某次运行中，公开仓库 Clone 成功，云端修改及本地 Commit 也曾成功，生成 Commit `2a0512b`；但推送到 `claude/update-plan` 时被 Git proxy 拒绝。该 Commit 没有成功推送到 GitHub，更没有进入 main。
- 运行日志给出的直接原因是：`ouyangxinwei/daily_weekly_planner` 不在该 Scheduled Task session 的 authorized repository set 中；定时任务运行期间不能自行追加仓库授权。
- 因此，公开仓库可以 Clone 不代表 Scheduled Task 获得了可用于 Push 的凭据或仓库授权。

### 7.2 创建替代任务时遇到的第二个阻塞

尝试在新对话中创建替代 Routine，并把目标仓库加入授权范围时，创建请求失败：

```text
HTTP 401 github_token_missing:
Connect your GitHub account before saving a scheduled task that uses a GitHub repository.
```

这说明创建该替代任务的环境没有取得创建任务所需的 GitHub credential/token。它与旧任务运行时 authorized repository set 缺少仓库，是两个不同阶段的阻塞：

1. **旧任务运行阶段**：仓库不在该任务 session 的授权集合内，Git proxy 不注入凭据，Push 返回 403。
2. **新任务创建阶段**：创建请求缺少 GitHub token，返回 401，替代任务无法保存。

### 7.3 已调查但尚未确认的事项

- 已检查 Claude 的 Customize 页面：搜索到的 `github` 项目明确属于 Anthropic Directory 的 GitHub MCP 插件；详情页显示其连接器 `github` 为“未追加”。
- 已检查 Claude 的 Code 设置：其中的 Claude Code 登录会话、PR 自动创建等选项，不是 Scheduled Task 的 GitHub 仓库授权入口。
- 目前没有找到或确认一个可用于解决上述 Routine 创建错误的独立 GitHub 账号授权入口。
- 尚未确认 Team 组织设置、账号连接状态或其他服务端条件是否影响 GitHub token 的提供。
- GitHub MCP 插件与 Scheduled Task Git proxy / authorized repository set 属于不同机制；没有证据表明安装该 MCP 插件可以修复本次 401 或 403，因此本次没有安装或追加它。
- 不能据此断言 Team 计划本身不支持 Scheduled Tasks，也不能把问题归结为 Team 版本限制。

### 7.4 当前结论与恢复条件

**结论：截至 2026-12-01，Claude Code 云端定时任务尚未实现，试点暂停。** 目前没有一个已创建并成功运行、且能按预期修改代码并推送到 main 的 Scheduled Task。旧任务未获得目标仓库授权；替代任务因 `github_token_missing` 未能创建。旧任务是否仍启用/是否已手动暂停，需在恢复时重新确认。

如果以后恢复，建议先通过 Anthropic 官方支持或可确认的账号连接界面，查明 Team 账号如何为 Scheduled Task 提供 GitHub token；确认后再在新对话创建任务，并在创建时明确加入所有必需仓库。新任务必须先完成一次受控测试，确认仓库授权、Diff 范围和 Push 目标均正确，再决定是否停用旧任务。不要把创建成功、Clone 成功或云端 Commit 成功误报为 Push 成功。

