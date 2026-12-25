# PH-01｜旧开发计划（已作废）

<badge>方向更正</badge>

- 日期：2026-12-25（JST）
- 状态：**已作废，不得作为后续实施依据**
- 原因：该计划错误地将正式版 Project Hub 开发位置指定为 `01ReCode/dev/`，与项目所有者随后明确的要求冲突。

## 正式更正

Project Hub 后续开发必须直接在当前正式运行版代码中追加，目标入口为个人工作区的模块导航；独立页面使用根目录 `project-hub.html`，业务代码位于 `src/project-hub/`。

`01ReCode/dev/` 中的 Project Hub 原型仅作为参考，不是本次正式功能的运行代码，不得继续向该目录追加本次功能。

## 已确认的产品边界

- 一个 Project ID 只对应一个实际项目。
- 只管理 APP 和 GAME 项目；APP/GAME 编号分别递增。
- 不支持项目集合、children 或嵌套。
- 每个项目最多关联一个仓库位置：无仓库、独立仓库或共享仓库目录。
- 数据保存在独立 LocalStorage Key：`planner:project-hub:registry:v1`。
- JSON 整体导入前必须验证并备份；导入失败不改变现有数据。

## 后续依据

请以正式版开发分支中的代码、最新 Project Hub 设计决策，以及项目所有者最新指示为准。未经集中测试和发布确认，不得将未验证代码合并到 `main`。
