# 45 款游戏 GitHub 开源项目映射表

- 调研日期：2026-12-19
- 对应难度基准：[浏览器 2D 游戏开发难度阶梯：45 款经典类型参考](./browser-2d-game-development-scale.md)
- 调研目的：寻找可供源码阅读、运行体验、架构借鉴和小范围改造的真实项目，不以“有一个同名仓库”作为完整复刻证据。
- 范围说明：以公开 GitHub 项目为主；优先记录可运行游戏，其次记录部分实现、引擎或研究项目。

## 1. 判断标准

| 状态 | 含义 |
|---|---|
| **完整可玩 / 高度复刻** | 公开资料明确说明主要流程可从头到尾游玩，或提供了较完整的对应作品实现。仍需自行运行验收。 |
| **可玩但有简化** | 有可玩的核心循环，但关卡、内容、系统或原作范围明显缩减。 |
| **部分实现 / 开发中** | 项目处于 WIP、技术实验或只有部分玩法系统。 |
| **引擎 / 模拟器 / 反编译** | 提供运行环境、引擎或原作代码重建，不等于独立开源了原作游戏及其素材。 |
| **未找到可靠对应项目** | 本轮公开检索未找到足以确认的对应实现；不代表绝对不存在。 |

**重要区别：**
- GitHub 仓库公开，不代表原作的美术、音乐、角色、地图、剧情、ROM 或商标也采用开源许可。
- “Clone / remake / inspired by”是项目作者的描述，不自动等于功能完整或法律上可自由复用。
- 任何复刻/反编译项目都应先检查 LICENSE、README、素材来源和 ROM 要求。没有明确许可证时，不应默认可复制、分发或商用。
- 模拟器能运行某款游戏，不等于该游戏本体开源；ROM 通常需要用户自行合法取得。

## 2. 总览

