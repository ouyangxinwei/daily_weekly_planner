# 第一代《光之继承者》风格游戏资源库

- 整理日期：2026-12-19
- 研究对象：第一代《光之继承者》（The Story of Thor / Beyond Oasis，Mega Drive / Sega Genesis）
- 所属项目：`88WordGame/`
- 文档性质：公开资源初步收集与候选清单，不是已采购、下载、运行或授权审计完成的素材包
- 目标：收集可以组合使用的角色、精灵、怪物、地图、特效、音乐工具、技术项目和原作行为参照；不要求所有资源来自同一个仓库，也不要求找到完整复刻项目。

> 本文的“可用”指资源页面或项目值得进一步评估，不代表已下载并通过 PixiJS 实际加载验证。使用前必须再次检查原始页面的最新许可、署名要求、再分发限制和具体文件内容。

## 1. 研究原则与筛选等级

本次不是寻找一个完整的《光之继承者》开源复刻，而是建立一个可组合的资源池。重点关注：

1. **精灵系统**：召唤、跟随、攻击、防御、元素技能、消失/回收动画。
2. **角色与战斗**：四方向移动、待机、挥剑、受击、闪避、死亡、怪物和 Boss。
3. **地图与环境**：森林、沙漠、遗迹、洞穴、神殿、室内、机关和可破坏对象。
4. **16 位机视觉**：Mega Drive / Genesis 的像素密度、色板、轮廓、动画节奏和 UI。
5. **音乐与音效**：YM2612 FM、SN76489 PSG、原创 Mega Drive 风格音乐及音效。
6. **实现参考**：地图组织、精灵能力、战斗状态、资源加载、原生 16 位机制作流程。

### 资源评价等级

| 等级 | 含义 |
|---|---|
| A：优先研究 | 内容与目标高度相关，具备较完整动画/源文件/技术参考 |
| B：可组合使用 | 单项资源有价值，但需要适配、重绘或与其他素材搭配 |
| C：风格/技术参考 | 不一定能直接使用，适合研究实现或视觉语言 |
| 待核验 | 链接、授权、文件完整度或项目活跃状态尚未复核 |

## 2. 第一优先：精灵与元素能力素材

### 2.1 Elemental Spirits — Tiny Tileset

- 页面：https://tinytileset.itch.io/top-down-elemental-spirits
- 评级：**A**
- 类型：俯视角元素精灵角色与特效素材包。
- 已收集到的页面信息：六种元素/神话精灵角色，包括 Kitsune、Dryad、Sylph、Salamander、Undine、Gnome；每种包含召唤/释放、攻击、防御等动作，提供四方向动画、死亡动画和独立特效；页面介绍包含 Aseprite 源文件、PNG 与 JSON 动画数据。
- 页面曾列出的内容规模约为 1,804 张角色动画帧及 246 张特效帧；具体数量和文件结构以下载版本为准。
- 与目标的关联：这是目前发现的最接近“精灵不仅是一张图片，而是一套可参与战斗的动画角色”的资源。尤其适合研究召唤、跟随、元素攻击、防御和技能反馈。
- 授权记录：页面说明允许个人及商业项目使用/修改，并限制将素材原样重新打包出售；购买或下载前必须重新核对当前许可文本及署名要求。不要将其理解为 CC0。
- 注意：它是第三方原创素材，不是《光之继承者》原作精灵素材；使用时应保留原创设计差异。
- 下一步：优先检查各精灵的帧尺寸、动画命名、JSON 格式、方向约定和 PixiJS SpriteSheet 适配成本。

## 3. 角色、敌人、战斗与动画素材

### 3.1 Top-Down RPG Characters — Arslan Eren Dev

- 页面：https://arslaneren-dev.itch.io/free-top-down-rpg-characters
- 评级：**A/B**
- 内容：六种俯视角角色；四方向行走动画；页面介绍提到 Aseprite JSON，并注明可用于 Phaser、PixiJS。
- 用途：主角/NPC 动画结构参考，适合验证 PixiJS 的动画加载和状态切换。
- 授权：页面标注 CC0；下载时仍应保留原页面和作者信息作为来源记录。
- 注意：角色比例和画风未必与《光之继承者》一致，可能需要统一像素规格和调色板。

### 3.2 15 Top-Down Character Sprites

