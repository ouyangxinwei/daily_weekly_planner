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


---

## 第二轮：GitHub Raw 固定版本镜像测试（2026-12-18）

### 本轮替代地址

- 测试地址：`https://raw.githubusercontent.com/TheBogdichHD/procedural-generation-godot/0904cdc1824e558f4f43a80144dc8a82061ff9aa/generation_2d/assets/sprites/punyworld-overworld-tileset.png`
- 托管方式：GitHub Raw。
- 固定版本：仓库提交 `0904cdc1824e558f4f43a80144dc8a82061ff9aa`，避免跟随仓库后续变更。
- 仓库中存在同名 PNG 文件；GitHub 文件读取确认它是有效 PNG 数据（文件头为 PNG 签名）。该文件尚未与 OpenGameArt 原文件做逐字节哈希比对，因此本轮记录为“同名素材镜像候选”，以页面实际画面供人工确认。
- 原作者官方页面仍标注 CC0 1.0 Universal；素材授权依据仍以作者页面为准：https://merchant-shade.itch.io/16x16-puny-world 。

### 本轮代码调整

1. 独立实验页改为从上述固定版本 GitHub Raw 地址加载。
2. 在 PixiJS Assets.load 前增加浏览器 CORS fetch 预检，要求 HTTP 200 且 Content-Type 为 image/png。
3. 自动化测试增加断言：必须使用 raw.githubusercontent.com 固定地址、预检 HTTP 200、PNG Content-Type；并继续验证 PixiJS Texture、nearest 采样和真实画布成功标识。
4. 正式页面 `visual-demo.html` 未修改；未把该素材接入正式森林场景。

### 本轮验证状态

