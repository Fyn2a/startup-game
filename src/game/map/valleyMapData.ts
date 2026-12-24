import type { ZoneId } from '../../types/startup';
import type { BuildingPart, BuildingStyle, GroundTile, TileName } from '../art/tilesetGenerator';
import { hash } from '../art/pixelRenderer';
import { TILE_SIZE, WORLD_COLS, WORLD_ROWS } from '../constants';

export interface TileRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const PLAYER_SPAWN = { x: 22, y: 19 } as const;

// ---------------------------------------------------------------- Zones

export interface Zone {
  id: ZoneId;
  name: string;
  rect: TileRect;
}

/** First match wins: the streets rectangle covers whatever the others leave. */
export const ZONES: readonly Zone[] = [
  { id: 'coffee_patio', name: 'Palo Alto Coffee Patio', rect: { x: 0, y: 0, w: 18, h: 16 } },
  { id: 'sand_hill', name: 'Sand Hill Road Office Strip', rect: { x: 36, y: 0, w: 24, h: 16 } },
  { id: 'garage_coworking', name: 'Startup Garage & Bio-Co-working Hub', rect: { x: 0, y: 22, w: 34, h: 18 } },
  { id: 'bay_streets', name: 'Bay Area Streets', rect: { x: 0, y: 0, w: WORLD_COLS, h: WORLD_ROWS } },
];

// ---------------------------------------------------------------- Ground

type GroundPaint = readonly [tile: GroundTile, x: number, y: number, w: number, h: number];

/** Painted in order over a base of grass. */
const GROUND: readonly GroundPaint[] = [
  // El Camino Real, running north to south
  ['sidewalk', 21, 0, 3, 17],
  ['sidewalk', 30, 0, 3, 17],
  ['road', 24, 0, 6, 17],
  ['road-dash-v', 26, 0, 1, 16],

  // Main boulevard
  ['sidewalk', 0, 16, 24, 1],
  ['sidewalk', 30, 16, 30, 1],
  ['road', 0, 17, 60, 4],
  ['road-dash-h', 0, 18, 60, 1],
  ['road', 24, 17, 6, 4],
  ['sidewalk', 0, 21, 60, 1],
  ['crosswalk-v', 24, 12, 6, 2],
  ['crosswalk-h', 14, 17, 3, 4],
  ['crosswalk-h', 21, 17, 3, 4],
  ['crosswalk-h', 30, 17, 3, 4],
  ['crosswalk-h', 54, 17, 3, 4],

  // Palo Alto coffee patio
  ['patio', 1, 5, 16, 10],
  ['sidewalk', 17, 12, 4, 2],
  ['sidewalk', 9, 15, 3, 1],

  // Sand Hill Road plaza
  ['hedge', 37, 0, 23, 2],
  ['hedge', 44, 0, 1, 11],
  ['hedge', 52, 0, 1, 11],
  ['hedge', 59, 0, 1, 11],
  ['sidewalk', 33, 11, 27, 3],
  ['sidewalk', 39, 14, 3, 2],
  ['sidewalk', 47, 14, 3, 2],
  ['sidewalk', 54, 14, 3, 2],

  // Startup garage and co-working yard
  ['sidewalk', 14, 22, 4, 14],
  ['sidewalk', 31, 22, 4, 14],
  ['garage-floor', 1, 28, 13, 7],
  ['garage-floor-worn', 7, 30, 1, 1],
  ['garage-floor-worn', 5, 33, 1, 1],
  ['garage-floor-worn', 11, 31, 1, 1],
  ['deck', 18, 28, 13, 7],
  ['sidewalk', 0, 35, 35, 1],
  ['hedge', 0, 36, 35, 1],

  // Food truck plaza and Caltrain stop
  ['paver', 36, 23, 23, 9],
  ['sidewalk', 39, 22, 3, 1],
  ['sidewalk', 54, 22, 3, 1],
  ['platform', 35, 33, 25, 3],
  ['platform-edge', 35, 36, 25, 1],
  ['sidewalk', 38, 32, 3, 1],
  ['sidewalk', 47, 32, 3, 1],
  ['sidewalk', 55, 32, 3, 1],
  ['track-top', 0, 37, 60, 1],
  ['track-bottom', 0, 38, 60, 1],
  ['hedge', 0, 39, 60, 1],
];

