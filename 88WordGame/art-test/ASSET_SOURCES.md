# 美术测试素材来源与授权记录

本目录是独立的美术接入测试，不代表正式游戏已采用这些素材。

## 已接入的真实 PNG

### 1. Idylwild's Foliage Pack
- 原作者页面：https://idylwild.itch.io/idylwilds-foliage-pack
- 作者：Idylwild
- 页面声明：Creative Commons Zero 1.0 Universal（CC0 1.0）。
- 页面说明：16×16，50+ 森林植物与环境物件，含树木、灌木、树桩、篝火、蘑菇、岩石、花、藤蔓和草丛。
- 本地文件：`assets/idylwild-foliage.png`
- 文件来源：从公开项目 AimenJoe/nail-under-the-roots 的 `tools/art/sources/cc0/idylwild_foliage_pack.png` 取得的素材图集副本；该项目的 `assets/LICENSES.md` 将其明确归于 Idylwild 原始素材包并标注 CC0 1.0。
- 说明：本次取得的是 PNG 图集副本，不是原作者 ZIP；原作者 ZIP 页面列出的 .ase 源文件和其他原始文件尚未归档。

### 2. Puny Characters
- 原作者页面：https://merchant-shade.itch.io/16x16-puny-characters
- 作者：Shade（Kurt Gabriel Sotelo）
- 页面声明：Creative Commons Zero 1.0 Universal（CC0 1.0）。
- 页面列出的动画：Idle、Walk、Sword Attack、Bow Attack、Stave Attack、Throw、Hurt、Death。
- 本地文件：`assets/puny-player.png`
- 图集规格：768×256；24 列 × 8 行；单帧 32×32；八方向。测试场景使用 Idle 列 0–1、Walk 列 1–4、Melee 列 5–8。
- 文件来源：从公开项目 blackopsrepl/grim-delver 的 `game/assets/shade_puny/actors/player.png` 取得。该项目的 `ASSETS.md` 记录了上游 `player.png` 的 SHA-256：`df8e3667acf52406a6f5ee99b13efde36b21fddd0e1eb073af8550e53b624576`，并记录该角色图集的八方向动画规格。
- 说明：本次取得的是已切分的角色动画图集，不是原作者 ZIP；正式发布前仍建议下载原作者 ZIP 并对照校验。

## 尚未取得原始文件的候选

### 3. Mini Meadow
- 原作者页面：https://myobln.itch.io/game-assets
- 作者：myobln
- 页面声明：CC0 1.0；75 个 16×16 地形图块，含四帧水面、自动拼接边缘、独立 PNG、组合图集和 manifest。
- 状态：尚未取得 ZIP / PNG；未接入。

### 4. The Blind Hummingbird Forest Top Down TileSet
- 原作者页面：https://spriteshift.itch.io/the-blind-hummingbird-spritesheet
- 作者：Spriteshift / webox
- 页面声明：CC0 1.0；16×16 森林图块、树、草、水、花、蜂鸟、昆虫、精灵光点、涟漪和篝火动画。
- 状态：尚未取得 ZIP / PNG；未接入。

### 5. Benchmoth Free Pixel Art Characters
- 原作者页面：https://benchmoth.itch.io/free-pixel-art-characters-cc0
- 作者：Benchmoth；页面说明角色是 Quaternius、KayKit、Kenney 的 CC0 模型渲染成像素图。
- 免费包声明：16 个角色，32px / 64px 高，八方向 Idle / Walk，PNG + JSON，CC0 1.0。
- 攻击 / 受击 / 死亡：属于另行提供的 Action Pack（页面标价 US$3.99），不属于免费 ZIP。
- 状态：免费 ZIP 尚未取得；未接入。

## 2026-12-18 第一组实际接入测试结果\n\n- Idylwild PNG 实际尺寸：240×320。\n- Puny 角色 PNG 实际尺寸：768×256；按 24 列 × 8 行、32×32 单帧读取。\n- Playwright + Chromium headless（WebGL SwiftShader）自动测试通过：两张本地 PNG 均成功加载；角色初始为 idle；按 D 可移动并切换 walk；按 J 可触发 attack，攻击动画结束后回到待机/行走状态；无未处理页面错误。\n- 测试工作流固定使用 Ubuntu 24.04，避免 ubuntu-latest 漂移到 Playwright 尚不支持的系统版本。\n- 限制：该结果是自动化桌面浏览器测试，不等于手机端或用户设备手动验收；也只验证 Idylwild + Puny 这一组，不能代替其余候选的横向比较。\n\n## 接入边界
- 所有候选需保留原作者页面和许可证来源。
- 不把第三方 GitHub 镜像当作原作者；本文件记录了镜像路径和原作者来源。
- 本测试只证明已接入的 PNG 可以进入 PixiJS 场景，不构成最终美术选型。


## 2026-12-18：正式森林场景接入记录

- 将已通过独立 PixiJS + Playwright 验证的 Idylwild foliage PNG 复制到正式运行资源目录：`88WordGame/assets/sprites/environment/idylwild-foliage.png`。
- 运行时文件与 `art-test/assets/idylwild-foliage.png` 使用同一 Git blob（SHA: `ca74e66d2b458fbed9563dfab0bd15f38977125e`），没有重新压缩或修改原始图片。
- 正式演示现从运行资源目录加载该图集，并按已验证的 32×64、32×32、64×64 区域切片，用真实像素 Sprite 替换树木、灌木和花朵的程序几何图形。
- 树木/灌木碰撞区域仍由原地图对象生成；石块、蕨类、蘑菇、倒木、地面、水面和桥梁暂时保留现有绘制，作为本轮后续继续替换的对象。
- 图集加载失败时保留原程序绘制作为降级方案；自动玩家、战斗和存档逻辑不变。
- 自动化浏览器测试新增正式场景素材加载断言，要求图集实际加载且尺寸为 240×320。
- 该提交是森林美术阶段 A 的第一批资源接入，不代表阶段 A 完成，也不代表用户设备/Pages 手动验收完成。
