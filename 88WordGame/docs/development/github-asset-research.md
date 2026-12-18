# GitHub 公开像素游戏素材调查记录

> 记录日期：2026-12-18  
> 状态：第一轮公开资源调查已完成；尚未下载、筛选并接入游戏。  
> 目的：保存本轮调查结论，避免聊天中断后丢失素材来源、授权注意事项和下一步安排。

## 1. 当前美术方向

当前游戏美术升级的优先事项是森林场景重制。已确认采用混合方案：

- 原创像素图片素材作为主要视觉资源；
- PixiJS 程序负责地图拼装、碰撞、状态机、渲染排序、战斗逻辑和动态效果；
- 地面优先使用 TileSet / 地形图块；
- 树木、岩石、宝箱等作为独立环境 Sprite；
- 主角、怪物使用 Sprite Sheet 和动画；
- 公开素材与 AI 原创素材可以组合使用，但必须先检查视觉一致性和授权。

本次调查只筛选候选资源，不代表已经验证其与当前游戏的视角、尺寸、动画或代码结构兼容。

## 2. 候选资源清单

### 2.1 Tiddybub/2d-assets

- 仓库：https://github.com/Tiddybub/2d-assets
- 特点：大型免费 2D 素材索引，覆盖 characters、effects、fantasy、nature、tiles-terrain、UI 等类别。
- 仓库说明：素材包按 CC0 收录，并提供 SOURCE.md 记录来源、作者和授权信息。
- 适合用途：作为森林、自然环境、RPG、特效等素材的发现入口。
- 注意事项：它是素材索引/集合，不代表所有素材风格统一。实际采用前仍要逐包查看原始来源、文件内容和授权记录。
- 初步判断：**优先作为素材检索入口**。

### 2.2 Ninja Adventure（Pixel-Boy + AAA）

- 素材主页：https://pixel-boy.itch.io/ninja-adventure-asset-pack
- GitHub：https://github.com/pixel-boy/NinjaAdventure
- 特点：较完整的 RPG 素材包，包含角色、怪物、Boss、Tiles、地面自动拼接素材、UI、视觉特效、音效和音乐等。
- 授权说明：项目/素材页面标注 CC0；正式采用时仍应保存对应页面及素材包内的授权说明。
- 适合用途：重点检查角色、怪物动画、森林/地形和战斗素材。
- 注意事项：素材采用 3/4 视角。必须与当前游戏实际视角、角色比例和像素密度进行比对，不能因为资源完整就直接混用。
- 初步判断：**第一批重点视觉审查对象**。

### 2.3 OpenGameArt / Liberated Pixel Cup（LPC）

- 素材仓库：https://github.com/OpenGameArt/LiberatedPixelCup
- 风格指南：https://github.com/OpenGameArt/LPC-Style-Guide
- 特点：包含角色、Sprites、Tilesets、地形、建筑等，资源生态较丰富。
- 授权：常见授权涉及 CC BY-SA 3.0、GPL 3.0 等；不同素材可能有不同作者和许可条件。
- 适合用途：补充角色、地图、建筑和环境素材。
- 注意事项：必须按具体素材核对作者、许可、署名要求，以及改编/再分发条件。不能把整个仓库统一当作 CC0。
- 初步判断：**资源丰富，但授权管理成本较高**。

### 2.4 Kenney Roguelike/RPG Pack

- 官方素材页：https://kenney.nl/assets/roguelike-rpg-pack
- GitHub 镜像：https://github.com/shorepine/kenney
- 特点：约 1,700 个 16×16 风格素材，包含地形、建筑、家具、道具和 UI。
- 授权说明：Kenney 页面标注 CC0。
- 适合用途：地形、道具、宝箱、家具和 UI 等。
- 注意事项：主要为 3/4 视角，人物动作动画不是该包的主要优势；需先检查与当前游戏视角及像素规格是否匹配。
- 初步判断：**适合作为环境和道具补充来源**。

### 2.5 Universal LPC Spritesheet Character Generator

- 仓库：https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator
- 特点：可组合角色身体、头发、服装、装备等图层，并生成动画 Sprite Sheet。
- 适合用途：主角、NPC 或角色外观组合与动画素材。
- 注意事项：生成器涉及的具体素材可能分别采用 CC0、CC-BY-SA、CC-BY、OGA-BY、GPL 等许可。必须追踪到实际使用的图层及其来源，不能将整个仓库视为统一 CC0。
- 初步判断：**角色定制方向的候选工具**。

### 2.6 OpenGameArt CC0 2D art mirror

- 仓库：https://github.com/zuujis-cc0/opengameart-2d-art-27
- 特点：第三方整理的 OpenGameArt CC0 资源镜像，约 413 个资源，内容规模约 1.4 GB。
- 适合用途：搜索森林、RPG、怪物和地形等补充素材。
- 注意事项：这是第三方镜像，不是 OpenGameArt 官方仓库。使用前仍需核对原作者、原始页面和许可，不以镜像仓库的概括说明替代原始授权。
- 初步判断：**可作为补充搜索来源，不作为首选授权依据**。