- 页面：https://piano-no-renshu.itch.io/top-down-character-sprites
- 评级：**B**
- 内容：15 个四方向角色，16/24px 规格，统一约 10 色调色板；作者注明适配 Mega Drive / Sega Genesis 色彩风格。
- 用途：角色比例、方向动画和 Genesis 色板限制参考。
- 授权：页面标注 CC0。
- 注意：下载前确认具体资源包包含的动画种类，不能仅凭角色数量推断有攻击/受击全套动作。

### 3.3 Genesis — Basic RPG Tileset [16x16]

- 页面：https://slothnindolence.itch.io/genesis
- 评级：**B**
- 内容：俯视角角色及 Attack、Damaged、Idle、Run、Death 等动画；包含 NPC、史莱姆动画和基础 tileset。
- 用途：基础战斗状态、敌人动画和 16×16 俯视角资源参考。
- 授权记录：页面说明允许个人/商业使用，署名非强制但建议；使用前复核页面当前许可。
- 注意：名称中的 Genesis 是素材风格/定位信息，不代表它就是原作素材或 Sega 官方资源。

### 3.4 bitByBit 8x8

- 页面：https://getassetpack.com/asset/bitbybit
- 评级：**B/C**
- 内容：页面介绍包括玩家角色、敌人、Boss、魔法和道具等小尺寸像素素材。
- 用途：敌人、道具、技能图标和小型特效参考。
- 注意：8×8 像素尺寸明显偏小，不建议未经放大/重绘就作为主要角色美术；检查放大后是否仍符合目标像素风。

### 3.5 Devolution Topdown Tilesets and Sprites

- 页面：https://getassetpack.com/asset/oga-devolution-topdown-tilesets-and-sprites
- 评级：**A/B**
- 内容：16×16 俯视角奇幻 RPG 素材，包含森林、洞穴、室内环境、剑士攻击动画、敌人、对象、特效和 UI。
- 用途：基础地图、战斗对象和环境拼装。
- 授权记录：页面标注 CC0。
- 注意：这是较通用的素材，可用于原型或经过统一调色/重绘后组合使用。

### 3.6 Top Down Adventure Assets — ansimuz

- 页面：https://getassetpack.com/asset/oga-top-down-adventure-assets
- 评级：**B**
- 内容：四方向角色、NPC、两套 tileset，以及 Chiptune 音乐等。
- 用途：角色/NPC、地图环境和原型占位。
- 授权记录：页面标注 CC0。
- 注意：资源风格与像素规格需要与其他素材统一。

### 3.7 Adventure Awaits Asset Pack

- 页面：https://getassetpack.com/asset/oga-adventure-awaits-asset-pack-10
- 评级：**B**
- 内容：16×16 俯视角 RPG 环境图块，包括树木、房屋、草地、土路、栅栏、地牢墙、悬崖和水域等。
- 用途：森林、村庄、地牢和过渡区域。
- 授权记录：页面标注 CC0。
- 注意：主要是环境素材，不应视为完整角色/战斗素材包。

## 4. 地图、森林、洞穴与遗迹

### 4.1 taiga_

- 页面：https://getassetpack.com/asset/taiga
- 评级：**B**
- 内容：16×16 俯视角像素素材，适合森林及地下城场景。
- 用途：森林、自然地形和地下场景的补充资源。
- 授权记录：页面标注 CC0。
- 注意：实际下载包的 tileset 覆盖范围和连接规则需要检查。

### 4.2 Pixel Dungeon — 269 16x16 Top-Down Dungeon Assets

- 页面：https://riclmbr.itch.io/pixel-dungeon-269-16x16-top-down-dungeon-assets-pixel-art
- 评级：**B**
- 内容：页面介绍为 269 个 16×16 俯视角地牢素材，涉及图块、动画、道具和 UI。
- 用途：洞穴、地牢、地下遗迹和室内场景。
- 授权：该页面为付费素材；购买前需核对商业授权、修改权、署名和再分发限制。
- 注意：不要把“购买素材”理解为拥有素材版权或可以单独转售。

### 4.3 Voxel Forest Ruins Pack

- 页面：https://getassetpack.com/asset/voxel-forest-ruins-pack
- 评级：**C**
- 内容：森林遗迹、守护者、怪物、祭坛和水域等视觉主题。
- 用途：遗迹主题、场景构图、守护者和环境叙事的风格参考。
- 注意：名称和视觉呈现可能与当前 2D 像素规范不同，先作为概念参考，不直接纳入正式素材。

