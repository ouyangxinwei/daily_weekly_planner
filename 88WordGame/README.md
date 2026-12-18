# 像素勇者：英语大冒险

**English:** Pixel Hero: English Adventure  
**项目目录：** `88WordGame/`  
**当前状态：** V1.0 策划基线已确认；网页技术验证版 0.2 已升级；正式完整游戏尚未开始开发。  
**展示入口：** 慢慢计划个人页面 → wordGame → [游戏首页](https://ouyangxinwei.github.io/daily_weekly_planner/88WordGame/) → [森林技术验证版](https://ouyangxinwei.github.io/daily_weekly_planner/88WordGame/visual-demo.html)。

## 1. 项目定位

面向桌面浏览器的单机 2D 俯视角像素动作冒险游戏。游戏体验以探索、战斗、收集和 Boss 挑战为主，英语学习作为可选的辅助成长机制。角色、地图、怪物、道具和美术素材采用原创设计。

## 2. V1.0 已确认设计

| 项目 | 决定 |
|---|---|
| 美术风格 | Cute：可爱卡通像素风 |
| 视角 | Fixed：固定俯视地图 |
| 难度 | Normal：普通 |
| 平台 | PC 浏览器 |
| 技术方向 | HTML、CSS、JavaScript、PixiJS 8 + WebGL |
| 游戏模式 | 单机、本地运行 |
| 英语学习 | 游戏为主，英语为辅，完全可选 |
| 第一关 | 迷失森林：四个相互连接的区域 |
| 通关目标 | 实时动作战斗，击败森林守护者 |

详细设计见 [V1.0 游戏设计说明](docs/game-design/V1.0-game-design.md)。

## 3. 技术验证版 0.2

入口：`visual-demo.html`

本版本把多个技术放进同一个可操作网页场景，验证它们是否能协同工作：

| 技术 | 当前作用 | 状态 |
|---|---|---|
| PixiJS 8.6.6 + WebGL | 2D 场景、角色、怪物、粒子与画面渲染 | 已接入 |
| Tiled 兼容 JSON | 从 `assets/maps/forest-demo.json` 加载地图对象与装饰 | 已接入；尚未通过 Tiled 编辑器往返验收 |
| GLSL Shader | 场景动态色调、暗角和环境光脉动 | 已接入 |
| Howler.js 2.2.4 | 管理挥剑、宝箱、魔法、受击和环境音测试源 | 已接入；当前为合成测试音 |
| LocalStorage | 自动保存位置、HP、金币、宝箱、敌人和设置 | 已接入 |
| Aseprite | Sprite Sheet 导出规范与接入约定 | 已记录；尚无正式素材 |

当前可操作内容：
- WASD / 方向键移动，J 攻击，Space 闪避，E 互动。
- 史莱姆会接近玩家并造成伤害；攻击可击败史莱姆并获得金币。
- 可开启宝箱并领取金币。
- 自动保存本机浏览器进度，重新打开可继续。
- 可切换音效、重置演示进度。
- 有动态粒子、水面效果和 GLSL 场景滤镜。

**注意：** 这仍是技术验证原型，不是正式游戏。程序绘制图形尚未达到最终像素美术标准；地图仅为一个演示区域；尚无四区域切换、最终 Boss、完整战斗平衡和正式音效素材。浏览器需要访问 jsDelivr CDN 并支持 WebGL；音频播放还受浏览器自动播放策略影响。

## 4. 项目目录

```text
88WordGame/
├── README.md
├── index.html
├── visual-demo.html
├── assets/
│   ├── maps/forest-demo.json
│   └── sprites/README.md
├── docs/
│   ├── chat-history/
│   ├── game-design/
│   └── development/
├── src/       # 正式游戏代码后续使用
└── tests/     # 后续测试资料
```

## 5. 当前开发边界

- 已完成的是网页技术验证版，不是完整 V1.0 游戏。
- Aseprite 真实素材、Tiled 编辑器往返验证、正式音乐音效仍待后续完成。
- 不接入账号、后端、在线排行榜、多人联机或教师后台。
- 不修改慢慢计划现有工作区、计划数据、登录和同步逻辑。
- 所有游戏源码、素材、测试和文档继续统一放在 `88WordGame/`。

## 6. 下一步

先由用户在目标桌面浏览器实际试玩，重点观察画面、操作、音效、存档恢复和性能；根据体验再决定是否继续完善技术样板。正式游戏开发仍需另行确认。
