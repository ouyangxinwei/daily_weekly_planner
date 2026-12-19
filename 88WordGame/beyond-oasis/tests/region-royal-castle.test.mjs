// Offline tests for the royal-castle region: data integrity, reachability,
// event rules and a full headless run of the automatic route.
// Run: node 88WordGame/beyond-oasis/tests/region-royal-castle.test.mjs
import assert from "node:assert/strict";
import { region } from "../stages/01-opening/royal-castle/region.js";
import { createRegionSim, STEP_TIMEOUT, INTERACT_RANGE } from "../js/core/region-sim.js";

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed += 1; console.log(`PASS ${name}`); }
  catch (error) { failures.push(name); console.log(`FAIL ${name}\n  ${error.message}`); }
}
const center = r => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
function runAuto(sim, maxSeconds = STEP_TIMEOUT * region.route.length) {
  sim.startAuto();
  let t = 0;
  while (sim.auto.running && t < maxSeconds) { sim.update(1 / 60); t += 1 / 60; }
  return t;
}

test("every portal link points to an existing portal in the named room", () => {
  for (const [roomId, room] of Object.entries(region.rooms)) {
    for (const p of room.portals) {
      if (p.exitTo) continue;
      const target = region.rooms[p.to.room]?.portals.find(q => q.id === p.to.portal);
      assert.ok(target, `${roomId}/${p.id} -> ${p.to.room}/${p.to.portal} missing`);
      assert.equal(target.to?.portal ?? null, p.id, `${p.id} link is not symmetric`);
    }
  }
});

test("portal ids are unique across the region", () => {
  const ids = Object.values(region.rooms).flatMap(r => r.portals.map(p => p.id));
  assert.equal(new Set(ids).size, ids.length);
});

test("spawn points are walkable and outside every portal trigger", () => {
  const sim = createRegionSim(region);
  for (const [roomId, room] of Object.entries(region.rooms)) {
    for (const p of room.portals) {
      assert.ok(sim.nav(roomId).canOccupy(p.spawn.x, p.spawn.y), `${p.id} spawn blocked`);
      for (const q of room.portals) assert.ok(!inRect(p.spawn, q), `${p.id} spawn is inside ${q.id}`);
    }
  }
});

test("all portals, NPCs and chests are reachable from each room's spawn points", () => {
  const sim = createRegionSim(region);
  for (const [roomId, room] of Object.entries(region.rooms)) {
    const nav = sim.nav(roomId);
    for (const from of room.portals.map(p => p.spawn)) {
      for (const p of room.portals) {
        const c = center(p);
        assert.ok(nav.canOccupy(c.x, c.y), `${p.id} center is blocked`);
        assert.ok(nav.findPath(from, c), `${roomId}: no path to ${p.id}`);
      }
      for (const target of [...(room.npcs || []), ...(room.chests || [])]) {
        const path = nav.findPath(from, target);
        assert.ok(path, `${roomId}: no path to ${target.id}`);
        const end = path[path.length - 1];
        assert.ok(Math.hypot(end.x - target.x, end.y - target.y) <= INTERACT_RANGE, `${target.id} out of interaction range from path end`);
      }
    }
  }
});

test("checkpoint positions are walkable and consistent", () => {
  const sim = createRegionSim(region);
  for (const id of Object.keys(region.checkpoints)) {
    sim.loadCheckpoint(id);
    const cp = region.checkpoints[id];
    const step = region.route[cp.routeIndex];
    if (step?.action === "usePortal") assert.equal(sim.findPortal(step.portal).roomId, cp.room, `${id} room vs route step`);
  }
});

test("walls block movement (no passing through the corridor wall on 2F)", () => {
  const sim = createRegionSim(region);
  sim.loadCheckpoint("start");
  sim.state.room = "castle-2f";
  Object.assign(sim.state.player, { x: 400, y: 210 });
  for (let i = 0; i < 120; i += 1) sim.move(0, -3);
  assert.ok(sim.state.player.y >= 180 + 11 - 0.01, `player crossed wall: y=${sim.state.player.y}`);
});

test("king gives the key once; talking again does not duplicate it", () => {
  const sim = createRegionSim(region);
  sim.loadCheckpoint("before_king");
  Object.assign(sim.state.player, { x: 390, y: 130 });
  const first = sim.interact();
  assert.equal(first.npc, "king");
  assert.equal(first.repeated, false);
  assert.deepEqual(sim.state.inventory, ["water_shrine_key"]);
  const second = sim.interact();
  assert.equal(second.repeated, true);
  assert.deepEqual(sim.state.inventory, ["water_shrine_key"]);
  assert.equal(sim.state.eventsDone.filter(e => e === "king-audience").length, 1);
});

test("optional chest opens once and is not part of the goal", () => {
  const sim = createRegionSim(region);
  sim.loadCheckpoint("start");
  sim.state.room = "castle-chest-room";
  Object.assign(sim.state.player, { x: 550, y: 130 });
  assert.equal(sim.interact().chest, "chest-sword");
  assert.equal(sim.interact().repeated, true);
  assert.equal(sim.state.inventory.filter(i => i === "sword").length, 1);
  assert.ok(!region.goal.items.includes("sword"));
});

test("leaving without the key fails the region goal", () => {
  const sim = createRegionSim(region);
  const west = sim.findPortal("town-west-exit").portal;
  Object.assign(sim.state.player, { x: 60, y: 220 });
  for (let i = 0; i < 30 && !sim.state.exitTo; i += 1) sim.move(-2, 0);
  assert.equal(sim.state.exitTo, west.exitTo);
  const result = sim.validate();
  assert.equal(result.passed, false);
  assert.ok(result.failed.includes("item:water_shrine_key"));
});

test("full automatic route from new entry passes final validation", () => {
  const sim = createRegionSim(region);
  const t = runAuto(sim);
  assert.equal(sim.auto.failure, "", sim.auto.failure);
  assert.equal(sim.auto.completed, true);
  assert.equal(sim.stepResults.length, region.route.length);
  assert.deepEqual(sim.state.inventory, ["water_shrine_key"]);
  assert.equal(sim.state.exitTo, "opening-village");
  for (const r of ["castle-town", "castle-1f", "castle-2f", "throne-room"]) assert.ok(sim.state.visitedRooms.includes(r));
  assert.ok(!sim.state.visitedRooms.includes("castle-chest-room"), "route should skip the optional chest room");
  console.log(`  simulated time ${t.toFixed(1)} s`);
});

test("route is reproducible: two runs give identical results", () => {
  const a = createRegionSim(region); runAuto(a);
  const b = createRegionSim(region); runAuto(b);
  assert.deepEqual(a.stepResults, b.stepResults);
  assert.deepEqual(a.state, b.state);
});

test("auto route from each checkpoint completes", () => {
  for (const id of Object.keys(region.checkpoints)) {
    const sim = createRegionSim(region);
    sim.loadCheckpoint(id);
    runAuto(sim);
    assert.equal(sim.auto.failure, "", `${id}: ${sim.auto.failure}`);
    assert.equal(sim.auto.completed, true, `${id} not completed`);
  }
});

test("a wrong route reference fails instead of retrying forever", () => {
  const broken = { ...region, route: [{ id: "x", label: "错误节点", action: "usePortal", portal: "1f-right-stairs" }] };
  const sim = createRegionSim(broken);
  runAuto(sim);
  assert.equal(sim.auto.running, false);
  assert.match(sim.auto.failure, /不是该出口所在房间/);
});

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
