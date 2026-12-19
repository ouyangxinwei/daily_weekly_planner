import { Application, Graphics } from "https://cdn.jsdelivr.net/npm/pixi.js@8.6.6/dist/pixi.mjs";
import { createNavigation } from "./core/navigation.js";

const WIDTH = 800;
const HEIGHT = 440;
const PLAYER_RADIUS = 11;
const MOVE_SPEED = 165;
const GRID_SIZE = 20;
const GRID_COLS = 38;
const GRID_ROWS = 20;
const params = new URLSearchParams(location.search);
const testMode = params.get("test") || "";
const checkpointId = params.get("checkpoint") || "";
const regionId = params.get("region") || "";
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
const combatTestButton = document.querySelector("#combat-test-button");
const checkpointEntryButton = document.querySelector("#checkpoint-entry-button");
const checkpointButtons = [...document.querySelectorAll("[data-checkpoint]")];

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
let keyCollected = false;
let gateUnlocked = false;
let enemyAttackTimer = 0;
let playerInvulnerable = 0;
let attackFlash = 0;
let enemyFlash = 0;
let loadedCheckpoint = null;
let demoStartedAt = 0;
let demoElapsedMs = 0;
let demoStepId = "idle";
let demoStepResults = [];
let demoFailure = "";

const DEMO_TARGET_MS = 5 * 60 * 1000;
const DEMO_STEPS = [
  { id: "initialize", label: "新游戏初始化", success: "角色满血、敌人存活、背包为空、出口锁定" },
  { id: "travel", label: "A* 自动寻路", success: "角色抵达守卫附近，未穿越障碍" },
  { id: "combat", label: "战斗与生命值检查", success: "守卫 HP 降为 0，角色仍存活" },
  { id: "item", label: "拾取关键道具", success: "遗迹钥匙进入背包" },
  { id: "gate", label: "检查并解锁出口", success: "持有钥匙且出口解锁" },
  { id: "finish", label: "抵达终点并验收", success: "角色存活、敌人击败、钥匙持有、出口解锁、抵达终点" },
];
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
const itemGraphic = new Graphics();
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
const nav = createNavigation({
  bounds: worldBounds, obstacles, radius: PLAYER_RADIUS,
  gridSize: GRID_SIZE, origin: 30, cols: GRID_COLS, rows: GRID_ROWS,
});
const canOccupy = nav.canOccupy;
const findPath = nav.findPath;
function moveBy(dx, dy) {
  const result = nav.moveActor(state, dx, dy);
  if (result.blocked === "x") collisionNotice = "横向移动被墙体阻挡";
  else if (result.blocked === "y") collisionNotice = "纵向移动被墙体阻挡";
  return result.moved;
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
  pathCursor = nav.stepAlongPath(state, currentPath, pathCursor, dt, speed, moveBy);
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
  world.roundRect(532, 166, 34, 28, 5).fill(0x5b4931);
  world.roundRect(532, 166, 34, 28, 5).stroke({ color: 0xb7a276, width: 2 });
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
  gate.roundRect(630, 84, 42, 54, 5).stroke({ color: gateUnlocked ? 0x7be0a0 : 0xd7bd74, width: 4 });
  gate.circle(651, 111, 7).fill(gateUnlocked ? 0x7be0a0 : 0xd7bd74);
}
function drawItems() {
  itemGraphic.clear();
  if (!keyCollected) {
    itemGraphic.circle(549, 179, 7).stroke({ color: 0xffdf70, width: 3 });
    itemGraphic.moveTo(556, 179).lineTo(567, 179).lineTo(567, 184).stroke({ color: 0xffdf70, width: 3 });
    itemGraphic.circle(549, 179, 2).fill(0xffdf70);
  }
  if (attackFlash > 0) {
    itemGraphic.arc(state.x + state.facing * 18, state.y - 2, 27, -1.1, 1.1).stroke({ color: 0xffedaa, width: 5, alpha: 0.9 });
  }
  if (enemyFlash > 0 && enemyHp > 0) itemGraphic.circle(470, 225, 25).stroke({ color: 0xffffff, width: 3, alpha: 0.9 });
}
function draw() { drawPlayer(); drawEnemy(); drawGate(); drawItems(); }
function updateDemoRuntime() {
  const runtime = document.querySelector("#demo-runtime");
  if (!runtime) return;
  const elapsed = demoStartedAt ? Math.max(0, performance.now() - demoStartedAt) : demoElapsedMs;
  const seconds = Math.floor(elapsed / 1000);
  const time = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const step = DEMO_STEPS.find(item => item.id === demoStepId);
  runtime.textContent = `标准范本 · ${time} / 目标 05:00 · ${demoStepResults.length}/${DEMO_STEPS.length} 项通过 · ${step ? step.label : "尚未开始"}`;
}
function recordDemoStep(id, detail) {
  if (demoStepResults.some(item => item.id === id)) return;
  demoStepResults.push({ id, detail, elapsedMs: demoStartedAt ? performance.now() - demoStartedAt : 0 });
  demoStepId = id;
  log(`范本步骤通过：${DEMO_STEPS.find(item => item.id === id)?.label || id}。${detail}`);
  updateDemoRuntime();
}
function failDemo(reason) {
  demoFailure = reason;
  running = false;
  setStatus("标准范本未通过", reason);
  log(`范本失败：${reason}。可点击重新开始，从新游戏状态重试。`);
  updateDemoRuntime();
}
function validateDemoCompletion() {
  const atExit = Math.hypot(651 - state.x, 111 - state.y) < 58;
  const checks = { enemyDefeated: enemyHp === 0, keyInInventory: keyCollected, gateUnlocked, playerAlive: playerHp > 0, reachedExit: atExit };
  const failed = Object.entries(checks).filter(([, passed]) => !passed).map(([name]) => name);
  if (failed.length) { failDemo(`最终状态验证未通过：${failed.join("、")}`); return false; }
  recordDemoStep("finish", "所有最终状态条件均已满足。");
  completed = true; running = false; currentPath = []; drawPath();
  setStatus("标准范本验收通过", "从新游戏状态完成移动、战斗、拾取、解锁和终点验证");
  log("标准范本完成：最终状态验证全部通过。此结果仅代表当前原型演示，不代表原作通关。");
  startButton.disabled = true; pauseButton.disabled = true; updateDemoRuntime();
  return true;
}
function updateUi() {
  ui.hp.textContent = `${playerHp} / 100`;
  ui.enemy.textContent = enemyHp > 0 ? `遗迹守卫 · ${enemyHp} HP` : "已击败";
  ui.progress.textContent = testMode === "pathfinding" ? "寻路测试" : testMode === "movement" ? "移动测试" :
    testMode === "combat" ? "战斗/交互测试" : completed ? "100%" : `${Math.min(99, Math.round((routeIndex / 6) * 100))}%`;
  ui.region.textContent = testMode ? "战斗测试场" : "初始遗迹";
  const inventory = document.querySelector("#inventory-value");
  if (inventory) inventory.textContent = keyCollected ? "遗迹钥匙" : "空";
  updateDemoRuntime();
}

