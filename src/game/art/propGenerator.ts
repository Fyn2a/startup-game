import type Phaser from 'phaser';
import type { DecorKey, PropKey } from '../map/mapBuilder';
import { P } from './palette';
import { hash, PixelCanvas, registerTexture } from './pixelRenderer';

interface PropArt {
  width: number;
  height: number;
  draw: (p: PixelCanvas) => void;
}

const art = (width: number, height: number, draw: PropArt['draw']): PropArt => ({ width, height, draw });

/** Leafy ball: dark rim, lit upper left, a few loose leaves. */
const foliage = (p: PixelCanvas, cx: number, cy: number, r: number): void => {
  p.ellipse(cx, cy, r, r, P.outline).ellipse(cx, cy, r - 1, r - 1, P.leafDark);
  p.ellipse(cx - 0.5, cy - 1, r - 2, r - 2, P.leaf).ellipse(cx - r / 4, cy - r / 3, r / 2, r / 2.4, P.leafLight);
  for (let i = 0; i < r; i++) {
    const angle = (hash(i, r) % 628) / 100;
    const d = (r - 4) * ((hash(r, i) % 100) / 100);
    p.px(Math.round(cx + Math.cos(angle) * d), Math.round(cy + Math.sin(angle) * d), i % 2 ? P.leafLight : P.leafDark);
  }
};

const beanbag = (light: string, dark: string): PropArt =>
  art(16, 16, (p) => {
    p.ellipse(8, 14, 8, 2, P.shadow);
    p.ellipse(8, 10, 7, 5.5, P.outline).ellipse(8, 7, 5, 5, P.outline);
    p.ellipse(8, 10, 6, 4.5, dark).ellipse(8, 7, 4, 4, light).ellipse(7, 10, 4, 2.5, light);
    p.rect(5, 5, 2, 1, P.white);
  });

const benchTop = (p: PixelCanvas, top: string, edge: string, leg: string): void => {
  p.rect(1, 14, 31, 2, P.shadow);
  p.rect(2, 8, 2, 7, P.outline).rect(28, 8, 2, 7, P.outline).rect(3, 8, 1, 6, leg).rect(28, 8, 1, 6, leg);
  p.roundBox(0, 2, 32, 8, top, P.outline).rect(1, 7, 30, 2, edge);
};

const signBoard = (text: string, width: number, bg: string, fg: string, trim: string): PropArt =>
  art(width, 16, (p) => {
    p.rect(1, 13, width - 2, 2, P.shadow);
    p.roundBox(0, 2, width, 11, bg, P.outline).rect(1, 11, width - 2, 1, trim);
    p.textCentered(text, width / 2, 5, fg);
  });

