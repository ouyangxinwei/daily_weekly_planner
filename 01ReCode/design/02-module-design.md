# 02 模块设计与边界
- 版本：0.1；状态：待 R0 G0 完成后逐项细化。
- Owner：按[责任归属登记表](../../docs/architecture/ownership-register.md)，当前统一为“项目所有者”。

当前 V2.1 基线模块：Planner、Language Learning、Diary、Learning Meetings、AI Work Management、Repository Management、Agent、Weather、Stock、Company。入口和依赖以最新 main 及[模块依赖矩阵](../../docs/architecture/appendices/module-dependency-matrix.md)为准。

每个模块开始设计/迁移前必须有设计卡，记录：模块 ID/业务目的/Owner；正式入口、页面样式脚本归属；初始化/激活/停用时机；Platform 依赖和调用位置；跨模块调用、事件与共享状态；数据 owner、Key/schema、导入导出和云服务；现有用户流程和不可变规则；目标/非目标；风险、兼容、回滚；自动化检查和人工验收。

边界规则：Personal/Management 是导航分组，不是服务端权限边界；Planner 七分区仍属同一业务域；Company 子域按业务职责判断，不按目录数量拆分。独立 URL、部署和技术栈是未来可选能力，不是当前完成条件。模块顺序以 V2.1 任务书为准；G0 未通过不得将清单解释为开发授权。
