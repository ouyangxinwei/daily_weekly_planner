# 森林像素素材包调研与 A2 选型记录

- 日期：2026-12-18
- 项目：88WordGame / Pixel Hero
- 用途：阶段 A2 森林地表、道路、河流、河岸与桥梁美术升级
- 状态：已完成候选调研与主方案选择；主素材 ZIP 尚未下载/导入，运行时接入尚未开始。

## 1. 用户需求

本轮目标不是制作新图片，而是优先复用其他仓库/作者公开发布、授权允许使用的成熟像素素材：
- 草地不能继续使用单一纯色背景，应由多种草地 Tile 组合。
- 泥土道路必须使用真实 TileSet，包括直线、转角、边缘和过渡。
- 河流、水岸、桥梁尽量来自同一素材体系。
- 树木、地面、角色尽可能统一 16×16 像素网格、缩放方式、色板与光影。
- 保留当前地图布局、碰撞、交互和战斗逻辑；先在隔离测试场景验证，再替换正式场景。

## 2. 候选素材比较

### A. 主选：Free Pixel Top-down Forest and Village Tileset (16x16)

- 作者：reodesuxz
- 页面：https://reodesuxz.itch.io/free-pixel-top-down-forest-and-village-tileset-16x16
- 下载文件：Pixel_Top-down_Forest_and_Village_Tileset_v1.0.zip（页面标注 208 kB）
- 授权：个人和商业项目免费使用；无需署名（作者欢迎署名）；禁止单独转售或重新分发素材文件。
- 内容：129 个 16×16 网格素材；31 个地形图块（草地、深色/秋季/高草、花草地、泥土、沙地、石板、3 帧动画水面、岸边、桥梁、道路边缘）；11 种树；16 种植物（灌木、花、向日葵、蕨类、蘑菇、芦苇、睡莲等）；岩石、倒木和环境道具；另有透明 PNG 原尺寸与 4 倍尺寸、spritesheet PNG + JSON、示例村庄场景。
- 优点：单一作者和单一风格；覆盖本轮大部分环境需求；提供图集 JSON 和示例，适合接入 PixiJS/Tiled。
- 限制：素材包文件不能单独再分发；正式提交仓库时应遵循授权，优先提交项目实际使用的裁切/整理后运行资源（仍需确认许可对修改后资源的要求），同时保留来源与授权说明；不要把原始 ZIP 当作可公开镜像。
- 结论：作为 A2 主素材来源，优先下载并实际检查。

### B. 备用：Free 16x16 Puny World Tileset

- 作者：Shade
- 页面：https://merchant-shade.itch.io/16x16-puny-world
- 授权：CC0 1.0；允许商业使用、修改与再分发，署名可选。
- 内容：16×16 草地、树木、高低地形、泥土道路、动画河道/河流/海水、建筑、资源节点；附 Tiled JSON/TMJ 示例。
- 优点：授权最宽松；有地图示例；适合作为主包下载或技术接入受阻时的替代。
- 限制：整体视觉更偏经典基础 Overworld；需要实际查看色板、树木比例与当前 Cute/Fantasy 森林方向是否匹配。
- 结论：保留为免费、许可简单的技术备用，不与主包随意混拼。

### C. 视觉质量备选：MistRain Isle – 16x16 Top-Down Forest & River Tileset

- 作者：Pixel Moss
- 页面：https://mistfirislet.itch.io/mistrain-isle
- 授权：允许在个人或商业游戏中使用和修改；禁止单独转售或重新分发素材文件。
- 免费 Starter：130 个 PNG 资产，包含 96 个地形图块（完整草地到水域、草地到泥土的 47-tile 过渡集合）、一种树的模块化组件和 20 个小型装饰。
- Full Pack：页面标价 $3.99；共 396 个资产，额外包含多种树、河流细节、木桥/石桥、桥梁配件、铺路、植物、岩石和动物。
- 优点：河岸/泥土过渡集合完整，桥梁及环境素材较丰富，风格统一，值得做画面质量对照。
- 限制：免费 Starter 不包含完整桥梁和大部分树木；完整包需付费。
- 结论：先保留免费 Starter 作为对照；如果主包实测不足，再评估 Full Pack 是否值得购买。

## 3. 选型结论

A2 主选 reodesuxz，Puny World 为 CC0 技术备用，MistRain Isle 为视觉质量/完整性备选。第一轮只采用一个主素材体系，不把不同作者的草地、河流、树木混合成拼贴风格。

## 4. PixiJS 接入方案

1. 获取并检查主素材包：核对 PNG 尺寸、透明边缘、TileSet 布局、JSON 元数据和实际示例图。
2. 在 `assets/tilesets/` 建立清晰的运行时资源目录；保留原始素材来源、授权文本和版本记录。
3. 以 16×16 为基础 Tile 单位，使用 Nearest/Point 纹理采样，关闭平滑缩放；按整数倍缩放，避免亚像素位置。
4. 先构建独立 A2 art test：草地填充、草地变体、泥土道路直线/弯道/边缘、河水、四向岸边、桥梁跨水。
5. 将地面 Tile Layer 与对象 Sprite、碰撞层、前景遮挡层分离；角色/对象深度排序仍按脚底 Y 坐标。
6. 对河流动画使用素材帧或轻量 UV/帧切换；水岸和桥梁碰撞独立于视觉图块。
7. 在独立场景通过视觉检查和浏览器加载测试后，再迁移至 `visual-demo.html`。不直接重写当前正式地图。

## 5. 当前下载与实施状态

- [x] 已查验三套素材的官方发布页面和授权说明。
- [x] 已确定主选、备用和付费备选。
- [ ] 主素材 ZIP 尚未成功下载到当前执行环境。
- [ ] 尚未检查实际 PNG/JSON 内容，不能声称 TileSet 已可用或已导入。
- [ ] 尚未修改正式地图地面/河流/桥梁渲染。
- [ ] 下一步：取得主素材 ZIP 后，先解压检查并构建独立 art-test；若下载通道仍不可用，改用用户提供的 ZIP，或切换到可直接取得的 CC0 Puny World 资源。

## 6. 官方来源

- reodesuxz 主选：https://reodesuxz.itch.io/free-pixel-top-down-forest-and-village-tileset-16x16
- Puny World：https://merchant-shade.itch.io/16x16-puny-world
- MistRain Isle：https://mistfirislet.itch.io/mistrain-isle
- MistRain Isle 发布说明：https://mistfirislet.itch.io/mistrain-isle/devlog/1866880/devlog-01-mistrain-isle-the-beginning-of-a-little-forest-world

以上信息按 2026-12-18 页面内容记录；素材包后续版本、价格与授权条款可能变化，正式分发前应再次核对作者页面。