const PROP_ART: Record<PropKey, PropArt> = {
  'prop-cafe-table': art(32, 16, (p) => {
    p.ellipse(16, 14, 13, 2, P.shadow);
    p.rect(14, 8, 4, 6, P.outline).rect(15, 8, 2, 5, P.steelDark);
    p.roundBox(2, 2, 28, 8, P.woodLight, P.outline).rect(3, 7, 26, 2, P.woodDark).rect(4, 3, 10, 1, P.creamLight);
  }),
  'prop-umbrella-table': art(32, 32, (p) => {
    p.ellipse(16, 30, 13, 2, P.shadow);
    p.rect(14, 24, 4, 6, P.outline).rect(15, 24, 2, 5, P.steelDark);
    p.roundBox(3, 19, 26, 7, P.woodLight, P.outline).rect(4, 23, 24, 2, P.woodDark);
    p.rect(15, 12, 2, 8, P.outline);
    for (let y = 1; y < 14; y++) {
      const half = Math.min(15, 2 + Math.ceil(y * 1.15));
      p.rect(16 - half, y, half * 2, 1, P.outline);
      for (let x = 17 - half; x < 15 + half; x++) {
        const band = Math.floor(((x - 16) / half) * 3 + 3);
        p.px(x, y, band % 2 ? P.ivory : P.coral);
      }
    }
    p.rect(2, 13, 28, 1, P.redDark).rect(15, 0, 2, 2, P.outline);
  }),
  'prop-chair': art(16, 16, (p) => {
    p.rect(3, 14, 11, 2, P.shadow);
    p.rect(4, 10, 1, 5, P.outline).rect(11, 10, 1, 5, P.outline);
    p.roundBox(3, 2, 10, 7, P.cobalt, P.outline).rect(4, 3, 8, 1, P.steelLight);
    p.roundBox(3, 8, 10, 4, P.cobaltDark, P.outline);
  }),
  'prop-espresso-stand': art(32, 32, (p) => {
    p.rect(1, 30, 31, 2, P.shadow);
    p.rect(2, 8, 2, 14, P.outline).rect(28, 8, 2, 14, P.outline);
    p.box(1, 18, 30, 13, P.wood, P.outline).rect(2, 19, 28, 2, P.woodLight).rect(2, 28, 28, 2, P.woodDark);
    p.textCentered('BREW', 16, 23, P.coffee);
    // Espresso machine and cups on the counter.
    p.roundBox(6, 10, 12, 9, P.steel, P.outline).rect(7, 11, 10, 2, P.steelLight).rect(9, 15, 6, 3, P.charcoal);
    p.px(8, 13, P.emerald).px(10, 13, P.red);
    p.box(20, 14, 4, 5, P.ivory, P.outline).box(24, 14, 4, 5, P.ivory, P.outline).px(21, 16, P.coffee).px(25, 16, P.coffee);
    p.rect(0, 1, 32, 8, P.outline);
    for (let x = 1; x < 31; x += 5) p.rect(x, 2, 5, 6, (x - 1) % 10 === 0 ? P.gold : P.ivory);
    p.rect(1, 7, 30, 1, P.goldDark).rect(31, 1, 1, 8, P.outline);
  }),
  'prop-planter': art(16, 16, (p) => {
    p.rect(3, 14, 12, 2, P.shadow);
    foliage(p, 8, 6, 6);
    p.box(3, 9, 10, 6, P.ivory, P.outline).rect(4, 13, 8, 1, P.ivoryDark);
    p.px(6, 4, P.coral).px(10, 6, P.gold);
  }),
  'prop-hedge-planter': art(32, 16, (p) => {
    p.rect(1, 14, 31, 2, P.shadow);
    for (const x of [6, 13, 19, 26]) foliage(p, x, 6, 6);
    p.box(0, 9, 32, 6, P.wood, P.outline).rect(1, 10, 30, 1, P.woodLight).rect(1, 13, 30, 1, P.woodDark);
  }),
  'prop-lab-bench': art(32, 16, (p) => {
    benchTop(p, P.steelLight, P.steel, P.steelDark);
    p.rect(9, 9, 14, 5, P.outline).rect(10, 9, 12, 4, P.steel).rect(15, 9, 1, 4, P.steelDark);
    p.px(13, 11, P.emerald).px(18, 11, P.emerald);
  }),
  'prop-desk': art(32, 16, (p) => {
    benchTop(p, P.woodLight, P.wood, P.woodDark);
    p.rect(20, 9, 8, 5, P.outline).rect(21, 9, 6, 4, P.ivoryDark).rect(23, 10, 2, 1, P.outline);
  }),
  'prop-incubator': art(16, 32, (p) => {
    p.rect(2, 30, 14, 2, P.shadow);
    p.roundBox(1, 4, 14, 27, P.steel, P.outline).rect(2, 5, 12, 2, P.steelLight);
    p.box(3, 9, 10, 9, P.glass, P.outline).line(10, 10, 5, 15, P.glassLight);
    p.rect(5, 14, 2, 3, P.coral).rect(8, 14, 2, 3, P.emerald);
    p.box(3, 20, 10, 8, P.steelLight, P.steelDark).rect(11, 22, 1, 4, P.outline);
    p.px(4, 7, P.emerald).px(6, 7, P.gold);
  }),
  'prop-shelf': art(32, 32, (p) => {
    p.rect(1, 30, 31, 2, P.shadow);
    p.box(1, 4, 30, 27, P.charcoal, P.outline);
    for (const y of [13, 21, 29]) p.rect(1, y, 30, 1, P.steelDark);
    p.box(3, 7, 9, 6, P.wood, P.trunk).box(13, 6, 7, 7, P.woodLight, P.trunk).rect(23, 8, 2, 5, P.glass).rect(26, 7, 2, 6, P.emerald);
    p.rect(3, 16, 3, 5, P.coral).rect(7, 15, 3, 6, P.cobalt).rect(11, 17, 3, 4, P.gold).box(17, 15, 12, 6, P.wood, P.trunk);
    p.box(3, 24, 12, 5, P.steelLight, P.steelDark).rect(18, 24, 2, 5, P.violet).rect(21, 23, 2, 6, P.glassLight).rect(24, 24, 4, 5, P.emeraldDark);
  }),
  'prop-whiteboard': art(32, 16, (p) => {
    p.rect(3, 14, 27, 2, P.shadow);
    p.rect(4, 11, 2, 4, P.outline).rect(26, 11, 2, 4, P.outline);
    p.box(0, 0, 32, 13, P.white, P.outline).rect(1, 11, 30, 1, P.steelDark);
    // A folded protein ribbon and a hockey-stick chart.
    p.line(3, 8, 5, 3, P.emeraldDark).line(5, 3, 8, 8, P.emeraldDark).line(8, 8, 11, 3, P.emeraldDark).line(11, 3, 13, 7, P.emeraldDark);
    p.line(18, 9, 24, 8, P.red).line(24, 8, 28, 2, P.red).rect(17, 2, 1, 8, P.cobalt).rect(17, 9, 12, 1, P.cobalt);
  }),
  'prop-beanbag-coral': beanbag(P.coral, P.red),
  'prop-beanbag-teal': beanbag(P.glass, P.glassDark),
  'prop-beanbag-gold': beanbag(P.gold, P.goldDark),
  'prop-palm': art(32, 32, (p) => {
    p.ellipse(18, 30, 7, 2, P.shadow);
    for (let y = 9; y < 31; y++) {
      const x = 15 + (y < 16 ? 1 : 0);
      p.rect(x - 1, y, 4, 1, P.outline).rect(x, y, 2, 1, y % 3 ? P.wood : P.trunk);
    }
    // Fronds: [tip x, tip y], bowed upwards from the crown.
    const fronds = [[1, 9], [30, 9], [4, 17], [28, 17], [6, 1], [26, 1], [16, 0]] as const;
    for (const pass of [0, 1] as const) {
      for (const [tx, ty] of fronds) {
        for (let i = 0; i <= 14; i++) {
          const t = i / 14;
          const x = Math.round(16 + (tx - 16) * t);
          const y = Math.round(8 + (ty - 8) * t - Math.sin(t * Math.PI) * 4);
          const thick = t < 0.75 ? 3 : 2;
          if (pass === 0) p.rect(x - 1, y - 1, 3, thick + 2, P.outline);
          else p.rect(x, y, 1, thick, P.leaf).px(x, y, P.leafLight).px(x, y + thick - 1, i % 2 ? P.leafDark : P.leaf);
        }
      }
    }
    p.rect(14, 9, 2, 2, P.coffee).rect(17, 9, 2, 2, P.coffee);
  }),
  'prop-round-tree': art(32, 32, (p) => {
    p.ellipse(17, 30, 9, 2, P.shadow);
    p.rect(14, 20, 4, 11, P.outline).rect(15, 20, 2, 10, P.trunk);
    foliage(p, 16, 12, 12);
  }),
  'prop-cypress': art(16, 32, (p) => {
    p.ellipse(9, 30, 6, 2, P.shadow);
    p.rect(6, 27, 4, 4, P.outline).rect(7, 27, 2, 3, P.trunk);
    p.ellipse(8, 15, 6, 14, P.outline).ellipse(8, 15, 5, 13, P.leafDark).ellipse(7, 14, 3.5, 11, P.leaf);
    for (let y = 5; y < 24; y += 4) p.rect(5, y, 2, 2, P.leafLight).px(9, y + 1, P.leafDark);
  }),
  'prop-bike-rack': art(16, 16, (p) => {
    p.rect(1, 14, 15, 2, P.shadow);
    p.rect(5, 3, 7, 1, P.steelDark).rect(5, 3, 1, 11, P.steelDark).rect(11, 3, 1, 11, P.steelDark);
    for (const x of [4, 12]) {
      p.ellipse(x, 11, 3.5, 3.5, P.outline).ellipse(x, 11, 2, 2, P.steelLight);
    }
    p.line(4, 11, 6, 6, P.red).line(6, 7, 11, 7, P.red).line(8, 11, 11, 7, P.red).line(4, 11, 8, 11, P.red).line(12, 11, 11, 5, P.red);
    p.rect(4, 5, 4, 1, P.outline).rect(10, 4, 4, 1, P.outline);
  }),
  'prop-bench': art(32, 16, (p) => {
    p.rect(2, 14, 29, 2, P.shadow);
    p.rect(4, 9, 2, 6, P.outline).rect(26, 9, 2, 6, P.outline);
    p.box(1, 2, 30, 5, P.wood, P.outline).rect(2, 3, 28, 1, P.woodLight);
    p.box(1, 7, 30, 5, P.woodLight, P.outline).rect(2, 10, 28, 1, P.woodDark);
  }),
  'prop-lamp': art(16, 32, (p) => {
    p.ellipse(9, 30, 4, 1.5, P.shadow);
    p.rect(7, 7, 2, 23, P.outline).rect(5, 28, 6, 3, P.outline).rect(6, 29, 4, 1, P.charcoalLight);
    p.roundBox(4, 1, 8, 8, P.gold, P.outline).rect(6, 3, 2, 3, P.ivory);
  }),
  'prop-food-truck': art(48, 32, (p) => {
    p.rect(2, 29, 45, 3, P.shadow);
    p.roundBox(0, 4, 48, 24, P.emerald, P.outline).rect(1, 5, 46, 2, P.ivory).rect(1, 23, 46, 4, P.emeraldDark);
    // Cab window, serving hatch and striped awning.
    pane(p, 38, 9, 8, 9);
    p.box(5, 11, 28, 10, P.interior, P.outline).rect(6, 18, 26, 2, P.steelLight);
    p.rect(9, 15, 3, 3, P.coral).rect(14, 14, 2, 4, P.gold).rect(24, 13, 4, 5, P.ivory).rect(24, 13, 4, 1, P.red);
    p.rect(3, 8, 32, 5, P.outline);
    for (let x = 4; x < 34; x += 5) p.rect(x, 9, 5, 3, (x - 4) % 10 === 0 ? P.red : P.ivory);
    p.rect(34, 8, 1, 5, P.outline);
    p.rect(6, 0, 28, 7, P.outline).rect(7, 1, 26, 5, P.gold);
    p.textCentered('BITES', 20, 1, P.outline);
    for (const x of [10, 38]) p.ellipse(x, 27, 4.5, 4.5, P.outline).ellipse(x, 27, 2, 2, P.steel);
    p.rect(46, 20, 1, 2, P.gold);
  }),
  'prop-menu-board': art(16, 16, (p) => {
    p.rect(3, 14, 12, 2, P.shadow);
    p.line(3, 14, 4, 2, P.outline).line(12, 14, 11, 2, P.outline);
    p.box(2, 1, 12, 11, P.charcoal, P.wood).rect(4, 3, 8, 1, P.gold).rect(4, 5, 6, 1, P.ivory).rect(4, 7, 7, 1, P.ivory).rect(4, 9, 5, 1, P.coral);
  }),
  'prop-platform-rail': art(16, 16, (p) => {
    p.rect(1, 3, 2, 11, P.outline).rect(9, 3, 2, 11, P.outline);
    p.rect(0, 3, 16, 3, P.outline).rect(0, 4, 16, 1, P.steelLight).rect(0, 9, 16, 1, P.steelDark);
  }),
  'prop-station-shelter': art(48, 32, (p) => {
    p.rect(2, 30, 45, 2, P.shadow);
    p.box(4, 11, 40, 14, P.glassLight, P.outline).rect(5, 21, 38, 3, P.glass);
    p.line(14, 13, 8, 19, P.white).line(33, 13, 27, 19, P.white);
    p.rect(3, 10, 2, 21, P.outline).rect(43, 10, 2, 21, P.outline);
    p.box(9, 22, 30, 4, P.woodLight, P.outline).rect(12, 26, 2, 4, P.outline).rect(34, 26, 2, 4, P.outline);
    p.roundBox(0, 1, 48, 11, P.redDark, P.outline).rect(1, 2, 46, 1, P.red);
    p.textCentered('CALTRAIN', 24, 4, P.white);
  }),
  'prop-train-car': art(96, 32, (p) => {
    p.rect(1, 28, 94, 3, P.outline);
    for (const x of [8, 18, 70, 80]) p.ellipse(x + 3, 28, 3.5, 3.5, P.outline).ellipse(x + 3, 28, 1.5, 1.5, P.steelDark);
    p.roundBox(0, 1, 96, 27, P.steelLight, P.outline).rect(1, 2, 94, 3, P.steel).rect(2, 5, 92, 1, P.white);
    p.rect(1, 20, 94, 3, P.red).rect(1, 23, 94, 2, P.redDark).rect(1, 25, 94, 2, P.steelDark);
    for (const x of [4, 14, 40, 50, 76, 85]) {
      p.box(x, 8, 8, 9, P.glass, P.outline);
      pane(p, x + 1, 9, 6, 7);
    }
    for (const x of [25, 61]) {
      p.box(x, 6, 12, 21, P.steel, P.outline).rect(x + 5, 7, 1, 19, P.outline);
      pane(p, x + 1, 8, 4, 8);
      pane(p, x + 6, 8, 5, 8);
    }
  }),
  'prop-monument-sign': art(48, 16, (p) => {
    p.rect(1, 14, 47, 2, P.shadow);
    p.box(0, 1, 48, 14, P.ivory, P.outline).rect(1, 11, 46, 3, P.creamDark).rect(1, 2, 2, 9, P.emerald);
    p.textCentered('SAND HILL', 25, 4, P.outline);
  }),
  'prop-ev-teal': evCar(P.glass, P.glassDark),
  'prop-ev-white': evCar(P.ivory, P.steel),
  'prop-shuttle-sign': art(32, 32, (p) => {
    p.rect(3, 30, 28, 2, P.shadow);
    p.rect(4, 16, 3, 15, P.outline).rect(25, 16, 3, 15, P.outline).rect(5, 16, 1, 14, P.steel).rect(26, 16, 1, 14, P.steel);
    p.roundBox(0, 2, 32, 21, P.metroBlue, P.outline).rect(1, 3, 30, 1, P.kafdGlass).rect(1, 14, 30, 8, P.ivory);
    // Plane taking off
    p.rect(9, 9, 14, 2, P.white).rect(22, 8, 2, 2, P.white).line(13, 5, 17, 9, P.white).line(14, 5, 18, 9, P.white);
    p.line(17, 11, 13, 13, P.white).line(18, 11, 14, 13, P.white).line(9, 7, 10, 9, P.white);
    p.textCentered('SHUTTLE', 16, 16, P.metroBlueDark);
  }),

  // Riyadh
  'prop-date-palm': art(32, 40, (p) => {
    p.ellipse(18, 38, 7, 2, P.shadow);
    // Trunk with the stubs of old fronds
    for (let y = 13; y < 39; y++) {
      const wide = y % 4 === 0 ? 1 : 0;
      p.rect(13 - wide, y, 6 + wide * 2, 1, P.outline).rect(14 - wide, y, 4 + wide * 2, 1, y % 4 < 2 ? P.woodDark : P.trunk);
    }
    const fronds = [[1, 18], [30, 18], [0, 9], [31, 9], [5, 1], [26, 1], [16, 0], [8, 23], [23, 23]] as const;
    for (const pass of [0, 1] as const) {
      for (const [tx, ty] of fronds) {
        for (let i = 0; i <= 15; i++) {
          const t = i / 15;
          const x = Math.round(16 + (tx - 16) * t);
          const y = Math.round(12 + (ty - 12) * t - Math.sin(t * Math.PI) * 4);
          if (pass === 0) p.rect(x - 1, y - 1, 3, 5, P.outline);
          else p.rect(x, y, 1, 3, i % 2 ? P.datePalm : P.datePalmDark).px(x, y, P.datePalmLight);
        }
      }
    }
    for (const x of [11, 18]) p.rect(x, 15, 3, 5, P.outline).rect(x, 15, 2, 4, P.dates).px(x, 16, P.gold).px(x + 1, 18, P.gold);
  }),
  'prop-pergola': art(48, 48, (p) => {
    p.rect(2, 45, 46, 3, P.shadow);
    // Table and floor cushions in the shade
    p.roundBox(7, 30, 9, 10, P.redDark, P.outline).rect(8, 31, 7, 2, P.red).rect(8, 36, 7, 1, P.ivory);
    p.roundBox(32, 30, 9, 10, P.redDark, P.outline).rect(33, 31, 7, 2, P.red).rect(33, 36, 7, 1, P.ivory);
    p.rect(18, 38, 2, 6, P.outline).rect(28, 38, 2, 6, P.outline);
    p.roundBox(15, 29, 18, 10, P.woodLight, P.outline).rect(16, 36, 16, 2, P.woodDark);
    p.box(18, 27, 7, 5, P.glass, P.charcoal).rect(17, 32, 9, 1, P.steel);
    p.rect(28, 30, 2, 3, P.gold).px(30, 30, P.goldDark);
    for (const x of [1, 43]) p.rect(x, 14, 4, 32, P.outline).rect(x + 1, 14, 2, 31, P.sandstone).rect(x + 2, 14, 1, 31, P.sandstoneDark);
    // Slatted roof with palm matting
    p.rect(0, 3, 48, 15, P.outline).rect(1, 4, 46, 11, P.sandstoneDark);
    for (let x = 1; x < 47; x += 4) p.rect(x, 4, 2, 11, P.limestone);
    p.rect(1, 9, 46, 1, P.sandstoneDeep).rect(1, 15, 46, 2, P.woodDark).rect(5, 18, 38, 2, P.shadow);
  }),
  'prop-najdi-arch': art(48, 40, (p) => {
    p.rect(2, 38, 46, 2, P.shadow);
    p.rect(0, 6, 48, 33, P.outline).rect(1, 7, 46, 31, P.sandstone).rect(1, 7, 46, 1, P.limestoneLight);
    for (let x = 1; x < 46; x += 8) {
      p.rect(x + 2, 1, 3, 6, P.outline).rect(x + 1, 3, 5, 4, P.outline).rect(x, 5, 7, 2, P.outline);
      p.rect(x + 3, 2, 1, 5, P.limestoneLight).rect(x + 2, 4, 3, 3, P.limestoneLight).rect(x + 1, 6, 5, 1, P.limestoneLight);
    }
    // Two pointed niches with a carved band above
    for (const cx of [13, 35]) {
      for (let y = 15; y < 38; y++) {
        const half = Math.min(7, 1 + Math.floor((y - 15) * 0.9));
        p.rect(cx - half - 1, y, half * 2 + 2, 1, P.sandstoneDeep).rect(cx - half, y, half * 2, 1, y < 34 ? P.sandstoneDark : P.interior);
      }
      p.rect(cx - 5, 32, 10, 6, P.outline).rect(cx - 4, 33, 8, 4, P.terracotta);
      foliage(p, cx, 28, 5);
    }
    for (let x = 3; x < 46; x += 4) p.rect(x, 11, 2, 1, P.sandstoneDeep).px(x, 10, P.sandstoneDeep);
    p.rect(1, 36, 5, 2, P.sandstoneDark).rect(22, 36, 4, 2, P.sandstoneDark).rect(43, 36, 4, 2, P.sandstoneDark);
  }),
  'prop-qahwa-stand': art(32, 32, (p) => {
    p.rect(1, 30, 31, 2, P.shadow);
    p.rect(2, 8, 2, 14, P.outline).rect(28, 8, 2, 14, P.outline);
    p.box(1, 18, 30, 13, P.sandstone, P.outline).rect(2, 19, 28, 2, P.limestoneLight).rect(2, 28, 28, 2, P.sandstoneDeep);
    p.textCentered('QAHWA', 16, 23, P.coffee);
    dallah(p, 7, 10);
    dallah(p, 14, 10);
    for (const x of [22, 25]) p.box(x, 15, 3, 4, P.ivory, P.outline);
    p.rect(0, 1, 32, 8, P.outline);
    for (let x = 1; x < 31; x += 5) p.rect(x, 2, 5, 6, (x - 1) % 10 === 0 ? P.redDark : P.limestoneLight);
    p.rect(1, 7, 30, 1, P.gold).rect(31, 1, 1, 8, P.outline);
  }),
  'prop-majlis': art(32, 16, (p) => {
    p.rect(1, 14, 31, 2, P.shadow);
    // Low seat covered in striped sadu weaving
    p.box(0, 1, 32, 7, P.redDark, P.outline).rect(1, 3, 30, 1, P.ivory);
    for (let x = 2; x < 30; x += 4) p.rect(x, 5, 2, 1, P.gold).px(x + 1, 4, P.outline);
    p.box(0, 7, 32, 7, P.red, P.outline).rect(1, 8, 30, 1, P.coral).rect(1, 11, 30, 1, P.outline);
    for (const x of [1, 25]) p.box(x, 3, 6, 6, P.limestone, P.outline);
  }),
  'prop-desert-planter': art(16, 16, (p) => {
    p.rect(3, 14, 12, 2, P.shadow);
    for (const [x, y] of [[1, 4], [4, 0], [8, 0], [12, 0], [15, 4]] as const) {
      p.line(8, 9, x, y, P.outline).line(7, 9, Math.max(0, x - 1), y + 1, P.datePalm).line(8, 9, x, y + 1, P.datePalmLight);
    }
    p.box(3, 9, 10, 6, P.sandstone, P.outline).rect(4, 13, 8, 1, P.sandstoneDeep).rect(4, 11, 8, 1, P.terracotta);
  }),
  'prop-shawarma-truck': art(48, 32, (p) => {
    p.rect(2, 29, 45, 3, P.shadow);
    p.roundBox(0, 4, 48, 24, P.limestone, P.outline).rect(1, 5, 46, 2, P.white).rect(1, 22, 46, 5, P.saudiEmerald).rect(1, 22, 46, 1, P.gold);
    pane(p, 38, 9, 8, 9);
    p.box(5, 11, 28, 10, P.interior, P.outline).rect(6, 18, 26, 2, P.steelLight);
    // Shawarma on its spit, and a coffee machine
    p.rect(11, 12, 1, 6, P.steel).rect(9, 13, 5, 2, P.wood).rect(9, 15, 5, 1, P.dates).rect(10, 16, 3, 2, P.wood);
    p.rect(22, 13, 7, 5, P.steel).rect(23, 14, 3, 1, P.red).rect(24, 16, 3, 2, P.ivory);
    p.rect(3, 8, 32, 5, P.outline);
    for (let x = 4; x < 34; x += 5) p.rect(x, 9, 5, 3, (x - 4) % 10 === 0 ? P.saudiEmerald : P.ivory);
    p.rect(34, 8, 1, 5, P.outline);
    p.rect(2, 0, 36, 7, P.outline).rect(3, 1, 34, 5, P.gold);
    p.textCentered('SHAWARMA', 20, 1, P.outline);
    for (const x of [10, 38]) p.ellipse(x, 27, 4.5, 4.5, P.outline).ellipse(x, 27, 2, 2, P.steel);
    p.rect(46, 20, 1, 2, P.gold);
  }),
  'prop-metro-shelter': art(48, 32, (p) => {
    p.rect(2, 30, 45, 2, P.shadow);
    p.box(4, 11, 40, 14, P.kafdGlassLight, P.outline).rect(5, 21, 38, 3, P.kafdGlass);
    p.line(14, 13, 8, 19, P.white).line(33, 13, 27, 19, P.white);
    p.rect(3, 10, 2, 21, P.outline).rect(43, 10, 2, 21, P.outline);
    p.box(9, 22, 30, 4, P.metroSilver, P.outline).rect(12, 26, 2, 4, P.outline).rect(34, 26, 2, 4, P.outline);
    p.roundBox(0, 1, 48, 11, P.metroBlue, P.outline).rect(1, 2, 46, 1, P.kafdGlass).rect(4, 4, 5, 5, P.white).rect(5, 5, 3, 3, P.metroBlueDark);
    p.textCentered('METRO', 27, 4, P.white);
  }),
  'prop-metro-car': art(96, 32, (p) => {
    p.rect(1, 28, 94, 3, P.outline);
    // Rounded driverless train with one dark window band
    p.roundBox(0, 2, 96, 26, P.metroSilver, P.outline).rect(1, 3, 94, 2, P.white).rect(2, 1, 92, 1, P.outline);
    p.rect(1, 8, 94, 10, P.outline).rect(2, 9, 92, 8, P.kafdGlassDark).rect(2, 9, 92, 2, P.kafdGlass);
    for (let x = 6; x < 92; x += 12) p.line(x + 5, 9, x, 16, P.kafdGlassLight);
    p.rect(1, 20, 94, 4, P.metroBlue).rect(1, 24, 94, 1, P.metroBlueDark).rect(1, 25, 94, 2, P.steelDark);
    for (const x of [21, 63]) {
      p.box(x, 6, 12, 21, P.metroSilver, P.outline).rect(x + 5, 7, 2, 19, P.outline);
      pane(p, x + 1, 8, 4, 9);
      pane(p, x + 7, 8, 4, 9);
    }
  }),
  'prop-kafd-sign': art(48, 16, (p) => {
    p.rect(1, 14, 47, 2, P.shadow);
    p.box(0, 1, 48, 14, P.metroSilver, P.outline).rect(1, 12, 46, 2, P.kafdSilverDark);
    for (let y = 0; y < 10; y++) p.rect(1, 2 + y, 12 - y, 1, P.kafdGlass);
    p.textCentered('KAFD', 29, 5, P.saudiEmeraldDark);
  }),
};