## 3. 初步素材分配建议

| 游戏内容 | 优先调查来源 | 备注 |
|---|---|---|
| 森林地面、草地、泥土、路径 | Tiddybub、Kenney、LPC | 先统一地图视角和图块规格 |
| 树木、岩石、灌木等环境对象 | Tiddybub、LPC、Kenney | 优先独立 Sprite，便于摆放和碰撞 |
| 主角及移动/攻击动画 | Ninja Adventure、Universal LPC | 检查方向、帧数、角色比例 |
| 史莱姆及普通怪物 | Ninja Adventure、Tiddybub | 检查动画完整性和风格一致性 |
| Boss | Ninja Adventure、OpenGameArt | 先确认尺寸和动画资源 |
| 宝箱、武器、道具 | Kenney、LPC、Ninja Adventure | 可作为独立 Sprite |
| 战斗特效 | Ninja Adventure、Tiddybub | 注意动画帧和透明背景 |
| UI | Kenney、Ninja Adventure | 需要与游戏整体界面统一 |
| 缺少的专用素材 | AI 原创生成 | 用于补齐风格或内容缺口 |

以上是候选来源分配，不代表每个类别已经找到可直接使用的具体文件。

## 4. 实际接入前必须检查的事项

每个准备采用的素材至少检查：

1. **视角**：正俯视、3/4 视角或横版，是否与当前游戏一致。
2. **像素规格**：单个角色/图块的尺寸、像素密度和缩放比例。
3. **动画**：是否有需要的方向、动作、帧数，帧排列是否有说明。
4. **透明背景**：角色、物件和特效是否具有正确透明通道。
5. **TileSet 规则**：图块网格、边缘衔接、自动拼接规则是否清楚。
6. **地图与碰撞**：是否提供碰撞层、对象层或可供程序配置的信息。
7. **视觉一致性**：不同来源的素材能否放在同一个场景中；必要时统一调色、描边和缩放。
8. **授权证据**：保存原始下载页、作者、许可名称、许可链接及使用文件清单；有疑问的素材暂不接入。
9. **技术接入**：确认 PNG/Sprite Sheet 的切片方式、帧坐标和 PixiJS 加载方式。

## 5. 推荐调查顺序

### 第一轮：视觉审查

先重点查看：

1. Ninja Adventure：完整 RPG 素材、角色/怪物动画和森林地形；
2. Tiddybub/2d-assets：从 nature、fantasy、tiles-terrain、characters 等类别筛选具体素材；
3. LPC：仅挑选视角和风格匹配的森林、角色、怪物素材。

### 第二轮：小范围接入验证

不要一次性下载或接入所有资源。建议先选择少量素材替换森林演示中的：

- 地面 TileSet；
- 树木、岩石等环境对象；
- 主角移动动画；
- 史莱姆动画。

在浏览器中运行后，对比画面、动画、地图拼接、碰撞和性能，再决定是否扩大使用范围。

### 第三轮：形成正式素材清单

对最终选中的素材记录：

- 素材名称及用途；
- 来源仓库和原始下载页；
- 作者与许可证；
- 本地文件路径；
- 图片尺寸、帧数、图块规格；
- 是否已接入、接入位置和验证结果。

## 6. 本轮调查边界与当前状态

- 已完成：第一轮 GitHub 公开素材候选调查及初步分类。
- 未完成：逐个素材包的真实图片审查、具体文件挑选、授权逐项确认。
- 未执行：下载素材、加入 `88WordGame/assets/`、修改游戏代码、浏览器接入测试。
- 本轮没有修改游戏程序，也没有声称任何候选素材已适配当前游戏。
- 当前首要方向仍是森林场景美术重制；桌面演示优先，手机触摸模式暂缓。

## 7. 参考链接汇总

- Tiddybub 2D Assets：https://github.com/Tiddybub/2d-assets
- Ninja Adventure GitHub：https://github.com/pixel-boy/NinjaAdventure
- Ninja Adventure 素材页：https://pixel-boy.itch.io/ninja-adventure-asset-pack
- Liberated Pixel Cup：https://github.com/OpenGameArt/LiberatedPixelCup
- LPC Style Guide：https://github.com/OpenGameArt/LPC-Style-Guide
- Kenney Roguelike/RPG Pack：https://kenney.nl/assets/roguelike-rpg-pack
- Kenney GitHub 镜像：https://github.com/shorepine/kenney
- Universal LPC Generator：https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator
- OpenGameArt CC0 镜像：https://github.com/zuujis-cc0/opengameart-2d-art-27


## 8. 授权核查补充（2026-12-18）

