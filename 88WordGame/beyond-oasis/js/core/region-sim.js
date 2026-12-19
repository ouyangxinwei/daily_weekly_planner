// Region simulation: rooms, portals, interactions, events and the automatic
// route executor. Pure logic (no DOM / PixiJS) so the same code runs in the
// browser renderer and in Node tests. Movement and pathfinding come from
// navigation.js, the same rules as the standard demo.

import { createNavigation } from "./navigation.js";
import { createGameState, addItem, hasItem, hasFlag, setFlag } from "./game-state.js";

export const PLAYER_RADIUS = 11;
export const MOVE_SPEED = 165;
export const INTERACT_RANGE = 48;
export const BOUNDS = { left: 20, top: 20, right: 780, bottom: 420 };
const GRID = { gridSize: 20, origin: 30, cols: 38, rows: 20 };
const NPC_SIZE = 24;
// Per-step limit in simulated seconds. A step that exceeds it fails; there is
// no automatic retry.
export const STEP_TIMEOUT = 40;

const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
const rectCenter = r => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });

export function npcObstacles(room) {
  return (room.npcs || []).map(n => ({
    x: n.x - NPC_SIZE / 2, y: n.y - NPC_SIZE / 2, width: NPC_SIZE, height: NPC_SIZE, name: n.name, npc: n.id,
  }));
}