function pane(p: PixelCanvas, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, P.glass).rect(x, y + h - 2, w, 2, P.glassDark);
  p.line(x + w - 1, y, x + Math.max(0, w - 4), y + Math.min(3, w - 1), P.glassLight);
}

/** Arabic coffee pot, 6 pixels wide and 9 high. */
function dallah(p: PixelCanvas, x: number, y: number): void {
  p.rect(x + 1, y, 4, 9, P.outline).rect(x, y + 5, 6, 4, P.outline).rect(x - 1, y + 2, 2, 2, P.outline).rect(x + 5, y + 3, 2, 4, P.outline);
  p.rect(x + 2, y + 1, 2, 7, P.gold).rect(x + 1, y + 6, 4, 2, P.gold).rect(x + 1, y + 7, 4, 1, P.goldDark).px(x + 2, y + 2, P.ivory);
}

function evCar(body: string, shade: string): PropArt {
  return art(32, 16, (p) => {
    p.rect(1, 14, 31, 2, P.shadow);
    p.roundBox(7, 1, 17, 8, P.glassDark, P.outline).rect(9, 2, 5, 4, P.glassLight).rect(16, 2, 6, 4, P.glass).rect(14, 2, 2, 6, body);
    p.roundBox(0, 6, 32, 8, body, P.outline).rect(1, 10, 30, 3, shade);
    p.rect(30, 8, 1, 2, P.gold).rect(1, 8, 1, 2, P.red).rect(12, 9, 3, 1, P.outline);
    for (const x of [7, 25]) p.ellipse(x, 13, 3, 3, P.outline).ellipse(x, 13, 1.5, 1.5, P.steel);
  });
}

