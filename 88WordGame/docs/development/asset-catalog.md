# 像素勇者：英语大冒险 — 素材候选目录

> 筛选日期：2026-12-18  
> 状态：第二轮候选筛选完成（网页资料与授权声明初筛）；尚未逐包下载、逐张预览或接入游戏。  
> 用途：提前建立可复用的素材候选目录，减少后续开发时重复搜索和许可证核查。  
> 项目基准：PixiJS 8 + WebGL；固定俯视角 Cute 像素 RPG；Tiled 正交地图；地图网格 16×16；当前优先森林美术重制。

## 1. 筛选原则

### 1.1 项目匹配标准

| 维度 | 优先标准 | 可接受的备选 |
|---|---|---|
| 视角 | Top-down / 俯视角 | 3/4 俯视角，需确认与现有角色比例一致 |
| 地图网格 | 16×16 | 32×32，但需要统一缩放/逻辑网格 |
| 风格 | Cute、清晰轮廓、色彩协调的像素画 | 风格不同但可单独用于遗迹、洞穴等独立区域 |
| 环境素材 | TileSet + 独立透明 PNG Sprite | 单张图集，但必须有明确网格/切片说明 |
| 角色/怪物 | PNG Sprite Sheet，最好附 JSON/Aseprite 标签 | 单帧 PNG，可自行整理动画 |
| 动画 | Idle、Walk、Attack、Hurt、Death | 先具备 Idle/Walk，缺少动作再补充 |
| 技术 | PNG、JSON、Tiled TSX/TMX、Aseprite | Godot/Unity 工程文件可参考，不要求更换引擎 |
| 授权 | CC0 1.0 / Public Domain | 明确 CC BY 且署名工作量可接受 |
| 价格 | 免费或 Name Your Own Price | 低价、质量明显更好时再评估 |

### 1.2 不纳入正式候选的情况

- 只写 Free/免费，但没有明确素材许可证。
- 只知道仓库代码许可证，无法确认图片/音频素材许可证。
- 视角明显为横版、等距视角或 3D 渲染风格，且无法与当前游戏协调。
- 没有可核对的素材预览、文件说明或作者来源。
- 授权混杂且无法追溯到具体文件。
- 需要依赖在线服务才能使用的素材生成结果，或不提供可本地保存的源文件。

> CC0 是优先标准，不代表所有 CC0 素材都适合本项目。风格、视角、像素尺寸和动画质量仍然需要单独判断。

## 2. 森林地面与自然环境

