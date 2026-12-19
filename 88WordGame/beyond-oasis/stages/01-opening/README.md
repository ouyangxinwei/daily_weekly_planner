# 第一阶段：开场、水之神殿、瀑布神殿

- 状态：WP0～WP3 已完成，首个真实区域 `royal-castle`（王城）已实现并通过测试，等待审核；WP4 起尚未开始
- 范围：从新游戏开始，到取得水精灵 Dytto、完成瀑布神殿并取得火精灵 Efreet
- 当前原则：先按核实后的主线条件制作；可选宝箱、支线和 100% 收集不阻塞主线自动通关
- 估算：本阶段约 8.5～13.5 AI 有效小时（含首次真实区域的资料核实、建模、实现、测试与修复；初步预算，需按实际耗时校准）

## 1. 阶段完成条件

从全新游戏状态出发，自动流程能够：

1. 完成开场必要事件，取得进入水之神殿的钥匙。
2. 抵达并进入水之神殿。
3. 完成神殿必要战斗、钥匙门和水流障碍。
4. 击败 Crab Nabber，触发光球能力教学并取得水精灵 Dytto。
5. 使用 Dytto 完成前期必要的火焰互动，取得蓝色宝石；如路线核实确认此为主线外奖励，则标记为可选，不作为阶段通关条件。
6. 抵达瀑布入口，使用 Dytto 的 Magic Bubble 打开瀑布通道。
7. 完成瀑布神殿必要机关、钥匙和 Boss 战。
8. 击败 Black Skull of Akebulan，打开后续通道并取得火精灵 Efreet。
9. 通过状态检查确认 Dytto、Efreet、必要任务事件和阶段出口状态正确。

阶段结束点暂定为取得 Efreet。取得 Efreet 后桥下冰块/红宝石等后续奖励是否纳入第一阶段，先作为阶段后置可选内容，不阻塞主线验收。

## 2. 主线路线草案（需在实现时逐节点验证）

### A. 开场与水之神殿前置

（WP1 已按 RPGClassics walk01/walk02 修正，详见第 7 节。）

1. 开场剧情：Ali 在一座岛上取得 Gold Armlet，岛屿下沉后逃离（剧情，无可操作关卡）。【已确认 R1】
2. 进入村庄：和鱼摊前的男人对话并取得 Fish；向上走遇到 Ogre 带 Caverat 和士兵袭击，击败 Ogre。【已确认 R1；Ogre 位置、触发方式和奖励：待确认】
3. 去见老师，得知自己是王子，被要求去城堡确认是否遭到袭击。【已确认 R1；老师位置、是否锁住去城堡的出口：待确认】
4. 村庄向左走到城墙，进入城下町，再上楼梯进城堡；1 层右侧楼梯 → 2 层向左上楼 → 王座厅，国王指示去东方的水之神殿。【已确认 R1】左侧楼梯的 4 个宝箱（Fish、Orange、Bow、Sword）为可选。国王交给钥匙：推断（R2 回指"国王给的钥匙"）。
5. 返回村庄，从右侧（东）出口出发，经过楼梯、Cave Rat 区域和更强的士兵区域，用国王的钥匙打开水之神殿大门。【已确认 R2】

### B. 水之神殿与 Dytto

1. 在入口房间取得第一把门钥匙并开门。
2. 处理弓箭手和守卫，满足房间出口开启条件。
3. 击败 Dark Troops / Dark Ogre，取得后续门钥匙；武器宝箱按资源情况处理。
4. 击败携带钥匙的 Red Slime，打开通往水流房间的门。
5. 通过周期性水流障碍抵达 Boss 房间。
6. 击败 Crab Nabber：先处理其大型钳爪，再攻击本体；躲避泡泡攻击。
7. 触发 Light Ball 教学，使用光球打开精灵房间，和 Dytto 对话取得水精灵。
8. 阶段状态必须记录 Dytto 已解锁；光球/SP 机制已启用。

### C. 水之神殿后至瀑布入口

1. 离开水之神殿，返回村庄/外部区域。
2. 按完整攻略路线前往桥下区域；在水中召唤 Dytto。
3. 使用 Dytto 的 Magic Bubble 熄灭火焰，取得 Blue Gem（若确认是非主线奖励，则作为可选步骤）。
4. 继续前往瀑布区域。部分攻略建议先回城与国王对话获得瀑布提示；另一份攻略指出可直接前往瀑布以缩短路线。此对话目前按可选剧情提示处理，最终以实际地图旗帜/事件和完整攻略交叉核对。
5. 从城镇东侧区域选择东北方向出口，进入瀑布前水域。
6. 在水中召唤 Dytto，对瀑布使用 Magic Bubble，打开隐藏入口。