## 5. Mega Drive / Genesis 音乐与音源工具

这些项目是音乐制作/音源工具，不等于包含《光之继承者》原作音乐。推荐用于创作原创的 16 位机风格音乐与音效。

### 5.1 Tetorica FM2612

- 在线页面：https://kyorohiro.github.io/hello_ymfm_wasm/
- GitHub：https://github.com/kyorohiro/hello_ymfm_wasm
- 评级：**A**
- 技术：JavaScript + WebAssembly，面向浏览器的 YM2612 FM 合成/研究工具；项目也涉及 VGM 分析。
- 用途：研究 Mega Drive 音源特征，探索未来网页端生成或播放原创 FM 音色。
- 对本项目价值：与浏览器 HTML/JavaScript 技术路线接近，值得优先试用。

### 5.2 Furnace Tracker

- GitHub：https://github.com/tildearrow/furnace
- 官方站：https://tildearrow.org/furnace/
- 评级：**A**
- 类型：多芯片 Chiptune 音乐 Tracker，支持 YM2612 等芯片。
- 用途：制作原创 Mega Drive 风格 BGM、战斗音乐和音效。
- 注意：这是制作工具，不是原作曲目下载库。

### 5.3 GenesisEngine

- GitHub：https://github.com/aarontodd82/GenesisEngine
- 评级：**B**
- 技术/内容：YM2612、SN76489 相关音源库/硬件模拟方向，涉及 VGM、MIDI、FM patch。
- 用途：研究 Genesis 音源和音乐播放/制作技术。
- 授权记录：仓库标注 LGPL-2.1；若集成代码，需遵守对应许可证。
- 注意：检查仓库实际维护状态和构建方式。

### 5.4 genmddj

- GitHub：https://github.com/little-scale/genmddj
- 评级：**C**
- 内容：Mega Drive / Genesis 音乐 Tracker 方向，使用 YM2612 FM 与 SN76489 PSG；项目状态曾标记为 WIP。
- 用途：研究原生 Mega Drive 音乐制作流程和芯片限制。
- 注意：项目可能尚未完整，不宜把它当成稳定的生产工具。

### 5.5 Gen VST

- GitHub：https://github.com/binbuf/gen-vst
- 评级：**B/C**
- 内容：面向 VST3、AU、CLAP 等插件格式的 YM2612/SN76489 风格音源工具。
- 用途：在常见 DAW 中制作原创 Genesis 风格音色。
- 注意：检查当前构建、宿主兼容性和仓库许可证。

### 5.6 OpenSMPSDeck

- GitHub：https://github.com/raiscan/open-smps-deck
- 评级：**C / 待核验**
- 内容：面向 YM2612 + SN76489 的 SMPS 音乐制作工具方向。
- 用途：研究 Mega Drive 游戏音乐的编排和输出。
- 注意：需要进一步核对项目实际功能、维护状态和许可。

### 5.7 MegaMIDI

- GitHub：https://github.com/AidanHockey5/MegaMIDI
- 评级：**C / 授权待核验**
- 内容：与 Genesis 游戏 FM patch 使用有关的工具。
- 用途：研究 FM 音色和 MIDI 工作流。
- 注意：patch 文件可能来自具体游戏或其他受版权保护来源。只使用许可清楚的原创/授权 patch，不要把从游戏提取的音色数据自动视为可自由商用。

## 6. 16 位机美术与原生开发参考

### 6.1 Retrogaze

- GitHub：https://github.com/lerugray/retrogaze
- 评级：**B**
- 许可记录：MIT。
- 内容：围绕 NES、SNES、Genesis 等经典硬件色板和 tile/grid 限制，提供像素美术生成/检查相关工具。
- 用途：检查色板、网格和像素美术是否符合特定复古硬件风格。
- 注意：工具本身的 MIT 许可不代表通过它生成或处理的第三方素材也自动获得 MIT 许可。

### 6.2 Willow's Dream