const SOLID_GROUND: ReadonlySet<GroundTile> = new Set<GroundTile>([
  'hedge', 'platform-edge', 'track-top', 'track-bottom',
]);

// ---------------------------------------------------------------- Buildings

export interface Building extends TileRect {
  style: BuildingStyle;
  /** World columns that hold a door. */
  doors: readonly number[];
  /** World column range (inclusive) of a roll-up garage door. */
  rollup?: readonly [number, number];
  /** World column range (inclusive) kept free of upper windows for signage. */
  signBay?: readonly [number, number];
}

/** Top row is roof, the next a cornice, the last two a shopfront. */
export const BUILDINGS: readonly Building[] = [
  { style: 'cafe', x: 2, y: 0, w: 13, h: 5, doors: [8], signBay: [6, 10] },
  { style: 'brick', x: 37, y: 2, w: 7, h: 9, doors: [40], signBay: [39, 41] },
  { style: 'glass', x: 45, y: 0, w: 7, h: 11, doors: [48] },
  { style: 'lab', x: 53, y: 1, w: 6, h: 10, doors: [55, 56] },
  { style: 'garage', x: 1, y: 23, w: 13, h: 5, doors: [12], rollup: [5, 10] },
  { style: 'cowork', x: 18, y: 23, w: 13, h: 5, doors: [21] },
];

function buildingTile(b: Building, col: number, row: number): TileName {
  const fromTop = row - b.y;
  const fromBottom = b.y + b.h - 1 - row;
  const [rollLeft, rollRight] = b.rollup ?? [-1, -1];
  const [bayLeft, bayRight] = b.signBay ?? [-1, -1];
  let part: BuildingPart;
  let left = b.x;
  let right = b.x + b.w - 1;

  if (fromTop === 0) part = 'roof';
  else if (fromTop === 1) part = 'cornice';
  else if (b.rollup && col >= rollLeft && col <= rollRight && fromBottom <= 2) {
    part = fromBottom === 2 ? 'rollup-top' : fromBottom === 1 ? 'rollup-mid' : 'rollup-base';
    left = rollLeft;
    right = rollRight;
  } else if (fromBottom <= 1) {
    const door = b.doors.includes(col);
    if (fromBottom === 1) part = door ? 'door-top' : 'shop-top';
    else part = door ? 'door-base' : 'shop-base';
  } else if (col >= bayLeft && col <= bayRight) part = 'wall';
  else part = b.style === 'lab' || (col - b.x) % 2 === 1 ? 'window' : 'wall';

  return `${b.style}-${part}${col === left ? '-l' : col === right ? '-r' : ''}`;
}

// ---------------------------------------------------------------- Props

/** Footprint in whole tiles plus the solid pixel box [x, y, w, h] inside it. */
export interface PropSpec {
  cols: number;
  rows: number;
  body: readonly [number, number, number, number];
}

const TABLE: PropSpec = { cols: 2, rows: 1, body: [1, 3, 30, 12] };
const SMALL: PropSpec = { cols: 1, rows: 1, body: [2, 4, 12, 11] };
const TRUNK: PropSpec = { cols: 1, rows: 1, body: [4, 8, 8, 7] };

