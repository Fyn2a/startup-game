import type Phaser from 'phaser';
import { TILE_SIZE } from '../constants';
import { P } from './palette';
import { PixelCanvas, registerTexture } from './pixelRenderer';

export const TILESET_KEY = 'tile-cities';
/** Each tile is extruded by one pixel so neighbours never bleed when zoomed. */
export const TILESET_MARGIN = 1;
export const TILESET_SPACING = 2;
const TILESET_COLUMNS = 16;

const GROUND_TILES = [
  'grass', 'grass-tuft', 'grass-flower', 'hedge',
  'sidewalk', 'road', 'road-dash-h', 'road-dash-v', 'crosswalk-h', 'crosswalk-v',
  'patio', 'garage-floor', 'garage-floor-worn', 'deck', 'paver',
  'platform', 'platform-edge', 'track-top', 'track-bottom',
  // Riyadh
  'sand', 'sand-ripple', 'sand-shrub', 'sandstone', 'sandstone-inlay', 'limestone', 'najdi-wall', 'kafd-plaza',
  'metro-platform', 'metro-edge', 'metro-track-top', 'metro-track-bottom',
] as const;
export type GroundTile = (typeof GROUND_TILES)[number];

const BUILDING_STYLES = ['cafe', 'garage', 'cowork', 'brick', 'glass', 'lab', 'najdi', 'incubator', 'kafd', 'kafd-silver'] as const;
export type BuildingStyle = (typeof BUILDING_STYLES)[number];

const BUILDING_PARTS = [
  'roof', 'cornice', 'wall', 'window', 'shop-top', 'shop-base', 'door-top', 'door-base',
  'rollup-top', 'rollup-mid', 'rollup-base',
] as const;
export type BuildingPart = (typeof BUILDING_PARTS)[number];

/** '-l' and '-r' carry the outline for the left and right ends of a run. */
const SIDES = ['', '-l', '-r'] as const;
export type TileSide = (typeof SIDES)[number];
export type BuildingTile = `${BuildingStyle}-${BuildingPart}${TileSide}`;
export type TileName = GroundTile | BuildingTile;

type Draw = (p: PixelCanvas) => void;

const grass: Draw = (p) => {
  p.fill(P.grass).speckle(7, P.grassLight, 3).speckle(6, P.grassDark, 11);
};

const road: Draw = (p) => {
  p.fill(P.asphalt).speckle(9, P.asphaltLight, 5).speckle(8, P.asphaltDark, 17);
};

const track = (railY: number): Draw => (p) => {
  p.fill(P.ballast).speckle(26, P.ballastDark, 23).speckle(14, P.creamDark, 31);
  for (const x of [2, 10]) p.rect(x, 0, 4, 16, P.trunk).rect(x, 0, 1, 16, P.wood);
  p.rect(0, railY, 16, 1, P.steelLight).rect(0, railY + 1, 16, 1, P.steelDark).rect(0, railY + 2, 16, 1, P.outline);
};

const sand: Draw = (p) => {
  p.fill(P.sand).speckle(8, P.sandLight, 3).speckle(7, P.sandDark, 11);
};

const sandstonePavers: Draw = (p) => {
  p.fill(P.sandstoneDark);
  p.rect(0, 0, 7, 7, P.sandstone).rect(8, 0, 7, 7, P.limestone);
  p.rect(0, 8, 7, 7, P.limestone).rect(8, 8, 7, 7, P.sandstone);
  p.rect(0, 0, 7, 1, P.limestoneLight).rect(8, 8, 7, 1, P.limestoneLight);
};

/** Concrete slab track of the driverless metro, with a blue guide strip. */
const metroTrack = (railY: number): Draw => (p) => {
  p.fill(P.epoxy).speckle(8, P.epoxyDark, 29).rect(7, 0, 2, 16, P.epoxyDark);
  p.rect(0, railY, 16, 1, P.white).rect(0, railY + 1, 16, 1, P.steelDark).rect(0, railY + 2, 16, 1, P.outline);
  p.rect(0, railY > 8 ? 2 : 13, 16, 1, P.metroBlue);
};

