# 远程像素素材加载实验

- 日期：2026-12-18
- 项目：88WordGame / Pixel Hero
- 状态：实验页面已建立；需要在真实浏览器 / GitHub Pages 环境打开后确认源站 CORS 与 PixiJS 远程加载结果。
- 正式场景：未修改。

## 实验资源

- 作者：Shade
- 素材：Free 16x16 Puny World Tileset
- 官方页面：https://merchant-shade.itch.io/16x16-puny-world
- 原始 PNG：https://opengameart.org/sites/default/files/punyworld-overworld-tileset_0.png
- 授权：CC0 1.0 Universal（允许商业使用、修改和再分发；署名可选）。

## 实验入口

`remote-asset-test.html`

测试页直接从 OpenGameArt 图片地址加载 PNG，使用项目现有 PixiJS 8.6.6，通过 `Assets.load({ src, data: { scaleMode: "nearest" } })` 读取远程纹理并显示。加载后，测试页会在 PixiJS 画布左上角绘制绿色的 `REMOTE ASSET LOADED & RENDERED` 标识及纹理尺寸、加载耗时。该标识只有在远程纹理成功加入场景并执行 PixiJS 绘制后才会出现。

## 验证项目

1. PixiJS CDN 模块初始化和 WebGL renderer 初始化。
2. 远程 PNG 是否成功下载和解码。
3. PixiJS Texture 宽高是否有效。
4. Texture source 的采样模式是否为 nearest。
5. 画布上是否实际绘制绿色成功标识（由 PixiJS 绘制，不是 HTML 静态提示）。
6. 页面是否有未处理的 JavaScript 错误。

远程 PixiJS 纹理加载成功，可证明当前浏览器环境能以 PixiJS 所需方式读取该跨域图片。失败时需结合浏览器控制台和错误信息区分网络、源站不可用、CORS、WebGL 等问题；不能仅凭页面失败断言素材 URL 永久不可用。

## 自动化测试

`tests/remote-asset-test.cjs`

在项目本地静态服务器运行（端口 4173）：

```bash
node 88WordGame/tests/remote-asset-test.cjs
```

自动化测试在远程素材源站不可访问时应明确失败，不把失败伪装成通过。

## 当前边界

- 本实验不改动 `visual-demo.html`。
- 不下载或复制原始 PNG 到项目目录。
- 不替换正式森林地面、树木或其他 Sprite。
- 只有远程加载、CORS、尺寸和 nearest 采样均通过后，才进入下一步 TileSet 切片与独立地图预览。
- 如果源站不允许跨域读取，可再评估同仓库托管或其他稳定 CDN；不为实验提前引入第二仓库。


---

## 本轮实际测试结果记录（2026-12-18）

### 用户浏览器反馈

用户打开 GitHub Pages 实验页后看到：

- 页面状态：远程素材未能进入 PixiJS。
- 错误：`[Loader.load] Failed to load https://opengameart.org/sites/default/files/punyworld-overworld-tileset_0.png. TypeError: Failed to fetch`。
- 绿色 `REMOTE ASSET LOADED & RENDERED` 标识没有出现，说明远程纹理没有完成加载和 PixiJS 绘制。

### GitHub Actions 浏览器测试

- Workflow run：[#50315782068](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/50315782068)
- 自动化测试结果：失败（预期的失败断言被触发）。
- 原有 `autodemo-test.cjs`：通过。
- 原有 `art-test.cjs`：通过。
- 新增 `remote-asset-test.cjs`：失败，错误同为 `TypeError: Failed to fetch`。
- 这说明原有游戏自动演示和美术测试未因本实验失败而失败；远程素材测试单独失败。

### 当前结论与尚未确认事项

1. 当前 OpenGameArt 图片 URL 在本次用户浏览器和 GitHub Actions 浏览器环境中均未能通过 PixiJS fetch 加载。
2. 现有错误只能确认 fetch 阶段失败，**不能单凭此错误断定一定是 CORS**；也可能是源站响应、网络链路或浏览器请求策略问题。
3. 尚未证明该素材 URL 永久不可用，也尚未证明 PixiJS 8.6.6 本身存在问题。
4. 本实验没有修改 `visual-demo.html`，没有替换正式森林地面或其他素材；正式游戏场景不受影响。
5. 远程素材方案当前状态为“未通过验证”，不得作为已可用资源接入正式地图。

### 后续处理

- 保留当前失败结果和自动化断言，不通过隐藏错误或静态展示成功标识来伪造通过。
- 下一步对比测试素材源站的直接访问、浏览器跨域读取与替代托管地址；优先尝试稳定的 GitHub Raw / jsDelivr 固定版本地址。
- 如改用替代地址，继续使用同一份 CC0 素材进行对照，确认 HTTP 响应、CORS、图片解码、PixiJS Texture 尺寸、nearest 采样和实际画布渲染。
- 只有出现真实 PixiJS 渲染画面、绿色成功标识且自动化断言通过，才可将实验标记为成功。