export const PROP_SPECS = {
  'prop-cafe-table': TABLE,
  'prop-umbrella-table': TABLE,
  'prop-chair': SMALL,
  'prop-espresso-stand': TABLE,
  'prop-planter': SMALL,
  'prop-hedge-planter': { cols: 2, rows: 1, body: [0, 3, 32, 12] },
  'prop-lab-bench': TABLE,
  'prop-desk': TABLE,
  'prop-incubator': { cols: 1, rows: 1, body: [1, 2, 14, 13] },
  'prop-shelf': TABLE,
  'prop-whiteboard': { cols: 2, rows: 1, body: [0, 6, 32, 9] },
  'prop-beanbag-coral': SMALL,
  'prop-beanbag-teal': SMALL,
  'prop-beanbag-gold': SMALL,
  'prop-palm': TRUNK,
  'prop-round-tree': TRUNK,
  'prop-cypress': { cols: 1, rows: 1, body: [2, 4, 12, 11] },
  'prop-bike-rack': { cols: 1, rows: 1, body: [0, 5, 16, 10] },
  'prop-bench': TABLE,
  'prop-lamp': TRUNK,
  'prop-food-truck': { cols: 3, rows: 2, body: [0, 6, 48, 25] },
  'prop-menu-board': SMALL,
  // The platform edge under the rail is already solid ground.
  'prop-platform-rail': { cols: 1, rows: 1, body: [0, 0, 16, 16] },
  'prop-station-shelter': { cols: 3, rows: 1, body: [3, 4, 42, 11] },
  'prop-train-car': { cols: 6, rows: 2, body: [0, 0, 96, 32] },
  'prop-monument-sign': { cols: 3, rows: 1, body: [0, 4, 48, 11] },
  'prop-ev-teal': TABLE,
  'prop-ev-white': TABLE,
} satisfies Record<string, PropSpec>;
export type PropKey = keyof typeof PROP_SPECS;

export type DecorKey =
  | 'prop-laptop' | 'prop-coffee-cup' | 'prop-microscope' | 'prop-flasks' | 'prop-centrifuge'
  | 'sign-cafe' | 'sign-garage' | 'sign-cowork' | 'sign-brick' | 'sign-glass' | 'sign-lab'
  | 'logo-helix' | 'logo-telomere' | 'logo-capsid'
  | 'prop-awning' | 'prop-roof-vent' | 'prop-solar';

/** A solid prop; (x, y) is the top-left tile of its footprint. */
export interface PropPlacement {
  key: PropKey;
  x: number;
  y: number;
}

/** A small item standing on a table or bench; (x, y) is the tile it stands over. */
export interface TabletopPlacement {
  key: DecorKey;
  x: number;
  y: number;
}

/** Flat building decoration; (x, y) is its top-left corner in pixels. */
export interface WallDecorPlacement {
  key: DecorKey;
  x: number;
  y: number;
}

const at = (key: PropKey, ...tiles: ReadonlyArray<readonly [number, number]>): PropPlacement[] =>
  tiles.map(([x, y]) => ({ key, x, y }));
const on = (key: DecorKey, ...tiles: ReadonlyArray<readonly [number, number]>): TabletopPlacement[] =>
  tiles.map(([x, y]) => ({ key, x, y }));

/**
 * Founders (startups.json) stand on tiles (10,10) (8,29) (26,29) (43,27) (40,13) (48,13)
 * and (55,13). Keep those tiles, and at least one neighbour of each, clear.
 */
