# WP-01c｜独立 Recode 开发宿主页与 Planner Core 迁入

- 日期：2026-12-25（JST）
- 状态：代码已写入；未测试、未构建、未运行页面
- 范围：仅 01ReCode/dev/ 与 Recode 工作记录

## 新增文件

- 01ReCode/dev/index.html：从正式只读宿主页复制页面结构、挂载点、对话框、管理导航内联脚本和模块样式引用；移除正式 PWA manifest 引用，图标和两份根目录样式改为只读相对路径；所有外部脚本统一改由 Recode bootstrap 启动。
- 01ReCode/dev/src/platform/app-bootstrap.js：等待 DOM 就绪，按原正式页面脚本顺序动态导入 Platform、业务模块、Planner Domain 与 Planner Core。
- 01ReCode/dev/src/planner/planner-core.js：迁入正式 Planner Core 全部代码，保留原有业务逻辑。

## 启动顺序

1. i18n → logger → runtime logs → health check。
2. module registry → workspace shell → auth context。
3. Weather → Stock → credential fields。
4. Planner Domain ES module → window.PlannerDomain 兼容桥 → Planner Core。
5. Diary → Repository Management → role control → entry flow。
6. Learning Meetings → Agent → AI Management → Language Learning → Company。

此顺序以正式宿主页当前脚本顺序为基准，避免 Planner startNow、共享认证上下文和模块注册之间出现人为重排。

## 开发副本适配

- Planner Core 的 VERSION 读取路径改为 ../../VERSION，继续读取仓库根目录的版本文件。
- 禁止开发宿主页注册 Service Worker，避免开发预览对正式站点缓存产生影响。
- 正式 index.html、src/planner/planner-core.js、正式 sw.js、缓存清单、构建和部署配置均未修改。
- window.PlannerDomain 只作为 Planner Core 迁入阶段的兼容桥；正式源码仍保持原样。

## 未完成/待验证

- 本次没有运行任何测试、语法检查、构建或浏览器页面验证。
- CSS/图标相对路径、模块挂载点、登录入口、工作区切换、模块注册与异步加载时序均待后续集中验证。
- Planner Core 仍包含存储、同步、备份、认证和数据迁移逻辑；本次是原实现迁入，不是存储层重构。B1/B2 与 Planner 存储层门禁继续有效。
- 未访问数据库、Supabase、生产数据或部署环境；未触发云端写操作。