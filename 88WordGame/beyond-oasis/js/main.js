import { Application, Graphics } from "https://cdn.jsdelivr.net/npm/pixi.js@8.6.6/dist/pixi.mjs";

const WIDTH = 800;
const HEIGHT = 440;
const PLAYER_RADIUS = 11;
const MOVE_SPEED = 165;
const viewport = document.querySelector("#game-viewport");
const statusEl = document.querySelector("#runtime-status");
const detailEl = document.querySelector("#runtime-detail");
const loadingEl = document.querySelector("#loading-message");
const logEl = document.querySelector("#event-log");
const startButton = document.querySelector("#start-button");
const pauseButton = document.querySelector("#pause-button");
const restartButton = document.querySelector("#restart-button");
const movementTestButton = document.querySelector("#movement-test-button");

const ui = {
  hp: document.querySelector("#hp-value"),
  enemy: document.querySelector("#enemy-value"),
  progress: document.querySelector("#progress-value"),
  region: document.querySelector("#region-value"),
};

const app = new Application();
let initialized = false;
let running = false;
let testMode = new URLSearchParams(location.search).get("test") === "movement";
let routeIndex = 0;
let attackElapsed = 0;
let enemyHp = 3;
let playerHp = 100;
let completed = false;
let collisionNotice = "";

const route = [
  { x: 150, y: 330, label: "离开起点" },
  { x: 260, y: 330, label: "沿遗迹通道前进" },
  { x: 360, y: 230, label: "接近守卫" },
  { x: 470, y: 230, label: "击败守卫" },
  { x: 650, y: 110, label: "前往出口" },
];

// World collision data uses the same rectangles as the visible ruin walls.
const obstacles = [
  { x: 270, y: 70, width: 42, height: 112, name: "北侧遗迹墙" },
  { x: 520, y: 265, width: 120, height: 38, name: "东侧石墙" },
];
const worldBounds = { left: 20, top: 20, right: WIDTH - 20, bottom: HEIGHT - 20 };
const keys = new Set();

const world = new Graphics();
const player = new Graphics();
const enemy = new Graphics();
const gate = new Graphics();
const effects = new Graphics();
const state = { x: route[0].x, y: route[0].y, facing: 1 };

function log(message) {
  const item = document.createElement("li");
  item.textContent = message;
  logEl.prepend(item);
  while (logEl.children.length > 8) logEl.lastElementChild.remove();
}

function setStatus(message, detail = "") {
  statusEl.textContent = message;
  detailEl.textContent = detail;
}