| 难度阶梯中的游戏 | 对应项目 / 检索结果 | 状态 | 技术与可借鉴点 |
|---|---|---|---|
| 《仓库番》Sokoban | [haukesomm/Sokoban](https://github.com/haukesomm/Sokoban)；[davidjoffe/sokoban](https://github.com/davidjoffe/sokoban) | 可玩但有简化 / 需运行核实 | Kotlin/fritz2 网页版含关卡；另有多关卡实现。适合研究网格状态、推箱规则、撤销与关卡数据。 |
| 《俄罗斯方块》Tetris | [prateek121/90s-games](https://github.com/prateek121/90s-games)；[stahllll/simple-games](https://github.com/stahllll/simple-games) | 可玩但有简化 | HTML5 Canvas / Vanilla JS 集合项目；适合研究方块矩阵、旋转、消行和输入。 |
| 《太空侵略者》Space Invaders | [juliensimon/browser-games](https://github.com/juliensimon/browser-games)；[prateek121/90s-games](https://github.com/prateek121/90s-games) | 可玩但有简化 | 浏览器 Canvas 实现；适合研究敌人编队、波次、碰撞和固定时间步。 |
| 《吃豆人》Pac-Man | [mumuy/pacman](https://github.com/mumuy/pacman)；[juliensimon/browser-games](https://github.com/juliensimon/browser-games) | 可玩但有简化 / 需运行核实 | JavaScript 网页迷宫游戏；适合研究网格寻路、幽灵行为状态和关卡地图。 |
| 《打砖块》Arkanoid | [stahllll/simple-games](https://github.com/stahllll/simple-games)（Breakout）；[KoRifCan/Classic-Games](https://github.com/KoRifCan/Classic-Games) | 可玩但有简化 | Breakout 同类型实现，并非确认的 Arkanoid 完整复刻；可借鉴球体反弹、砖块耐久和关卡推进。 |
| 《炸弹人》Bomberman | [Open Source Game Clones 索引](https://osgameclones.com/)；[浏览器游戏目录](https://github.com/ran4om/ultimate-catalog-website) | 未找到已核实的完整对应项目 | 检索到相关克隆/移植目录，但本轮未确认一个完成度、许可和可运行状态均清楚的具体仓库。 |
| 《淘金者》Lode Runner | 本轮未找到可靠对应项目 | 未找到可靠对应项目 | 可继续搜索复刻、关卡编辑器和寻路实现；暂不以一般平台游戏代替。 |
| 《大金刚》（GB 1994）Donkey Kong | 本轮未找到 GB 版可靠对应项目；[NES Web Emulator](https://github.com/jimmykurc/nes-web-emu) 仅支持 NES 平台示例 | 模拟器不是游戏复刻 | 不把 NES 模拟器或其他版本当作 GB《大金刚》本体。 |
| 《大蜜蜂》Galaga | 本轮未找到可靠的完整 Galaga 对应项目 | 未找到可靠对应项目 | 可参考 Space Invaders / Bullet Hell 的编队、弹幕和对象池，但它们不是 Galaga 复刻。 |
| 《洛克人 2》Mega Man 2 | [pomle/megamanjs](https://github.com/pomle/megamanjs)；[protoman/rockbot](https://github.com/protoman/rockbot) | 部分实现 / 同类型完整游戏 | megamanjs 是以 Mega Man 2 为参考的 JavaScript/WebGL 重建尝试；Rockbot 是独立的 Mega Man 风格游戏/引擎，包含关卡、Boss 武器等系统。 |
| FC《超级马里奥兄弟》Super Mario Bros. | [ljammula/my-mario](https://github.com/ljammula/my-mario)；[reruns/mario](https://github.com/reruns/mario)；[Vadaski/super-mario](https://github.com/Vadaski/super-mario) | 可玩但有简化 / 需实机核验 | 浏览器 Canvas / TypeScript 实现；有项目明确说明 World 1-1 可玩，其他内容仍在开发。适合研究物理、关卡碰撞和镜头滚动。 |
| 《泡泡龙》Bubble Bobble | [浏览器游戏目录](https://github.com/ran4om/ultimate-catalog-website) 可检索到相关条目 | 未确认具体仓库完成度 | 暂未找到完成度与许可足够清楚的直接复刻；目录条目只能作为继续追踪线索。 |
| 《魂斗罗》Contra | [protoman/rockbot](https://github.com/protoman/rockbot)；[NES Web Emulator](https://github.com/jimmykurc/nes-web-emu) | 同类型游戏 / 模拟器 | Rockbot 是 Mega Man 风格独立游戏，不是 Contra 复刻；NES Web Emulator 可运行兼容 ROM，但不包含 Contra 游戏本体。 |
| FC《塞尔达传说》The Legend of Zelda | [NES Web Emulator](https://github.com/jimmykurc/nes-web-emu) | 模拟器 / 未找到已核实的独立复刻 | 模拟器支持 Zelda ROM 运行；不能据此称 Zelda 本体开源。 |
| MD《刺猬索尼克》Sonic the Hedgehog | 本轮未找到可靠的完整初代对应项目 | 未找到可靠对应项目 | 不把一般高速平台游戏当成 Sonic 复刻。 |
| 《火焰之纹章：烈火之剑》Fire Emblem: The Blazing Blade | 本轮未找到可靠的完整对应项目 | 未找到可靠对应项目 | 可继续追踪 GBA 反编译/重建项目；模拟器支持不等于游戏本体开源。 |
| 《高级战争》Advance Wars | [ctomni231/cwtactics](https://github.com/ctomni231/cwtactics)（Custom Wars Tactics） | 可玩但有简化 / 系列体验模拟 | 开放战棋引擎，目标是提供 Advance Wars 系列体验；适合研究单位、地形、回合和战斗规则。 |
| PSP《圣女贞德》Jeanne d'Arc | 本轮未找到可靠对应项目 | 未找到可靠对应项目 | 暂不以其他战棋 RPG 或 PSP 模拟器冒充本作复刻。 |
| 第一代《光之继承者》The Story of Thor / Beyond Oasis | 本轮未找到可靠对应项目 | 未找到可靠对应项目 | 暂无经核实的独立完整复刻项目。 |
| SNES《塞尔达传说：众神的三角力量》A Link to the Past | [snesrev/zelda3](https://github.com/snesrev/zelda3) | 高度复刻 / 需原版 ROM 提取资源 | C 语言重建项目，公开说明可从头到尾游玩；需要用户提供 ROM 提取资源。属于反向工程重实现，不是原作素材自由开源。 |
| 《最终幻想战略版 Advance》Final Fantasy Tactics Advance | 本轮未找到可靠对应项目 | 未找到可靠对应项目 | 浏览器 GBA 模拟器可运行合法取得的 ROM，但不等于本作源代码开源。 |
| 《精灵王纪传》The Legend of Oasis / The Story of Thor 2 | 本轮未找到可靠对应项目 | 未找到可靠对应项目 | 暂无经核实的独立完整复刻项目。 |
| 《时空之轮》Chrono Trigger | 本轮未找到可靠对应项目 | 未找到可靠对应项目 | 本轮未确认可从头到尾游玩的开源重实现；模拟器不计入游戏本体。 |
| 《超级银河战士》Super Metroid | [snesrev/sm](https://github.com/snesrev/sm) | 引擎/反编译重建 | SNES 反编译/重实现项目，需要原版 ROM；属于源码重建研究，不代表素材和 ROM 开源。 |
| 《恶魔城：月下夜想曲》Castlevania: Symphony of the Night | 本轮未找到可靠对应项目 | 未找到可靠对应项目 | 暂无经核实的完整独立复刻。不要把一般银河城引擎或其他 Castlevania 项目当成月下夜想曲复刻。 |
| Pong | [stahllll/simple-games](https://github.com/stahllll/simple-games)；[KoRifCan/Classic-Games](https://github.com/KoRifCan/Classic-Games) | 可玩但有简化 | 网页小游戏合集；适合研究球拍控制、反弹、得分和双人/人机输入。 |
| Simon | [stahllll/simple-games](https://github.com/stahllll/simple-games)；[saiuttejr/GameBox](https://github.com/saiuttejr/GameBox) | 可玩但有简化 | 网页记忆游戏；适合研究序列生成、节奏播放和输入校验。 |
| Hangman | [stahllll/simple-games](https://github.com/stahllll/simple-games)；[saiuttejr/GameBox](https://github.com/saiuttejr/GameBox) | 可玩但有简化 | 适合研究词库、字符状态、胜负判断和 UI 状态。 |
| Memory Match | [stahllll/simple-games](https://github.com/stahllll/simple-games)；[saiuttejr/GameBox](https://github.com/saiuttejr/GameBox) | 可玩但有简化 | 网页小游戏合集；适合研究洗牌、翻牌状态、配对和计步。 |
| Tic-Tac-Toe | [stahllll/simple-games](https://github.com/stahllll/simple-games)；[KoRifCan/Classic-Games](https://github.com/KoRifCan/Classic-Games) | 可玩但有简化 | 有双人/AI 模式；适合研究胜负检测、Minimax 和回合状态。 |
| Lights Out | [pnwadalkar/games](https://github.com/pnwadalkar/games) | 可玩但有简化 | 纯 HTML/CSS/JS 小游戏集合含 Lights Out；适合研究网格状态翻转和解题逻辑。 |
| 15-Puzzle | [KoRifCan/Classic-Games](https://github.com/KoRifCan/Classic-Games)；[Abin-28/Python_Mini_Games](https://github.com/Abin-28/Python_Mini_Games) | 可玩但有简化 | 网页版/桌面版实现；适合研究可解洗牌、网格移动和胜利判定。 |
| 2048 | [gabrielecirulli/2048](https://github.com/gabrielecirulli/2048)；[stahllll/simple-games](https://github.com/stahllll/simple-games) | 完整可玩（经典独立实现） | 经典开源 2048 项目；适合研究矩阵合并、撤销/存档和输入处理。 |
| Snake | [prateek121/90s-games](https://github.com/prateek121/90s-games)；[stahllll/simple-games](https://github.com/stahllll/simple-games) | 可玩但有简化 | 网页实现；适合研究固定步长、网格移动、碰撞和速度递增。 |
| Minesweeper | [stahllll/simple-games](https://github.com/stahllll/simple-games)；[KoRifCan/Classic-Games](https://github.com/KoRifCan/Classic-Games) | 可玩但有简化 | 网页实现包含难度/旗标等基础功能；适合研究邻格统计、Flood Fill 和状态生成。 |
| Terraria | [joonanykanen/terraclone](https://github.com/joonanykanen/terraclone) | 可玩但有明显简化 | 单文件 HTML/JS 原型，含程序化地图、生物群系、洞穴、矿物、昼夜、敌人、Boss、挖掘/建造和背包；非常适合浏览器路线研究，但不是完整 Terraria。 |
| Stardew Valley | [Daniel-Geo/sunset-valley](https://github.com/Daniel-Geo/sunset-valley)；[jyl625/JSdewValley](https://github.com/jyl625/JSdewValley)；[artemn0va/pydew-valley](https://github.com/artemn0va/pydew-valley) | 可玩但有简化 / 教学项目 | Godot、JavaScript、Python/Pygame 多种实现；可研究种植、浇水、收获、销售、昼夜和 NPC 等子系统。 |
| Factorio | [watsonik/factorio-clone](https://github.com/watsonik/factorio-clone)；[kaaroolM/Factory_Simulation_Game](https://github.com/kaaroolM/Factory_Simulation_Game) | 部分实现 / 开发中 | TypeScript/Vite 逻辑优先项目和 Java 工厂模拟；适合研究生产链、传送带、库存和物流，不是完整 Factorio。 |
| RimWorld | [kcjonson/colonysim](https://github.com/kcjonson/colonysim)；[indiv0/colonize](https://github.com/indiv0/colonize) | 部分实现 / 同类型实验 | 殖民地模拟/技术实验；人物 AI、生产、需求和长期模拟完成度需进一步实测。 |
| Oxygen Not Included | 本轮未找到可靠对应项目 | 未找到可靠对应项目 | 未找到可确认具有完整气体/液体、温度、压力与殖民者需求模拟的对应开源游戏。 |
| Minecraft | [Minetest / Luanti](https://github.com/luanti-org/luanti) | 完整可玩 / 同类型独立沙盒 | 开源体素沙盒平台，有世界生成、建造、生存和模组生态；不是 Minecraft 的直接复刻，但可研究区块世界和体素系统。 |
| Civilization VI | [Freeciv](https://github.com/freeciv/freeciv) | 完整可玩 / 同类型文明策略 | 成熟开源文明系列策略游戏，适合研究回合推进、科技、城市、外交和 AI；不是 Civilization VI 的直接复刻。 |
| Cities: Skylines | [Micropolis](https://github.com/SimHacker/micropolis) | 可玩 / 同类型城市模拟 | 开源 SimCity 经典城市模拟项目；可研究道路、分区、城市服务与模拟循环，不是 Cities: Skylines 复刻。 |
| The Sims 4 | [FreeSO](https://github.com/riperiperi/FreeSO) | 可玩 / 不同系列作品 | The Sims Online 的开源重实现，不是 The Sims 4；适合研究人物、社交、房屋和多人世界模拟。 |
| Dwarf Fortress | [JosephLenton/fortress](https://github.com/JosephLenton/fortress)；[y2s82/goblin_camp](https://github.com/y2s82/goblin_camp) | 部分实现 / 开发中 | Dwarf Fortress 风格克隆；前者明确为 WIP，后者是 GPL-3.0 项目。适合研究世界生成、地图、实体和殖民地模拟结构。 |

## 3. 特别值得先研究的项目

以下排序考虑与你当前的浏览器游戏技术路线、可运行性和系统学习价值，不按 GitHub Star 数排序。

### A. 最贴近浏览器 HTML/JavaScript 路线

1. [joonanykanen/terraclone](https://github.com/joonanykanen/terraclone)：纯 HTML/JS，能看到地图生成、挖掘建造、敌人、Boss、背包等系统如何组合。它是简化原型，不是完整 Terraria。
2. [juliensimon/browser-games](https://github.com/juliensimon/browser-games)：Vanilla JS + Canvas 的经典街机集合，适合阅读循环、输入、碰撞和渲染组织。
3. [prateek121/90s-games](https://github.com/prateek121/90s-games)：大量单文件 HTML5 Canvas 游戏，适合快速对照同类玩法的最小实现。
4. [stahllll/simple-games](https://github.com/stahllll/simple-games)：原生 HTML/CSS/JS 多游戏合集，适合研究如何组织多个独立小游戏。
5. [ljammula/my-mario](https://github.com/ljammula/my-mario)：浏览器平台动作项目，可研究横版碰撞、角色物理和关卡结构。

### B. 更适合研究大型系统拆分

1. [snesrev/zelda3](https://github.com/snesrev/zelda3)：高完成度反向工程重实现案例，但需要 ROM 提取资源，且不是浏览器项目。
2. [Daniel-Geo/sunset-valley](https://github.com/Daniel-Geo/sunset-valley)：农场经营系统拆分参考。
3. [watsonik/factorio-clone](https://github.com/watsonik/factorio-clone)：逻辑与渲染分离、生产链系统参考。
4. [Freeciv](https://github.com/freeciv/freeciv)：成熟回合制策略与 AI 系统参考。
5. [JosephLenton/fortress](https://github.com/JosephLenton/fortress)：大型世界模拟项目的模块边界参考，注意其仍是 WIP。

### C. 经典动作游戏系统参考

- [pomle/megamanjs](https://github.com/pomle/megamanjs)：Mega Man 2 风格的 JavaScript/WebGL 实现尝试。
- [protoman/rockbot](https://github.com/protoman/rockbot)：独立 Mega Man 风格游戏，含关卡、武器、Boss 和编辑器等系统。
- [ctomni231/cwtactics](https://github.com/ctomni231/cwtactics)：Advance Wars 风格战棋规则参考。

## 4. 统一检索目录

以下目录可用于后续继续找项目，但目录中的条目不等于每个项目都已核实：

- [Open Source Game Clones](https://osgameclones.com/)：按原作名称、状态、语言和许可证查找克隆/重实现。
- [Open Source Games List](https://github.com/OpenSourceVideoGames/list)：开源游戏及移植项目索引。
- [Open Source Games for Browser](https://trilarion.github.io/opensourcegames/games/web.html)：浏览器游戏目录，包含语言、许可证、状态等信息。
- [Ultimate Catalog of Browser Game Ports](https://github.com/ran4om/ultimate-catalog-website)：浏览器游戏端口目录。
- [Awesome Open Source Games](https://github.com/ramintaghizada/open-source-games)：开源游戏汇总清单。

## 5. 使用这些仓库的建议

按此前确定的三维评估方式进行，不需要把所有项目 Fork 下来：

1. **源码阅读**：先看 README、目录结构、入口、主循环、状态管理、资源加载和测试。
2. **环境运行**：按作者说明启动，记录依赖、浏览器/系统要求、是否需要 ROM、是否能实际开始并完成一局。
3. **实际改造**：只挑一个很小的功能修改，例如增加一张关卡、一个敌人状态、一个道具或一项测试，再验证改动。
4. **记录许可**：确认仓库 LICENSE、素材许可证和第三方资源来源；无许可证时只作阅读研究，不默认复制代码或素材。
5. **保留证据**：记录运行截图、操作步骤、测试结果、版本/commit 和已知缺陷。README 写“可玩”不替代实际运行验收。

## 6. 本轮结论与后续状态

- 已对 45 款参考游戏逐一建立映射；其中有直接复刻/重实现、同类型完整作品、简化原型、部分实现、模拟器/反编译项目，以及本轮未找到可靠对应项目的情况。
- **当前最有价值的浏览器研究样本**是 TerraClone、browser-games、90s-games、simple-games 和 My Mario。
- **当前最接近完整原作重实现的代表**是 Zelda3（A Link to the Past），但它是 C 语言重建项目且需要原版 ROM 资源，不适合作为可直接复用的浏览器游戏素材包。
- 本表是公开资料的第一轮筛查，不等于逐仓库下载、运行和代码审计；完成度标记应在实际运行后再升级。
- 未找到项目的条目保留为“未找到”，不以不相关作品填充。
- 本文只用于学习和选型，不改变 Pixel Hero V1.0 基线，也不代表决定开发任何一款新游戏。