本节根据各项目当前可查到的仓库 LICENSE、README 或素材作者官方发布页补充。**“GitHub 仓库公开”不等于素材可以任意使用**；需要看素材本身的许可证，而不只是仓库代码的许可证。

### 8.1 本轮候选授权结论

| 候选来源 | 当前可确认的授权 | 个人演示能否使用 | 建议 |
|---|---|---|---|
| Tiddybub/2d-assets | 仓库 LICENSE 声明全部收录素材为 CC0 1.0；每个素材包提供 SOURCE.md 和 catalog 来源记录 | 按其 CC0 声明可复制、修改和使用 | **优先候选**；采用前仍保存具体素材包的 SOURCE.md、原始来源和文件 |
| Ninja Adventure | 作者 Pixel-Boy 的 itch.io 官方素材页明确标注 CC0 1.0，并说明可用于个人及商业游戏、无需署名 | **可以** | **优先候选**；以作者素材页和下载包内许可为依据，不要仅凭 GitHub 游戏源码仓库判断 |
| Kenney Roguelike/RPG Pack | 官方素材页/该素材包说明标注 CC0；本轮找到的该包资料也记录为 CC0 | **可以** | **优先候选**；下载后保留包内 LICENSE/README 和官方素材页链接 |
| OpenGameArt Liberated Pixel Cup | 图片素材双授权 CC BY-SA 3.0 与 GPL 3.0 | 可以，但需要遵守所选许可条件；若走 CC BY-SA，需署名并对改编作品遵守相同方式共享要求 | 暂不作为首选，避免增加署名和再分发管理工作 |
| Universal LPC Character Generator | 生成器项目代码仓库标 GPL-3.0；角色图片不是单一统一许可证，具体图层可能是 CC0、CC-BY、CC-BY-SA、OGA-BY、GPL 等 | 只有筛选并确认所用图层授权后才能使用 | 暂缓；若使用，必须导出/保存生成器提供的作者和许可证清单 |
| OpenGameArt CC0 第三方镜像 | 镜像仓库声称收录 CC0 内容，但不是原始发布平台 | 不建议仅凭镜像声明直接采用 | 只用作发现线索；回到每个素材的原始页面核验 CC0 证据 |

### 8.2 推荐的简单授权标准

为了降低个人项目的授权管理成本，后续素材优先级统一为：

1. **CC0 1.0 / Public Domain**：首选。允许复制、修改、分发和使用，通常不要求署名；最符合本项目希望“拿来就能用”的目标。
2. **CC BY**：可作为备选。允许使用和修改，但必须按许可证要求署名、提供许可证链接，并说明是否修改。
3. **CC BY-SA**：原则上允许使用，但改编作品需要按相同方式共享，且需履行署名等要求；当前阶段不优先。
4. **GPL、来源不明、无明确许可证或仅写着 Free/免费**：暂不采用，除非单独确认素材授权和适用条件。

注意：GPL 是软件许可证；某个 GitHub 仓库显示 GPL-3.0，并不自动说明仓库中所有图片都适合无条件放入我们的游戏。必须区分程序代码、图片/音频等素材的许可。

### 8.3 对本项目的实际判断

虽然当前定位是个人演示，但游戏入口和 GitHub Pages 是公开可访问的，仓库中的素材也可能随代码一起被公开下载。因此仍应按“公开展示和公开分发素材”的标准选择授权，不要因为暂时不收费就忽略许可证。

后续执行规则：

- 优先只从明确标注 CC0 的素材包挑选。
- 每个实际采用的素材保留原始来源页、许可证文件和作者信息；即使 CC0 不强制署名，也建议保留来源记录，方便未来维护。
- 不从搜索结果图片、Pinterest、Google 图片或无授权说明的仓库直接复制素材。
- 不把整个素材聚合仓库的许可证推定为每一个文件的最终授权；保留素材包级别的来源记录。
- 若同一张图的授权说明不清楚，先跳过，不影响其他 CC0 素材的使用。
- 本节是项目筛选建议，不构成法律意见；具体素材以作者发布页和随包许可证为准。

### 8.4 本轮核验依据

- Tiddybub 仓库 LICENSE：https://github.com/Tiddybub/2d-assets/blob/main/LICENSE
- Tiddybub 仓库说明及每包 SOURCE 机制：https://github.com/Tiddybub/2d-assets
- Ninja Adventure 作者官方素材页（CC0 说明）：https://pixel-boy.itch.io/ninja-adventure-asset-pack
- Kenney Roguelike/RPG Pack：https://kenney.nl/assets/roguelike-rpg-pack
- LPC 仓库授权说明：https://github.com/OpenGameArt/LiberatedPixelCup
- LPC CC BY-SA 3.0 文本：https://github.com/OpenGameArt/LiberatedPixelCup/blob/master/LICENSE-CC-BY-SA-3.0.txt
- Universal LPC Generator：https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator
