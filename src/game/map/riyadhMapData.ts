import { hash } from '../art/pixelRenderer';
import { WORLD_COLS, WORLD_ROWS } from '../constants';
import type { Zone } from './cityMap';
import {
  at, buildCityMap, on,
  type Building, type GroundPaint, type PropPlacement, type TabletopPlacement, type WallDecorPlacement,
} from './mapBuilder';

/** First match wins: the boulevard rectangle covers whatever the others leave. */
const ZONES: readonly Zone[] = [
  {
    id: 'olaya_cafe', name: 'Al Olaya / Diriyah Café Courtyard', shortName: 'Olaya Café',
    rect: { x: 0, y: 0, w: 18, h: 16 },
  },
  {
    id: 'kafd_strip', name: 'KAFD Biotech Strip', shortName: 'KAFD Strip',
    rect: { x: 36, y: 0, w: 24, h: 16 },
  },
  {
    id: 'kacst_garage', name: 'KACST & The Garage Bio-Innovation Hub', shortName: 'KACST & Garage',
    rect: { x: 0, y: 22, w: 34, h: 18 },
  },
  {
    id: 'king_fahd_metro', name: 'King Fahd Blvd & Riyadh Metro Plaza', shortName: 'King Fahd Blvd',
    rect: { x: 0, y: 0, w: WORLD_COLS, h: WORLD_ROWS },
  },
];

/** Painted in order over a base of sand. */
const GROUND: readonly GroundPaint[] = [
  // Olaya Street, running north to south
  ['limestone', 20, 0, 4, 17],
  ['limestone', 30, 0, 4, 17],
  ['road', 24, 0, 6, 17],
  ['road-dash-v', 26, 0, 1, 16],

  // King Fahd Boulevard
  ['limestone', 0, 16, 24, 1],
  ['limestone', 30, 16, 30, 1],
  ['road', 0, 17, 60, 4],
  ['road-dash-h', 0, 18, 60, 1],
  ['road', 24, 17, 6, 4],
  ['limestone', 0, 21, 60, 1],
  ['crosswalk-v', 24, 8, 6, 2],
  ['crosswalk-h', 8, 17, 3, 4],
  ['crosswalk-h', 21, 17, 3, 4],
  ['crosswalk-h', 30, 17, 3, 4],
  ['crosswalk-h', 47, 17, 3, 4],

  // Café courtyard, walled in the Najdi way, with a gate to the south and one to the east
  ['sandstone', 1, 5, 16, 9],
  ['sandstone-inlay', 6, 9, 5, 3],
  ['najdi-wall', 0, 5, 1, 10],
  ['najdi-wall', 0, 14, 8, 1],
  ['najdi-wall', 11, 14, 7, 1],
  ['najdi-wall', 17, 0, 1, 9],
  ['najdi-wall', 17, 12, 1, 3],
  ['sandstone', 17, 9, 1, 3],
  ['limestone', 18, 9, 2, 3],
  ['limestone', 8, 14, 3, 2],

  // KAFD plaza
  ['hedge', 37, 0, 23, 2],
  ['hedge', 43, 0, 2, 11],
  ['hedge', 52, 0, 1, 11],
  ['hedge', 59, 0, 1, 11],
  ['kafd-plaza', 34, 11, 26, 3],
  ['limestone', 38, 14, 4, 2],
  ['limestone', 47, 14, 3, 2],
  ['limestone', 54, 14, 4, 2],

  // KACST wet labs and The Garage
  ['limestone', 15, 22, 3, 14],
  ['limestone', 31, 22, 4, 14],
  ['garage-floor', 1, 28, 14, 7],
  ['sandstone', 18, 28, 13, 7],
  ['sandstone-inlay', 24, 30, 4, 3],
  ['limestone', 0, 35, 35, 1],
  ['najdi-wall', 0, 36, 35, 1],

  // Metro plaza and platform
  ['sandstone', 36, 23, 23, 9],
  ['sandstone-inlay', 44, 26, 5, 3],
  ['limestone', 39, 22, 3, 1],
  ['limestone', 47, 22, 3, 1],
  ['limestone', 54, 22, 3, 1],
  ['metro-platform', 35, 33, 25, 3],
  ['metro-edge', 35, 36, 25, 1],
  ['limestone', 38, 32, 3, 1],
  ['limestone', 47, 32, 3, 1],
  ['limestone', 55, 32, 3, 1],
  ['metro-track-top', 0, 37, 60, 1],
  ['metro-track-bottom', 0, 38, 60, 1],
  ['najdi-wall', 0, 39, 60, 1],
];

