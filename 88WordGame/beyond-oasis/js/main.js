import { Application, Graphics } from "https://cdn.jsdelivr.net/npm/pixi.js@8.6.6/dist/pixi.mjs";

const WIDTH = 800;
const HEIGHT = 440;
const PLAYER_RADIUS = 11;
const MOVE_SPEED = 165;
const GRID_SIZE = 20;
const GRID_COLS = 38;
const GRID_ROWS = 20;
const params = new URLSearchParams(location.search);
const testMode = params.get("test") || "";
const viewport = document.querySelector("#game-viewport");
const statusEl = document.querySelector("#runtime-status");
const detailEl = document.querySelector("#runtime-detail");
const loadingEl = document.querySelector("#loading-message");
const logEl = document.querySelector("#event-log");
const startButton = document.querySelector("#start-button");
const pauseButton = document.querySelector("#pause-button");
const restartButton = document.querySelector("#restart-button");
const movementTestButton = document.querySelector("#movement-test-button");
const pathTestButton = document.querySelector("#path-test-button");

const ui = {
  hp: document.querySelector("#hp-value"),
  enemy: document.querySelector("#enemy-value"),
  progress: document.querySelector("#progress-value"),
  region: document.querySelector("#region-value"),
};

const app = new Application();
let initialized = false;
let running = false;
let routeIndex = 0;
let attackElapsed = 0;
let enemyHp = 3;
let playerHp = 100;
let completed = false;
let collisionNotice = "";
let currentPath = [];
let pathCursor = 0;
let pathGoal = null;
let manualDestination = null;

const route = [
  { x: 150, y: 330, label: "离开起点" },
  { x: 260, y: 330, label: "沿遗迹通道前进" },
  { x: 360, y: 230, label: "接近守卫" },
  { x: 470, y: 230, label: "击败守卫" },
  { x: 650, y: 110, label: "前往出口" },
];
const obstacles = [
  { x: 270, y: 70, width: 42, height: 112, name: "北侧遗迹墙" },
  { x: 520, y: 265, width: 120, height: 38, name: "东侧石墙" },
];
const worldBounds = { left: 20, top: 20, right: WIDTH - 20, bottom: HEIGHT - 20 };
const keys = new Set();

const world = new Graphics();
const pathGraphic = new Graphics();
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
  const nx = Math.max(rect.x, Math.min(x, rect.x + rect.width));
  const ny = Math.max(rect.y, Math.min(y, rect.y + rect.height));
  return (x - nx) ** 2 + (y - ny) ** 2 < radius ** 2;
}
function canOccupy(x, y) {
  if (x - PLAYER_RADIUS < worldBounds.left || x + PLAYER_RADIUS > worldBounds.right ||
      y - PLAYER_RADIUS < worldBounds.top || y + PLAYER_RADIUS > worldBounds.bottom) return false;
  return !obstacles.some(rect => circleHitsRect(x, y, PLAYER_RADIUS, rect));
}
function moveBy(dx, dy) {
  let moved = false;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
  const sx = dx / steps;
  const sy = dy / steps;
  for (let i = 0; i < steps; i += 1) {
    if (sx && canOccupy(state.x + sx, state.y)) { state.x += sx; moved = true; }
    else if (sx) collisionNotice = "横向移动被墙体阻挡";
    if (sy && canOccupy(state.x, state.y + sy)) { state.y += sy; moved = true; }
    else if (sy) collisionNotice = "纵向移动被墙体阻挡";
  }
  if (Math.abs(dx) > 0.01) state.facing = dx > 0 ? 1 : -1;
  return moved;
}