const GROUND_DRAW: Record<GroundTile, Draw> = {
  grass,
  'grass-tuft': (p) => {
    grass(p);
    for (const [x, y] of [[4, 5], [11, 10]] as const) {
      p.rect(x, y, 1, 3, P.leaf).px(x - 1, y - 1, P.leaf).px(x + 1, y - 1, P.leafLight);
    }
  },
  'grass-flower': (p) => {
    grass(p);
    for (const [x, y, c] of [[4, 4, P.gold], [11, 7, P.white], [6, 12, P.coral]] as const) {
      p.rect(x - 1, y, 3, 1, c).rect(x, y - 1, 1, 3, c).px(x, y, P.goldDark);
    }
  },
  hedge: (p) => {
    p.fill(P.leaf).speckle(30, P.leafLight, 41).speckle(28, P.leafDark, 47);
    p.rect(0, 0, 16, 1, P.leafLight).rect(0, 13, 16, 3, P.leafDark);
  },
  sidewalk: (p) => {
    p.fill(P.cream).rect(0, 0, 16, 1, P.creamLight).rect(0, 0, 1, 16, P.creamLight);
    p.rect(0, 15, 16, 1, P.creamDark).rect(15, 0, 1, 16, P.creamDark);
  },
  road,
  'road-dash-h': (p) => {
    road(p);
    p.rect(3, 14, 10, 2, P.gold);
  },
  'road-dash-v': (p) => {
    road(p);
    p.rect(14, 3, 2, 10, P.gold);
  },
  'crosswalk-h': (p) => {
    road(p);
    p.rect(0, 1, 16, 5, P.roadPaint).rect(0, 9, 16, 5, P.roadPaint);
  },
  'crosswalk-v': (p) => {
    road(p);
    p.rect(1, 0, 5, 16, P.roadPaint).rect(9, 0, 5, 16, P.roadPaint);
  },
  patio: (p) => {
    p.fill(P.terracottaDark);
    p.rect(0, 0, 7, 7, P.terracotta).rect(8, 0, 7, 7, P.terracottaLight);
    p.rect(0, 8, 7, 7, P.terracottaLight).rect(8, 8, 7, 7, P.terracotta);
  },
  'garage-floor': (p) => {
    p.fill(P.epoxy).speckle(10, P.epoxyLight, 53).speckle(8, P.epoxyDark, 59);
  },
  'garage-floor-worn': (p) => {
    p.fill(P.epoxy).speckle(10, P.epoxyLight, 61);
    p.ellipse(8, 9, 5, 3, P.epoxyDark).ellipse(10, 8, 2, 1.5, P.steelDark);
  },
  deck: (p) => {
    p.fill(P.wood);
    for (let y = 0; y < 16; y += 4) p.rect(0, y, 16, 1, P.woodLight).rect(0, y + 3, 16, 1, P.woodDark);
    p.rect(4, 0, 1, 4, P.woodDark).rect(12, 4, 1, 4, P.woodDark);
    p.rect(7, 8, 1, 4, P.woodDark).rect(1, 12, 1, 4, P.woodDark);
  },
  paver: (p) => {
    p.fill(P.paver).rect(0, 7, 16, 1, P.paverDark).rect(0, 15, 16, 1, P.paverDark);
    p.rect(7, 0, 1, 7, P.paverDark).rect(15, 8, 1, 7, P.paverDark);
    p.rect(0, 0, 7, 1, P.paverLight).rect(8, 0, 8, 1, P.paverLight).rect(0, 8, 15, 1, P.paverLight);
  },
  platform: (p) => {
    p.fill(P.epoxyLight).rect(0, 0, 16, 1, P.steelLight).rect(15, 0, 1, 16, P.epoxyDark);
    p.speckle(6, P.epoxy, 67);
  },
  'platform-edge': (p) => {
    p.fill(P.epoxyLight).rect(0, 4, 16, 7, P.gold);
    for (let x = 1; x < 16; x += 4) p.rect(x, 5, 2, 2, P.goldDark).rect(x, 8, 2, 2, P.goldDark);
    p.rect(0, 12, 16, 1, P.steelDark).rect(0, 13, 16, 3, P.outline);
  },
  'track-top': track(9),
  'track-bottom': track(5),
  sand,
  'sand-ripple': (p) => {
    sand(p);
    p.rect(2, 4, 6, 1, P.sandDark).rect(3, 3, 4, 1, P.sandLight);
    p.rect(8, 11, 6, 1, P.sandDark).rect(9, 10, 4, 1, P.sandLight);
  },
  'sand-shrub': (p) => {
    sand(p);
    p.rect(5, 11, 7, 1, P.sandDark);
    p.line(8, 10, 5, 7, P.datePalm).line(8, 10, 8, 5, P.datePalmLight).line(8, 10, 11, 7, P.datePalm);
    p.px(4, 6, P.datePalmLight).px(12, 6, P.datePalmLight).px(8, 4, P.gold);
  },
  sandstone: sandstonePavers,
  // Eight-pointed star, as in the geometric patterns of the region.
  'sandstone-inlay': (p) => {
    p.fill(P.limestone).rect(0, 0, 16, 1, P.limestoneLight).rect(0, 15, 16, 1, P.sandstoneDark).rect(15, 0, 1, 16, P.sandstoneDark);
    p.rect(4, 4, 7, 7, P.terracotta);
    for (let i = 0; i <= 5; i++) p.rect(7 - i, 2 + i, i * 2 + 1, 1, P.terracotta).rect(7 - i, 12 - i, i * 2 + 1, 1, P.terracotta);
    p.rect(6, 6, 3, 3, P.limestoneLight).px(7, 7, P.saudiEmerald);
  },
  limestone: (p) => {
    p.fill(P.limestone).rect(0, 0, 16, 1, P.limestoneLight).rect(0, 0, 1, 16, P.limestoneLight);
    p.rect(0, 15, 16, 1, P.limestoneDark).rect(15, 0, 1, 16, P.limestoneDark).speckle(4, P.limestoneDark, 37);
  },
  // Low mud-brick wall topped with triangular crenellations.
  'najdi-wall': (p) => {
    p.fill(P.sandstoneDark).speckle(9, P.sandstone, 43).rect(0, 0, 16, 6, P.sandstoneDeep);
    for (const x of [0, 8]) {
      for (let i = 0; i < 4; i++) p.rect(x + 3 - i, 1 + i, i * 2 + 2, 1, P.limestoneLight);
    }
    p.rect(0, 5, 16, 2, P.limestone).rect(0, 7, 16, 1, P.sandstoneDeep).rect(0, 14, 16, 1, P.sandstoneDeep);
    p.rect(0, 15, 16, 1, P.outline);
    for (const x of [3, 11]) p.px(x, 10, P.outline).rect(x - 1, 11, 3, 1, P.outline);
  },
  // Polished stone in long triangles, like the towers above it.
  'kafd-plaza': (p) => {
    p.fill(P.metroSilver);
    for (let y = 0; y < 16; y++) p.rect(0, y, 16 - y, 1, P.steelLight);
    p.line(0, 15, 15, 0, P.kafdSilver).rect(0, 15, 16, 1, P.kafdSilver).rect(15, 0, 1, 16, P.kafdSilver);
  },
  'metro-platform': (p) => {
    p.fill(P.metroSilver).rect(0, 0, 16, 1, P.white).rect(15, 0, 1, 16, P.kafdSilver).rect(0, 8, 16, 1, P.kafdSilver);
    p.speckle(5, P.steelLight, 67);
  },
  'metro-edge': (p) => {
    p.fill(P.metroSilver).rect(0, 4, 16, 7, P.metroBlue).rect(0, 4, 16, 1, P.kafdGlass);
    for (let x = 1; x < 16; x += 4) p.rect(x, 6, 2, 2, P.gold);
    p.rect(0, 12, 16, 1, P.steelDark).rect(0, 13, 16, 3, P.outline);
  },
  'metro-track-top': metroTrack(9),
  'metro-track-bottom': metroTrack(5),
};