const BUILDINGS: readonly Building[] = [
  { style: 'najdi', x: 0, y: 0, w: 17, h: 5, doors: [8], signBay: [6, 10] },
  { style: 'kafd', x: 37, y: 2, w: 6, h: 9, doors: [40] },
  { style: 'kafd-silver', x: 45, y: 1, w: 7, h: 10, doors: [48] },
  { style: 'kafd', x: 53, y: 0, w: 6, h: 11, doors: [55, 56] },
  { style: 'incubator', x: 1, y: 23, w: 14, h: 5, doors: [12] },
  { style: 'incubator', x: 18, y: 23, w: 13, h: 5, doors: [20], rollup: [23, 28] },
];

/**
 * Representatives (riyadh-startups.json) stand on tiles (7,10) (8,31) (26,31) (46,27)
 * (40,13) (48,13) and (56,13). Keep those tiles, and at least one neighbour of each, clear.
 */
const PROPS: readonly PropPlacement[] = [
  // Café courtyard
  ...at('prop-qahwa-stand', [2, 7]),
  ...at('prop-espresso-stand', [5, 7]),
  ...at('prop-pergola', [12, 6], [12, 10]),
  ...at('prop-cafe-table', [8, 10]),
  ...at('prop-chair', [10, 10]),
  ...at('prop-majlis', [2, 10], [2, 12]),
  ...at('prop-date-palm', [1, 9], [5, 12], [16, 13], [16, 5]),
  ...at('prop-desert-planter', [1, 5], [7, 5], [10, 5], [7, 15], [11, 15]),

  // Olaya Street
  ...at('prop-najdi-arch', [20, 6], [31, 3]),
  ...at('prop-date-palm', [18, 2], [18, 6], [18, 13], [34, 1], [34, 5], [34, 9], [35, 14]),
  ...at('prop-lamp', [23, 3], [30, 6], [23, 13], [30, 13]),
  ...at('prop-majlis', [21, 1], [31, 8]),

  // King Fahd Boulevard
  ...at('prop-date-palm',
    [2, 22], [6, 22], [11, 22], [19, 22], [23, 22], [27, 22], [36, 22], [44, 22], [51, 22], [58, 22],
    [2, 15], [5, 15], [14, 15]),
  ...at('prop-lamp', [4, 16], [17, 16], [43, 16], [52, 16], [6, 21], [26, 21], [45, 21]),
  ...at('prop-bench', [14, 16], [35, 16]),
  ...at('prop-ev-white', [13, 20], [41, 17]),
  ...at('prop-ev-teal', [4, 17], [54, 20]),

  // KAFD
  ...at('prop-date-palm', [36, 10], [43, 11], [52, 11], [37, 15], [51, 15], [53, 15], [58, 15]),
  ...at('prop-kafd-sign', [43, 14]),
  ...at('prop-desert-planter', [38, 11], [42, 11], [46, 11], [50, 11], [54, 11], [58, 11], [37, 14], [58, 14]),

  // KACST wet labs
  ...at('prop-lab-bench', [9, 31], [2, 30], [2, 33], [6, 33], [10, 33]),
  ...at('prop-incubator', [1, 28], [2, 28], [14, 28]),
  ...at('prop-shelf', [3, 28]),
  ...at('prop-whiteboard', [8, 28]),
  ...at('prop-desk', [5, 31]),

  // The Garage lounge
  ...at('prop-whiteboard', [22, 28], [26, 28]),
  ...at('prop-desk', [19, 30], [22, 33]),
  ...at('prop-chair', [21, 30], [24, 33]),
  ...at('prop-lab-bench', [19, 32]),
  ...at('prop-beanbag-teal', [28, 32]),
  ...at('prop-beanbag-gold', [29, 30]),
  ...at('prop-beanbag-coral', [27, 34]),
  ...at('prop-majlis', [29, 34]),
  ...at('prop-desert-planter', [18, 28], [30, 28], [18, 34]),

  // Metro plaza
  ...at('prop-shawarma-truck', [39, 24]),
  ...at('prop-menu-board', [43, 25]),
  ...at('prop-pergola', [52, 24], [52, 28]),
  ...at('prop-umbrella-table', [47, 24]),
  ...at('prop-chair', [46, 24], [49, 24]),
  ...at('prop-majlis', [38, 29], [41, 29]),
  ...at('prop-bike-rack', [56, 25], [57, 25]),
  ...at('prop-date-palm', [36, 25], [36, 30], [44, 30], [47, 30], [57, 30], [58, 24]),
  ...at('prop-desert-planter', [36, 27], [50, 23], [58, 27]),

  // Metro stop
  ...at('prop-desert-planter',
    [36, 32], [37, 32], [41, 32], [42, 32], [44, 32], [45, 32], [50, 32], [54, 32], [58, 32], [59, 32]),
  ...at('prop-metro-shelter', [40, 34], [51, 34]),
  ...at('prop-lamp', [37, 34], [48, 34], [57, 34]),
  ...at('prop-platform-rail', ...Array.from({ length: 25 }, (_, i) => [35 + i, 36] as const)),
  ...at('prop-metro-car', [38, 37], [44, 37], [50, 37]),
];

