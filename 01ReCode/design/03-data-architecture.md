# 03 数据架构与兼容设计
- 版本：0.1；状态：原则草案，字段级契约待 R0 G0 补齐。
- 权威清单：[数据所有权与存储清单](../../docs/architecture/appendices/data-ownership-inventory.md)。

每个业务数据域有唯一 owner；平台不得越权读写模块私有数据。保留现有 Key、schema、备份格式和同步语义，除非有单独批准的迁移设计。LocalStorage、IndexedDB、JSON、Supabase 表/RPC、Edge Function 和 Storage 分开记录；源码定义不等于生产部署事实。区分业务数据、缓存、导航偏好、日志和认证上下文。

字段级清单至少记录：owner、介质、准确 Key/表/对象仓库；schema/version、字段类型/必填/默认值/约束；读写文件与函数；校验/规范化/迁移入口；导入导出格式、冲突与失败行为；云端同步、备份范围和恢复顺序；证据来源和日期。无法确认标记“待核验”。

持久化迁移采用 expand → migrate → verify → switch → contract。迁移前验证备份、旧版兼容、失败恢复和回滚窗口；禁止未经授权改生产 DB、RLS/RPC/Edge Function/Storage、认证或批量改 Key/schema。

Planner 七个 Key 属于同一业务域；不得拆成七个模块。B1/B2 必须独立修复、验证并人工验收后，才可讨论存储层拆分。