- GitHub：https://github.com/marcellodash/willows-dream
- 评级：**A/B**
- 内容：使用 SGDK 开发的 Mega Drive 原生动作 RPG 项目；可研究源码、资源组织、地图、角色、构建与音乐制作流程。
- 用途：研究真实 Genesis 硬件目标下的游戏资源限制和开发工作流。
- 授权记录：仓库许可信息需逐项核对；已知项目说明涉及 LGPL-3.0 及实体商业发行方面的额外限制，不能假定所有资源均可无条件商用。
- 注意：这是原生 Mega Drive 项目，不是浏览器 PixiJS 项目；主要作为架构和制作流程参考。

### 6.3 GoblinSGDK

- GitHub：https://github.com/bearmade/GoblinSGDK
- 评级：**B**
- 内容：使用 SGDK/C 的 Genesis homebrew RPG，涉及俯视角移动、菜单/战斗、地图生成和资源制作工具。
- 用途：研究原生 Genesis RPG 的结构与制作流程。
- 注意：项目实现与素材授权需要分别审查；不要因源码开放就推断其中所有素材均可自由复用。

### 6.4 Genesis homebrew — Survivors

- 页面/项目：https://nicomegadrive.itch.io/survivors
- 评级：**C**
- 内容：Mega Drive homebrew 作品，包含原创 YM2612 音乐，并涉及森林/地牢视觉内容；其素材说明提及 CC0 dungeon tileset 与 RPG SFX。
- 用途：观察现代开发者如何在真实 Mega Drive 风格限制下组合场景、音乐和音效。
- 注意：应分别确认游戏代码、音乐、素材和第三方资源的许可，不要将作品整体视为 CC0。

## 7. 原作行为与系统研究

### 7.1 Beyond Oasis Recomp

- GitHub：https://github.com/OriginalSwayze/beyond-oasis-recomp
- 评级：**A（原作研究价值）**
- 内容：针对《Beyond Oasis / 光之继承者》的 PC 重编译项目，将原游戏 68000 机器代码静态重编译为 C，并在运行时处理尚未覆盖的部分。
- 用途：作为原作运行行为、画面、战斗、地图和精灵表现的对照参考。
- 重要限制：
  - 不是一套可直接拿来开发网页游戏的开源素材库。
  - 项目不等于免费提供原作 ROM 或原作资源；运行可能需要用户自行提供合法取得的游戏数据。
  - 原作角色、精灵、地图、音乐、图像和其他内容仍受各自知识产权约束。
  - 不应从该项目或 ROM 中提取资源后直接放入公开仓库或商业项目，除非已获得明确授权。
- 推荐研究方式：把它作为观察原作行为的参考，记录系统规律和体验特征，再用原创素材实现相似的设计目标。

## 8. 资源与项目快速索引

| 资源 | 主要类别 | 推荐等级 | 直接使用潜力 |
|---|---|---:|---|
| Elemental Spirits | 精灵、召唤、攻击、防御、VFX | A | 高，需购买/核验许可及适配 |
| Top-Down RPG Characters | 四方向角色动画 | A/B | 高，CC0 页面声明 |
| Devolution Topdown | 地图、剑士、敌人、特效 | A/B | 高，CC0 页面声明 |
| Tetorica FM2612 | 浏览器 YM2612 音源 | A | 技术集成研究 |
| Beyond Oasis Recomp | 原作行为参照 | A | 不作为素材直接使用 |
| Willow's Dream | Genesis 原生 RPG | A/B | 技术/制作流程参考 |
| 15 Top-Down Character Sprites | 角色和 Genesis 色板 | B | 中高，CC0 页面声明 |
| Genesis Basic RPG Tileset | 角色、敌人、基础 tileset | B | 中，许可需复核 |
| Top Down Adventure Assets | 角色、NPC、地图、音乐 | B | 高，CC0 页面声明 |
| Adventure Awaits | 环境 tileset | B | 高，CC0 页面声明 |
| taiga_ | 森林/地下环境 | B | 中高，CC0 页面声明 |
| Pixel Dungeon 269 | 地牢素材 | B | 中，付费许可需核验 |
| bitByBit 8x8 | 敌人、Boss、魔法、道具 | B/C | 中，尺寸偏小 |
| GenesisEngine | Genesis 音源 | B | 技术参考，LGPL-2.1 |
| Retrogaze | 复古像素规范检查 | B | 工具可用，MIT |
| Gen VST | Genesis 音色插件 | B/C | 音乐制作参考 |
| GoblinSGDK | Genesis 原生 RPG | B | 技术参考 |
| genmddj | Genesis 音乐 Tracker | C | 项目状态待核验 |
| OpenSMPSDeck | SMPS 音乐制作 | C | 项目状态待核验 |
| MegaMIDI | FM patch 工作流 | C | 音色来源/许可待核验 |
| Voxel Forest Ruins | 遗迹场景参考 | C | 主要用于风格参考 |
| Survivors | Genesis homebrew | C | 作品与素材许可需分开核验 |