const CHECKPOINTS = {
  start: { label:"起点 / 新游戏", x:150,y:330,facing:1,playerHp:100,enemyHp:3,keyCollected:false,gateUnlocked:false,routeIndex:0,completed:false,status:"起点检查点",detail:"新游戏初始状态" },
  enemy_ready: { label:"战斗前：守卫附近",x:420,y:250,facing:1,playerHp:100,enemyHp:3,keyCollected:false,gateUnlocked:false,routeIndex:3,completed:false,status:"战斗前检查点",detail:"守卫满血，角色满血" },
  enemy_low: { label:"战斗中：守卫剩余 1 HP",x:420,y:250,facing:1,playerHp:70,enemyHp:1,keyCollected:false,gateUnlocked:false,routeIndex:3,completed:false,status:"战斗中检查点",detail:"守卫剩余 1 HP，角色剩余 70 HP" },
  key_obtained: { label:"已取得钥匙",x:580,y:178,facing:1,playerHp:80,enemyHp:0,keyCollected:true,gateUnlocked:false,routeIndex:5,completed:false,status:"钥匙检查点",detail:"钥匙已在背包，出口仍锁定" },
  gate_unlocked: { label:"出口已解锁",x:600,y:111,facing:1,playerHp:80,enemyHp:0,keyCollected:true,gateUnlocked:true,routeIndex:5,completed:false,status:"出口解锁检查点",detail:"持有钥匙，出口已解锁" },
  completed: { label:"演示完成",x:651,y:111,facing:1,playerHp:80,enemyHp:0,keyCollected:true,gateUnlocked:true,routeIndex:6,completed:true,status:"演示完成检查点",detail:"终点状态已达成" }
};
function loadCheckpoint(id) {
  const cp=CHECKPOINTS[id];
  if(!cp){log(`未知检查点：${id}`);setStatus("检查点不存在",id);return false;}
  running=false;routeIndex=cp.routeIndex;attackElapsed=0;enemyAttackTimer=0;
  playerInvulnerable=0;attackFlash=0;enemyFlash=0;
  playerHp=cp.playerHp;enemyHp=cp.enemyHp;keyCollected=cp.keyCollected;
  gateUnlocked=cp.gateUnlocked;completed=cp.completed;
  state.x=cp.x;state.y=cp.y;state.facing=cp.facing;
  currentPath=[];pathCursor=0;pathGoal=null;manualDestination=null;collisionNotice="";
  loadedCheckpoint=id;demoStartedAt=0;demoElapsedMs=0;demoStepResults=[];demoStepId="idle";demoFailure="";logEl.replaceChildren();
  log(`已加载检查点：${cp.label}。`);
  log("这是开发测试状态，不是玩家存档。");
  setStatus(cp.status,cp.detail);startButton.disabled=true;pauseButton.disabled=true;
  updateUi();drawPath();draw();
  checkpointButtons.forEach(b=>b.classList.toggle("active-checkpoint",b.dataset.checkpoint===id));
  return true;
}