// A* runs on a 20px grid. Every candidate cell is checked against the same
// circle-vs-rectangle collision model used by real-time movement.
function cellCenter(col, row) {
  return { x: 30 + col * GRID_SIZE, y: 30 + row * GRID_SIZE };
}
function worldToCell(x, y) {
  return {
    col: Math.max(0, Math.min(GRID_COLS - 1, Math.round((x - 30) / GRID_SIZE))),
    row: Math.max(0, Math.min(GRID_ROWS - 1, Math.round((y - 30) / GRID_SIZE))),
  };
}
function cellKey(col, row) { return row * GRID_COLS + col; }
function cellWalkable(col, row) {
  if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) return false;
  const p = cellCenter(col, row);
  return canOccupy(p.x, p.y);
}
function nearestWalkableCell(cell) {
  if (cellWalkable(cell.col, cell.row)) return cell;
  for (let radius = 1; radius < Math.max(GRID_COLS, GRID_ROWS); radius += 1) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const candidate = { col: cell.col + dx, row: cell.row + dy };
        if (cellWalkable(candidate.col, candidate.row)) return candidate;
      }
    }
  }
  return null;
}
function heuristic(a, b) {
  const dx = Math.abs(a.col - b.col);
  const dy = Math.abs(a.row - b.row);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}