## 9. 面向浏览器/PixiJS 的适配建议

当前 Pixel Hero 使用 HTML、CSS、JavaScript 和 PixiJS 8。若未来制作受《光之继承者》启发的原创俯视角动作冒险，建议优先验证以下流程：

1. 选择一套角色素材和一套环境 tileset，先确认像素网格、角色高度、调色板和透明边缘是否协调。
2. 选择 Elemental Spirits 中一个精灵，检查召唤、跟随、攻击、防御和释放状态是否能映射为统一动画状态机。
3. 检查 Sprite Sheet/Atlas、JSON 动画数据和帧尺寸，写最小 PixiJS 加载页进行真实浏览器显示验证。
4. 把角色、精灵、怪物、特效、地图分开管理，避免素材文件和游戏逻辑混在一起。
5. 先做一个小型战斗房间，验证角色移动、武器攻击、精灵技能、敌人受击、掉落和场景切换。
6. 音乐先用原创 YM2612 风格短曲，不直接使用原作音乐或来源不明的 VGM/音色包。

**统一风格比素材数量更重要。** 若角色、精灵、地面和特效来自不同作者，可能在像素密度、轮廓、阴影、色彩和动画节奏上冲突。应优先挑选少量风格协调的资源，再考虑二次绘制或原创补齐。

## 10. 知识产权与公开仓库边界

- 参考原作的类型、系统设计、操作体验和技术限制，不等于可以复制原作的具体表达。
- 不把原作 ROM、游戏截图提取素材、原作音乐、精灵图像、地图、角色或 UI 直接提交到公开仓库。
- CC0、MIT、LGPL、付费素材许可和“免费下载”是不同概念，不能混为一谈。
- 对第三方素材逐项记录作者、来源 URL、许可证、署名要求、修改权、商业使用权和再分发限制。
- 工具/引擎的许可证不自动覆盖其生成或加载的素材。
- 对无法确认来源或授权的音乐、FM patch、图像和 Sprite，只作为研究线索，不纳入正式产品。
- 本文记录的是候选资源链接和初步许可信息；在实际下载、修改、发布或商业使用前，必须重新打开原始页面核验当时有效的许可条款。

## 11. 后续整理与验证清单

- [ ] 优先打开并检查 Elemental Spirits 的实际下载包、完整动画和 JSON 数据。
- [ ] 选定一个四方向主角素材，确认像素规格与动画状态。
- [ ] 选定一套森林/洞穴 tileset，确认地形连接图块是否齐全。
- [ ] 建立一个独立的 PixiJS 资源测试页，不接入当前正式游戏基线。
- [ ] 在真实浏览器验证素材加载、动画播放、透明背景、缩放和移动端性能。
- [ ] 为每项准备采用的资源保存许可文本/页面截图和作者署名信息。
- [ ] 对付费素材、音乐 patch 和第三方 homebrew 资源单独核验商业使用权。
- [ ] 以原创设计方式制作精灵能力与武器互动，不直接复刻原作美术或关卡。

## 12. 当前结论

目前最值得优先验证的组合是：

- **精灵：** Elemental Spirits；
- **主角/普通角色：** Top-Down RPG Characters 或 15 Top-Down Character Sprites；
- **基础环境：** Devolution Topdown + taiga_ / Adventure Awaits；
- **地下场景：** Pixel Dungeon；
- **音源：** Tetorica FM2612 + Furnace；
- **原作行为参考：** Beyond Oasis Recomp；
- **16 位机开发流程参考：** Willow's Dream / GoblinSGDK。

这是一套候选资源组合，不是已经完成统一美术风格的成品资产包。下一阶段应优先下载/查看少数关键素材并做真实 PixiJS 浏览器验证，而不是继续无差别增加链接。

**状态：已完成第一轮资源归档；尚未下载和逐项运行验证，也尚未对所有许可证进行法律审查。该研究不改变 Pixel Hero V1.0 现有设计基线，不代表决定复刻原作或立即启动新游戏开发。**