function circleHitsRect(x, y, radius, rect) {
  const nearestX = Math.max(rect.x, Math.min(x, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(y, rect.y + rect.height));
  const dx = x - nearestX;
  const dy = y - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

function canOccupy(x, y) {
  if (
    x - PLAYER_RADIUS < worldBounds.left ||
    x + PLAYER_RADIUS > worldBounds.right ||
    y - PLAYER_RADIUS < worldBounds.top ||
    y + PLAYER_RADIUS > worldBounds.bottom
  ) return false;
  return !obstacles.some(rect => circleHitsRect(x, y, PLAYER_RADIUS, rect));
}

// Axis-separated movement allows the player to slide along a wall instead of sticking.
function moveBy(dx, dy) {
  let moved = false;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
  const stepX = dx / steps;
  const stepY = dy / steps;

  for (let i = 0; i < steps; i += 1) {
    if (stepX !== 0 && canOccupy(state.x + stepX, state.y)) {
      state.x += stepX;
      moved = true;
    } else if (stepX !== 0) {
      collisionNotice = "横向移动被墙体阻挡";
    }
    if (stepY !== 0 && canOccupy(state.x, state.y + stepY)) {
      state.y += stepY;
      moved = true;
    } else if (stepY !== 0) {
      collisionNotice = "纵向移动被墙体阻挡";
    }
  }
  if (Math.abs(dx) > 0.01) state.facing = dx > 0 ? 1 : -1;
  return moved;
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
  moveBy((dx / length) * step, (dy / length) * step);
  return Math.hypot(target.x - state.x, target.y - state.y) < 3;
}

function drawWorld() {
  world.clear();
  world.rect(0, 0, WIDTH, HEIGHT).fill(0x263c35);
  for (let y = 20; y < HEIGHT; y += 40) {
    for (let x = 20; x < WIDTH; x += 40) {
      world.rect(x, y, 38, 38).fill(((x / 40 + y / 40) % 2) ? 0x52634e : 0x596b53);
    }
  }
  world.rect(8, 8, WIDTH - 16, HEIGHT - 16).stroke({ color: 0xb4a77c, width: 12 });
  for (const rect of obstacles) {
    world.rect(rect.x, rect.y, rect.width, rect.height).fill(0x35443f);
    world.rect(rect.x, rect.y, rect.width, rect.height).stroke({ color: 0x8e9878, width: 3 });
  }
  world.moveTo(150, 330).lineTo(260, 330).lineTo(360, 230).lineTo(470, 230).lineTo(650, 110)
    .stroke({ color: 0xd7c88a, width: 3, alpha: 0.55 });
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
  if (testMode) {
    player.circle(state.x, state.y, PLAYER_RADIUS + 4)
      .stroke({ color: 0x8bd8ff, width: 1, alpha: 0.65 });
  }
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
  ui.progress.textContent = testMode ? "移动测试" : completed ? "100%" : `${Math.min(99, Math.round((routeIndex / route.length) * 100))}%`;
  ui.region.textContent = testMode ? "碰撞测试场" : "初始遗迹";
}

function resetDemo() {
  running = false;
  routeIndex = 0;
  attackElapsed = 0;
  enemyHp = 3;
  playerHp = 100;
  completed = false;
  collisionNotice = "";
  state.x = testMode ? 480 : route[0].x;
  state.y = testMode ? 284 : route[0].y;
  state.facing = 1;
  logEl.replaceChildren();
  if (testMode) {
    log("独立移动测试已重置。使用方向键或 WASD 移动。");
    log("测试目标：尝试穿过东侧石墙，角色应被阻挡。");
    setStatus("移动/碰撞测试模式", "手动控制 · 墙体与地图边界检测");
    startButton.disabled = true;
    pauseButton.disabled = true;
  } else {
    log("自动演示已重置：初始遗迹。");
    setStatus("已就绪", "等待开始自动演示");
    startButton.disabled = false;
    pauseButton.disabled = true;
  }
  pauseButton.textContent = "暂停";
  updateUi();
  draw();
}

function updateManualMovement(dt) {
  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("a")) dx -= 1;
  if (keys.has("ArrowRight") || keys.has("d")) dx += 1;
  if (keys.has("ArrowUp") || keys.has("w")) dy -= 1;
  if (keys.has("ArrowDown") || keys.has("s")) dy += 1;
  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    moveBy((dx / length) * MOVE_SPEED * dt, (dy / length) * MOVE_SPEED * dt);
  }
  if (collisionNotice) {
    if (statusEl.textContent !== "碰撞检测：墙体阻挡") {
      log(collisionNotice);
    }
    setStatus("碰撞检测：墙体阻挡", "角色没有穿过障碍物");
    collisionNotice = "";
  } else if (statusEl.textContent === "碰撞检测：墙体阻挡") {
    setStatus("移动/碰撞测试模式", "角色可移动，障碍物阻挡有效");
  }
}

function tick(ticker) {
  if (!initialized) return;
  const dt = Math.min(ticker.deltaMS / 1000, 0.05);
  if (testMode) {
    updateManualMovement(dt);
    draw();
    return;
  }
  if (!running || completed) return;

  if (routeIndex === 0) routeIndex = 1;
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
      setStatus("演示目标完成", "角色移动与基础碰撞检测已启用");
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
    app.canvas.setAttribute("aria-label", "俯视角遗迹地图，显示可移动角色、敌人与障碍物");
    app.canvas.className = "game-canvas";
    viewport.replaceChildren(app.canvas);
    app.stage.addChild(world, gate, enemy, player, effects);
    drawWorld();
    draw();
    app.ticker.add(tick);
    initialized = true;
    loadingEl?.remove();
    setStatus(testMode ? "移动/碰撞测试模式" : "游戏画面已加载", testMode ? "方向键 / WASD 控制角色" : "PixiJS 8.6.6 · 碰撞检测已启用");
    log("PixiJS 初始化成功，游戏画布已创建。");
    log("角色移动系统与墙体碰撞检测已加载。");
    startButton.disabled = testMode;
    pauseButton.disabled = true;
    restartButton.disabled = false;
    movementTestButton.disabled = false;
    updateUi();
  } catch (error) {
    console.error(error);
    setStatus("游戏初始化失败", "请检查网络或浏览器 WebGL 支持");
    if (loadingEl) loadingEl.textContent = "游戏画面加载失败，请检查网络连接及浏览器控制台。";
    log(`初始化失败：${error.message}`);
  }
}

window.addEventListener("keydown", event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(key)) event.preventDefault();
  keys.add(key);
});
window.addEventListener("keyup", event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
});
window.addEventListener("blur", () => keys.clear());

startButton.addEventListener("click", () => {
  if (!initialized || completed || testMode) return;
  running = true;
  startButton.disabled = true;
  pauseButton.disabled = false;
  setStatus("自动运行中", "角色正在执行预设路线");
  log("开始自动演示。");
});

pauseButton.addEventListener("click", () => {
  if (testMode) return;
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

restartButton.addEventListener("click", resetDemo);
movementTestButton.addEventListener("click", () => {
  location.href = `${location.pathname}?test=movement`;
});

resetDemo();
initialize();