export function createRegionSim(region, options = {}) {
  const onLog = options.onLog || (() => {});
  const navCache = new Map();
  const logLines = [];
  let state = null;
  let routeIndex = 0;
  let stepResults = [];
  let auto = null;

  function log(message) {
    logLines.push(message);
    if (logLines.length > 200) logLines.shift();
    onLog(message);
  }
  function room(id = state.room) {
    const r = region.rooms[id];
    if (!r) throw new Error(`Unknown room: ${id}`);
    return r;
  }
  function nav(id = state.room) {
    if (!navCache.has(id)) {
      const r = room(id);
      navCache.set(id, createNavigation({
        bounds: BOUNDS, obstacles: [...r.obstacles, ...npcObstacles(r)], radius: PLAYER_RADIUS, ...GRID,
      }));
    }
    return navCache.get(id);
  }
  function findPortal(portalId) {
    for (const [roomId, r] of Object.entries(region.rooms)) {
      const portal = (r.portals || []).find(p => p.id === portalId);
      if (portal) return { roomId, portal };
    }
    return null;
  }
  function findNpc(npcId) {
    for (const [roomId, r] of Object.entries(region.rooms)) {
      const npc = (r.npcs || []).find(n => n.id === npcId);
      if (npc) return { roomId, npc };
    }
    return null;
  }
  function enterRoom(roomId, x, y) {
    state.room = roomId;
    state.player.x = x;
    state.player.y = y;
    if (!state.visitedRooms.includes(roomId)) state.visitedRooms.push(roomId);
  }

  function usePortal(portal) {
    if (portal.exitTo) {
      state.exitTo = portal.exitTo;
      log(`离开区域：${portal.label}。`);
      return portal;
    }
    const target = findPortal(portal.to.portal);
    if (!target || target.roomId !== portal.to.room) throw new Error(`Broken portal link: ${portal.id}`);
    enterRoom(portal.to.room, target.portal.spawn.x, target.portal.spawn.y);
    log(`区域切换：${portal.label} → ${room().name}。`);
    return portal;
  }
  function checkPortals() {
    for (const portal of room().portals || []) {
      if (inRect(state.player, portal)) return usePortal(portal);
    }
    return null;
  }

  // Manual or scripted movement. Returns the portal used, if any.
  function move(dx, dy) {
    if (state.exitTo) return null;
    nav().moveActor(state.player, dx, dy);
    return checkPortals();
  }

  function runEvent(eventId) {
    const ev = region.events[eventId];
    if (!ev) throw new Error(`Unknown event: ${eventId}`);
    const done = state.eventsDone.includes(eventId);
    if (ev.once && done) {
      (ev.repeatLines || ev.lines).forEach(log);
      return { event: eventId, repeated: true };
    }
    ev.lines.forEach(log);
    for (const item of ev.give || []) {
      if (addItem(state, item)) log(`背包：获得 ${region.items[item]?.name || item}。`);
    }
    for (const flag of ev.setFlags || []) setFlag(state, flag);
    if (ev.healFull) state.player.hp = state.player.maxHp;
    if (ev.once) state.eventsDone.push(eventId);
    return { event: eventId, repeated: false };
  }

  function nearestInteractable() {
    const r = room();
    const candidates = [
      ...(r.npcs || []).map(n => ({ kind: "npc", ref: n })),
      ...(r.chests || []).map(c => ({ kind: "chest", ref: c })),
    ].map(c => ({ ...c, distance: Math.hypot(c.ref.x - state.player.x, c.ref.y - state.player.y) }))
      .filter(c => c.distance <= INTERACT_RANGE)
      .sort((a, b) => a.distance - b.distance);
    return candidates[0] || null;
  }
  function interact() {
    if (state.exitTo) return null;
    const target = nearestInteractable();
    if (!target) { log("附近没有可互动的对象。"); return null; }
    if (target.kind === "chest") {
      const chest = target.ref;
      if (state.openedChests.includes(chest.id)) { log("宝箱已经打开过。"); return { chest: chest.id, repeated: true }; }
      state.openedChests.push(chest.id);
      addItem(state, chest.item);
      log(`打开宝箱：获得 ${chest.itemName}（可选道具）。`);
      return { chest: chest.id, repeated: false };
    }
    const npc = target.ref;
    if (npc.event) return { npc: npc.id, ...runEvent(npc.event) };
    (npc.lines || []).forEach(line => log(`${npc.name}：${line}`));
    return { npc: npc.id };
  }

  function validate() {
    const goal = region.goal;
    const checks = {};
    for (const item of goal.items || []) checks[`item:${item}`] = hasItem(state, item);
    for (const flag of goal.flags || []) checks[`flag:${flag}`] = hasFlag(state, flag);
    if (goal.exitTo) checks[`exit:${goal.exitTo}`] = state.exitTo === goal.exitTo;
    checks.playerAlive = state.player.hp > 0;
    const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name);
    return { passed: failed.length === 0, checks, failed };
  }

  function resetAuto() {
    auto = { running: false, path: null, cursor: 0, stepTime: 0, transition: null, startRoom: "",
      failure: "", completed: false, result: null };
  }
  function failAuto(reason) {
    const step = region.route[routeIndex];
    auto.failure = reason;
    auto.running = false;
    log(`路线失败：步骤「${step ? step.label : "终点验收"}」— ${reason}。房间 ${state.room}，坐标 (${Math.round(state.player.x)}, ${Math.round(state.player.y)})，HP ${state.player.hp}。`);
  }
  function completeStep(step) {
    stepResults.push({ id: step.id, label: step.label, room: state.room });
    log(`路线步骤通过：${step.label}。`);
    routeIndex += 1;
    auto.path = null; auto.cursor = 0; auto.stepTime = 0; auto.transition = null;
  }
  function finishAuto() {
    const result = validate();
    auto.running = false;
    auto.result = result;
    if (result.passed) {
      auto.completed = true;
      log("区域验收通过：钥匙、国王事件和离开区域状态均已满足。");
    } else {
      failAuto(`最终状态未满足：${result.failed.join("、")}`);
    }
  }

  function planPath(target, label) {
    const path = nav().findPath(state.player, target);
    if (!path || !path.length) { failAuto(`A* 无法到达${label}`); return false; }
    auto.path = path; auto.cursor = 0;
    return true;
  }

  function update(dt) {
    if (!auto.running) return;
    const step = region.route[routeIndex];
    if (!step) { finishAuto(); return; }
    auto.stepTime += dt;
    if (auto.stepTime > STEP_TIMEOUT) { failAuto(`超过 ${STEP_TIMEOUT} 秒未完成`); return; }

    if (step.action === "usePortal") {
      if (!auto.path) {
        const found = findPortal(step.portal);
        if (!found) { failAuto(`路线引用了不存在的出口 ${step.portal}`); return; }
        if (found.roomId !== state.room) { failAuto(`当前房间 ${state.room} 不是该出口所在房间 ${found.roomId}`); return; }
        auto.startRoom = state.room;
        if (!planPath(rectCenter(found.portal), found.portal.label)) return;
      }
      const mover = (dx, dy) => { if (!auto.transition) auto.transition = move(dx, dy); };
      auto.cursor = nav(auto.startRoom).stepAlongPath(state.player, auto.path, auto.cursor, dt, MOVE_SPEED, mover);
      if (auto.transition) {
        if (auto.transition.id !== step.portal) { failAuto(`误入其他出口 ${auto.transition.id}`); return; }
        completeStep(step);
      } else if (auto.cursor >= auto.path.length) {
        failAuto("抵达出口位置但没有触发区域切换");
      }
    } else if (step.action === "talk") {
      const found = findNpc(step.npc);
      if (!found) { failAuto(`路线引用了不存在的 NPC ${step.npc}`); return; }
      if (found.roomId !== state.room) { failAuto(`当前房间 ${state.room} 中没有 ${found.npc.name}`); return; }
      if (!auto.path && !planPath(found.npc, found.npc.name)) return;
      auto.cursor = nav().stepAlongPath(state.player, auto.path, auto.cursor, dt, MOVE_SPEED, (dx, dy) => move(dx, dy));
      if (auto.cursor < auto.path.length) return;
      const result = interact();
      if (!result || result.npc !== step.npc) { failAuto(`抵达后无法与${found.npc.name}互动`); return; }
      const expect = step.expect || {};
      const missingItems = (expect.items || []).filter(id => !hasItem(state, id));
      const missingFlags = (expect.flags || []).filter(id => !hasFlag(state, id));
      if (missingItems.length || missingFlags.length) {
        failAuto(`对话后状态不符：缺少 ${[...missingItems, ...missingFlags].join("、")}`);
        return;
      }
      completeStep(step);
    } else {
      failAuto(`未知的路线动作 ${step.action}`);
    }
  }

  function load(cp) {
    state = createGameState({
      region: region.id,
      room: cp.room,
      player: { x: cp.x, y: cp.y, facing: cp.facing || 1, hp: cp.hp ?? 100 },
      inventory: cp.inventory,
      flags: { ...region.entryFlags, ...Object.fromEntries((cp.flags || []).map(f => [f, true])) },
      eventsDone: cp.eventsDone,
      visitedRooms: [cp.room],
    });
    routeIndex = cp.routeIndex || 0;
    stepResults = [];
    logLines.length = 0;
    resetAuto();
    if (!nav().canOccupy(state.player.x, state.player.y)) throw new Error(`Checkpoint position is blocked: ${cp.room} (${cp.x}, ${cp.y})`);
  }
  function loadCheckpoint(id) {
    const cp = region.checkpoints[id];
    if (!cp) throw new Error(`Unknown checkpoint: ${id}`);
    load(cp);
    log(`已加载检查点：${cp.label}（开发测试状态，不是玩家存档）。`);
  }
  function newEntry() {
    load({ ...region.entry, routeIndex: 0 });
    log(`进入区域：${region.name}，从${room().name}开始。`);
  }

  newEntry();

  return {
    region,
    get state() { return state; },
    get routeIndex() { return routeIndex; },
    get stepResults() { return stepResults; },
    get auto() { return auto; },
    get logLines() { return logLines; },
    room, nav, move, interact, validate, update, loadCheckpoint, newEntry, findPortal, nearestInteractable,
    startAuto() {
      if (auto.completed || auto.failure) return false;
      auto.running = true;
      log("开始区域自动路线：按已核实的主线节点执行，A* 寻路与碰撞实时判定。");
      return true;
    },
    pauseAuto() { auto.running = false; },
  };
}
