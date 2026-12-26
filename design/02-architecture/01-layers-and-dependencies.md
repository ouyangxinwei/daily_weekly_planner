# 02-01 分层与依赖

- 状态：草案，待项目所有者确认
- 核对基准：`main` 提交 `8c6b319`（2026-12-26）
- 上位基线：[V2.1 总体架构](../../docs/architecture/slowly-planner-v2-architecture.md)（已冻结，本文不改变它）
- 取代：原 `design/01-overall-architecture.md`（内容已并入本文）

## 1. 分层

```text
宿主页面    index.html：页面骨架、样式、导航
   ↓ 加载
启动        app-bootstrap.js：按固定顺序加载平台和模块
   ↓
平台        注册表、工作区、登录状态、入口、多语言、日志、健康检查、公共函数
   ↓ 通过 ctx 提供能力
业务模块    Planner、Company、Diary 等
   ↓
接入代码    各模块自己的接口文件和存储文件
   ↓
外部        LocalStorage、IndexedDB、Supabase、Open-Meteo、GitHub
```

| 层 | 负责 | 不负责 |
|---|---|---|
| 宿主页面 | 骨架、导航、挂载点 | 业务规则 |
| 启动 | 加载顺序、启动失败提示 | 业务初始化细节 |
| 平台 | 多个模块共用的能力 | 具体业务；读写模块的私有数据 |
| 业务模块 | 自己的规则、页面和数据 | 其他模块的页面和数据 |
| 接入代码 | 请求、存储、错误转换 | 页面显示 |

接入代码放在各模块内部，不另建全局的服务层。

## 2. 目录结构

```text
仓库根目录
├── index.html                    宿主页面
├── project-hub.html              独立页面
├── sw.js                         离线缓存
└── src/
    ├── platform/
    │   ├── app-bootstrap.js      启动入口（步骤清单；执行规则在 startup-steps.js）
    │   ├── module-registry.js    模块注册与生命周期
    │   ├── workspace-shell.js    工作区切换
    │   ├── auth-context.js       登录状态
    │   ├── credential-fields.js  登录表单
    │   ├── entry-flow.js         入口流程
    │   ├── role-control.js       界面模式
    │   ├── theme.js              深色、浅色主题
    │   ├── release-info.js       版本号、更新记录、部署状态
    │   ├── automation-status.js  自动化测试状态
    │   ├── github.js             读取本仓库在 GitHub 的公开状态
    │   ├── i18n.js  logger.js  runtime-logs.js  health-check.js
    │   └── shared/               公共函数
    ├── planner/    company/      diary/       weather/    stock/
    ├── agent/      ai-management/              repository-management/
    └── language-learning/        learning-meetings/    project-hub/
```

### 模块内的文件划分

| 文件 | 内容 | 示例 |
|---|---|---|
| 入口 | 注册、事件绑定、串联其他文件 | `diary.js` |
| `*-api.js` | 请求和错误转换 | `diary-api.js` |
| `*-model.js`、`*-data.js`、`*-store.js` | 数据规则、读写 | `language-store.js` |
| `*-view.js` | 页面生成 | `diary-view.js` |
| `*-text.js` | 多语言文案 | `stock-text.js` |

小模块不必凑齐所有文件。

## 3. 依赖规则

1. 业务模块可以依赖平台，平台不依赖业务模块。
2. 业务模块之间不互相 `import`。
3. 公共能力从 `ctx` 取得；`platform/shared/` 的纯函数可以直接 `import`。
4. 模块只查询自己挂载点内的元素。
5. 模块不读写其他模块的存储 Key。
6. 禁止循环依赖。
7. 新的公共函数至少要有两个真实使用方。

唯一的例外是启动文件：它负责装配，所以会引用所有业务模块。

## 4. 规则与代码的差距

现在仍有以下例外，属于已知的遗留问题：

| 例外 | 位置 | 处理方向 |
|---|---|---|
| Planner 直接调用学习会议的 `closeWorkspace()` | `planner-core.js` → `window.PlannerLearningMeetings` | 改为平台事件或 `ctx` 能力；改动前要确认切换顺序 |
| 学习会议监听挂载点外的导航按钮，并设置日记按钮的 `aria-pressed` | `learning-meetings.js` → `[id^="workspace-"]`、`#module-diary` | 改由宿主导航处理 |
| Planner 大量直接读取平台全局对象 | `planner-core.js` | 逐步改用 `ctx` |
| Company 三部分对外暴露全局对象 | `window.CompanyWebsite`、`CompanyBusiness`、`CompanyRecords` | 页面测试使用 `CompanyBusiness`；调整测试后再移除 |
| 外语学习暴露全局对象 | `window.LanguageWorkspace` | 代码和测试中没有使用方，可移除 |
| Planner 直接 `import` 平台文件 | `planner-core.js`、`planner-backup.js` 从 `release-info.js` 取版本号 | 改由 `ctx` 提供 |
| 平台入口和登录表单依赖 Planner 的页面元素 | `sync-url`、`sync-key`、`sync-logout` 等 | 同步设置归属确定后再调整 |
| 健康检查了解 Planner 的数据结构 | `health-check.js` 的 `checkLocal()` | 改由 Planner 提供检查函数 |
| 部分模块查询整个页面 | 多个 `*-dom.js` | 逐步限制在 `ctx.root` 内 |

## 5. 页面归属

`index.html` 约 86 KB，包含 6 段内联样式和 3 段内联脚本。三段脚本的作用是：首屏前恢复工作区和界面模式、管理员标签切换、把管理员弹窗改成页面内显示。

目标是宿主页面只保留骨架和挂载点，业务页面由模块生成。每次只迁移一个模块，元素 ID 保持不变，以免影响页面测试。

## 6. 必须保持不变

- URL、存储 Key、数据格式、备份格式、接口和认证方式。
- 用户可见的行为；有意修正的问题要单独记录并取得同意。