- GitHub Actions workflow run：[#50317076606](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/50317076606)。
- 自动化结果：成功；`browser-test` job 及 `Run browser simulation test` 步骤均为 success。
- 用户真实手机浏览器反馈：页面明确显示“加载成功：远程素材已实际绘制到画布”，并能看到画布左上角绿色成功标识。
- 用户浏览器报告原图尺寸：432 × 1040 px；加载耗时：1334 ms；采样模式：nearest。
- 因此，本轮 GitHub Raw 固定版本地址已通过 GitHub Actions 自动化浏览器验证和用户实际手机浏览器验证；成功标识由 PixiJS 绘制，代表远程素材不只是下载成功，而是已实际进入画布渲染。
- 本轮结论仅适用于当前 GitHub Raw 地址和当前候选 PNG，不代表其他素材库或其他远程托管地址也可用；该 PNG 与 OpenGameArt 原始文件仍未做逐字节一致性验证。
- 正式页面 `visual-demo.html` 仍未修改，素材尚未接入正式森林场景。

### 下一阶段：多个候选素材库的加载验证

用户确认采用“先验证来源和加载能力，不急着选定素材库”的策略。目标是筛选约 3 个风格接近当前 Pixel Hero 森林场景的候选素材库，分别进行独立加载测试。

每个候选至少验证：

1. 有明确的作者、官方来源页面和许可信息；记录固定版本或稳定文件地址。
2. 图片能从候选托管地址通过浏览器跨域读取，记录 HTTP 状态和 MIME 类型。
3. PixiJS 能成功加载并解码纹理，取得有效尺寸。
4. 使用 nearest 采样。
5. 在 PixiJS 画布上真实绘制素材，并显示清晰的成功标识；失败时展示真实错误。
6. 在 GitHub Actions Chromium 自动化测试和用户手机浏览器中分别验证。

本阶段只回答“素材是否能可靠加载并绘制”，不提前开展完整地图制作，也不要求一次性完成 TileSet 切片。待约 3 个候选均完成基础加载验证后，再比较草地、泥土道路、河流/水岸、桥梁、树木等内容覆盖度，以及像素密度、色彩和光影风格是否协调。

当前已验证成功的 GitHub Raw 候选作为其中一个基准，不因此锁定为最终素材库。继续保持正式游戏页面和正式场景不变，除非用户另行确认接入。


---

## 候选素材库 02：reodesuxz Forest & Village（2026-12-18）

### 官方来源与许可

- 作者：reodesuxz。
- 官方页面：https://reodesuxz.itch.io/free-pixel-top-down-forest-and-village-tileset-16x16
- 素材：Free Pixel Top-down Forest and Village Tileset (16x16)。
- 官方页面说明包含 129 个 16×16 像素素材：草地、泥土、沙地、石路、3 帧动画水面、岸边、桥梁、路径边缘、树木、植物、道具、村民和动物。
- 官方页面许可说明：可用于个人和商业项目，无需署名；不得将素材文件本身作为独立素材包再销售或再分发。
- 本次 GitHub 镜像仓库内附带 LICENSE.txt，标注版权归 reodesuxz，并列出相同的项目使用许可和禁止独立再分发条款。该镜像由第三方仓库维护，并非作者官方托管地址。

### 本轮测试资源与边界

- 测试文件：`spritesheet.png`。
- 固定镜像仓库：`jamiebrn/2026-css-jam`。
- 固定提交：`fa4fbbc62ad8a6e57d9cd3371ea3769a2142d156`。
- GitHub Raw 地址：`https://raw.githubusercontent.com/jamiebrn/2026-css-jam/fa4fbbc62ad8a6e57d9cd3371ea3769a2142d156/assets/TIles/Pixel_Top-down_Forest_and_Village_Tileset_v1/spritesheet.png`。
- GitHub 文件 API 返回的 PNG 文件 blob SHA：`585bbf5b0da9952509e341d777a60649693e5151`。
- 本次只测试远程 PNG 的 CORS/HTTP、PixiJS 解码、纹理尺寸、nearest 采样和真实画布绘制；不把第三方镜像文件复制进本项目。
- 这次验证的是 GitHub Raw 镜像的加载链路，不代表 itch.io 官方下载 ZIP 的直接加载链路已经验证，也不代表已对镜像文件与作者原始下载包进行哈希一致性核验。

### 测试入口与自动化

- 手机测试页：`remote-asset-test-reodesuxz.html`。
- Playwright 测试：`tests/remote-asset-reodesuxz-test.cjs`。
- GitHub Actions workflow 已加入该测试步骤。
- 测试成功标识：`CANDIDATE 02 LOADED & RENDERED`，由 PixiJS 在纹理加入场景并执行绘制后生成。

### 验证结果（2026-12-18）

- GitHub Actions workflow run：[#50317866691](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/50317866691)。
- 自动化结果：成功；`browser-test` job 及 `Run browser simulation test` 步骤均为 success。
- 用户真实手机浏览器反馈：页面显示“加载成功：候选素材已实际绘制到画布”，并能看到画布左上角绿色标识。
- 用户手机报告原图尺寸：160 × 208 px；加载耗时：642 ms；采样模式：nearest。
- 因此，候选 02 的 GitHub Raw 固定版本地址已通过 GitHub Actions Chromium 自动化测试和用户实际手机浏览器验证；素材已被 PixiJS 成功加载并实际绘制到画布。
- 之前遇到的 GitHub Pages 404 已不再阻止本次验证；用户本次已成功打开并完成手机端实测。
- 验证范围仅限当前固定 GitHub Raw 镜像和当前手机/自动化浏览器环境；尚未对镜像 PNG 与作者 itch.io 原始下载包做逐字节哈希一致性核验。
- 素材只通过远程 URL 读取，未复制到项目；正式页面 `visual-demo.html` 和正式游戏场景均未修改，也未接入候选素材。

### 下一步

候选 02 的基础远程加载验证已经完成。继续按同一标准验证下一个候选素材库；等约 3 个候选完成后，再统一比较素材覆盖范围、像素风格和地图适配性，不提前锁定最终素材库。


---

## 候选素材库 03：taiga_（Kevin's Mom's House，2026-12-18）

### 官方来源与许可

- 作者：Kevin's Mom's House。
- 官方页面：https://kevins-moms-house.itch.io/taiga
- 素材：taiga_ [16x16]，属于作者 fantasy_ 系列。
- 官方页面明确标注 Creative Commons Zero v1.0 Universal（CC0 1.0）：允许商业使用、修改和再分发，署名可选。
- 官方素材说明：基础 tile 为 16×16 像素；部分建筑/物件占多个 tile；动画 tile 为 4 帧，桥梁水面动画另有独立图集。
- 本轮只验证其中的主图集 `taiga_.png`，不测试桥梁动画、其他附属图集或完整素材包。

### 本轮测试资源与边界

- 固定镜像仓库：`dangnq2501/UETegame`。
- 固定提交：`e4d4446b60c358fba09827bd4a9836f825acc43b`。
- 镜像目录：`src/fe/public/assets/game/taiga_/`。
- 主图集文件：`taiga_.png`。
- GitHub Raw 地址：`https://raw.githubusercontent.com/dangnq2501/UETegame/e4d4446b60c358fba09827bd4a9836f825acc43b/src/fe/public/assets/game/taiga_/taiga_.png`。
- 镜像目录中的 `readMe_.txt` 将素材标识为 taiga_ asset pack，并说明 16×16 tile 规格及动画图集组织方式。
- 该地址来自第三方 GitHub 仓库的固定提交，不是作者官方托管地址；尚未与 itch.io 官方下载 ZIP 做逐字节哈希比对。
- 当前测试只通过远程 URL 读取，不把素材复制到本项目；也不将第三方镜像的存在视为作者对该镜像仓库的背书。

### 测试入口与自动化

- 手机测试页：`remote-asset-test-taiga.html`。
- Playwright 测试：`tests/remote-asset-taiga-test.cjs`。
- GitHub Actions workflow 已加入候选 03 自动化测试步骤。
- 测试成功标识：`CANDIDATE 03 LOADED & RENDERED`，由 PixiJS 在纹理加入场景并执行绘制后生成。

### 验证结果（2026-12-18）

- GitHub Actions workflow run：[#50318591428](https://github.com/ouyangxinwei/daily_weekly_planner/actions/runs/50318591428)。
- 自动化结果：成功；`browser-test` job 及 `Run browser simulation test` 步骤均为 success。
- 用户真实手机浏览器反馈：页面显示“加载成功：候选素材已实际绘制到画布”，并能看到画布左上角绿色标识。
- 用户手机报告原图尺寸：352 × 144 px；加载耗时：802 ms；采样模式：nearest。
- 因此，候选 03 的 GitHub Raw 固定版本地址已通过 GitHub Actions Chromium 自动化测试和用户实际手机浏览器验证；素材已被 PixiJS 成功加载并实际绘制到画布。
- 验证范围仅限当前固定 GitHub Raw 镜像和当前手机/自动化浏览器环境；尚未对镜像 PNG 与作者 itch.io 原始下载 ZIP 做逐字节哈希一致性核验。
- 素材只通过远程 URL 读取，未复制到项目；正式页面 `visual-demo.html` 和正式游戏场景均未修改，也未接入候选素材。

### 下一步

三个候选素材库均已完成基础远程加载验证。下一步可统一比较素材覆盖范围、像素风格和地图适配性；本阶段不因此自动选定最终素材库，也不改动正式游戏场景。