const TABLETOP: readonly TabletopPlacement[] = [
  ...on('prop-laptop', [8, 10], [19, 30], [20, 30], [22, 33], [5, 31]),
  ...on('prop-dallah', [9, 10], [47, 24], [23, 33]),
  ...on('prop-microscope', [9, 31], [2, 30], [6, 33], [19, 32]),
  ...on('prop-flasks', [10, 31], [3, 33], [11, 33], [20, 32]),
  ...on('prop-centrifuge', [3, 30], [2, 33], [10, 33]),
];

const WALL_DECOR: readonly WallDecorPlacement[] = [
  { key: 'prop-sadu-awning', x: 24, y: 48 },
  { key: 'sign-olaya', x: 104, y: 30 },
  { key: 'prop-roof-vent', x: 40, y: 0 },
  { key: 'prop-roof-vent', x: 216, y: 0 },
  { key: 'sign-kacst', x: 80, y: 383 },
  { key: 'prop-solar', x: 24, y: 367 },
  { key: 'prop-roof-vent', x: 200, y: 368 },
  { key: 'sign-the-garage', x: 384, y: 383 },
  { key: 'prop-solar', x: 296, y: 367 },
  { key: 'prop-solar', x: 332, y: 367 },
  { key: 'prop-roof-vent', x: 468, y: 368 },
  { key: 'logo-sequence', x: 624, y: 76 },
  { key: 'sign-genalive', x: 616, y: 129 },
  { key: 'prop-solar', x: 620, y: 31 },
  { key: 'logo-camel', x: 760, y: 60 },
  { key: 'sign-camelx', x: 752, y: 129 },
  { key: 'prop-roof-vent', x: 736, y: 16 },
  { key: 'prop-roof-vent', x: 800, y: 16 },
  { key: 'logo-bioreactor', x: 880, y: 48 },
  { key: 'sign-lifera', x: 872, y: 129 },
  { key: 'prop-solar', x: 864, y: 0 },
];

export const RIYADH_MAP = buildCityMap({
  id: 'riyadh',
  name: 'Riyadh',
  spotLabel: 'Riyadh spot',
  playerSpawn: { x: 22, y: 19 },
  // Café courtyard to the left, KAFD to the right.
  backdropCentre: { x: 30, y: 11.5 },
  zones: ZONES,
  baseGround: (col, row) => {
    const roll = hash(col, row) % 14;
    return roll === 0 ? 'sand-shrub' : roll < 4 ? 'sand-ripple' : 'sand';
  },
  paint: GROUND,
  buildings: BUILDINGS,
  props: PROPS,
  tabletop: TABLETOP,
  wallDecor: WALL_DECOR,
  transitStop: { x: 45, y: 34, label: 'Riyadh Metro / Airport Shuttle', destination: 'silicon_valley' },
});