export const PROPS: readonly PropPlacement[] = [
  // Coffee patio
  ...at('prop-espresso-stand', [3, 7]),
  ...at('prop-umbrella-table', [4, 11], [12, 7], [13, 12]),
  ...at('prop-cafe-table', [11, 10], [7, 8]),
  ...at('prop-chair', [3, 11], [6, 11], [14, 7], [13, 10], [12, 12], [15, 12]),
  ...at('prop-planter', [1, 5], [16, 5], [16, 10], [6, 5], [10, 5]),
  ...at('prop-hedge-planter', [1, 14], [3, 14], [5, 14], [7, 14], [12, 14], [14, 14]),

  // El Camino Real
  ...at('prop-palm', [19, 2], [19, 6], [19, 10], [34, 2], [34, 6], [34, 9], [19, 15], [34, 15]),
  ...at('prop-bike-rack', [21, 4], [21, 5], [32, 8]),
  ...at('prop-bench', [31, 3]),
  ...at('prop-lamp', [21, 9], [32, 5]),

  // Boulevard
  ...at('prop-palm', [3, 22], [8, 22], [12, 22], [20, 22], [25, 22], [29, 22], [37, 22], [44, 22], [49, 22], [58, 22]),
  ...at('prop-bike-rack', [35, 16], [36, 16], [18, 21], [19, 21]),
  ...at('prop-lamp', [5, 16], [18, 16], [44, 16], [52, 16], [6, 21], [27, 21], [47, 21]),
  ...at('prop-ev-teal', [40, 20], [5, 17]),
  ...at('prop-ev-white', [9, 20], [49, 17]),

  // Sand Hill Road
  ...at('prop-planter', [38, 11], [42, 11], [46, 11], [50, 11], [53, 11], [58, 11]),
  ...at('prop-cypress', [44, 11], [52, 11], [59, 11]),
  ...at('prop-round-tree', [37, 14], [46, 14], [51, 14], [53, 14], [58, 14]),
  ...at('prop-monument-sign', [42, 14]),

  // Startup garage
  ...at('prop-lab-bench', [9, 29], [2, 30], [9, 32]),
  ...at('prop-incubator', [1, 28], [2, 28]),
  ...at('prop-shelf', [3, 28]),
  ...at('prop-desk', [3, 33]),
  ...at('prop-chair', [5, 33]),
  ...at('prop-bike-rack', [13, 33]),

  // Bio-co-working yard
  ...at('prop-whiteboard', [23, 28], [27, 28]),
  ...at('prop-desk', [19, 30], [22, 31]),
  ...at('prop-chair', [21, 30], [24, 31]),
  ...at('prop-lab-bench', [19, 33], [22, 34]),
  ...at('prop-incubator', [18, 33]),
  ...at('prop-beanbag-coral', [27, 32]),
  ...at('prop-beanbag-teal', [29, 31]),
  ...at('prop-beanbag-gold', [28, 34]),
  ...at('prop-planter', [18, 28], [30, 28], [30, 34]),

  // Food truck corner
  ...at('prop-food-truck', [38, 24]),
  ...at('prop-menu-board', [42, 25]),
  ...at('prop-umbrella-table', [46, 26], [51, 24], [50, 29]),
  ...at('prop-chair', [45, 26], [48, 26], [53, 24], [52, 29]),
  ...at('prop-bike-rack', [56, 25], [57, 25], [58, 25]),
  ...at('prop-palm', [36, 30], [44, 30], [57, 29]),
  ...at('prop-planter', [36, 23], [48, 23], [58, 23]),
  ...at('prop-bench', [39, 29]),

  // Caltrain stop
  ...at('prop-hedge-planter', [36, 32], [42, 32], [44, 32], [51, 32], [53, 32], [58, 32]),
  ...at('prop-station-shelter', [41, 34], [51, 34]),
  ...at('prop-lamp', [37, 34], [47, 34], [57, 34]),
  ...at('prop-platform-rail', ...Array.from({ length: 25 }, (_, i) => [35 + i, 36] as const)),
  ...at('prop-train-car', [38, 37], [44, 37], [50, 37]),
];

export const TABLETOP: readonly TabletopPlacement[] = [
  ...on('prop-laptop', [11, 10], [7, 8], [19, 30], [20, 30], [22, 31], [3, 33]),
  ...on('prop-coffee-cup', [12, 10], [8, 8], [23, 31]),
  ...on('prop-microscope', [9, 29], [2, 30], [19, 33]),
  ...on('prop-flasks', [10, 29], [10, 32], [20, 33], [22, 34]),
  ...on('prop-centrifuge', [3, 30], [9, 32], [23, 34]),
];

export const WALL_DECOR: readonly WallDecorPlacement[] = [
  { key: 'prop-awning', x: 32, y: 48 },
  { key: 'sign-cafe', x: 104, y: 30 },
  { key: 'sign-garage', x: 104, y: 383 },
  { key: 'sign-cowork', x: 360, y: 383 },
  { key: 'prop-solar', x: 24, y: 367 },
  { key: 'prop-solar', x: 60, y: 367 },
  { key: 'prop-roof-vent', x: 184, y: 368 },
  { key: 'prop-solar', x: 296, y: 367 },
  { key: 'prop-solar', x: 332, y: 367 },
  { key: 'prop-roof-vent', x: 448, y: 368 },
  { key: 'logo-helix', x: 632, y: 72 },
  { key: 'sign-brick', x: 624, y: 129 },
  { key: 'prop-roof-vent', x: 608, y: 31 },
  { key: 'prop-solar', x: 660, y: 31 },
  { key: 'logo-telomere', x: 760, y: 44 },
  { key: 'sign-glass', x: 752, y: 129 },
  { key: 'prop-roof-vent', x: 736, y: 0 },
  { key: 'prop-roof-vent', x: 800, y: 0 },
  { key: 'logo-capsid', x: 880, y: 56 },
  { key: 'sign-lab', x: 864, y: 129 },
  { key: 'prop-solar', x: 864, y: 15 },
];