### D. 瀑布神殿与 Efreet

1. 进入瀑布神殿，处理入口蝙蝠；鱼类可等待其死亡后拾取，是否收集为可选。
2. 穿过蝙蝠和 Black Slime 区域，按房间连接前进。
3. 进入下层区域处理蝙蝠/黑蛇并取得必要宝箱；Blue Gem 等奖励记录为可选。
4. 返回主路线，通过楼梯和僵尸区域，避开火焰，取得门钥匙。
5. 按需破坏可破坏墙面取得 Bow（可选武器，不作为主线前置，除非后续验证发现需要）。
6. 击败 Green Ogre 取得 Gold Key。
7. 推动球体到压力开关，触发间歇喷泉；通过 Dytto 的召唤/水泡能力熄灭火焰并打开路线。
8. 完成后续敌人和双开关/球体机关，打开 Boss 通道。
9. 进入 Black Skull of Akebulan 房间，躲避火焰攻击并攻击其头部；Boss 生命下降后注意手部攻击。
10. 击败 Boss，进入精灵房间，使用 Light Ball 打开魔法门，与方块互动取得 Efreet。
11. 检查 Efreet 已解锁、瀑布神殿完成、阶段状态进入完成。

## 3. 需要保留的路线差异/待核实项

- 水之神殿后是否必须回城与国王对话：完整攻略有对话路线，另一攻略说明可直接去瀑布；暂按可选剧情提示，不设为硬性前置。
- Blue Gem、鱼、额外食物、Bow 和其他宝箱是否属于阶段必需：先按可选收集建模，除非实际流程或能力前置证明必须。
- 瀑布神殿房间的具体分支、回退路线、钥匙位置与敌人掉落条件：需结合多份攻略、Longplay 逐节点确认，不凭文字草案臆造坐标。
- 机关的真实触发方式、球体移动、喷泉时间窗、Dytto 召唤点：实现前需要验证。
- 角色初始装备、SP 消耗和 Boss 战所需武器/补给：先按可稳定通关的必要配置核实。
- 本文使用的房间/敌人英文名称沿用攻略写法；如不同版本/攻略命名不一致，保留原文名称和来源备注。

## 4. 区域拆分建议

先按可独立运行和测试的地图单元拆分，不提前强制一个神殿等于一张地图：

- `opening-village`：新游戏、教师/引导、村庄关键出口。
- `royal-castle`：补给、国王事件、Water Shrine Key。
- `water-shrine-approach`：野外道路、敌人和神殿入口。
- `water-shrine`：房间、钥匙、敌人、水流障碍、Crab Nabber、Dytto。
- `bridge-underpass`：水域、火焰、Dytto 互动、Blue Gem（可选）。
- `waterfall-approach`：瀑布外部水域、召唤 Dytto、入口解锁。
- `waterfall-shrine`：房间、钥匙、敌人、球体/开关/喷泉、Black Skull、Efreet。

实际地图边界以攻略路线和可运行性为准；区域间状态通过同一游戏实例保持连续。

## 5. 第一阶段验收

- [ ] 从全新游戏状态开始，不通过开发者手工修改内部状态。
- [ ] 国王钥匙事件可触发，且 Water Shrine 门锁验证正确。
- [ ] 水之神殿每个必要房间可达，钥匙和敌人状态正确。
- [ ] 水流障碍可稳定通过。
- [ ] Crab Nabber 战斗有明确胜利条件，击败后确实解锁 Dytto。
- [ ] Dytto 能按水域召唤，Magic Bubble 能触发对应火焰/瀑布事件。
- [ ] 瀑布入口只能在必要条件满足后打开。
- [ ] 瀑布神殿必要钥匙、敌人、球体/开关机关可执行。
- [ ] Black Skull 被击败后确实解锁 Efreet。
- [ ] 每个区域可独立从检查点加载测试；修改公共系统时执行回归。
- [ ] 从新游戏到 Efreet 取得的完整阶段流程至少完成一次端到端浏览器测试。
- [ ] 记录运行日志、关键状态和实际浏览器测试结果；未测试项目明确标记未执行。

## 6. 资料来源

