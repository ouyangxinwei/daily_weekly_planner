// Minimal shared game state carried across regions by one runtime instance.
// Regions read and write it only through these helpers.

export function createGameState(init = {}) {
  return {
    region: init.region || "",
    room: init.room || "",
    player: { x: 0, y: 0, facing: 1, hp: 100, maxHp: 100, ...(init.player || {}) },
    inventory: [...(init.inventory || [])],
    flags: { ...(init.flags || {}) },
    eventsDone: [...(init.eventsDone || [])],
    openedChests: [...(init.openedChests || [])],
    visitedRooms: [...(init.visitedRooms || [])],
    exitTo: init.exitTo || "",
  };
}

export const hasItem = (state, id) => state.inventory.includes(id);
export function addItem(state, id) {
  if (hasItem(state, id)) return false;
  state.inventory.push(id);
  return true;
}
export const hasFlag = (state, id) => Boolean(state.flags[id]);
export function setFlag(state, id) { state.flags[id] = true; }
