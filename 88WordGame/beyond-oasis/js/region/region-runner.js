// Browser renderer for real regions. All game rules live in core/region-sim.js;
// this file only draws the current room with PixiJS, wires keyboard input and
// reuses the existing page UI. Entry: index.html?region=<id>[&checkpoint=<id>]

import { Application, Graphics, Text } from "https://cdn.jsdelivr.net/npm/pixi.js@8.6.6/dist/pixi.mjs";
import { createRegionSim, npcObstacles, PLAYER_RADIUS, MOVE_SPEED } from "../core/region-sim.js";

const REGIONS = {
  "royal-castle": () => import("../../stages/01-opening/royal-castle/region.js"),
};
const WIDTH = 800;
const HEIGHT = 440;

const $ = selector => document.querySelector(selector);

export async function startRegion(regionId, checkpointId) {
  const loader = REGIONS[regionId];
  if (!loader) throw new Error(`未知区域：${regionId}`);
  const { region } = await loader();

  const logEl = $("#event-log");
  const ui = {
    status: $("#runtime-status"), detail: $("#runtime-detail"), hp: $("#hp-value"), enemy: $("#enemy-value"),
    progress: $("#progress-value"), region: $("#region-value"), inventory: $("#inventory-value"), runtime: $("#demo-runtime"),
  };
  const setStatus = (message, detail = "") => { ui.status.textContent = message; ui.detail.textContent = detail; };
  const appendLog = message => {
    const li = document.createElement("li");
    li.textContent = message;
    logEl.prepend(li);
    while (logEl.children.length > 12) logEl.lastElementChild.remove();
  };

  logEl.replaceChildren();
  const sim = createRegionSim(region, { onLog: appendLog });
  if (checkpointId) sim.loadCheckpoint(checkpointId);
  // Exposed for browser-side inspection and automated checks.
  window.__beyondOasisRegion = sim;

  // Re-purpose the page controls for region mode.
  document.querySelector(".page-header .subtitle").textContent = `第一阶段真实区域：${region.name}（简化示意地图）`;
  const startButton = $("#start-button");
  const pauseButton = $("#pause-button");
  const restartButton = $("#restart-button");
  startButton.textContent = "开始区域自动路线";
  restartButton.textContent = "重新进入区域";
  [startButton, restartButton].forEach(b => { b.disabled = false; });
  pauseButton.disabled = true;
  const panel = $(".checkpoint-panel");
  panel.querySelector("h2").textContent = `区域检查点 · ${region.name}`;
  const cpControls = panel.querySelector(".checkpoint-controls");
  cpControls.replaceChildren(...Object.entries(region.checkpoints).map(([id, cp]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = cp.label;
    button.dataset.regionCheckpoint = id;
    button.classList.toggle("active-checkpoint", id === checkpointId);
    button.addEventListener("click", () => {
      sim.loadCheckpoint(id);
      cpControls.querySelectorAll("button").forEach(b => b.classList.toggle("active-checkpoint", b === button));
      afterReset(`检查点：${cp.label}`);
    });
    return button;
  }));
  document.querySelector(".control-hint:not(#demo-runtime)").textContent = "区域手动模式：WASD / 方向键移动 · E 对话/开宝箱 · 走上楼梯自动切换";

  const app = new Application();
  await app.init({ width: WIDTH, height: HEIGHT, backgroundColor: 0x1f2a30, antialias: false,
    autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, 2), preference: "webgl" });
  app.canvas.className = "game-canvas";
  app.canvas.setAttribute("aria-label", `${region.name} 简化俯视角地图`);
  $("#game-viewport").replaceChildren(app.canvas);

  const roomLayer = new Graphics();
  const labelLayer = new Graphics();
  const pathLayer = new Graphics();
  const playerLayer = new Graphics();
  app.stage.addChild(roomLayer, labelLayer, pathLayer, playerLayer);
  let labels = [];
  let drawnRoom = "";
  let drawnChestState = "";

  function label(text, x, y, color = 0xf3ead2, size = 12) {
    const t = new Text({ text, style: { fontFamily: "sans-serif", fontSize: size, fill: color } });
    t.anchor.set(0.5);
    // Keep labels inside the frame.
    t.position.set(Math.max(t.width / 2 + 16, Math.min(WIDTH - t.width / 2 - 16, x)), y);
    app.stage.addChild(t);
    labels.push(t);
  }

  function drawRoom() {
    const room = sim.room();
    roomLayer.clear();
    labels.forEach(t => t.destroy());
    labels = [];
    roomLayer.rect(0, 0, WIDTH, HEIGHT).fill(0x2a3a3f);
    for (let y = 20; y < HEIGHT - 20; y += 40) {
      for (let x = 20; x < WIDTH - 20; x += 40) {
        roomLayer.rect(x, y, 39, 39).fill(((x / 40 + y / 40) % 2) ? 0x4a5a55 : 0x51625b);
      }
    }
    roomLayer.rect(8, 8, WIDTH - 16, HEIGHT - 16).stroke({ color: 0xb4a77c, width: 12 });
    for (const w of room.obstacles) {
      roomLayer.rect(w.x, w.y, w.width, w.height).fill(0x343f44).stroke({ color: 0x8e9878, width: 2 });
    }
    for (const p of room.portals) {
      roomLayer.rect(p.x, p.y, p.width, p.height).fill({ color: p.exitTo ? 0x7a5a2e : 0x3c6f8f, alpha: 0.85 })
        .stroke({ color: 0xe7d28d, width: 2 });
      label(p.label, p.x + p.width / 2, Math.min(HEIGHT - 30, Math.max(30, p.y + p.height / 2)), 0xfff3c4, 11);
    }
    for (const o of npcObstacles(room)) {
      const npc = room.npcs.find(n => n.id === o.npc);
      const color = npc.required ? 0xd9a441 : npc.id === "books" ? 0x8a6d4a : 0x6fa36a;
      roomLayer.roundRect(o.x, o.y, o.width, o.height, 6).fill(color).stroke({ color: 0xffffff, width: 2 });
      label(npc.name + (npc.optional ? "（可选）" : ""), npc.x, npc.y - 22);
    }
    for (const c of room.chests || []) {
      const opened = sim.state.openedChests.includes(c.id);
      roomLayer.roundRect(c.x - 13, c.y - 10, 26, 20, 4).fill(opened ? 0x3d3429 : 0x8a6a35).stroke({ color: 0xe8c26b, width: 2 });
      label(c.itemName + (opened ? " ✓" : ""), c.x, c.y - 20, 0xf3ead2, 11);
    }
    label(`${room.name} · ${room.confidence === "inferred" ? "结构依据攻略，坐标为示意" : room.confidence}`, WIDTH / 2, HEIGHT - 8, 0x1f2a30, 10);
    drawnRoom = sim.state.room;
    drawnChestState = sim.state.openedChests.join(",");
  }

  function drawDynamic() {
    if (sim.state.room !== drawnRoom || sim.state.openedChests.join(",") !== drawnChestState) drawRoom();
    const p = sim.state.player;
    pathLayer.clear();
    const auto = sim.auto;
    if (auto.path && auto.cursor < auto.path.length) {
      pathLayer.moveTo(p.x, p.y);
      for (let i = auto.cursor; i < auto.path.length; i += 1) pathLayer.lineTo(auto.path[i].x, auto.path[i].y);
      pathLayer.stroke({ color: 0x8bd8ff, width: 3, alpha: 0.8 });
    }
    playerLayer.clear();
    playerLayer.ellipse(p.x, p.y + 12, 13, 6).fill({ color: 0x101a18, alpha: 0.45 });
    playerLayer.circle(p.x, p.y, PLAYER_RADIUS).fill(0x2f75c8).stroke({ color: 0xd8e7ff, width: 2 });
    playerLayer.circle(p.x + p.facing * 4, p.y - 3, 2).fill(0xffffff);
  }

  function updateUi() {
    const s = sim.state;
    const total = region.route.length;
    ui.hp.textContent = `${s.player.hp} / ${s.player.maxHp}`;
    ui.enemy.textContent = "本区域攻略未记载战斗";
    ui.region.textContent = `${region.name} · ${sim.room().name}`;
    ui.inventory.textContent = s.inventory.length ? s.inventory.map(id => region.items[id]?.name || id).join("、") : "空";
    ui.progress.textContent = sim.auto.completed ? "区域完成" : `${Math.min(sim.routeIndex, total)}/${total} 路线节点`;
    const step = region.route[sim.routeIndex];
    ui.runtime.textContent = `真实区域 · ${region.id} · 当前节点：${step ? step.label : "终点验收"} · 已通过 ${sim.stepResults.length} 步`;
  }

  let lastAutoState = "";
  function reportAutoState() {
    const a = sim.auto;
    const key = `${a.running}|${a.completed}|${a.failure}`;
    if (key === lastAutoState) return;
    lastAutoState = key;
    if (a.completed) {
      setStatus("区域验收通过", "钥匙已在背包、国王事件已触发、已从西出口离开区域");
      startButton.disabled = true; pauseButton.disabled = true;
    } else if (a.failure) {
      setStatus("区域路线未通过", a.failure);
      startButton.disabled = true; pauseButton.disabled = true;
    }
  }

  function afterReset(message) {
    lastAutoState = "";
    startButton.disabled = false;
    pauseButton.disabled = true;
    pauseButton.textContent = "暂停";
    setStatus(message, "可手动操作，或点击「开始区域自动路线」");
    drawRoom(); drawDynamic(); updateUi();
  }

  const keys = new Set();
  let interactHeld = false;
  window.addEventListener("keydown", e => { keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
  window.addEventListener("keyup", e => { keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
  window.addEventListener("blur", () => keys.clear());

  function manual(dt) {
    let dx = 0; let dy = 0;
    if (keys.has("ArrowLeft") || keys.has("a")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("d")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("w")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("s")) dy += 1;
    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      sim.move(dx / len * MOVE_SPEED * dt, dy / len * MOVE_SPEED * dt);
    }
    if (keys.has("e") && !interactHeld) sim.interact();
    interactHeld = keys.has("e");
  }

  app.ticker.add(ticker => {
    const dt = Math.min(ticker.deltaMS / 1000, 0.05);
    if (sim.auto.running) sim.update(dt);
    else if (!sim.auto.completed) manual(dt);
    reportAutoState();
    drawDynamic();
    updateUi();
  });

  startButton.addEventListener("click", () => {
    if (!sim.startAuto()) return;
    startButton.disabled = true;
    pauseButton.disabled = false;
    setStatus("区域自动路线运行中", "A* 寻路 · 碰撞 · 楼梯切换 · 国王事件");
  });
  pauseButton.addEventListener("click", () => {
    if (sim.auto.running) {
      sim.pauseAuto(); pauseButton.textContent = "继续"; setStatus("已暂停", "当前路线与状态已保留");
    } else if (!sim.auto.completed && !sim.auto.failure) {
      sim.startAuto(); pauseButton.textContent = "暂停"; setStatus("区域自动路线运行中", "继续执行");
    }
  });
  restartButton.addEventListener("click", () => {
    sim.newEntry();
    cpControls.querySelectorAll("button").forEach(b => b.classList.remove("active-checkpoint"));
    afterReset("已重新进入区域");
  });

  $("#loading-message")?.remove();
  afterReset(checkpointId ? `检查点：${region.checkpoints[checkpointId].label}` : `区域已加载：${region.name}`);
  return sim;
}
