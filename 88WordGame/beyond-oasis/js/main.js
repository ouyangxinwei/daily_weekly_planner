import { Application, Graphics } from "https://cdn.jsdelivr.net/npm/pixi.js@8.6.6/dist/pixi.mjs";

const WIDTH = 800;
const HEIGHT = 440;
const TILE = 40;
const viewport = document.querySelector("#game-viewport");
const statusEl = document.querySelector("#runtime-status");
const detailEl = document.querySelector("#runtime-detail");
const loadingEl = document.querySelector("#loading-message");
const logEl = document.querySelector("#event-log");
const startButton = document.querySelector("#start-button");
const pauseButton = document.querySelector("#pause-button");
const restartButton = document.querySelector("#restart-button");

const ui = {
  hp: document.querySelector("#hp-value"),
  enemy: document.querySelector("#enemy-value"),
  progress: document.querySelector("#progress-value"),
};

const app = new Application();
let initialized = false;
let running = false;
let elapsed = 0;
let routeIndex = 0;
let attackElapsed = 0;
let enemyHp = 3;
let playerHp = 100;
let completed = false;

const route = [
  { x: 150, y: 330, label: "离开起点" },
  { x: 260, y: 330, label: "沿遗迹通道前进" },
  { x: 360, y: 230, label: "接近守卫" },
  { x: 470, y: 230, label: "击败守卫" },
  { x: 650, y: 110, label: "前往出口" },
];

const world = new Graphics();
const player = new Graphics();
const enemy = new Graphics();
const gate = new Graphics();
const effects = new Graphics();

const state = {
  x: route[0].x,
  y: route[0].y,
  facing: 1,
};

function log(message) {
  const item = document.createElement("li");
  item.textContent = message;
  logEl.prepend(item);
  while (logEl.children.length > 7) logEl.lastElementChild.remove();
}

function setStatus(message, detail = "") {
  statusEl.textContent = message;
  detailEl.textContent = detail;
}

function drawWorld() {
  world.clear();
  world.rect(0, 0, WIDTH, HEIGHT).fill(0x263c35);
  // Stone floor tiles.
  for (let y = 20; y < HEIGHT; y += TILE) {
    for (let x = 20; x < WIDTH; x += TILE) {
      world.rect(x, y, TILE - 2, TILE - 2)
        .fill(((x / TILE + y / TILE) % 2) ? 0x52634e : 0x596b53);
    }
  }
  // Outer walls and inner ruins.
  world.rect(8, 8, WIDTH - 16, HEIGHT - 16).stroke({ color: 0xb4a77c, width: 12 });
  world.rect(270, 70, 42, 112).fill(0x35443f);
  world.rect(270, 70, 42, 112).stroke({ color: 0x8e9878, width: 3 });
  world.rect(520, 265, 120, 38).fill(0x35443f);
  world.rect(520, 265, 120, 38).stroke({ color: 0x8e9878, width: 3 });
  // Walkable path markers.
  world.moveTo(150, 330).lineTo(260, 330).lineTo(360, 230).lineTo(470, 230).lineTo(650, 110)
    .stroke({ color: 0xd7c88a, width: 3, alpha: 0.55 });
  // Exit platform.
  world.roundRect(610, 68, 82, 82, 10).fill(0x76643d);
  world.roundRect(610, 68, 82, 82, 10).stroke({ color: 0xe7d28d, width: 4 });
}

function drawPlayer() {
  player.clear();
  player.ellipse(state.x, state.y + 14, 15, 7).fill({ color: 0x101a18, alpha: 0.45 });
  player.roundRect(state.x - 10, state.y - 13, 20, 27, 5).fill(0x2f75c8);
  player.roundRect(state.x - 10, state.y - 13, 20, 27, 5).stroke({ color: 0xd8e7ff, width: 2 });
  player.circle(state.x, state.y - 18, 9).fill(0xf0c99a);
  player.circle(state.x + state.facing * 3, state.y - 19, 2).fill(0x26313c);
  player.rect(state.x - 8, state.y + 9, 7, 8).fill(0x493b32);
  player.rect(state.x + 2, state.y + 9, 7, 8).fill(0x493b32);
}

function drawEnemy() {
  enemy.clear();
  if (enemyHp <= 0) return;
  enemy.ellipse(470, 246, 18, 7).fill({ color: 0x101a18, alpha: 0.45 });
  enemy.roundRect(452, 211, 36, 32, 8).fill(0x9d493b);
  enemy.roundRect(452, 211, 36, 32, 8).stroke({ color: 0xf0b18b, width: 2 });
  enemy.circle(461, 220, 3).fill(0xffe7b0);
  enemy.circle(479, 220, 3).fill(0xffe7b0);
  enemy.rect(455, 198, 30, 5).fill(0x2b2524);
  enemy.rect(455, 198, 30 * (enemyHp / 3), 5).fill(0xe85d4d);
}

function drawGate() {
  gate.clear();
  gate.roundRect(630, 84, 42, 54, 5).fill(0x293a42);
  gate.roundRect(630, 84, 42, 54, 5).stroke({ color: completed ? 0x7be0a0 : 0xd7bd74, width: 4 });
  gate.circle(651, 111, 7).fill(completed ? 0x7be0a0 : 0xd7bd74);
}