function findPath(startPoint, targetPoint) {
  const start = nearestWalkableCell(worldToCell(startPoint.x, startPoint.y));
  const goal = nearestWalkableCell(worldToCell(targetPoint.x, targetPoint.y));
  if (!start || !goal) return null;
  const startKey = cellKey(start.col, start.row);
  const goalKey = cellKey(goal.col, goal.row);
  const open = new Map([[startKey, { ...start, g: 0, f: heuristic(start, goal) }]]);
  const cameFrom = new Map();
  const gScore = new Map([[startKey, 0]]);
  const closed = new Set();
  const directions = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
    [-1, -1], [1, -1], [-1, 1], [1, 1],
  ];

  while (open.size) {
    let currentKey = null;
    let current = null;
    for (const [key, node] of open) {
      if (!current || node.f < current.f) { current = node; currentKey = key; }
    }
    if (currentKey === goalKey) {
      const cells = [current];
      let key = currentKey;
      while (cameFrom.has(key)) {
        key = cameFrom.get(key);
        const row = Math.floor(key / GRID_COLS);
        const col = key % GRID_COLS;
        cells.push({ col, row });
      }
      cells.reverse();
      const points = cells.map(cell => cellCenter(cell.col, cell.row));
      if (canOccupy(targetPoint.x, targetPoint.y)) points.push({ x: targetPoint.x, y: targetPoint.y });
      return points;
    }
    open.delete(currentKey);
    closed.add(currentKey);

    for (const [dx, dy] of directions) {
      const col = current.col + dx;
      const row = current.row + dy;
      const key = cellKey(col, row);
      if (closed.has(key) || !cellWalkable(col, row)) continue;
      // Prevent diagonal corner cutting between two blocked orthogonal cells.
      if (dx && dy && (!cellWalkable(current.col + dx, current.row) ||
                       !cellWalkable(current.col, current.row + dy))) continue;
      const stepCost = dx && dy ? Math.SQRT2 : 1;
      const tentative = current.g + stepCost;
      if (tentative >= (gScore.get(key) ?? Infinity)) continue;
      cameFrom.set(key, currentKey);
      gScore.set(key, tentative);
      open.set(key, { col, row, g: tentative, f: tentative + heuristic({ col, row }, goal) });
    }
  }
  return null;
}
function setPathTo(target, label = "目标") {
  currentPath = findPath(state, target) || [];
  pathCursor = 0;
  pathGoal = target;
  if (!currentPath.length) {
    log(`寻路失败：无法到达${label}。`);
    setStatus("寻路失败", `无法到达：${label}`);
    return false;
  }
  drawPath();
  log(`A* 已找到到达${label}的路线，共 ${currentPath.length} 个路径点。`);
  return true;
}
function drawPath() {
  pathGraphic.clear();
  if (!currentPath.length) return;
  pathGraphic.moveTo(state.x, state.y);
  for (let i = pathCursor; i < currentPath.length; i += 1) {
    pathGraphic.lineTo(currentPath[i].x, currentPath[i].y);
  }
  pathGraphic.stroke({ color: 0x8bd8ff, width: 3, alpha: 0.85 });
  if (pathGoal) {
    pathGraphic.circle(pathGoal.x, pathGoal.y, 8).fill({ color: 0xf0d47d, alpha: 0.9 });
  }
}
function followPath(dt, speed = MOVE_SPEED) {
  if (pathCursor >= currentPath.length) return true;
  let remaining = speed * dt;
  while (remaining > 0 && pathCursor < currentPath.length) {
    const point = currentPath[pathCursor];
    const dx = point.x - state.x;
    const dy = point.y - state.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 2) { pathCursor += 1; continue; }
    const step = Math.min(distance, remaining);
    moveBy(dx / distance * step, dy / distance * step);
    remaining -= step;
    if (Math.hypot(point.x - state.x, point.y - state.y) < 2) pathCursor += 1;
    else break;
  }
  drawPath();
  return pathCursor >= currentPath.length;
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
  if (testMode === "movement") player.circle(state.x, state.y, PLAYER_RADIUS + 4)
    .stroke({ color: 0x8bd8ff, width: 1, alpha: 0.65 });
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
function draw() { drawPlayer(); drawEnemy(); drawGate(); }
function updateUi() {
  ui.hp.textContent = `${playerHp} / 100`;
  ui.enemy.textContent = enemyHp > 0 ? `遗迹守卫 · ${enemyHp} HP` : "已击败";
  ui.progress.textContent = testMode === "pathfinding" ? "寻路测试" : testMode === "movement" ? "移动测试" :
    completed ? "100%" : `${Math.min(99, Math.round((routeIndex / route.length) * 100))}%`;
  ui.region.textContent = testMode ? "路径测试场" : "初始遗迹";
}
function resetDemo() {
  running = false;
  routeIndex = 0;
  attackElapsed = 0;
  enemyHp = 3;
  playerHp = 100;
  completed = false;
  collisionNotice = "";
  currentPath = [];
  pathCursor = 0;
  pathGoal = null;
  manualDestination = null;
  state.x = testMode ? 150 : route[0].x;
  state.y = testMode ? 330 : route[0].y;
  state.facing = 1;
  logEl.replaceChildren();
  if (testMode === "movement") {
    log("独立移动测试：使用方向键或 WASD 移动，尝试接触墙体。");
    setStatus("移动/碰撞测试模式", "方向键 / WASD 控制角色");
    startButton.disabled = true;
    pauseButton.disabled = true;
  } else if (testMode === "pathfinding") {
    log("独立 A* 寻路测试：点击地图任意可到达位置，角色将自动绕开墙体。");
    setStatus("A* 寻路测试模式", "点击地图设置目的地");
    startButton.disabled = true;
    pauseButton.disabled = true;
  } else {
    log("自动演示已重置：初始遗迹。");
    setStatus("已就绪", "A* 自动寻路已启用");
    startButton.disabled = false;
    pauseButton.disabled = true;
  }
  pauseButton.textContent = "暂停";
  updateUi();
  drawPath();
  draw();
}
function updateManualMovement(dt) {
  let dx = 0; let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("a")) dx -= 1;
  if (keys.has("ArrowRight") || keys.has("d")) dx += 1;
  if (keys.has("ArrowUp") || keys.has("w")) dy -= 1;
  if (keys.has("ArrowDown") || keys.has("s")) dy += 1;
  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    moveBy(dx / length * MOVE_SPEED * dt, dy / length * MOVE_SPEED * dt);
  }
  if (collisionNotice) {
    if (statusEl.textContent !== "碰撞检测：墙体阻挡") log(collisionNotice);
    setStatus("碰撞检测：墙体阻挡", "角色没有穿过障碍物");
    collisionNotice = "";
  } else if (statusEl.textContent === "碰撞检测：墙体阻挡") {
    setStatus("移动/碰撞测试模式", "角色可移动，障碍物阻挡有效");
  }
}
function updateAutoDemo(dt) {
  if (!running || completed) return;
  if (routeIndex === 0) {
    routeIndex = 1;
    if (!setPathTo(route[1], route[1].label)) { running = false; return; }
  }
  if (routeIndex === 1 && followPath(dt, 90)) {
    routeIndex = 2;
    setPathTo(route[2], route[2].label);
    log("抵达遗迹通道，正在重新规划路线。");
  } else if (routeIndex === 2 && followPath(dt, 90)) {
    routeIndex = 3;
    attackElapsed = 0;
    currentPath = [];
    drawPath();
    log("发现遗迹守卫，进入战斗。");
    setStatus("战斗中", "自动攻击遗迹守卫");
  } else if (routeIndex === 3) {
    attackElapsed += dt;
    if (attackElapsed >= 0.8) {
      attackElapsed = 0;
      enemyHp -= 1;
      log(`发动攻击，守卫剩余生命：${enemyHp}。`);
      if (enemyHp <= 0) {
        routeIndex = 4;
        setPathTo(route[4], route[4].label);
        log("遗迹守卫已击败，正在规划前往出口的路线。");
        setStatus("敌人已击败", "A* 正在计算出口路线");
      }
    }
  } else if (routeIndex === 4 && followPath(dt, 105)) {
    routeIndex = 5;
    completed = true;
    running = false;
    currentPath = [];
    drawPath();
    log("抵达遗迹出口。");
    log("第一段场景演示完成（非原作通关）。");
    setStatus("演示目标完成", "自动寻路、移动和基础碰撞检测已运行");
    startButton.disabled = true;
    pauseButton.disabled = true;
  }
}
function tick(ticker) {
  if (!initialized) return;
  const dt = Math.min(ticker.deltaMS / 1000, 0.05);
  if (testMode === "movement") updateManualMovement(dt);
  else if (testMode === "pathfinding") {
    if (manualDestination && currentPath.length) {
      if (followPath(dt, MOVE_SPEED)) {
        manualDestination = null;
        setStatus("已到达目的地", "A* 路线执行完成");
        log("角色已抵达所选目的地。");
      }
    }
  } else updateAutoDemo(dt);
  updateUi();
  draw();
}
function handlePathTestClick(event) {
  if (testMode !== "pathfinding" || !initialized) return;
  const rect = app.canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * WIDTH;
  const y = (event.clientY - rect.top) / rect.height * HEIGHT;
  const destination = { x, y };
  if (!canOccupy(x, y)) {
    log("所选位置在墙体或地图边界内，请选择可通行区域。");
    setStatus("目标位置不可到达", "请点击空地");
    return;
  }
  manualDestination = destination;
  if (setPathTo(destination, "点击位置")) {
    setStatus("已规划路线", "角色正在自动绕障碍物前进");
  }
}
async function initialize() {
  try {
    await app.init({
      width: WIDTH, height: HEIGHT, backgroundColor: 0x263c35,
      antialias: false, autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2), preference: "webgl",
    });
    app.canvas.setAttribute("aria-label", "俯视角遗迹地图，显示角色、敌人与 A* 自动寻路路径");
    app.canvas.className = "game-canvas";
    viewport.replaceChildren(app.canvas);
    app.stage.addChild(world, pathGraphic, gate, enemy, player, effects);
    drawWorld();
    draw();
    app.canvas.addEventListener("pointerdown", handlePathTestClick);
    app.ticker.add(tick);
    initialized = true;
    loadingEl?.remove();
    const modeLabel = testMode === "movement" ? "移动/碰撞测试模式" :
      testMode === "pathfinding" ? "A* 寻路测试模式" : "游戏画面已加载";
    setStatus(modeLabel, "PixiJS 8.6.6 · A* 八方向网格寻路");
    log("PixiJS 初始化成功，A* 寻路系统已加载。");
    log("地图障碍与角色碰撞共用同一套通行判断。");
    startButton.disabled = Boolean(testMode);
    pauseButton.disabled = true;
    restartButton.disabled = false;
    movementTestButton.disabled = false;
    pathTestButton.disabled = false;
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
  setStatus("自动运行中", "A* 正在规划路线");
  log("开始自动演示，路径由 A* 根据地图障碍实时计算。");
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
    setStatus("已暂停", "当前路径与角色状态已保留");
    log("演示已暂停。");
  }
});
restartButton.addEventListener("click", resetDemo);
movementTestButton.addEventListener("click", () => { location.href = `${location.pathname}?test=movement`; });
pathTestButton.addEventListener("click", () => { location.href = `${location.pathname}?test=pathfinding`; });
resetDemo();
initialize();
