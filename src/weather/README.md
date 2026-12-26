# Weather（首页天气）

东京和横滨未来 7 天的天气。由 `src/platform/app-bootstrap.js` 加载，样式由 `index.html` 引入。流程、排序规则和已知问题见[模块设计](../../design/04-modules/07-weather.md)。

- 页面内部结构缺少时由模块的 `buildShell()` 生成；`index.html` 目前仍写有这部分结构，模块直接沿用。
- 缓存 Key `planner:weather-dashboard:v2`，10 分钟内不重复请求；缓存读写失败时上报错误。
- 测试见[测试说明](../../tests/README.md)。
