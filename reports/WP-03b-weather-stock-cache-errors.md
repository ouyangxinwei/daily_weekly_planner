# WP-03b｜Weather / Stock 本地缓存错误可观测性

- 日期：2026-12-25（JST）
- 状态：代码已调整；未测试、未构建、未调用外部 API
- 修改范围：`01ReCode/dev/src/weather/` 与 `01ReCode/dev/src/stock/`

## 修改

- Stock：`stock-data.js` 新增错误上报注入函数；缓存读取失败上报 `cache-read`，缓存写入失败上报 `cache-save`。入口 `stock-dashboard.js` 将模块注册表提供的 `ctx.reportError` 注入数据层。
- Weather：缓存读取和写入异常不再静默丢弃，分别通过既有 `reportError` 上报。

## 保持不变

- LocalStorage Key、缓存对象结构、缓存 TTL、天气/股票 API、请求参数、刷新流程和离线回退策略均未改。
- 存储不可用时仍返回已有 fallback 结果；日志失败不作为业务结果。
- 未改正式源码、API/RPC、数据库或真实数据。

## 未执行

未运行测试、语法检查、构建、页面验证；未调用 Open-Meteo 或股票 API。