function draw() {
  drawPlayer();
  drawEnemy();
  drawGate();
}

function updateUi() {
  ui.hp.textContent = `${playerHp} / 100`;
  ui.enemy.textContent = enemyHp > 0 ? `遗迹守卫 · ${enemyHp} HP` : "已击败";
  ui.progress.textContent = completed ? "100%" : `${Math.min(99, Math.round((routeIndex / route.length) * 100))}%`;
}

function resetDemo() {
  running = false;
  elapsed = 0;
  routeIndex = 0;
  attackElapsed = 0;
  enemyHp = 3;
  playerHp = 100;
  completed = false;
  state.x = route[0].x;
  state.y = route[0].y;
  state.facing = 1;
  logEl.replaceChildren();
  log("测试场景已重置：初始遗迹。");
  setStatus("已就绪", "等待开始自动演示");
  startButton.disabled = false;
  pauseButton.disabled = true;
  pauseButton.textContent = "暂停";
  updateUi();
  draw();
}

function moveToward(target, distance) {
  const dx = target.x - state.x;
  const dy = target.y - state.y;
  const length = Math.hypot(dx, dy);
  if (length < 2) {
    state.x = target.x;
    state.y = target.y;
    return true;
  }
  const step = Math.min(length, distance);
  state.x += (dx / length) * step;
  state.y += (dy / length) * step;
  if (Math.abs(dx) > 0.1) state.facing = dx > 0 ? 1 : -1;
  return length <= distance + 2;
}

function tick(ticker) {
  if (!running || !initialized || completed) return;
  const dt = Math.min(ticker.deltaMS / 1000, 0.05);
  elapsed += dt;

  if (routeIndex === 0 && elapsed > 0.3) {
    log("自动路线启动：离开初始位置。");
    routeIndex = 1;
  }

  if (routeIndex === 1) {
    if (moveToward(route[1], 90 * dt)) {
      routeIndex = 2;
      log("抵达遗迹通道，继续前进。");
    }
  } else if (routeIndex === 2) {
    if (moveToward(route[2], 90 * dt)) {
      routeIndex = 3;
      attackElapsed = 0;
      log("发现遗迹守卫，进入战斗。");
      setStatus("战斗中", "自动攻击遗迹守卫");
    }
  } else if (routeIndex === 3) {
    attackElapsed += dt;
    if (attackElapsed >= 0.8) {
      attackElapsed = 0;
      enemyHp -= 1;
      log(`发动攻击，守卫剩余生命：${enemyHp}。`);
      if (enemyHp <= 0) {
        routeIndex = 4;
        log("遗迹守卫已击败，通道安全。");
        setStatus("敌人已击败", "继续前往出口");
      }
    }
  } else if (routeIndex === 4) {
    if (moveToward(route[4], 105 * dt)) {
      routeIndex = 5;
      completed = true;
      running = false;
      log("抵达遗迹出口。");
      log("第一段场景演示完成（非原作通关）。");
      setStatus("演示目标完成", "角色、地图与自动运行已验证");
      startButton.disabled = true;
      pauseButton.disabled = true;
    }
  }

  updateUi();
  draw();
}

async function initialize() {
  try {
    await app.init({
      width: WIDTH,
      height: HEIGHT,
      backgroundColor: 0x263c35,
      antialias: false,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      preference: "webgl",
    });
    app.canvas.setAttribute("aria-label", "俯视角遗迹地图，显示自动移动的角色和敌人");
    app.canvas.className = "game-canvas";
    viewport.replaceChildren(app.canvas);
    app.stage.addChild(world, gate, enemy, player, effects);
    drawWorld();
    draw();
    app.ticker.add(tick);
    initialized = true;
    loadingEl?.remove();
    setStatus("游戏画面已加载", "PixiJS 8.6.6 · WebGL");
    log("PixiJS 8.6.6 初始化成功，游戏画布已创建。");
    log("地图、主角、敌人和出口已绘制。");
    startButton.disabled = false;
    pauseButton.disabled = true;
    restartButton.disabled = false;
    updateUi();
  } catch (error) {
    console.error(error);
    setStatus("游戏初始化失败", "请检查网络或浏览器 WebGL 支持");
    if (loadingEl) loadingEl.textContent = "游戏画面加载失败，请检查网络连接及浏览器控制台。";
    log(`初始化失败：${error.message}`);
  }
}

startButton.addEventListener("click", () => {
  if (!initialized || completed) return;
  running = true;
  startButton.disabled = true;
  pauseButton.disabled = false;
  setStatus("自动运行中", "角色正在执行预设路线");
  log("开始自动演示。");
});

pauseButton.addEventListener("click", () => {
  if (!running) {
    running = true;
    pauseButton.textContent = "暂停";
    setStatus("自动运行中", "继续执行当前路线");
    log("继续运行。");
  } else {
    running = false;
    pauseButton.textContent = "继续";
    setStatus("已暂停", "当前状态已保留");
    log("演示已暂停。");
  }
});

restartButton.addEventListener("click", () => {
  resetDemo();
});

resetDemo();
initialize();
