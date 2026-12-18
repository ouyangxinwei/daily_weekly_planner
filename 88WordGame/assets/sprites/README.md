# Aseprite / Sprite Sheet 资源接入说明

当前技术验证版仍使用 PixiJS Graphics 绘制原创临时角色与场景图形，尚未加入正式像素美术素材。

## 约定格式

建议从 Aseprite 导出 PNG Sprite Sheet（例如 hero.png）与同名 JSON Hash/Array 帧数据（例如 hero.json）。每个动作使用独立 Tag：idle、walk、attack、dodge、hurt。保留 .aseprite 原始工程文件，便于后续调整。

## 运行时接入

PixiJS 8 可通过 Assets.load 加载导出的 atlas JSON，并从 spritesheet.animations 读取动作帧。正式素材加入后，以 atlas 动画替换 visual-demo 中的程序绘制角色；碰撞盒与角色逻辑仍独立于美术帧尺寸。

## 当前状态

这是素材接入规范与预留工作流，不代表已生成 Aseprite 素材，也不要求用户安装 Aseprite 才能运行演示。
