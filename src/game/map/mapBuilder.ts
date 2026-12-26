import type { CityId } from '../../types/startup';
import type { BuildingPart, BuildingStyle, GroundTile, TileName } from '../art/tilesetGenerator';
import { TILE_SIZE, WORLD_COLS, WORLD_ROWS } from '../constants';
// Types only: cityMap.ts imports the cities, which are built with this file.
import type { CityMapDefinition, Zone } from './cityMap';

export interface TileRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// ---------------------------------------------------------------- Ground

export type GroundPaint = readonly [tile: GroundTile, x: number, y: number, w: number, h: number];

const SOLID_GROUND: ReadonlySet<GroundTile> = new Set<GroundTile>([
  'hedge', 'platform-edge', 'track-top', 'track-bottom',
  'najdi-wall', 'metro-edge', 'metro-track-top', 'metro-track-bottom',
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

/** Styles whose upper floors are windows from end to end. */
const RIBBON_STYLES: ReadonlySet<BuildingStyle> = new Set<BuildingStyle>(['lab', 'incubator']);

/** Top row is roof, the next a cornice, the last two a shopfront. */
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
  else part = RIBBON_STYLES.has(b.style) || (col - b.x) % 2 === 1 ? 'window' : 'wall';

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
  // Both cities' transit stops
  'prop-shuttle-sign': { cols: 2, rows: 1, body: [2, 6, 28, 9] },
  // Riyadh
  'prop-date-palm': TRUNK,
  'prop-pergola': { cols: 3, rows: 2, body: [1, 8, 46, 23] },
  'prop-najdi-arch': { cols: 3, rows: 1, body: [0, 4, 48, 11] },
  'prop-qahwa-stand': TABLE,
  'prop-majlis': TABLE,
  'prop-desert-planter': SMALL,
  'prop-shawarma-truck': { cols: 3, rows: 2, body: [0, 6, 48, 25] },
  'prop-metro-shelter': { cols: 3, rows: 1, body: [3, 4, 42, 11] },
  'prop-metro-car': { cols: 6, rows: 2, body: [0, 0, 96, 32] },
  'prop-kafd-sign': { cols: 3, rows: 1, body: [0, 4, 48, 11] },
} satisfies Record<string, PropSpec>;
export type PropKey = keyof typeof PROP_SPECS;

export type DecorKey =
  | 'prop-laptop' | 'prop-coffee-cup' | 'prop-microscope' | 'prop-flasks' | 'prop-centrifuge'
  | 'sign-cafe' | 'sign-garage' | 'sign-cowork' | 'sign-brick' | 'sign-glass' | 'sign-lab'
  | 'logo-helix' | 'logo-telomere' | 'logo-capsid'
  | 'prop-awning' | 'prop-roof-vent' | 'prop-solar'
  // Riyadh
  | 'prop-dallah' | 'prop-sadu-awning'
  | 'sign-olaya' | 'sign-kacst' | 'sign-the-garage' | 'sign-genalive' | 'sign-camelx' | 'sign-lifera'
  | 'logo-sequence' | 'logo-camel' | 'logo-bioreactor';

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

export const at = (key: PropKey, ...tiles: ReadonlyArray<readonly [number, number]>): PropPlacement[] =>
  tiles.map(([x, y]) => ({ key, x, y }));
export const on = (key: DecorKey, ...tiles: ReadonlyArray<readonly [number, number]>): TabletopPlacement[] =>
  tiles.map(([x, y]) => ({ key, x, y }));

// ---------------------------------------------------------------- Assembly

type Derived = 'ground' | 'buildingTiles' | 'transitStop' | 'isWalkable' | 'solidTerrainRects' | 'zoneAt';

/** What a city's data file provides. */
export interface CityMapSource extends Omit<CityMapDefinition, Derived> {
  /** Ground wherever nothing is painted. */
  baseGround: (col: number, row: number) => GroundTile;
  /** Painted in order over the base. */
  paint: readonly GroundPaint[];
  /** (x, y) is the left tile of the shuttle sign, which is added to the props. */
  transitStop: { x: number; y: number; label: string; destination: CityId };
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

/**
 * Marked tiles merged into as few rectangles as possible. Fewer seams means a
 * moving body has fewer edges to catch on. Clears the marks.
 */
function mergeRects(open: boolean[][]): TileRect[] {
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

export function buildCityMap({ baseGround, paint, transitStop, ...source }: CityMapSource): CityMapDefinition {
  const { buildings, zones } = source;
  const props = [...source.props, ...at('prop-shuttle-sign', [transitStop.x, transitStop.y])];
  const sign = PROP_SPECS['prop-shuttle-sign'];
  const ground = grid(baseGround);
  const buildingTiles = grid<TileName | null>(() => null);
  /** True where a tile cannot be walked on. */
  const collision = grid(() => false);

  for (const [tile, x, y, w, h] of paint) {
    forTiles({ x, y, w, h }, tile, (col, row) => {
      ground[row]![col] = tile;
    });
  }
  ground.forEach((tiles, row) =>
    tiles.forEach((tile, col) => {
      if (SOLID_GROUND.has(tile)) collision[row]![col] = true;
    }),
  );
  for (const building of buildings) {
    forTiles(building, building.style, (col, row) => {
      buildingTiles[row]![col] = buildingTile(building, col, row);
      collision[row]![col] = true;
    });
  }
  for (const { key, x, y } of props) {
    const { cols, rows } = PROP_SPECS[key];
    forTiles({ x, y, w: cols, h: rows }, key, (col, row) => {
      collision[row]![col] = true;
    });
  }

  return {
    ...source,
    props,
    ground,
    buildingTiles,
    transitStop: { ...transitStop, w: sign.cols, h: sign.rows },
    isWalkable: (col, row) => collision[row]?.[col] === false,
    solidTerrainRects: () => mergeRects(
      grid((col, row) => buildingTiles[row]![col] !== null || SOLID_GROUND.has(ground[row]![col]!)),
    ),
    zoneAt: (worldX, worldY) => {
      const col = Math.floor(worldX / TILE_SIZE);
      const row = Math.floor(worldY / TILE_SIZE);
      const inside = ({ rect }: Zone): boolean =>
        col >= rect.x && col < rect.x + rect.w && row >= rect.y && row < rect.y + rect.h;
      return zones.find(inside) ?? zones[zones.length - 1]!;
    },
  };
}
