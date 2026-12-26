import { hash } from '../art/pixelRenderer';
import { WORLD_COLS, WORLD_ROWS } from '../constants';
import type { Zone } from './cityMap';
import {
  at, buildCityMap, on,
  type Building, type GroundPaint, type PropPlacement, type TabletopPlacement, type WallDecorPlacement,
} from './mapBuilder';

/** First match wins: the streets rectangle covers whatever the others leave. */
const ZONES: readonly Zone[] = [
  {
    id: 'coffee_patio', name: 'Palo Alto Coffee Patio', shortName: 'Coffee Patio',
    rect: { x: 0, y: 0, w: 18, h: 16 },
  },
  {
    id: 'sand_hill', name: 'Sand Hill Road Office Strip', shortName: 'Sand Hill Road',
    rect: { x: 36, y: 0, w: 24, h: 16 },
  },
  {
    id: 'garage_coworking', name: 'Startup Garage & Bio-Co-working Hub', shortName: 'Startup Garage',
    rect: { x: 0, y: 22, w: 34, h: 18 },
  },
  {
    id: 'bay_streets', name: 'Bay Area Streets', shortName: 'Bay Area Streets',
    rect: { x: 0, y: 0, w: WORLD_COLS, h: WORLD_ROWS },
  },
];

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

const BUILDINGS: readonly Building[] = [
  { style: 'cafe', x: 2, y: 0, w: 13, h: 5, doors: [8], signBay: [6, 10] },
  { style: 'brick', x: 37, y: 2, w: 7, h: 9, doors: [40], signBay: [39, 41] },
  { style: 'glass', x: 45, y: 0, w: 7, h: 11, doors: [48] },
  { style: 'lab', x: 53, y: 1, w: 6, h: 10, doors: [55, 56] },
  { style: 'garage', x: 1, y: 23, w: 13, h: 5, doors: [12], rollup: [5, 10] },
  { style: 'cowork', x: 18, y: 23, w: 13, h: 5, doors: [21] },
];

/**
 * Founders (startups.json) stand on tiles (10,10) (8,29) (26,29) (43,27) (40,13) (48,13)
 * and (55,13). Keep those tiles, and at least one neighbour of each, clear.
 */
const PROPS: readonly PropPlacement[] = [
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

const TABLETOP: readonly TabletopPlacement[] = [
  ...on('prop-laptop', [11, 10], [7, 8], [19, 30], [20, 30], [22, 31], [3, 33]),
  ...on('prop-coffee-cup', [12, 10], [8, 8], [23, 31]),
  ...on('prop-microscope', [9, 29], [2, 30], [19, 33]),
  ...on('prop-flasks', [10, 29], [10, 32], [20, 33], [22, 34]),
  ...on('prop-centrifuge', [3, 30], [9, 32], [23, 34]),
];

const WALL_DECOR: readonly WallDecorPlacement[] = [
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

export const SILICON_VALLEY_MAP = buildCityMap({
  id: 'silicon_valley',
  name: 'Silicon Valley',
  spotLabel: 'Valley spot',
  playerSpawn: { x: 22, y: 19 },
  // Coffee patio to the left, Sand Hill Road to the right.
  backdropCentre: { x: 30, y: 11.5 },
  zones: ZONES,
  baseGround: (col, row) => {
    const roll = hash(col, row) % 12;
    return roll === 0 ? 'grass-flower' : roll < 4 ? 'grass-tuft' : 'grass';
  },
  paint: GROUND,
  buildings: BUILDINGS,
  props: PROPS,
  tabletop: TABLETOP,
  wallDecor: WALL_DECOR,
  transitStop: { x: 45, y: 34, label: 'Caltrain / Airport Shuttle', destination: 'riyadh' },
});