1. [RPGClassics — The Water Spirit](https://shrines.rpgclassics.com/genesis/beyondoasis/walkthroughs/walk02.shtml)：水之神殿路线、钥匙、Crab Nabber、Dytto、桥下火焰与 Blue Gem。
2. [RPGClassics — The Fire Spirit](https://shrines.rpgclassics.com/genesis/beyondoasis/walkthroughs/walk03.shtml)：瀑布入口、Dytto 开门、瀑布神殿房间/机关、Black Skull、Efreet。
3. [GameFAQs — GetSmart 完整攻略](https://gamefaqs.gamespot.com/genesis/586061-beyond-oasis/faqs/22929)：完整流程补充与路线交叉核对。
4. [GameFAQs — young_flip 攻略](https://gamefaqs.gamespot.com/genesis/586061-beyond-oasis/faqs/13106)：瀑布神殿和物品路线补充。
5. [GameFAQs — Flame060 速通指南](https://gamefaqs.gamespot.com/genesis/586061-beyond-oasis/faqs/35859)：用于识别可省略内容和较短主线走法，不单独作为新手完整路线依据。
6. [SEGA 官方手册](https://manuals.sega.com/genesismini/pdf/BEYOND_OASIS.pdf)：操作、地图/系统和基础规则参考。
7. [100% Longplay](https://www.youtube.com/watch?v=IEocOL2tVIQ)：用于对照画面、区域切换和实际事件顺序。

攻略文字仅用于路线与逻辑研究；原作图像、音频、地图数据和角色素材不直接复制进公开仓库。

## 7. WP0～WP3 执行记录（2026-12-19）

### WP0 现状盘点

- 基线：`main` 与 `origin/main` 同步（`b7cf2fd`）；修改前在浏览器运行 5 分钟标准范本，6/6 通过，角色 90 HP。
- 可复用：碰撞（圆形对矩形、沿墙滑动）、A* 八方向寻路和防切角、沿路径移动、检查点思路、逐步验收和失败记录。
- 耦合点：`main.js` 是单文件、全局变量，地图尺寸、障碍物、敌人、钥匙和门的坐标都是常量，无法直接加载第二张地图；没有 NPC/对话、楼层切换和共享状态。
- 最小改动：把碰撞和寻路原样提取到 `js/core/navigation.js`，标准范本和区域共用；区域逻辑放在新的 `js/core/region-sim.js`；不重写标准范本。

### WP1 路线核实

| 来源 | 状态 |
|---|---|
| RPGClassics walk01（The Gold Armlet） | 已读取，用于开场到王座厅 |
| RPGClassics walk02（The Water Spirit） | 已读取，用于水之神殿、桥下 Blue Gem 和回城 |
| RPGClassics walk03（The Fire Spirit） | **未执行**（WP6 范围，本次没有读取） |
| GameFAQs 完整攻略 / young_flip / 速通指南 | **未执行**：自动抓取被拒绝（HTTP 403） |
| SEGA 官方手册 PDF | **未执行**：下载成功，但无法解析出文字 |
| Longplay 视频 | **未执行**：无法观看视频 |

核实中发现的草案修正与待确认项：

1. 草案写的"村庄/教师处的必要引导"有依据：R1 确实有老师，但老师事件发生在村庄 Ogre 战斗**之后**；开场先是岛屿剧情。
2. "国王给 Water Shrine Key"：R1 没有描写交付过程，R2 在神殿门口提到"国王给的钥匙"，标记为推断。钥匙正式名称未知。
3. 水之神殿后回城见国王：R2 写的是拿到 Blue Gem 后向西回城，国王指示去东方瀑布。它是不是瀑布入口的硬前置，仍需 walk03 和其他来源确认（WP5 处理）。
4. R2 没有说明 Fish、Orange、Cheese、Ham、Blue Gem 是否必要，继续按可选处理。

本区域逐节点的来源、进入条件、触发动作、结果状态和标记见 [royal-castle/README.md](royal-castle/README.md) 第 2 节。

### WP2 / WP3

首个区域选择 `royal-castle`（理由、文件、模板字段、验证结果、已知限制见 [royal-castle/README.md](royal-castle/README.md)）。离线测试 13 项通过；浏览器自动路线、手动操作、检查点、重新开始复现和标准范本回归均通过。用户人工验收：**未执行**。

下一工作包（等审核后再开始）：WP4 水之神殿。需要先补齐 `opening-village` 到神殿的连接，或从村庄东出口作为 WP4 的合法入口。