| 候选 | 主要内容 | 授权/价格声明 | 项目匹配判断 | 优先级 |
|---|---|---|---|---|
| [Free Pixel Art Nature Tileset 16×16（ArslanEren-Dev）](https://arslaneren-dev.itch.io/free-pixel-art-nature-tileset-16x16) | 草地、泥土、沙地、石地、动画水面；树木、灌木、浆果灌木、岩石、花、蘑菇、树桩、木头；含 Tiled、Aseprite JSON（页面说明可用于 Phaser/PixiJS）、PNG/GIF | 作者声明 CC0；免费/自愿付费 | **高度匹配**：16×16、俯视自然场景、动画和 PixiJS 相关帧数据说明，是森林第一批重点检查对象 | A |
| [Mini Meadow 16×16 Tileset（myobln）](https://myobln.itch.io/game-assets) | 75 个地形图块；草地、泥土、沙地、石地；4 帧水面；地形边缘/自动拼接；花、蘑菇、石头、灌木、树桩等 | 作者声明 CC0；免费 | **高度匹配**：规格明确，含 manifest、示例地图和单张 PNG；适合做基础地面与水岸补充 | A |
| [Classic RPG Tileset（Jestan）](https://jestan.itch.io/classic-rpg-tileset) | 16×16 森林/树林/山地风格地形素材 | 页面声明 CC0；免费 | 规格和主题匹配，但素材规模较小；适合补充，不宜单独承担整张地图 | B |
| [Forest Tilemap（Vomdrache / OpenGameArt）](https://opengameart.org/) | 森林主题俯视 RPG Tilemap | 资源页面标记 CC0；免费 | 可作为森林地形备选；需要回到原始条目确认文件和授权，不以聚合站摘要替代原始许可 | B |
| [Tiddybub/2d-assets](https://github.com/Tiddybub/2d-assets) | 大型 CC0 2D 素材集合；nature、tiles-terrain、fantasy、characters、effects、UI 等分类 | 仓库声明收录素材为 CC0，并为素材包保留 SOURCE.md | **长期素材检索入口**，不是一套统一美术包；适合按类别找缺失资源 | A |
| [Kenney Roguelike/RPG Pack](https://kenney.nl/assets/roguelike-rpg-pack) | 大量 16×16 地形、建筑、家具、道具和 UI | 官方素材页声明 CC0 | 适合补充地形、物件和 UI；需检查其视觉语言是否与森林主素材统一 | B |

**森林场景优先组合建议：** 先对比 ArslanEren-Dev 与 Mini Meadow 的地面图块；树木、花草、岩石等再从同包或 Tiddybub 中补充。不要把多个不同调色板的 TileSet 直接混在一起。

## 3. 主角、NPC 与角色动画

| 候选 | 主要内容 | 授权/价格声明 | 项目匹配判断 | 优先级 |
|---|---|---|---|---|
| [Free Pixel Art Characters（Benchmoth）](https://benchmoth.itch.io/free-pixel-art-characters-cc0) | 16 个角色；Idle/Walk 八方向；32/64 像素高度；PNG Sprite Sheet + JSON，含帧矩形、时长和地面锚点 | 作者声明 CC0；基础包免费；额外 Action Pack 付费 | **技术规格优秀**，适合主角/NPC 候选；但部分角色来自 3D 模型转像素风，必须重点检查是否符合 Cute 手绘像素美术方向。免费基础包缺少完整攻击/受伤/死亡动作 | A（技术）/待视觉审查 |
| [Ninja Adventure（Pixel-Boy）](https://pixel-boy.itch.io/ninja-adventure-asset-pack) | 50+ 角色、30+ 怪物、9 Boss、地形、道具、UI、特效、音乐和音效 | 作者官方素材页声明 CC0；免费 | **内容覆盖极完整**；16×16 俯视风格。但主题偏忍者/亚洲幻想，需挑选适合森林世界观的角色，不宜整包照搬 | A |
| [Universal LPC Spritesheet Character Generator](https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator) | 组合角色身体、头发、服装、装备并生成 Sprite Sheet | 生成器代码与素材图层授权不统一，须逐层核对 | 可作为后期 NPC/角色组合工具；授权管理成本较高，当前不作为首选 | C |
| [8 Directional 2DHD Pixel Art Animated Character（Hormelz）](https://getassetpack.com/asset/8-directional-char) | 八方向角色；走路、跑步、跳跃、近战、火球、防御、翻滚、受伤、死亡等动作 | 页面标记 CC0；免费 | 动作覆盖较完整，但 HD-2D/2.5D 质感可能与当前小比例 Cute 像素画不一致；只作备选 | B |
| [Ninja Adventure GitHub](https://github.com/pixel-boy/NinjaAdventure) | 上述 Ninja Adventure 素材及示例项目的仓库来源 | 素材许可以作者官方 itch.io 页面及下载包许可为准 | 用于查看目录、文件结构和技术示例；不要把仓库代码许可证自动当作素材许可证 | A |

## 4. 怪物、精英怪与 Boss

| 候选 | 主要内容 | 授权/价格声明 | 项目匹配判断 | 优先级 |
|---|---|---|---|---|
| [Monster Anim Pack（Cole Foster）](https://colefoster.itch.io/monster-anim-pack) | 8 种俯视怪物：史莱姆、蝙蝠、蘑菇怪、哥布林弓箭手、幽灵、甲虫等；4 方向；Idle/Walk/Attack/Hurt/Death；PNG、atlas JSON、Aseprite 标签 | 作者声明 CC0；免费 | **动画完整度高**，很适合当前史莱姆和森林普通怪物的技术验证；单帧尺寸 64×64，需与 16×16 地图逻辑网格协调 | A |
| [Pixel Monster Bestiary（cookomn）](https://cookomn.itch.io/pixel-monster-bestiary) | 18 种怪物；13 个 16×16 小怪、5 个 32×32 Boss；Idle、Hit、Death 动画；PNG 帧、Sprite Sheet、JSON | 作者声明 CC0；免费 | **尺寸与项目较匹配**，怪物类型丰富；但没有完整移动/攻击动画，适合补充敌人外观和死亡反馈 | A |
| [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) | 30+ 怪物、9 Boss，包含动画 | 作者声明 CC0；免费 | Boss 与怪物数量优势明显；需挑选与森林主题匹配的角色并检查风格 | A |
| [Voxel Forest Ruins Pack（Cole Foster）](https://colefoster.itch.io/voxel-forest-ruins-pack) | 24 个动画生物；12 种模型、两种配色；283 个 32×32 地图图块、动画水面、47 图块自动拼接、遗迹物件；PNG、atlas JSON、Tiled/Godot 示例 | 作者声明 CC0；免费 | **森林遗迹内容很完整**，适合古老遗迹区域；但 32×32 图块和较大怪物尺寸与当前 16×16 基准不同，建议作为独立区域风格候选，不要直接混入基础森林 | A（遗迹） |
| [Voxel Dungeon Pack（Cole Foster）](https://colefoster.itch.io/) | 28 个动画生物、地下城地形、道具、特效和 UI（作者页面集合） | 作者系列页面声明 CC0；需确认具体包 | 适合未来洞穴/地下城扩展；下载前确认具体包的文件与许可 | B |
| [Pixel Enemies 8-Dir（Ric lmbr）](https://riclmbr.itch.io/pixel-enemies-8-dir-250-animated-monsters) | 250 个动画怪物；8 方向、多个动作、Sprite Sheet/JSON/单动作条带 | 页面声明 CC0；付费包 | 数量非常大，但体积约 77 MB，且大量素材可能超出当前第一张森林地图需要；作为后期怪物库，不作为首轮下载 | B |
| [Fantasy Creatures Bundle（PulsarCP）](https://pulsarcp.itch.io/fantasy-creatures) | 4 种大型幻想生物、16 个配色版本、852 帧；含动画表和 JSON | 作者声明 CC0；免费 | 更适合大型精英/Boss 或特殊剧情生物；风格和尺寸需视觉审查 | B |

## 5. 道具、图标、UI 与界面

| 候选 | 主要内容 | 授权/价格声明 | 项目匹配判断 | 优先级 |
|---|---|---|---|---|
| [Hoardbox Pixel RPG Icons — Free Sample](https://indietoolsmith.itch.io/hoardbox-pixel-rpg-icons-free-sample) | 48 个 16×16 图标：24 个物品 + 24 个技能/法术；16px/64px PNG 和 Sprite Sheet；统一调色板与描边 | 作者声明 CC0；免费样例 | **尺寸和图标用途匹配**，适合药水、武器、技能和背包图标；样例数量有限 | A |
| [Tiny RPG - Dragon Regalia GUI](https://getassetpack.com/asset/tiny-rpg-dragon-regalia-gui) | RPG 按钮状态、装备框、9-slice、动画光标、血条/魔法条/经验条、地图和头像框 | 页面标记 CC0；免费 | UI 功能覆盖好；但装饰较华丽，和当前简洁深绿/金色 HUD 未必统一，建议只挑框架组件 | B |
| [Kenney Roguelike/RPG Pack](https://kenney.nl/assets/roguelike-rpg-pack) | 地形、建筑、家具、物品和 UI | 官方素材页声明 CC0 | 可作为道具和 UI 的通用补充，需统一视觉风格 | B |
| [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) | 60+ 道具、UI 元素、两种字体、30+ 特效 | 作者声明 CC0；免费 | 内容完整，但需要从中挑选与森林主题、当前 HUD 风格相符的部分 | A |
| [Pixel Item Icon Pack（ArslanEren-Dev）](https://arslaneren-dev.itch.io/free-pixel-item-icon-pack) | 页面列出 4000 个 16×16 物品图标，涵盖药水、食物、材料和战利品等 | 作者声明 CC0；免费/自愿付费 | 数量庞大，适合后期物品系统；先只挑基础道具，避免无目的下载大量图标 | B |

## 6. 音效与音乐

| 候选 | 主要内容 | 授权/价格声明 | 项目匹配判断 | 优先级 |
|---|---|---|---|---|
| [800 Free Game Sound Effects（untamedpixels）](https://untamedpixels.itch.io/gamesoundeffects) | 800 个音效；UI、脚步、近战、远程、魔法、怪物、金币、道具、门锁、水、天气和环境音；48kHz/16-bit WAV；附 LICENSES.txt | 作者声明全部为 CC0 1.0；免费 | **覆盖面很广**，适合建立音效候选库；因来自多个创作者，使用时保留 LICENSES.txt 和来源信息 | A |
| [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) | 100+ 音效、37 首音乐 | 作者官方素材页声明 CC0；免费 | 一套资源可同时覆盖音效和音乐；先试听再挑选，不要求全部采用 | A |
| [Kenney Audio Assets](https://kenney.nl/assets) | Kenney 的音效资源集合，可搜索 RPG、UI、impact、interface 等分类 | Kenney 具体素材包通常单独标注许可，使用前核对该包官方页面 | 适合补充短促 UI/动作音效；只使用明确标注 CC0 的具体包 | B |

## 7. 素材来源聚合与长期检索入口

| 来源 | 价值 | 使用方式 |
|---|---|---|
| [Tiddybub/2d-assets](https://github.com/Tiddybub/2d-assets) | 1100+ CC0 2D 素材包，覆盖角色、怪物、自然、幻想、特效、UI 等 | 以后缺某类素材时优先按分类搜索；每个素材包仍需看 SOURCE.md 和实际文件 |
| [OpenGameArt](https://opengameart.org/) | 资源量大，能找到独立的森林、怪物、音频和 UI 素材 | 只挑具体条目授权明确的资源；不默认整个网站或合集统一 CC0 |
| [Kenney Assets](https://kenney.nl/assets) | 分类清晰、资源质量较稳定，包含像素风地形、道具、UI、音频等 | 按具体素材包核对 CC0 声明；适合补缺 |
| [itch.io Game Assets](https://itch.io/game-assets) | 作者直接发布素材，能查看预览、文件清单、价格和许可证 | 通过 CC0、Top-down、Pixel Art、RPG 等关键词筛选，再回到作者页面确认 |

## 8. 建议的候选优先级

### 第一优先：森林演示第一批视觉审查

1. ArslanEren-Dev Nature Tileset：16×16 森林地面、树木和动画水面。
2. Mini Meadow：基础地形、岸边、草地和小型自然物件。
3. Cole Foster Monster Anim Pack：史莱姆、蝙蝠、蘑菇怪等完整动作。
4. Pixel Monster Bestiary：补充 16×16 小怪和 32×32 Boss 外观。
5. Benchmoth Free Pixel Art Characters：主角/NPC 的八方向移动候选。
6. Hoardbox Free Sample：16×16 物品和技能图标。
7. 800 Free Game Sound Effects：战斗、拾取、脚步、UI 和环境音。

### 第二优先：森林遗迹和后续区域

1. Voxel Forest Ruins：遗迹地面、苔藓石墙、遗迹怪物和装饰。
2. Ninja Adventure：Boss、角色、怪物、道具、特效、音乐和音效。
3. Kenney Roguelike/RPG Pack：补充建筑、道具、家具和 UI。
4. Voxel Dungeon：洞穴/地下城扩展候选。
5. Fantasy Creatures Bundle：特殊大型精英怪/Boss 候选。

### 第三优先：按缺口补充

- Tiddybub/2d-assets：搜索特定缺失的自然物件、特效、角色和 UI。
- OpenGameArt：只针对明确缺少的某种素材做单项搜索。
- 付费素材：只有免费 CC0 资源无法满足质量要求时再评估，不为“数量多”而购买。

## 9. 重要的兼容性判断

### 9.1 不要只看素材标注的像素尺寸

地图图块为 16×16，不代表角色必须严格 16×16。角色可以是 24×32、32×48、64×64 等，但必须统一逻辑锚点、脚底位置、缩放倍数和视觉密度。

### 9.2 32×32 与 16×16 素材不要直接混拼

32×32 素材可以用于遗迹或 Boss 等独立区域，但要先验证：
- 采用 2 倍缩放还是独立逻辑尺寸；
- 角色、树木和地面之间的比例；
- 纹理细节和轮廓是否过密；
- 摄像机缩放下是否保持像素清晰。

### 9.3 PixiJS 接入要求

- 纹理过滤使用 nearest / point，避免像素模糊。
- 优先 PNG + atlas JSON/Aseprite JSON。
- 统一动画命名：idle、walk、attack、hurt、dodge、death。
- 统一角色地面锚点，通常以脚底中心为逻辑位置。
- 美术帧尺寸与碰撞盒分离，不能让角色因动画帧大小变化而抖动。
- 大树、树冠等需要分层渲染，允许玩家在树前/树后行走。
- TileSet、装饰 Sprite、碰撞对象和前景遮挡层分别管理。

## 10. 下载和接入前的最终检查表

每个准备使用的资源都要记录：

- [ ] 作者、原始页面、下载包名称。
- [ ] 许可证文件/作者许可页面已保存。
- [ ] 确认图片/音频素材本身的许可，而不是只看仓库代码 LICENSE。
- [ ] 预览过真实图片和动画，不只看文字介绍。
- [ ] 确认视角、像素密度、调色板和描边风格。
- [ ] 确认 PNG 透明通道、帧尺寸、帧数、动画方向和帧顺序。
- [ ] 确认 TileSet 网格、自动拼接规则和碰撞层需求。
- [ ] 确认可在 PixiJS 8 中本地加载，无需依赖作者的在线演示。
- [ ] 保存来源信息和文件清单。
- [ ] 接入浏览器后检查地图拼接、动画、碰撞、排序、性能。

## 11. 当前调查边界

本目录属于**候选预筛选**，并非最终批准使用清单。

- 已完成：根据项目规格筛选候选资源，按地形、角色、怪物、UI、音效分类，并初步记录作者公开的 CC0 声明。
- 尚未完成：所有素材包的下载、真实图片逐项视觉比较、帧数据检查、逐文件授权证据归档。
- 尚未执行：加入 `88WordGame/assets/`、修改 PixiJS 代码、浏览器实际接入测试。
- 搜索结果和作者页面中的授权说明可能更新；实际采用时应再次保存当时下载包内 LICENSE/README 和原始页面。
- 对 AI 辅助制作的素材，已知页面会披露的应保留其 AI Disclosure 信息；项目可以自行决定是否接受，但不能把“CC0”与“完全手工绘制”混为一谈。

**下一步建议：** 先不急着下载全部素材。第一批只下载 3 组：森林地形、怪物动画、主角动画。把真实预览放在一起比较，确认是否能形成统一的美术基准，再确定后续资源库。

## 12. 来源页面

- Nature Tileset 16×16：https://arslaneren-dev.itch.io/free-pixel-art-nature-tileset-16x16
- Mini Meadow：https://myobln.itch.io/game-assets
- Classic RPG Tileset：https://jestan.itch.io/classic-rpg-tileset
- Tiddybub 2D Assets：https://github.com/Tiddybub/2d-assets
- Ninja Adventure：https://pixel-boy.itch.io/ninja-adventure-asset-pack
- Benchmoth Characters：https://benchmoth.itch.io/free-pixel-art-characters-cc0
- Monster Anim Pack：https://colefoster.itch.io/monster-anim-pack
- Pixel Monster Bestiary：https://cookomn.itch.io/pixel-monster-bestiary
- Voxel Forest Ruins：https://colefoster.itch.io/voxel-forest-ruins-pack
- Voxel Dungeon：https://colefoster.itch.io/
- Fantasy Creatures：https://pulsarcp.itch.io/fantasy-creatures
- Hoardbox Icons：https://indietoolsmith.itch.io/hoardbox-pixel-rpg-icons-free-sample
- Tiny RPG GUI：https://getassetpack.com/asset/tiny-rpg-dragon-regalia-gui
- 800 Game Sound Effects：https://untamedpixels.itch.io/gamesoundeffects
- Kenney Assets：https://kenney.nl/assets
- OpenGameArt：https://opengameart.org/


## 13. 第三轮扩展筛选（2026-12-18）

本轮目标：在第一、二轮基础上补齐森林自然物件、16×16 全套世界地图、主角动作、以及“单包即可搭出原型”的综合素材。以下为新发现候选，优先考虑有明确 CC0 声明且规格贴近当前项目的资源。

### 13.1 新增森林与世界地图素材

| 候选 | 内容与规格 | 授权声明 | 适用判断 | 优先级 |
|---|---|---|---|---|
| [Idylwild's Foliage Pack](https://getassetpack.com/asset/oga-idylwilds-foliage-pack) | 16×16；50+ 森林物件：8 种树、灌木、花、蘑菇、岩石、藤蔓、草丛、树桩、木箱等，含动画篝火 | 条目标记 CC0 | 补足第一轮地形包中不够丰富的独立树木/灌木/装饰物；风格需与主地面比较 | A |
| [The Blind Hummingbird Forest Top Down TileSet](https://getassetpack.com/asset/the-blind-hummingbird-spritesheet) | 16×16；草地、水、树木、花草、岩石、木桩、指示牌；蜂鸟、昆虫、精灵、涟漪、篝火等动画 | 条目标记 CC0，原作者页面说明 CC0 | 单包环境内容较完整，动画装饰有特色；可作为森林演示的整体风格候选 | A |
| [16×16 Puny World Tileset](https://getassetpack.com/asset/oga-16x16-puny-world-tileset) | 16×16；草地、树木、高低地形、土路、河流/海水动画、建筑、资源节点 | 条目标记 CC0；原条目声明 CC0 | 世界地图覆盖面广，适合森林以外的野外区域；视觉偏传统老式 RPG | A |
| [Devolution Topdown Tilesets and Sprites](https://getassetpack.com/asset/oga-devolution-topdown-tilesets-and-sprites) | 16×16；野外森林、房屋、洞穴、室内、角色挥剑动画、敌人、特效、物件和 UI | 条目标记 CC0 | **综合型候选**：单包覆盖多个系统，适合做快速原型；需评估它的暗色幻想风是否适合当前 Cute 森林基调 | A |
| [Tiny RPG Adventure（ansimuz）](https://getassetpack.com/asset/tiny-rpg-forest) | 16×16 地图、装饰物、四方向角色、树精与鼹鼠敌人、箭/金币/宝石/死亡特效；另有山地和地下城包 | 条目标记 CC0 | 内容紧凑，较适合做完整小场景；角色只有四方向，需确认与当前移动方案一致 | A |
| [Classic RPG Tileset（Jestan）](https://jestan.itch.io/classic-rpg-tileset) | 16×16 可爱森林/山地主题地形 | 作者页面及资源条目标记 CC0 | 轻量补充，内容量较小，不单独承担完整世界地图 | B |

### 13.2 新增主角与战斗角色候选

| 候选 | 内容与规格 | 授权声明 | 适用判断 | 优先级 |
|---|---|---|---|---|
| [Hero Character Sprite Sheet（Fry）](https://getassetpack.com/asset/oga-hero-character-sprite-sheet) | 40×64 画布；俯视 RPG 角色，四方向 idle/walk；部分方向通过镜像复用 | 条目标记 CC0 | 尺寸偏小，动作有限；可做轻量 NPC 或原型占位 | B |
| [Free 8-Directional Melee Character（Hormelz）](https://hormelz.itch.io/8-directional-melee-character) | 8 方向，38 种动作，含待机、走跑、连击、近战、火球、翻滚、受击、死亡等；画布 126×132 | 作者声明 CC0；页面声明未使用生成式 AI | 动作丰富，适合战斗动作参考；HD-2D/高细节观感与当前小比例 Cute 风格可能不统一 | B |
| [Top Down Water Knight（Atari Boy）](https://getassetpack.com/asset/top-down-water-knight-asset) | 四方向；Idle/Walk/Attack/Hurt/Death；48×48 画布、角色约 24×24 | 条目标记 CC0；页面另限制不得转售/再分发素材本身 | 角色比例较贴近 16×16 项目，但须注意不能把素材包本身作为素材商品再分发 | A |
| [16×16 Puny Character Sprites（Kurt Gabriel Sotelo）](https://getassetpack.com/asset/16x16-puny-characters) | 角色可放入 16×16 空间；八方向；Idle/Walk/剑/弓/法杖攻击/投掷/Hurt/Death | 条目标记 CC0；作者页面声明允许商业使用和修改 | **动作覆盖很完整且像素规格贴近项目**，值得优先查看实际预览 | A |
| [Free Pixel Art Characters（Benchmoth）](https://benchmoth.itch.io/free-pixel-art-characters-cc0) | 16 个角色，八方向 Idle/Walk，32/64px 画布，JSON 含地面锚点 | 作者声明 CC0 | 技术数据完整，但需审查生成式/3D 转像素观感是否适合当前美术方向 | A（技术） |

### 13.3 新增候选对比结论

- 如果希望用**一套素材快速搭完整原型**，优先检查 Devolution Topdown 与 Tiny RPG Adventure。
- 如果希望维持**16×16 Cute 森林美术**，优先对比 Mini Meadow、ArslanEren Nature、Idylwild Foliage、Blind Hummingbird。
- 如果需要**角色动作齐全**，优先检查 Puny Character 与 Water Knight；若更看重八方向和大量战斗动作，再看 Hormelz。
- 不要因为一个包覆盖内容多就把所有资源混用。尽量选择一套主素材，其余资源只补缺。

## 14. 覆盖率估算口径（更新）

本轮新增候选后，按“是否能找到有明确许可声明、可本地下载、技术上能转成 PixiJS 资源的免费素材”计算，素材类别覆盖度有望向 80%～85% 靠近。该数字仍是**候选发现覆盖度**，不是已验证质量，也不是游戏最终美术完成度。

目前主要剩余不确定性：
1. 主角与森林素材的美术风格是否能统一；
2. 大型 Boss、完整攻击反馈和特殊技能是否有合适的同风格素材；
3. 不同资源包是否允许我们在公开 GitHub Pages 项目中随代码/图片一起分发，必须看具体原始许可证条款；
4. 需要实际下载检查 PNG、Sprite Sheet、帧数据、透明通道、切片网格和动画；
5. 最终场景是否达到商业级品质，只能通过放进当前演示画面比较来判断。

因此，本目录目前更接近“较广泛的免费候选池”，而不是“已确认可直接投入制作的 85% 成品资源库”。