const DECOR_ART: Record<DecorKey, PropArt> = {
  // Table-top items
  'prop-laptop': art(16, 16, (p) => {
    p.box(4, 7, 9, 7, P.glass, P.charcoal).rect(6, 9, 4, 1, P.white).rect(6, 11, 3, 1, P.emerald);
    p.rect(3, 13, 11, 3, P.outline).rect(4, 14, 9, 1, P.steel);
  }),
  'prop-coffee-cup': art(16, 16, (p) => {
    p.box(6, 10, 5, 6, P.ivory, P.outline).rect(7, 11, 3, 1, P.coffee).rect(11, 12, 2, 1, P.outline).px(12, 13, P.outline);
  }),
  'prop-microscope': art(16, 16, (p) => {
    p.rect(3, 14, 10, 2, P.outline).rect(4, 14, 8, 1, P.steel);
    p.rect(10, 5, 3, 9, P.outline).rect(11, 6, 1, 8, P.steelLight);
    p.rect(5, 11, 6, 2, P.outline).px(6, 11, P.emerald).px(7, 11, P.emerald);
    p.line(4, 1, 9, 6, P.outline).line(5, 1, 10, 6, P.outline).line(6, 1, 11, 6, P.outline).line(5, 2, 9, 6, P.steelLight);
    p.rect(6, 6, 3, 4, P.outline).rect(7, 6, 1, 3, P.cobalt);
  }),
  'prop-flasks': art(16, 16, (p) => {
    p.rect(3, 6, 2, 4, P.outline).ellipse(4, 12.5, 4, 3.5, P.outline).ellipse(4, 12.5, 3, 2.5, P.emerald).px(3, 11, P.white);
    p.box(9, 8, 6, 8, P.glassLight, P.outline).rect(10, 11, 4, 4, P.coral);
  }),
  'prop-centrifuge': art(16, 16, (p) => {
    p.roundBox(2, 7, 12, 9, P.steelLight, P.outline).ellipse(8, 8, 5, 2.5, P.outline).ellipse(8, 8, 4, 1.5, P.charcoalLight);
    p.rect(4, 12, 4, 2, P.cobalt).px(10, 12, P.emerald).px(11, 13, P.red);
  }),
  // Building-mounted items
  'sign-cafe': signBoard('COFFEE PATIO', 64, P.coffee, P.creamLight, P.gold),
  'sign-garage': signBoard('BIO GARAGE', 48, P.ivory, P.emeraldDark, P.emerald),
  'sign-cowork': signBoard('BIO COWORKING', 64, P.charcoal, P.gold, P.goldDark),
  'sign-brick': signBoard('PROTEINS', 48, P.leafDark, P.creamLight, P.gold),
  'sign-glass': signBoard('LONGEVITY', 48, P.charcoal, P.glassLight, P.glass),
  'sign-lab': signBoard('GENE THERAPY', 64, P.emeraldDark, P.white, P.emerald),
  'logo-helix': art(32, 32, (p) => {
    p.ellipse(16, 16, 15, 15, P.outline).ellipse(16, 16, 14, 14, P.ivory);
    for (let y = 5; y < 27; y++) {
      const swing = Math.sin((y - 5) / 3.5) * 6;
      const a = Math.round(15 + swing);
      const b = Math.round(15 - swing);
      if (y % 3 === 0) p.line(a, y, b, y, P.steelDark);
      p.rect(a, y, 2, 1, P.emeraldDark).rect(b, y, 2, 1, P.cobalt);
    }
  }),
  'logo-telomere': art(32, 32, (p) => {
    p.ellipse(16, 16, 15, 15, P.outline).ellipse(16, 16, 14, 14, P.charcoal);
    // An X-shaped chromosome with golden telomere caps.
    for (const dir of [-1, 1]) {
      for (let i = -9; i <= 9; i++) {
        const x = Math.round(15 + dir * i * 0.62);
        p.rect(x - 1, 16 + i, 4, 1, Math.abs(i) > 6 ? P.gold : P.glass);
      }
    }
  }),
  'logo-capsid': art(32, 32, (p) => {
    p.ellipse(16, 16, 15, 15, P.outline).ellipse(16, 16, 14, 14, P.ivory);
    // Icosahedral viral capsid.
    const hex = [[16, 5], [25, 10], [25, 21], [16, 26], [7, 21], [7, 10]] as const;
    hex.forEach(([x, y], i) => {
      const [nx, ny] = hex[(i + 1) % hex.length] ?? hex[0];
      p.line(x, y, nx, ny, P.emeraldDark).line(x, y + 1, nx, ny + 1, P.emeraldDark);
    });
    p.line(16, 9, 10, 20, P.violet).line(16, 9, 22, 20, P.violet).line(10, 20, 22, 20, P.violet);
    for (const [x, y] of [[16, 9], [10, 20], [22, 20]] as const) {
      p.line(x, y, x < 16 ? 7 : x > 16 ? 25 : 16, y < 16 ? 5 : 21, P.violet).rect(x - 1, y - 1, 3, 3, P.gold);
    }
  }),
  'prop-awning': art(208, 16, (p) => {
    for (let x = 0; x < 208; x += 8) {
      const main = (x / 8) % 2 ? P.ivory : P.emeraldDark;
      p.rect(x, 0, 8, 12, P.outline).rect(x, 1, 8, 10, main).rect(x + 1, 11, 6, 2, P.outline).rect(x + 1, 11, 6, 1, main);
    }
    p.rect(0, 8, 208, 1, P.shadow).rect(0, 0, 1, 12, P.outline).rect(207, 0, 1, 12, P.outline).rect(0, 13, 208, 3, P.shadow);
  }),
  'prop-roof-vent': art(16, 16, (p) => {
    p.rect(3, 13, 13, 2, P.shadow);
    p.box(1, 2, 13, 12, P.steel, P.outline).rect(2, 3, 11, 1, P.steelLight);
    p.ellipse(7.5, 8, 4, 4, P.outline).ellipse(7.5, 8, 3, 3, P.steelDark).rect(7, 5, 1, 6, P.outline).rect(5, 8, 6, 1, P.outline);
  }),
  'prop-solar': art(32, 16, (p) => {
    p.rect(2, 13, 30, 2, P.shadow).box(0, 2, 31, 11, P.cobaltDark, P.steelLight);
    for (let x = 6; x < 30; x += 6) p.rect(x, 3, 1, 9, P.steel);
    p.rect(1, 7, 29, 1, P.steel).rect(2, 3, 3, 1, P.glass).rect(14, 3, 3, 1, P.glass);
  }),

  // Riyadh
  'prop-dallah': art(16, 16, (p) => {
    dallah(p, 3, 7);
    p.box(11, 12, 4, 4, P.ivory, P.outline).px(12, 13, P.goldDark);
  }),
  'sign-olaya': signBoard('OLAYA CAFE', 64, P.coffee, P.limestoneLight, P.gold),
  'sign-kacst': signBoard('KACST BIO LABS', 64, P.limestoneLight, P.saudiEmeraldDark, P.saudiEmerald),
  'sign-the-garage': signBoard('THE GARAGE', 48, P.charcoal, P.limestoneLight, P.gold),
  'sign-genalive': signBoard('GENALIVE', 48, P.white, P.metroBlueDark, P.metroBlue),
  'sign-camelx': signBoard('CAMELX', 48, P.saudiEmeraldDark, P.white, P.gold),
  'sign-lifera': signBoard('LIFERA', 48, P.charcoal, P.kafdGlassLight, P.saudiEmerald),
  // Generic symbols for the kind of work, not the organizations' real logos.
  'logo-sequence': art(32, 32, (p) => {
    p.ellipse(16, 16, 15, 15, P.outline).ellipse(16, 16, 14, 14, P.ivory);
    // Bands of a sequencing gel
    for (const [i, bands] of [[8, 14, 21], [10, 17, 24], [7, 12, 19], [11, 16, 22]].entries()) {
      const x = 7 + i * 5;
      p.rect(x, 6, 3, 20, P.steel);
      for (const y of bands) p.rect(x, y, 3, 2, i % 2 ? P.metroBlue : P.saudiEmerald);
    }
  }),
  'logo-camel': art(32, 32, (p) => {
    p.ellipse(16, 16, 15, 15, P.outline).ellipse(16, 16, 14, 14, P.ivory);
    // Facing right: legs, body, hump, then neck and head
    for (const x of [8, 11, 16, 19]) p.rect(x, 19, 2, 7, P.woodDark);
    p.rect(7, 14, 14, 6, P.goldDark).rect(9, 12, 9, 2, P.goldDark).rect(10, 10, 7, 2, P.goldDark).rect(12, 9, 3, 1, P.goldDark);
    p.rect(6, 15, 1, 5, P.woodDark).rect(20, 13, 4, 4, P.goldDark).rect(22, 7, 3, 8, P.goldDark);
    p.rect(22, 6, 6, 4, P.goldDark).px(22, 5, P.woodDark).px(25, 7, P.outline);
    p.rect(9, 14, 9, 2, P.saudiEmerald).rect(9, 16, 9, 1, P.gold);
  }),
  'logo-bioreactor': art(32, 32, (p) => {
    p.ellipse(16, 16, 15, 15, P.outline).ellipse(16, 16, 14, 14, P.ivory);
    p.rect(15, 4, 2, 6, P.outline).rect(11, 24, 2, 4, P.outline).rect(19, 24, 2, 4, P.outline);
    p.roundBox(9, 8, 14, 17, P.steelLight, P.outline).rect(10, 15, 12, 9, P.kafdGlass).rect(10, 14, 12, 1, P.white);
    p.rect(15, 10, 2, 11, P.steelDark).rect(12, 20, 8, 2, P.outline).px(12, 17, P.white).px(19, 18, P.white).rect(22, 11, 3, 2, P.outline);
  }),
  'prop-sadu-awning': art(208, 16, (p) => {
    for (let x = 0; x < 208; x += 8) {
      const main = (x / 8) % 2 ? P.limestoneLight : P.redDark;
      p.rect(x, 0, 8, 12, P.outline).rect(x, 1, 8, 10, main).rect(x + 1, 11, 6, 2, P.outline).rect(x + 1, 11, 6, 1, main);
      p.rect(x + 3, 4, 2, 1, P.gold).rect(x + 2, 5, 4, 1, P.gold).rect(x + 3, 6, 2, 1, P.gold);
    }
    p.rect(0, 8, 208, 1, P.shadow).rect(0, 0, 1, 12, P.outline).rect(207, 0, 1, 12, P.outline).rect(0, 13, 208, 3, P.shadow);
  }),
};

export function generateProps(textures: Phaser.Textures.TextureManager): void {
  for (const [key, { width, height, draw }] of Object.entries({ ...PROP_ART, ...DECOR_ART })) {
    registerTexture(textures, key, () => {
      const canvas = new PixelCanvas(width, height);
      draw(canvas);
      return canvas;
    });
  }
}
