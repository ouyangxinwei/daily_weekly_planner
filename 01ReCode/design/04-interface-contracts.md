# 04 模块接口与契约设计
- 版本：0.1；状态：原则草案；具体契约以 R0/R1 核验为准。
- 权威清单：[API/RPC/Edge Function 与事件清单](../../docs/architecture/appendices/module-api-inventory.md)。

契约范围：模块注册元数据、init/activate/deactivate 生命周期、ctx 能力、跨模块函数调用、CustomEvent、HTTP API、Supabase RPC、Edge Function、认证上下文和导入导出格式。

每项契约记录 ID/名称/版本/状态；提供方、调用方、用途和代码位置；输入输出字段（类型、必填、约束、空值）；认证与权限；超时、重试、幂等、失败行为；兼容策略、变更记录和测试证据。

先登记真实调用，不先设计抽象框架。复用现有 registry、ctx、生命周期和事件；不新增通用 Event Bus/RPC/SDK，除非获批需求证明必要。事件明确发布者、订阅者、payload 和兼容规则。服务端验证身份与资源权限；前端隐藏入口不是安全控制。密码、Token、service_role 和长期凭据不得进入契约、日志、URL、备份或 Git。源码接口与线上部署分别核验。