// ---------------------------------------------------------------- Assembly

export interface ValleyMap {
  ground: GroundTile[][];
  /** Building tiles, or null where there is no building. */
  buildings: (TileName | null)[][];
  /** collision[row][col] is true where a tile cannot be walked on. */
  collision: boolean[][];
}

const grid = <T>(value: (col: number, row: number) => T): T[][] =>
  Array.from({ length: WORLD_ROWS }, (_, row) => Array.from({ length: WORLD_COLS }, (_, col) => value(col, row)));

/** Visit each tile in a rectangle, rejecting anything that leaves the map. */
function forTiles(rect: TileRect, what: string, visit: (col: number, row: number) => void): void {
  if (rect.x < 0 || rect.y < 0 || rect.x + rect.w > WORLD_COLS || rect.y + rect.h > WORLD_ROWS) {
    throw new Error(`${what} at (${rect.x}, ${rect.y}) extends outside the map`);
  }
  for (let row = rect.y; row < rect.y + rect.h; row++) {
    for (let col = rect.x; col < rect.x + rect.w; col++) visit(col, row);
  }
}

function buildValleyMap(): ValleyMap {
  const ground = grid<GroundTile>((col, row) => {
    const roll = hash(col, row) % 12;
    return roll === 0 ? 'grass-flower' : roll < 4 ? 'grass-tuft' : 'grass';
  });
  const buildings = grid<TileName | null>(() => null);
  const collision = grid(() => false);

  for (const [tile, x, y, w, h] of GROUND) {
    forTiles({ x, y, w, h }, tile, (col, row) => {
      ground[row]![col] = tile;
    });
  }
  ground.forEach((tiles, row) =>
    tiles.forEach((tile, col) => {
      if (SOLID_GROUND.has(tile)) collision[row]![col] = true;
    }),
  );
  for (const building of BUILDINGS) {
    forTiles(building, building.style, (col, row) => {
      buildings[row]![col] = buildingTile(building, col, row);
      collision[row]![col] = true;
    });
  }
  for (const { key, x, y } of PROPS) {
    const { cols, rows } = PROP_SPECS[key];
    forTiles({ x, y, w: cols, h: rows }, key, (col, row) => {
      collision[row]![col] = true;
    });
  }
  return { ground, buildings, collision };
}

export const VALLEY_MAP: ValleyMap = buildValleyMap();

export function isWalkable(col: number, row: number): boolean {
  return VALLEY_MAP.collision[row]?.[col] === false;
}

export function zoneAt(worldX: number, worldY: number): Zone {
  const col = Math.floor(worldX / TILE_SIZE);
  const row = Math.floor(worldY / TILE_SIZE);
  const inside = ({ rect }: Zone): boolean =>
    col >= rect.x && col < rect.x + rect.w && row >= rect.y && row < rect.y + rect.h;
  return ZONES.find(inside) ?? ZONES[ZONES.length - 1]!;
}

/**
 * Solid terrain and buildings merged into as few rectangles as possible, in
 * tiles. Fewer seams means a moving body has fewer edges to catch on.
 */
export function solidTerrainRects(): TileRect[] {
  const open = grid(
    (col, row) => VALLEY_MAP.buildings[row]![col] !== null || SOLID_GROUND.has(VALLEY_MAP.ground[row]![col]!),
  );
  const rects: TileRect[] = [];
  for (let y = 0; y < WORLD_ROWS; y++) {
    for (let x = 0; x < WORLD_COLS; x++) {
      if (!open[y]![x]) continue;
      let w = 1;
      while (open[y]![x + w]) w++;
      let h = 1;
      while (open[y + h]?.slice(x, x + w).every(Boolean)) h++;
      for (let row = y; row < y + h; row++) open[row]!.fill(false, x, x + w);
      rects.push({ x, y, w, h });
    }
  }
  return rects;
}