function resetDemo() {
  running = false;
  demoStartedAt = 0; demoElapsedMs = 0; demoStepId = "idle"; demoStepResults = []; demoFailure = "";
  routeIndex = 0;
  attackElapsed = 0;
  enemyAttackTimer = 0;
  playerInvulnerable = 0;
  attackFlash = 0;
  enemyFlash = 0;
  enemyHp = 3;
  playerHp = 100;
  keyCollected = false;
  gateUnlocked = false;
  completed = false;
  collisionNotice = "";
  currentPath = [];
  pathCursor = 0;
  pathGoal = null;
  manualDestination = null;
  state.x = testMode === "combat" ? 420 : testMode ? 150 : route[0].x;
  state.y = testMode === "combat" ? 250 : testMode ? 330 : route[0].y;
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
  } else if (testMode === "combat") {
    log("战斗/交互测试：靠近守卫按空格攻击；靠近钥匙或出口按 E 互动。");
    setStatus("战斗/交互测试模式", "WASD 移动 · 空格攻击 · E 互动");
    startButton.disabled = true;
    pauseButton.disabled = true;
  } else if (testMode === "checkpoint") {
    log("检查点测试模式：选择下方状态直接加载。");
    setStatus("检查点测试模式", "可直接复现指定游戏状态");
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

function attack() {
  if (enemyHp <= 0) { log("附近没有存活的敌人。"); return; }
  const dx = 470 - state.x;
  const dy = 226 - state.y;
  const distance = Math.hypot(dx, dy);
  const inFront = dx * state.facing >= -8;
  if (distance > 62 || !inFront) {
    setStatus("攻击未命中", "靠近敌人并面向敌人后按空格");
    return;
  }
  enemyHp = Math.max(0, enemyHp - 1);
  enemyFlash = 0.16;
  attackFlash = 0.18;
  log(`攻击命中！遗迹守卫剩余生命：${enemyHp}。`);
  setStatus(enemyHp ? "攻击命中" : "敌人已击败", enemyHp ? `守卫剩余 ${enemyHp} HP` : "道路已清理");
  if (enemyHp === 0) log("遗迹守卫倒下，钥匙与出口路线现已可用。");
}
function enemyAttack(dt) {
  if (enemyHp <= 0 || completed) return;
  const distance = Math.hypot(470 - state.x, 226 - state.y);
  if (distance < 58) {
    enemyAttackTimer += dt;
    if (enemyAttackTimer >= 1.25 && playerInvulnerable <= 0) {
      enemyAttackTimer = 0;
      playerHp = Math.max(0, playerHp - 10);
      playerInvulnerable = 0.75;
      log(`守卫反击，角色损失 10 HP（剩余 ${playerHp}）。`);
      setStatus("受到攻击", `角色生命值：${playerHp} / 100`);
      if (playerHp === 0) {
        running = false;
        setStatus("角色倒下", "点击重新开始恢复测试");
        log("角色生命值归零，测试停止。");
      }
    }
  } else enemyAttackTimer = 0;
}
function interact() {
  if (!keyCollected && Math.hypot(549 - state.x, 179 - state.y) < 34) {
    keyCollected = true;
    log("拾取遗迹钥匙，已放入背包。");
    setStatus("获得关键道具", "遗迹钥匙已加入背包");
    return;
  }
  if (Math.hypot(651 - state.x, 111 - state.y) < 58) {
    if (!keyCollected) {
      log("出口仍被锁住：缺少遗迹钥匙。");
      setStatus("出口未解锁", "需要先拾取遗迹钥匙");
      return;
    }
    gateUnlocked = true;
    completed = true;
    running = false;
    log("使用遗迹钥匙打开出口。");
    log("抵达出口，战斗与交互测试流程完成。");
    setStatus("测试目标完成", "敌人、钥匙、背包与锁门条件均已触发");
  }
}
function updateCombatTest(dt) {
  updateManualMovement(dt);
  if (keys.has(" ")) {
    if (!updateCombatTest.lastAttack || updateCombatTest.lastAttack > 0.28) {
      attack();
      updateCombatTest.lastAttack = 0;
    }
  } else updateCombatTest.lastAttack = 1;
  if (typeof updateCombatTest.lastAttack === "number" && updateCombatTest.lastAttack < 1) updateCombatTest.lastAttack += dt;
  if (keys.has("e") && !updateCombatTest.interactHeld) interact();
  updateCombatTest.interactHeld = keys.has("e");
  enemyAttack(dt);
  playerInvulnerable = Math.max(0, playerInvulnerable - dt);
  attackFlash = Math.max(0, attackFlash - dt);
  enemyFlash = Math.max(0, enemyFlash - dt);
}

function updateAutoDemo(dt) {
  if (!running || completed || playerHp <= 0 || demoFailure) return;
  playerInvulnerable = Math.max(0, playerInvulnerable - dt);
  attackFlash = Math.max(0, attackFlash - dt);
  enemyFlash = Math.max(0, enemyFlash - dt);
  if (routeIndex === 0) {
    if (playerHp !== 100 || enemyHp !== 3 || keyCollected || gateUnlocked) { failDemo("新游戏初始状态不符合范本要求"); return; }
    recordDemoStep("initialize", "新游戏状态确认：100 HP、守卫 3 HP、无钥匙、出口锁定。");
    routeIndex = 1;
    if (!setPathTo({ x: 260, y: 330 }, "遗迹通道")) { failDemo("无法规划离开起点的路线"); return; }
    setStatus("步骤 1/6：自动寻路", "正在离开起点并绕开地图障碍");
  } else if (routeIndex === 1 && followPath(dt, 100)) {
    routeIndex = 2;
    if (!setPathTo({ x: 430, y: 230 }, "守卫附近")) { failDemo("无法规划前往守卫的路线"); return; }
    log("抵达遗迹通道，继续前往守卫。");
  } else if (routeIndex === 2 && followPath(dt, 100)) {
    recordDemoStep("travel", "角色通过 A* 路线抵达守卫附近。");
    routeIndex = 3; attackElapsed = 0; enemyAttackTimer = 0; currentPath = []; drawPath();
    log("发现遗迹守卫，进入自动战斗。");
    setStatus("步骤 2/6：战斗", "自动攻击；同时监测角色生命值");
  } else if (routeIndex === 3) {
    attackElapsed += dt;
    enemyAttack(dt);
    if (playerHp <= 0) { failDemo("战斗中角色生命值归零"); return; }
    if (attackElapsed >= 0.62) {
      attackElapsed = 0; attack();
      if (enemyHp <= 0) {
        if (playerHp <= 0) { failDemo("敌人倒下时角色已失去生命"); return; }
        recordDemoStep("combat", `守卫已击败，角色剩余 ${playerHp} HP。`);
        routeIndex = 4;
        if (!setPathTo({ x: 549, y: 179 }, "遗迹钥匙")) { failDemo("无法规划前往钥匙的路线"); return; }
        setStatus("步骤 3/6：拾取道具", "守卫已击败，正在前往遗迹钥匙");
      }
    }
  } else if (routeIndex === 4 && followPath(dt, 105)) {
    interact();
    if (!keyCollected) { failDemo("抵达道具位置但未能拾取遗迹钥匙"); return; }
    recordDemoStep("item", "遗迹钥匙已写入背包状态。");
    routeIndex = 5;
    if (!setPathTo({ x: 651, y: 111 }, "出口机关")) { failDemo("无法规划前往出口的路线"); return; }
    setStatus("步骤 4/6：检查出口条件", "持有遗迹钥匙，正在前往出口");
  } else if (routeIndex === 5 && followPath(dt, 105)) {
    if (enemyHp !== 0 || !keyCollected || playerHp <= 0) { failDemo("出口前置条件检查失败：需要击败守卫、持有钥匙且角色存活"); return; }
    gateUnlocked = true;
    recordDemoStep("gate", "前置条件通过，出口机关已解锁。");
    validateDemoCompletion();
  }
}
function tick(ticker) {
  if (!initialized) return;
  const dt = Math.min(ticker.deltaMS / 1000, 0.05);
  if (testMode === "movement") updateManualMovement(dt);
  else if (testMode === "combat") updateCombatTest(dt);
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
    app.stage.addChild(world, pathGraphic, gate, itemGraphic, enemy, player, effects);
    drawWorld();
    draw();
    app.canvas.addEventListener("pointerdown", handlePathTestClick);
    app.ticker.add(tick);
    initialized = true;
    loadingEl?.remove();
    const modeLabel = testMode === "movement" ? "移动/碰撞测试模式" :
      testMode === "pathfinding" ? "A* 寻路测试模式" :
      testMode === "combat" ? "战斗/交互测试模式" : "游戏画面已加载";
    setStatus(modeLabel, "PixiJS 8.6.6 · A* 八方向网格寻路");
    log("PixiJS 初始化成功，A* 寻路系统已加载。");
    log("地图障碍与角色碰撞共用同一套通行判断。");
    if (testMode === "combat") log("测试按键：WASD 移动、空格攻击、E 拾取钥匙/开启出口。");
    startButton.disabled = Boolean(testMode);
    pauseButton.disabled = true;
    restartButton.disabled = false;
    movementTestButton.disabled = false;
    pathTestButton.disabled = false;
    combatTestButton.disabled = false;
    checkpointEntryButton.disabled = false;
    checkpointButtons.forEach(button => { button.disabled = false; });
    if (testMode === "checkpoint") loadCheckpoint(checkpointId || "start");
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
  if (regionId || !initialized || completed || testMode) return;
  demoStartedAt = performance.now() - demoElapsedMs;
  demoFailure = "";
  running = true;
  startButton.disabled = true;
  pauseButton.disabled = false;
  setStatus("自动运行中", "A* 正在规划路线");
  log("开始 5 分钟标准范本：从新游戏状态执行完整演示链并逐步验证。");
  updateDemoRuntime();
});
pauseButton.addEventListener("click", () => {
  if (testMode || regionId) return;
  if (!running) {
    demoStartedAt = performance.now() - demoElapsedMs;
    running = true;
    pauseButton.textContent = "暂停";
    setStatus("自动运行中", "继续执行当前路线");
    log("继续运行。");
    updateDemoRuntime();
  } else {
    running = false;
    demoElapsedMs = demoStartedAt ? performance.now() - demoStartedAt : demoElapsedMs;
    demoStartedAt = 0;
    pauseButton.textContent = "继续";
    setStatus("已暂停", "当前路径与角色状态已保留");
    log("演示已暂停。");
    updateDemoRuntime();
  }
});
restartButton.addEventListener("click", () => { if (!regionId) resetDemo(); });
document.querySelector("#region-entry-button")?.addEventListener("click", () => { location.href = `${location.pathname}?region=royal-castle`; });
movementTestButton.addEventListener("click", () => { location.href = `${location.pathname}?test=movement`; });
pathTestButton.addEventListener("click", () => { location.href = `${location.pathname}?test=pathfinding`; });
combatTestButton.addEventListener("click", () => { location.href = `${location.pathname}?test=combat`; });
checkpointEntryButton.addEventListener("click", () => { location.href = `${location.pathname}?test=checkpoint`; });
checkpointButtons.forEach(button => button.addEventListener("click", () => {
  if (regionId) return;
  if (testMode !== "checkpoint") location.href = `${location.pathname}?test=checkpoint&checkpoint=${button.dataset.checkpoint}`;
  else loadCheckpoint(button.dataset.checkpoint);
}));
// A real region replaces the standard demo on the same page entry.
if (regionId) {
  import("./region/region-runner.js")
    .then(module => module.startRegion(regionId, checkpointId))
    .catch(error => {
      console.error(error);
      setStatus("区域加载失败", error.message);
      log(`区域加载失败：${error.message}`);
    });
} else {
  resetDemo();
  initialize();
}
