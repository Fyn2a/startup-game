import { WORLD_COLS, WORLD_ROWS } from '../constants';

export interface Tile {
  x: number;
  y: number;
}

type Walkable = (x: number, y: number) => boolean;

export const DIRECTIONS: readonly Tile[] = [
  { x: 0, y: 1 }, { x: 0, y: -1 }, { x: -1, y: 0 }, { x: 1, y: 0 },
];

/** A turn costs far less than a step, so it only decides between equally short paths. */
const STEP_COST = 1000;
const TURN_COST = 1;

/** Binary min-heap of node ids ordered by priority. */
class MinHeap {
  private readonly items: { node: number; priority: number }[] = [];

  push(node: number, priority: number): void {
    const { items } = this;
    let i = items.push({ node, priority }) - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent]!.priority <= priority) break;
      items[i] = items[parent]!;
      i = parent;
    }
    items[i] = { node, priority };
  }

  pop(): number | undefined {
    const { items } = this;
    const top = items[0];
    const last = items.pop();
    if (!top || !last) return undefined;
    if (items.length > 0) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= items.length) break;
        if (child + 1 < items.length && items[child + 1]!.priority < items[child]!.priority) child++;
        if (items[child]!.priority >= last.priority) break;
        items[i] = items[child]!;
        i = child;
      }
      items[i] = last;
    }
    return top.node;
  }
}

/**
 * A* over the tile grid: the shortest 4-directional path from `start` to
 * whichever goal is closest, preferring fewer turns. Includes both ends; null
 * when no goal is reachable. `start` itself does not have to be walkable.
 */
export function findPath(start: Tile, goals: readonly Tile[], walkable: Walkable): Tile[] | null {
  const open = goals.filter(({ x, y }) => (x === start.x && y === start.y) || walkable(x, y));
  if (open.length === 0) return null;
  const goalTiles = new Set(open.map(({ x, y }) => y * WORLD_COLS + x));
  const estimate = (x: number, y: number): number =>
    STEP_COST * Math.min(...open.map((goal) => Math.abs(goal.x - x) + Math.abs(goal.y - y)));

  // A node is a tile plus the direction it was entered from, so turns can be counted.
  const size = WORLD_COLS * WORLD_ROWS * DIRECTIONS.length;
  const cost = new Float64Array(size).fill(Infinity);
  const cameFrom = new Int32Array(size).fill(-1);
  const closed = new Uint8Array(size);
  const queue = new MinHeap();
  const startTile = start.y * WORLD_COLS + start.x;
  DIRECTIONS.forEach((_, dir) => {
    const node = startTile * DIRECTIONS.length + dir;
    cost[node] = 0;
    queue.push(node, estimate(start.x, start.y));
  });

  for (let node = queue.pop(); node !== undefined; node = queue.pop()) {
    if (closed[node]) continue;
    closed[node] = 1;
    const tile = Math.floor(node / DIRECTIONS.length);
    const x = tile % WORLD_COLS;
    const y = Math.floor(tile / WORLD_COLS);
    if (goalTiles.has(tile)) {
      const path: Tile[] = [];
      for (let at = node; at !== -1; at = cameFrom[at]!) {
        const step = Math.floor(at / DIRECTIONS.length);
        path.push({ x: step % WORLD_COLS, y: Math.floor(step / WORLD_COLS) });
      }
      return path.reverse();
    }
    for (const [dir, step] of DIRECTIONS.entries()) {
      const nx = x + step.x;
      const ny = y + step.y;
      if (nx < 0 || ny < 0 || nx >= WORLD_COLS || ny >= WORLD_ROWS || !walkable(nx, ny)) continue;
      const next = (ny * WORLD_COLS + nx) * DIRECTIONS.length + dir;
      const total = cost[node]! + STEP_COST + (dir === node % DIRECTIONS.length ? 0 : TURN_COST);
      if (total >= cost[next]!) continue;
      cost[next] = total;
      cameFrom[next] = node;
      queue.push(next, total + estimate(nx, ny));
    }
  }
  return null;
}

/** Like findPath, but a goal that cannot be reached falls back to the nearest tile that can. */
export function findPathNear(start: Tile, goal: Tile, walkable: Walkable, radius = 2): Tile[] | null {
  const candidates: { tile: Tile; distance: number }[] = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      candidates.push({ tile: { x: goal.x + dx, y: goal.y + dy }, distance: dx * dx + dy * dy });
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  for (const { tile } of candidates) {
    const path = findPath(start, [tile], walkable);
    if (path) return path;
  }
  return null;
}