interface StyleSpec {
  roof: Draw;
  wall: Draw;
  window: Draw;
  trim: string;
  trimDark: string;
  door: string;
}

const pane = (p: PixelCanvas, x: number, y: number, w: number, h: number): void => {
  p.rect(x, y, w, h, P.glass).rect(x, y + h - 2, w, 2, P.glassDark);
  p.line(x + w - 2, y, x + w - 5, y + 3, P.glassLight);
  p.rect(x + 1, y + 1, 2, 2, P.glassLight);
};

const framed = (wall: Draw, frame: string): Draw => (p) => {
  wall(p);
  p.rect(2, 2, 12, 11, P.outline).rect(3, 3, 10, 9, frame);
  pane(p, 4, 4, 8, 7);
  p.rect(1, 13, 14, 1, frame).rect(1, 14, 14, 1, P.shadow);
};

const flatRoof = (base: string, light: string, dark: string): Draw => (p) => {
  p.fill(base).speckle(7, light, 71).speckle(7, dark, 73);
};

const siding = (base: string, dark: string): Draw => (p) => {
  p.fill(base);
  for (let y = 3; y < 16; y += 4) p.rect(0, y, 16, 1, dark);
};

const stucco: Draw = (p) => {
  p.fill(P.creamLight).speckle(7, P.cream, 79).speckle(3, P.creamDark, 83);
};

