// Shared movement, collision and A* pathfinding.
// Extracted from main.js without behaviour changes so that the standard demo
// and real regions use the same rules. No DOM or PixiJS dependency, so it can
// also run in Node-based tests.

export function circleHitsRect(x, y, radius, rect) {
  const nx = Math.max(rect.x, Math.min(x, rect.x + rect.width));
  const ny = Math.max(rect.y, Math.min(y, rect.y + rect.height));
  return (x - nx) ** 2 + (y - ny) ** 2 < radius ** 2;
}

// map: { bounds:{left,top,right,bottom}, obstacles:[{x,y,width,height}],
//        radius, gridSize, origin, cols, rows }
// obstacles may be a function returning the current list (for doors that open).
export function createNavigation(map) {
  const { bounds, radius, gridSize = 20, origin = 30, cols, rows } = map;
  const obstacleList = () => (typeof map.obstacles === "function" ? map.obstacles() : map.obstacles);

  function canOccupy(x, y) {
    if (x - radius < bounds.left || x + radius > bounds.right ||
        y - radius < bounds.top || y + radius > bounds.bottom) return false;
    return !obstacleList().some(rect => circleHitsRect(x, y, radius, rect));
  }

  // Moves actor {x,y,facing} with axis-separated sub-steps so it can slide
  // along walls. Returns { moved, blocked } where blocked is "x", "y" or "".
  function moveActor(actor, dx, dy) {
    let moved = false;
    let blocked = "";
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
    const sx = dx / steps;
    const sy = dy / steps;
    for (let i = 0; i < steps; i += 1) {
      if (sx && canOccupy(actor.x + sx, actor.y)) { actor.x += sx; moved = true; }
      else if (sx) blocked = "x";
      if (sy && canOccupy(actor.x, actor.y + sy)) { actor.y += sy; moved = true; }
      else if (sy) blocked = "y";
    }
    if (Math.abs(dx) > 0.01) actor.facing = dx > 0 ? 1 : -1;
    return { moved, blocked };
  }

  // A* runs on a grid. Every candidate cell is checked against the same
  // circle-vs-rectangle collision model used by real-time movement.
  function cellCenter(col, row) {
    return { x: origin + col * gridSize, y: origin + row * gridSize };
  }
  function worldToCell(x, y) {
    return {
      col: Math.max(0, Math.min(cols - 1, Math.round((x - origin) / gridSize))),
      row: Math.max(0, Math.min(rows - 1, Math.round((y - origin) / gridSize))),
    };
  }
  function cellKey(col, row) { return row * cols + col; }
  function cellWalkable(col, row) {
    if (col < 0 || row < 0 || col >= cols || row >= rows) return false;
    const p = cellCenter(col, row);
    return canOccupy(p.x, p.y);
  }
  function nearestWalkableCell(cell) {
    if (cellWalkable(cell.col, cell.row)) return cell;
    for (let r = 1; r < Math.max(cols, rows); r += 1) {
      for (let dy = -r; dy <= r; dy += 1) {
        for (let dx = -r; dx <= r; dx += 1) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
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
          cells.push({ col: key % cols, row: Math.floor(key / cols) });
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
        const tentative = current.g + (dx && dy ? Math.SQRT2 : 1);
        if (tentative >= (gScore.get(key) ?? Infinity)) continue;
        cameFrom.set(key, currentKey);
        gScore.set(key, tentative);
        open.set(key, { col, row, g: tentative, f: tentative + heuristic({ col, row }, goal) });
      }
    }
    return null;
  }

  // Advances actor along path from cursor using move(dx, dy). Returns the new
  // cursor; the path is finished when cursor >= path.length.
  function stepAlongPath(actor, path, cursor, dt, speed, move) {
    let remaining = speed * dt;
    while (remaining > 0 && cursor < path.length) {
      const point = path[cursor];
      const dx = point.x - actor.x;
      const dy = point.y - actor.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 2) { cursor += 1; continue; }
      const step = Math.min(distance, remaining);
      move(dx / distance * step, dy / distance * step);
      remaining -= step;
      if (Math.hypot(point.x - actor.x, point.y - actor.y) < 2) cursor += 1;
      else break;
    }
    return cursor;
  }

  return { canOccupy, moveActor, findPath, stepAlongPath, cellWalkable, worldToCell, cellCenter };
}
