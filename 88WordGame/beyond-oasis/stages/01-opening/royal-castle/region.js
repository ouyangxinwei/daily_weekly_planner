// Region data: royal castle (castle town + castle floors), stage 01.
// Layout is a schematic simplification. Room order, stair directions and event
// logic follow the sources listed below; pixel coordinates are NOT taken from
// the original game and are only validated against this project's own
// collision and A* rules (see tests/region-royal-castle.test.mjs).
//
// confidence: "confirmed"  = stated by a source
//             "inferred"   = derived from a source but not stated directly
//             "unconfirmed" = placeholder needed to make the map runnable

export const SOURCES = {
  rpgc1: "RPGClassics walkthrough 1 (The Gold Armlet) https://shrines.rpgclassics.com/genesis/beyondoasis/walkthroughs/walk01.shtml",
  rpgc2: "RPGClassics walkthrough 2 (The Water Spirit) https://shrines.rpgclassics.com/genesis/beyondoasis/walkthroughs/walk02.shtml",
};

const wall = (x, y, width, height, name) => ({ x, y, width, height, name });

export const region = {
  id: "royal-castle",
  name: "王城（城下町与城堡）",
  stage: "01-opening",
  // Entry: the player arrives from the village after the teacher event
  // (rpgc1: go left from the village to a castle wall, then enter the town).
  entry: { room: "castle-town", x: 80, y: 220, facing: 1 },
  entryFlags: { teacher_told_prince: true },
  rooms: {
    "castle-town": {
      name: "城下町",
      confidence: "inferred",
      note: "rpgc1：村庄向左抵达城墙后进入城镇；城镇内无必要事件，上楼梯进入城堡。房屋布局为占位。",
      obstacles: [
        wall(20, 20, 340, 70, "城墙（西段）"),
        wall(440, 20, 340, 70, "城墙（东段）"),
        wall(120, 170, 120, 80, "民居（占位）"),
        wall(540, 170, 130, 80, "民居（占位）"),
        wall(300, 300, 200, 50, "广场花坛（占位）"),
      ],
      portals: [
        { id: "town-castle-gate", label: "城堡楼梯", x: 370, y: 24, width: 60, height: 40,
          to: { room: "castle-1f", portal: "1f-entrance" }, spawn: { x: 400, y: 110 },
          confidence: "confirmed", source: "rpgc1" },
        { id: "town-west-exit", label: "西出口 → 初始村庄", x: 20, y: 180, width: 28, height: 80,
          exitTo: "opening-village", spawn: { x: 80, y: 220 },
          confidence: "confirmed", source: "rpgc1" },
      ],
      npcs: [
        { id: "townsperson", name: "镇民", x: 450, y: 150, optional: true,
          lines: ["这座城镇没有什么特别的事。王城就在北面的楼梯上。"],
          confidence: "inferred", source: "rpgc1" },
      ],
    },
    "castle-1f": {
      name: "城堡 1 层",
      confidence: "inferred",
      note: "rpgc1：进城后向上，左侧楼梯通往四个宝箱；之后走右侧楼梯继续上行。柱子与墙体为占位。",
      obstacles: [
        wall(150, 20, 20, 250, "左侧楼梯间隔墙"),
        wall(630, 20, 20, 250, "右侧楼梯间隔墙"),
        wall(250, 150, 30, 30, "石柱"),
        wall(520, 150, 30, 30, "石柱"),
        wall(250, 280, 30, 30, "石柱"),
        wall(520, 280, 30, 30, "石柱"),
      ],
      portals: [
        { id: "1f-entrance", label: "城门 → 城下町", x: 370, y: 392, width: 60, height: 28,
          to: { room: "castle-town", portal: "town-castle-gate" }, spawn: { x: 400, y: 350 },
          confidence: "confirmed", source: "rpgc1" },
        { id: "1f-left-stairs", label: "左侧楼梯（宝箱间）", x: 40, y: 24, width: 60, height: 40,
          to: { room: "castle-chest-room", portal: "chest-stairs" }, spawn: { x: 70, y: 110 },
          confidence: "confirmed", source: "rpgc1" },
        { id: "1f-right-stairs", label: "右侧楼梯 ↑", x: 700, y: 24, width: 60, height: 40,
          to: { room: "castle-2f", portal: "2f-down-stairs" }, spawn: { x: 730, y: 110 },
          confidence: "confirmed", source: "rpgc1" },
      ],
    },
    "castle-chest-room": {
      name: "城堡 宝箱间",
      confidence: "inferred",
      note: "rpgc1：左侧楼梯后有四个宝箱（Fish、Orange、Bow、Sword），之后返回楼梯。宝箱为可选内容。",
      obstacles: [wall(300, 220, 200, 30, "木架（占位）")],
      portals: [
        { id: "chest-stairs", label: "楼梯 → 1 层", x: 700, y: 380, width: 60, height: 40,
          to: { room: "castle-1f", portal: "1f-left-stairs" }, spawn: { x: 730, y: 340 },
          confidence: "confirmed", source: "rpgc1" },
      ],
      chests: [
        { id: "chest-fish", item: "fish", itemName: "Fish（鱼）", x: 130, y: 90, optional: true, source: "rpgc1" },
        { id: "chest-orange", item: "orange", itemName: "Orange（橙子）", x: 270, y: 90, optional: true, source: "rpgc1" },
        { id: "chest-bow", item: "bow", itemName: "Bow（弓）", x: 410, y: 90, optional: true, source: "rpgc1" },
        { id: "chest-sword", item: "sword", itemName: "Sword（剑）", x: 550, y: 90, optional: true, source: "rpgc1" },
      ],
    },
    "castle-2f": {
      name: "城堡 2 层",
      confidence: "inferred",
      note: "rpgc1：右侧楼梯上来后向左走，再上楼梯。走廊墙体为占位。",
      obstacles: [wall(160, 150, 620, 30, "走廊隔墙")],
      portals: [
        { id: "2f-down-stairs", label: "楼梯 → 1 层", x: 700, y: 380, width: 60, height: 40,
          to: { room: "castle-1f", portal: "1f-right-stairs" }, spawn: { x: 730, y: 340 },
          confidence: "confirmed", source: "rpgc1" },
        { id: "2f-up-stairs", label: "楼梯 ↑ 王座厅", x: 40, y: 24, width: 60, height: 40,
          to: { room: "throne-room", portal: "throne-stairs" }, spawn: { x: 70, y: 110 },
          confidence: "confirmed", source: "rpgc1" },
      ],
    },
    "throne-room": {
      name: "王座厅",
      confidence: "inferred",
      note: "rpgc1：王座厅在中央，国王在此；公主建议查看右侧房间的书，并恢复 HP。",
      obstacles: [
        wall(340, 20, 120, 45, "王座台"),
        wall(200, 130, 30, 30, "石柱"),
        wall(570, 130, 30, 30, "石柱"),
        wall(200, 290, 30, 30, "石柱"),
        wall(570, 290, 30, 30, "石柱"),
        wall(680, 20, 20, 160, "东墙（北段）"),
        wall(680, 260, 20, 160, "东墙（南段）"),
      ],
      portals: [
        { id: "throne-stairs", label: "楼梯 → 2 层", x: 40, y: 380, width: 60, height: 40,
          to: { room: "castle-2f", portal: "2f-up-stairs" }, spawn: { x: 70, y: 330 },
          confidence: "confirmed", source: "rpgc1" },
        { id: "throne-book-door", label: "右侧房间（书房）", x: 745, y: 190, width: 35, height: 60,
          to: { room: "book-room", portal: "book-door" }, spawn: { x: 640, y: 220 },
          confidence: "confirmed", source: "rpgc1" },
      ],
      npcs: [
        { id: "king", name: "国王", x: 390, y: 90, required: true,
          event: "king-audience", confidence: "inferred", source: "rpgc1,rpgc2" },
        { id: "princess", name: "公主", x: 290, y: 110, optional: true,
          event: "princess-heal", confidence: "confirmed", source: "rpgc1" },
      ],
    },
    "book-room": {
      name: "书房",
      confidence: "inferred",
      note: "rpgc1：王座厅右侧房间，书本提供游戏提示。可选内容。",
      obstacles: [wall(300, 20, 30, 150, "书架"), wall(470, 20, 30, 150, "书架")],
      portals: [
        { id: "book-door", label: "门 → 王座厅", x: 20, y: 190, width: 28, height: 60,
          to: { room: "throne-room", portal: "throne-book-door" }, spawn: { x: 90, y: 220 },
          confidence: "confirmed", source: "rpgc1" },
      ],
      npcs: [
        { id: "books", name: "书本", x: 400, y: 70, optional: true,
          lines: ["书中记载着游戏提示（攻略未列出具体内容，此处不编造原文）。"],
          confidence: "confirmed", source: "rpgc1" },
      ],
    },
  },

  // NPCs are solid: the simulation adds a 24x24 obstacle at each NPC position.
  // Events run once unless marked repeatable. Effects only touch shared state.
  events: {
    "king-audience": {
      once: true,
      lines: ["国王：去东方的水之神殿寻找精灵。", "获得水之神殿钥匙。"],
      repeatLines: ["国王：水之神殿在东方。"],
      give: ["water_shrine_key"],
      setFlags: ["king_audience"],
      // rpgc1 states the king sends Ali to the Water Shrine to the east.
      // rpgc2 refers to "the Key that the King gave you" at the shrine door.
      // rpgc1 does not describe the hand-over itself: marked inferred.
      confidence: "inferred",
    },
    "princess-heal": {
      once: false,
      lines: ["公主：去看看右边房间里的书吧。HP 已完全恢复。"],
      healFull: true,
      confidence: "confirmed",
    },
  },

  items: {
    water_shrine_key: { name: "水之神殿钥匙", note: "攻略未给出正式物品名", required: true },
    fish: { name: "Fish（鱼）" },
    orange: { name: "Orange（橙子）" },
    bow: { name: "Bow（弓）" },
    sword: { name: "Sword（剑）" },
  },

  // Required main-line route. Optional chests, princess and books are skipped.
  route: [
    { id: "enter-castle", label: "城下町 → 城堡 1 层", action: "usePortal", portal: "town-castle-gate", source: "rpgc1" },
    { id: "up-to-2f", label: "1 层右侧楼梯 → 2 层", action: "usePortal", portal: "1f-right-stairs", source: "rpgc1" },
    { id: "up-to-throne", label: "2 层向左上楼 → 王座厅", action: "usePortal", portal: "2f-up-stairs", source: "rpgc1" },
    { id: "king", label: "觐见国王，取得水之神殿钥匙", action: "talk", npc: "king",
      expect: { items: ["water_shrine_key"], flags: ["king_audience"] }, source: "rpgc1,rpgc2" },
    { id: "down-to-2f", label: "王座厅 → 2 层", action: "usePortal", portal: "throne-stairs", source: "inferred: reverse of rpgc1" },
    { id: "down-to-1f", label: "2 层 → 1 层", action: "usePortal", portal: "2f-down-stairs", source: "inferred: reverse of rpgc1" },
    { id: "leave-castle", label: "1 层 → 城下町", action: "usePortal", portal: "1f-entrance", source: "inferred: reverse of rpgc1" },
    { id: "exit-west", label: "城下町西出口 → 初始村庄", action: "usePortal", portal: "town-west-exit", source: "rpgc2 (return west to the village)" },
  ],

  // Region goal, checked against real state, not step counts.
  goal: {
    items: ["water_shrine_key"],
    flags: ["king_audience"],
    exitTo: "opening-village",
  },

  // Development checkpoints (test tools, not player saves).
  checkpoints: {
    start: { label: "进入城下町（新到达）", room: "castle-town", x: 80, y: 220, routeIndex: 0 },
    castle_1f: { label: "城堡 1 层入口", room: "castle-1f", x: 400, y: 350, routeIndex: 1 },
    before_king: { label: "王座厅（觐见前）", room: "throne-room", x: 70, y: 330, routeIndex: 3 },
    key_obtained: { label: "已取得钥匙（王座厅）", room: "throne-room", x: 390, y: 140, routeIndex: 4,
      inventory: ["water_shrine_key"], flags: ["king_audience"], eventsDone: ["king-audience"] },
    town_return: { label: "持钥匙返回城下町", room: "castle-town", x: 400, y: 110, routeIndex: 7,
      inventory: ["water_shrine_key"], flags: ["king_audience"], eventsDone: ["king-audience"] },
  },
};

export default region;