const brickWall: Draw = (p) => {
  p.fill(P.brick);
  for (let y = 0; y < 16; y += 4) {
    const shift = y % 8 === 0 ? 3 : 7;
    p.rect(0, y + 3, 16, 1, P.brickDark);
    p.rect(shift, y, 1, 3, P.brickDark).rect(shift + 8, y, 1, 3, P.brickDark);
  }
  p.rect(4, 0, 4, 1, P.brickLight).rect(8, 4, 4, 1, P.brickLight).rect(4, 8, 5, 1, P.brickLight);
};

const curtainWall: Draw = (p) => {
  p.fill(P.glass).rect(0, 12, 16, 3, P.glassDark).rect(0, 15, 16, 1, P.steelLight);
  p.rect(15, 0, 1, 16, P.steel);
  p.line(10, 0, 2, 8, P.glassLight).line(11, 0, 3, 8, P.glassLight).line(13, 4, 9, 10, P.glassLight);
};

const labWall: Draw = (p) => {
  p.fill(P.ivory).rect(0, 15, 16, 1, P.ivoryDark).rect(15, 0, 1, 16, P.ivoryDark);
};

const najdiPlaster: Draw = (p) => {
  p.fill(P.sandstone).speckle(8, P.limestone, 79).speckle(6, P.sandstoneDark, 83);
};

const incubatorWall: Draw = (p) => {
  p.fill(P.limestone).rect(0, 7, 16, 1, P.sandstoneDark).rect(0, 15, 16, 1, P.sandstoneDark);
  p.rect(15, 0, 1, 7, P.sandstoneDark).rect(7, 8, 1, 7, P.sandstoneDark);
};

/** One glass panel folded along a diagonal; mirrored neighbours line up into large facets. */
const facet = (mirror: boolean, light: string, base: string, dark: string): Draw => (p) => {
  const at = (x: number): number => (mirror ? 15 - x : x);
  p.fill(base);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (x + y < 9) p.px(at(x), y, light);
      else if (x > y) p.px(at(x), y, dark);
    }
  }
  for (let i = 0; i < 16; i++) p.px(at(i), i, P.white);
  p.rect(0, 15, 16, 1, P.kafdSilver);
};

const garageSiding = siding(P.sage, P.sageDark);
const coworkSiding = siding(P.charcoalLight, P.charcoal);

