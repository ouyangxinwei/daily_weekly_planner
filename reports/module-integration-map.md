# WP-04b｜业务模块注册、挂载与生命周期映射

- 日期：2026-12-25（JST）
- 基线：01ReCode/dev 当前源码
- 状态：静态映射已完成；未测试、未构建、未运行页面
- 目的：把实际模块注册信息、挂载点、workspace 绑定、生命周期 hook 与 ctx 消费者集中登记，为后续主页面整合提供源码证据。

## 1. Platform 约定

### Module Registry

入口：dev/src/platform/module-registry.js

注册定义支持：
- 必填：id、mount、init
- 可选：name、owner、workspace、activate、deactivate、startNow
- workspace 仅允许 plan、language、company、ai
- 重复 id、非法 id、缺少 mount/init、非法 hook 会在注册阶段抛错
- init 在挂载点出现后启动；默认等待 DOMContentLoaded，startNow 仅在挂载点已存在时同步启动
- list() 提供注册与生命周期诊断快照；不返回 ctx

### 注入给模块的 ctx

createContext() 当前提供：
- id：模块注册 id
- root：mount selector 命中的 DOM 元素
- i18n：window.PlannerI18n 或 null
- logger：window.AppLogger 或 null
- workspace：window.PlannerWorkspace 或 null
- auth：只读包装对象或 null，包含 getAuth() 与 isSignedIn
- reportError(error, action)：按模块 id 记录错误

Company 子模块通过 company-context.js 共享收到的 ctx。不要在本批擅自改变 ctx 契约、认证语义或全局兼容别名。

### Workspace

shared/workspaces.js 定义：plan、language、company、ai。
workspace-shell.js 通过 planner-workspace-change 事件通知切换；registry 仅对声明 workspace 的已启动模块执行 activate/deactivate。

## 2. 当前业务模块映射

| 模块 | 注册 id | mount selector | workspace | init / 生命周期 |
|---|---|---|---|---|
| Planner | planner | #app-shell | 未声明 | startNow=true；启动主计划界面 |
| Weather | weather | #weather-dashboard | plan | init；activate refresh(false) |
| Stock | stock | #stock-dashboard | plan | init；activate refresh(false) |
| Diary | diary | #development-diary | 未声明 | init；内部绑定导航与 auth/language 事件 |
| Repository Management | repository-management | #repository-management-dialog | 未声明 | init；由打开按钮、dialog close 控制内容生命周期 |
| Learning Meetings | learning-meetings | #learning-meetings-workspace | 未声明 | init；保留 PlannerLearningMeetings.closeWorkspace 兼容出口 |
| Agent | agent | #agent-workspace-dialog | 未声明 | init；独立 Agent 凭据与对话框交互 |
| AI Management | ai-management | #aiwm-app | ai | init；activate render |
| Language Learning | language-learning | #language-workspace-root | language | init；activate render |
| Company | company | #company-workspace-root | company | init；activate customers/business |

说明：
- “未声明”是源码现状，不表示缺陷；这些模块可能通过内部按钮、dialog、hidden 状态或旧全局桥接管理显示。
- 不应仅为追求表面一致而给这些模块补 workspace。必须先确认 V2.1 对应交互是否应受 workspace 生命周期管理。
- Weather 仍为 IIFE。存在 PlannerModules 时注册；不存在时使用 DOMContentLoaded/立即 init 的旧式兼容启动。它不是与其他入口完全相同的纯 ES Module 形态。
- Company 的单一入口按固定顺序启动 customers → business → records；Company 内部 parts 通过 company-context.js 共享 ctx。

注册表当前共有 10 个入口：Planner 主模块 + 九个独立业务模块。Planner 入口承担主应用壳与七个 Planner 子数据模块；不要把 Planner 的七个数据分区误计为七个 registry modules。

## 3. Bootstrap 实际顺序

dev/src/platform/app-bootstrap.js 当前按顺序加载：
1. Platform：i18n、logger、runtime logs、health check、module registry、workspace shell、auth context
2. Weather
3. Stock
4. credential fields
5. Planner Domain（随后赋值 window.PlannerDomain）
6. Planner Core
7. Diary
8. Repository Management
9. role control
10. entry flow
11. Learning Meetings
12. Agent
13. AI Management
14. Language Learning
15. Company

注意：
- 动态 import 顺序是源码顺序；模块自身注册后由 registry 等待挂载点。
- Planner Core 仍是大型集成模块，部分跨模块兼容调用需要在后续单独梳理。
- 本清单不代表这些步骤已在浏览器实际运行成功。

## 4. 依赖与整合风险登记

| 项目 | 已见源码事实 | 后续处理 |
|---|---|---|
| Workspace 生命周期 | 仅 Weather、Stock、AI Management、Language Learning、Company 声明 workspace | 对其余模块先对照 V2.1 与实际导航行为，再决定是否补 hook |
| Legacy Weather | IIFE + registry/DOMReady 双路径 | 后续考虑在不改变启动时机的前提下转为纯模块入口；需独立批次和回归测试 |
| Planner 跨模块调用 | Learning Meetings 暴露 closeWorkspace 兼容出口；Planner Core 有对应调用 | 建立调用清单后再评估事件/ctx 替代，不贸然删除 window API |
| Company parts | company-module 依次初始化三部分并共享 ctx | 保持单一入口和顺序；不拆成三个 registry module，除非设计明确要求 |
| Auth / workspace globals | registry ctx 仍从 window 读取 Platform 能力 | 当前属于既有宿主适配；不得在本批擅自更改认证或架构边界 |
| Dialog 模块 | Agent、Repository Management 使用 dialog mount | 需在集中测试确认首次打开、关闭、重复打开与 auth change 行为 |

## 5. 下一批可独立推进

1. 逐个梳理 Planner Core 对各模块 window 兼容出口的调用点，建立调用者/被调用者清单。
2. 盘点各模块直接查询宿主 DOM 的选择器，区分自身 mount 内部节点与跨模块/全局节点。
3. 以源码证据评估 workspace 生命周期是否能覆盖更多模块；不在缺乏交互依据时更改注册定义。
4. 对 Weather 的 legacy IIFE 入口做独立迁移设计，先确保原有双启动保护和缓存行为不被破坏。
5. 集中测试后再处理真实浏览器时序、重复事件监听、dialog 焦点和 workspace 切换验收。

## 6. 保护边界

- 仅静态读取源码和更新 01ReCode 文档。
- 不改变模块注册、mount、workspace、ctx、事件、DOM、数据或 API 行为。
- 不访问数据库、真实云端或生产数据。
- 未执行测试、构建、页面运行或发布。