const STYLES: Record<BuildingStyle, StyleSpec> = {
  cafe: {
    // Mission-style clay roof tiles, a Palo Alto staple.
    roof: (p) => {
      p.fill(P.terracotta);
      for (let y = 0; y < 16; y += 8) {
        for (let x = 0; x < 16; x += 4) p.rect(x, y, 1, 7, P.terracottaDark).rect(x + 1, y, 1, 6, P.terracottaLight);
        p.rect(0, y + 7, 16, 1, P.brickDark);
      }
    },
    wall: stucco,
    window: framed(stucco, P.wood),
    trim: P.creamDark, trimDark: P.brickDark, door: P.coffee,
  },
  garage: {
    roof: (p) => {
      p.fill(P.charcoalLight);
      for (let y = 0; y < 16; y += 4) {
        p.rect(0, y + 3, 16, 1, P.charcoal).rect(y % 8 === 0 ? 4 : 10, y, 1, 3, P.charcoal);
      }
    },
    wall: garageSiding,
    window: framed(garageSiding, P.ivory),
    trim: P.ivory, trimDark: P.ivoryDark, door: P.woodDark,
  },
  cowork: {
    roof: flatRoof(P.steel, P.steelLight, P.steelDark),
    wall: coworkSiding,
    window: framed(coworkSiding, P.gold),
    trim: P.gold, trimDark: P.goldDark, door: P.gold,
  },
  brick: {
    roof: flatRoof(P.epoxy, P.epoxyLight, P.epoxyDark),
    wall: brickWall,
    window: framed(brickWall, P.ivory),
    trim: P.creamLight, trimDark: P.creamDark, door: P.leafDark,
  },
  glass: {
    roof: flatRoof(P.steelLight, P.white, P.steel),
    wall: curtainWall,
    window: curtainWall,
    trim: P.steelLight, trimDark: P.steelDark, door: P.steelDark,
  },
  lab: {
    roof: flatRoof(P.ivoryDark, P.ivory, P.creamDark),
    wall: labWall,
    // Continuous ribbon windows above an emerald sill line.
    window: (p) => {
      labWall(p);
      p.rect(0, 2, 16, 9, P.outline);
      pane(p, 0, 3, 7, 7);
      pane(p, 8, 3, 8, 7);
      p.rect(0, 12, 16, 1, P.emerald);
    },
    trim: P.emerald, trimDark: P.emeraldDark, door: P.emeraldDark,
  },
  najdi: {
    // Flat mud roof behind a row of stepped crenellations.
    roof: (p) => {
      p.fill(P.sandstoneDark).speckle(9, P.sandstone, 71).speckle(6, P.sandstoneDeep, 73);
      for (const x of [0, 8]) {
        for (let i = 0; i < 4; i++) p.rect(x + 3 - i, i, i * 2 + 2, 1, P.limestoneLight);
      }
      p.rect(0, 4, 16, 1, P.sandstoneDeep);
    },
    wall: (p) => {
      najdiPlaster(p);
      // Triangular vents
      for (const x of [4, 11]) p.px(x, 6, P.sandstoneDeep).rect(x - 1, 7, 3, 1, P.sandstoneDeep).rect(x - 2, 8, 5, 1, P.sandstoneDeep);
    },
    window: (p) => {
      najdiPlaster(p);
      p.rect(3, 2, 10, 11, P.sandstoneDeep).rect(4, 3, 8, 9, P.limestoneLight);
      p.rect(5, 4, 6, 8, P.coffee);
      // Painted wooden shutters
      p.rect(5, 6, 6, 1, P.gold).rect(5, 9, 6, 1, P.gold).rect(7, 4, 2, 8, P.woodDark).px(6, 5, P.red).px(9, 5, P.red);
    },
    trim: P.limestoneLight, trimDark: P.sandstoneDeep, door: P.woodDark,
  },
  incubator: {
    roof: flatRoof(P.limestone, P.limestoneLight, P.limestoneDark),
    wall: incubatorWall,
    window: (p) => {
      incubatorWall(p);
      p.rect(0, 2, 16, 10, P.outline);
      pane(p, 0, 3, 7, 8);
      pane(p, 8, 3, 8, 8);
      p.rect(0, 13, 16, 1, P.saudiEmerald);
    },
    trim: P.sandstoneDark, trimDark: P.saudiEmerald, door: P.saudiEmeraldDark,
  },
  kafd: {
    roof: flatRoof(P.kafdSilver, P.metroSilver, P.kafdSilverDark),
    wall: facet(false, P.kafdGlassLight, P.kafdGlass, P.kafdGlassDark),
    window: facet(true, P.kafdGlassLight, P.kafdGlass, P.kafdGlassDark),
    trim: P.metroSilver, trimDark: P.kafdGlassDark, door: P.kafdGlassDark,
  },
  'kafd-silver': {
    roof: flatRoof(P.metroSilver, P.white, P.kafdSilver),
    wall: facet(true, P.white, P.metroSilver, P.kafdSilver),
    window: facet(false, P.kafdGlassLight, P.kafdSilver, P.kafdSilverDark),
    trim: P.white, trimDark: P.kafdSilverDark, door: P.metroBlueDark,
  },
};

function drawBuildingPart(p: PixelCanvas, s: StyleSpec, part: BuildingPart): void {
  switch (part) {
    case 'roof':
      s.roof(p);
      break;
    case 'cornice':
      s.roof(p);
      p.rect(0, 9, 16, 7, P.outline).rect(0, 10, 16, 3, s.trim).rect(0, 13, 16, 2, s.trimDark);
      break;
    case 'wall':
      s.wall(p);
      break;
    case 'window':
      s.window(p);
      break;
    case 'shop-top':
      s.wall(p);
      p.rect(0, 2, 16, 14, P.outline);
      pane(p, 1, 3, 14, 13);
      break;
    case 'shop-base':
      s.wall(p);
      p.rect(0, 0, 16, 8, P.outline);
      pane(p, 1, 0, 14, 7);
      p.rect(0, 8, 16, 1, s.trim).rect(0, 13, 16, 2, s.trimDark).rect(0, 15, 16, 1, P.outline);
      break;
    case 'door-top':
      s.wall(p);
      p.rect(1, 2, 14, 14, P.outline).rect(2, 3, 12, 13, s.door);
      pane(p, 4, 5, 8, 11);
      break;
    case 'door-base':
      s.wall(p);
      p.rect(1, 0, 14, 16, P.outline).rect(2, 0, 12, 14, s.door);
      pane(p, 4, 0, 8, 7);
      p.rect(11, 9, 2, 2, P.gold).rect(2, 14, 12, 2, P.steel);
      break;
    // The garage door is rolled halfway up, showing the lab inside.
    case 'rollup-top':
      p.fill(P.steel).rect(0, 0, 16, 2, P.outline);
      for (let y = 2; y < 11; y += 3) p.rect(0, y, 16, 1, P.steelLight).rect(0, y + 2, 16, 1, P.steelDark);
      p.rect(0, 11, 16, 1, P.outline).rect(0, 12, 16, 4, P.interior);
      break;
    case 'rollup-mid':
      p.fill(P.interior).rect(0, 10, 16, 2, P.charcoalLight);
      p.rect(2, 5, 4, 5, P.wood).rect(2, 5, 4, 1, P.woodLight);
      p.rect(9, 6, 2, 4, P.emerald).rect(12, 4, 2, 6, P.glass);
      break;
    case 'rollup-base':
      p.fill(P.interior).rect(0, 2, 16, 1, P.charcoalLight).rect(3, 3, 1, 8, P.charcoalLight);
      p.box(7, 4, 6, 6, P.cobalt, P.charcoal);
      p.rect(0, 11, 16, 5, P.epoxyDark).rect(0, 11, 16, 1, P.steelDark);
      break;
  }
}

const TILES = new Map<TileName, Draw>();
for (const name of GROUND_TILES) TILES.set(name, GROUND_DRAW[name]);
for (const style of BUILDING_STYLES) {
  for (const part of BUILDING_PARTS) {
    for (const side of SIDES) {
      TILES.set(`${style}-${part}${side}`, (p) => {
        drawBuildingPart(p, STYLES[style], part);
        if (side !== '') p.rect(side === '-l' ? 0 : 15, 0, 1, 16, P.outline);
      });
    }
  }
}

const TILE_INDEX = new Map([...TILES.keys()].map((name, index) => [name, index]));

export function tileIndex(name: TileName): number {
  const index = TILE_INDEX.get(name);
  if (index === undefined) throw new Error(`Unknown tile "${name}"`);
  return index;
}

export function generateTileset(textures: Phaser.Textures.TextureManager): void {
  registerTexture(textures, TILESET_KEY, () => {
    const cell = TILE_SIZE + TILESET_SPACING;
    const sheet = new PixelCanvas(TILESET_COLUMNS * cell, Math.ceil(TILES.size / TILESET_COLUMNS) * cell);
    const last = TILE_SIZE - 1;
    for (const [name, draw] of TILES) {
      const tile = new PixelCanvas(TILE_SIZE, TILE_SIZE);
      draw(tile);
      const index = tileIndex(name);
      const x = (index % TILESET_COLUMNS) * cell + TILESET_MARGIN;
      const y = Math.floor(index / TILESET_COLUMNS) * cell + TILESET_MARGIN;
      sheet.copy(tile, 0, 0, TILE_SIZE, 1, x, y - 1).copy(tile, 0, last, TILE_SIZE, 1, x, y + TILE_SIZE);
      sheet.copy(tile, 0, 0, 1, TILE_SIZE, x - 1, y).copy(tile, last, 0, 1, TILE_SIZE, x + TILE_SIZE, y);
      sheet.copy(tile, 0, 0, TILE_SIZE, TILE_SIZE, x, y);
    }
    return sheet;
  });
}
