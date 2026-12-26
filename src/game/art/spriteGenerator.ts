import type Phaser from 'phaser';
import type { AvatarGender, Facing } from '../../types/startup';
import { P } from './palette';
import { PixelCanvas } from './pixelRenderer';

export const CHAR_WIDTH = 16;
export const CHAR_HEIGHT = 24;
/** Sheet rows, top to bottom. */
const FACINGS: readonly Facing[] = ['down', 'up', 'left', 'right'];

type Pose = 'stand' | 'breathe' | 'step-a' | 'step-b';
/** Sheet columns, left to right. */
const PLAYER_POSES: readonly Pose[] = ['stand', 'step-a', 'step-b'];
const FOUNDER_POSES: readonly Pose[] = ['stand', 'breathe'];

/** The last two are headwear, in the hair colours: a headscarf held by a black cord, and a hijab. */
type Hair = 'short' | 'curly' | 'buzz' | 'bob' | 'long' | 'ponytail' | 'bun' | 'ghutra' | 'hijab';
type Outfit = 'tee' | 'hoodie' | 'labcoat' | 'blazer' | 'apron' | 'thobe';

interface Look {
  skin: string;
  hair: Hair;
  hairColor: string;
  hairLight: string;
  outfit: Outfit;
  top: string;
  topDark: string;
  /** Shirt under a coat, the apron itself, or hoodie drawstrings. */
  accent: string;
  legs: string;
  shoes: string;
  /** Ankle-length garment that covers the legs: a thobe or an abaya. */
  robe?: string;
  glasses?: boolean;
  beard?: boolean;
  /** For when the hair colours belong to headwear. */
  beardColor?: string;
}

const SKIN = { fair: '#F6D3B3', light: '#EDBE94', tan: '#D69E6E', brown: '#A9713F', deep: '#7C4E2D' } as const;
const BLACK_HAIR = { hairColor: '#2B2A3A', hairLight: '#474560' } as const;
/** Red-and-white checks, and the plain white kind. */
const SHEMAGH = { hairColor: '#F7F3EC', hairLight: '#C8433B' } as const;
const WHITE_GHUTRA = { hairColor: '#F7F7F4', hairLight: '#D3D8DE' } as const;
const DARK_BEARD = '#3A3035';
const THOBE = '#F4F2EC';
const DENIM = '#3F5D8C';
const KHAKI = '#B79B6C';

const PLAYER_LOOKS: Record<AvatarGender, Look> = {
  male: {
    skin: SKIN.light, hair: 'short', hairColor: '#5B3A26', hairLight: '#7D5437', outfit: 'hoodie',
    top: P.cobalt, topDark: P.cobaltDark, accent: P.white, legs: P.charcoal, shoes: P.white,
  },
  female: {
    skin: SKIN.light, hair: 'ponytail', hairColor: '#8A3F2B', hairLight: '#B25A3C', outfit: 'hoodie',
    top: P.coral, topDark: '#CB6250', accent: P.white, legs: DENIM, shoes: P.white,
  },
};

/** Keys are the `founder.spriteVariant` values available to startups.json and riyadh-startups.json. */
const FOUNDER_LOOKS: Record<string, Look> = {
  maya: {
    skin: SKIN.fair, hair: 'bun', ...BLACK_HAIR, outfit: 'labcoat', glasses: true,
    top: P.white, topDark: P.steel, accent: P.emerald, legs: DENIM, shoes: P.coral,
  },
  devon: {
    skin: SKIN.light, hair: 'curly', ...BLACK_HAIR, outfit: 'apron',
    top: P.gold, topDark: P.goldDark, accent: P.coffee, legs: P.charcoal, shoes: P.ivory,
  },
  priya: {
    skin: SKIN.brown, hair: 'long', ...BLACK_HAIR, outfit: 'hoodie',
    top: P.violet, topDark: '#6A51B0', accent: P.gold, legs: P.charcoal, shoes: P.white,
  },
  mateo: {
    skin: SKIN.tan, hair: 'short', ...BLACK_HAIR, outfit: 'tee', beard: true,
    top: P.red, topDark: P.redDark, accent: P.white, legs: KHAKI, shoes: P.charcoal,
  },
  elena: {
    skin: SKIN.fair, hair: 'bob', hairColor: '#C98F3C', hairLight: '#E6B765', outfit: 'blazer',
    top: P.leafDark, topDark: '#24552D', accent: P.ivory, legs: P.charcoal, shoes: P.coffee,
  },
  marcus: {
    skin: SKIN.deep, hair: 'buzz', hairColor: '#8E9099', hairLight: '#B4B6BE', outfit: 'blazer',
    glasses: true, beard: true,
    top: P.charcoalLight, topDark: P.charcoal, accent: P.glassLight, legs: P.charcoal, shoes: P.coffee,
  },
  hannah: {
    skin: SKIN.fair, hair: 'bob', ...BLACK_HAIR, outfit: 'labcoat',
    top: P.white, topDark: P.steel, accent: P.cobalt, legs: P.charcoal, shoes: P.gold,
  },
  // Riyadh
  tariq: {
    skin: SKIN.tan, hair: 'ghutra', ...SHEMAGH, outfit: 'thobe', beard: true, beardColor: DARK_BEARD,
    top: THOBE, topDark: P.steel, accent: P.steelDark, legs: THOBE, robe: THOBE, shoes: P.coffee,
  },
  layla: {
    skin: SKIN.light, hair: 'hijab', hairColor: '#2F8F8A', hairLight: '#55B3AC', outfit: 'labcoat', glasses: true,
    top: P.white, topDark: P.steel, accent: '#2F8F8A', legs: P.charcoal, shoes: P.charcoal,
  },
  omar: {
    skin: SKIN.brown, hair: 'short', ...BLACK_HAIR, outfit: 'labcoat', beard: true, beardColor: DARK_BEARD,
    top: P.white, topDark: P.steel, accent: P.metroBlue, legs: KHAKI, shoes: P.coffee,
  },
  nora: {
    skin: SKIN.light, hair: 'hijab', hairColor: '#E3D3BA', hairLight: '#F5EBDA', outfit: 'blazer',
    top: '#7A3E5C', topDark: '#5B2C44', accent: P.ivory, legs: P.charcoal, robe: '#7A3E5C', shoes: P.gold,
  },
  faisal: {
    skin: SKIN.tan, hair: 'short', ...BLACK_HAIR, outfit: 'labcoat', glasses: true,
    top: P.white, topDark: P.steel, accent: THOBE, legs: THOBE, robe: '#D9CDB6', shoes: P.woodDark,
  },
  reem: {
    skin: SKIN.fair, hair: 'long', hairColor: '#3B2620', hairLight: '#6A4537', outfit: 'blazer',
    top: P.charcoal, topDark: P.interior, accent: P.saudiEmerald, legs: P.charcoal, robe: P.charcoal, shoes: P.gold,
  },
  khalid: {
    skin: SKIN.tan, hair: 'ghutra', ...WHITE_GHUTRA, outfit: 'blazer', beard: true, beardColor: '#8E9099',
    top: '#5A4030', topDark: P.goldDark, accent: THOBE, legs: THOBE, robe: THOBE, shoes: P.outline,
  },
};
const FALLBACK_VARIANT = 'maya';

/** Rectangle drawing inside one 16x24 frame, optionally mirrored left to right. */
type Pen = (x: number, y: number, w: number, h: number, color: string) => void;

const penFor = (canvas: PixelCanvas, column: number, row: number, mirror: boolean): Pen =>
  (x, y, w, h, color) => {
    const left = mirror ? CHAR_WIDTH - x - w : x;
    canvas.rect(column * CHAR_WIDTH + left, row * CHAR_HEIGHT + y, w, h, color);
  };

/** Outlined box without its corner pixels. */
const roundBox = (r: Pen, x: number, y: number, w: number, h: number, color: string): void => {
  r(x + 1, y, w - 2, h, P.outline);
  r(x, y + 1, w, h - 2, P.outline);
  r(x + 1, y + 1, w - 2, h - 2, color);
};

function drawLegs(r: Pen, look: Look, pose: Pose, side: boolean): void {
  if (look.robe) {
    const [x, w] = side ? [5, 7] : [4, 8];
    r(x, 17, w, 7, P.outline);
    r(x + 1, 17, w - 2, 5, look.robe);
    r(x + Math.floor(w / 2), 18, 1, 4, look.topDark);
    r(x + 1, 22, side ? 3 : 2, 1, look.shoes);
    if (!side) r(x + w - 3, 22, 2, 1, look.shoes);
    return;
  }
  const leg = (x: number, bottom: number): void => {
    r(x, 17, 4, bottom - 17, P.outline);
    r(x + 1, 17, 2, bottom - 19, look.legs);
    r(x + 1, bottom - 2, 2, 1, look.shoes);
  };
  if (!side) {
    leg(4, pose === 'step-a' ? 22 : 24);
    leg(8, pose === 'step-b' ? 22 : 24);
  } else if (pose === 'step-a') {
    leg(9, 23);
    leg(4, 24);
  } else if (pose === 'step-b') {
    leg(4, 23);
    leg(9, 24);
  } else {
    leg(6, 24);
  }
}

/** Torso and arms seen from the front or back; `y` is the shoulder line. */
function drawTorso(r: Pen, look: Look, pose: Pose, y: number, back: boolean): void {
  const { top, topDark, accent, outfit, skin } = look;
  const sleeve = outfit === 'tee' || outfit === 'apron' ? 3 : 5;
  const arm = (x: number, inner: number, lift: number): void => {
    r(x, y + 1, 3, 7 - lift, P.outline);
    r(inner, y + 1, 2, 6 - lift, skin);
    r(inner, y + 1, 2, sleeve - lift, top);
  };
  roundBox(r, 3, y, 10, 9, top);
  arm(1, 2, pose === 'step-a' ? 1 : 0);
  arm(12, 12, pose === 'step-b' ? 1 : 0);
  r(4, y + 7, 8, 1, topDark);

  if (back) {
    if (outfit === 'hoodie') r(5, y + 2, 6, 3, topDark);
    else if (outfit === 'apron') r(4, y + 4, 8, 1, accent);
    else if (outfit !== 'tee') r(8, y + 4, 1, 4, topDark);
  } else if (outfit === 'labcoat' || outfit === 'blazer') {
    r(6, y + 1, 4, 5, accent);
    r(6, y + 4, 1, 2, topDark);
    r(9, y + 4, 1, 2, topDark);
    r(7, y + 6, 1, 2, topDark);
  } else if (outfit === 'apron') {
    r(5, y + 3, 6, 5, accent);
    r(5, y + 1, 1, 2, accent);
    r(10, y + 1, 1, 2, accent);
    r(7, y + 5, 2, 1, P.creamDark);
  } else if (outfit === 'hoodie') {
    r(5, y + 1, 6, 1, topDark);
    r(6, y + 2, 1, 2, accent);
    r(9, y + 2, 1, 2, accent);
  } else if (outfit === 'thobe') {
    // Collar, placket and breast pocket
    r(6, y + 1, 4, 1, accent);
    r(8, y + 2, 1, 4, topDark);
    r(10, y + 3, 1, 1, accent);
  } else {
    r(7, y + 3, 2, 2, accent);
  }
}

/** Torso facing left. */
function drawTorsoSide(r: Pen, look: Look, pose: Pose, y: number): void {
  const { top, topDark, accent, outfit, skin } = look;
  const bareArms = outfit === 'tee' || outfit === 'apron';
  roundBox(r, 4, y, 8, 9, top);
  r(5, y + 7, 6, 1, topDark);
  if (outfit === 'labcoat' || outfit === 'blazer') r(5, y + 1, 1, 6, accent);
  if (outfit === 'apron') r(5, y + 3, 3, 5, accent);
  if (outfit === 'hoodie') r(8, y + 1, 3, 2, topDark);
  const armX = pose === 'step-a' ? 8 : pose === 'step-b' ? 6 : 7;
  const sleeve = bareArms ? 2 : 4;
  r(armX - 1, y + 2, 4, 5, topDark);
  r(armX, y + 7, 2, 1, P.outline);
  r(armX, y + 2, 2, 5, skin);
  r(armX, y + 2, 2, sleeve, top);
}

function drawCurls(r: Pen, { hairColor, hairLight }: Look, y: number): void {
  for (const x of [3, 6, 9]) {
    r(x, y - 1, 4, 2, P.outline);
    r(x + 1, y, 2, 2, hairColor);
  }
  r(7, y, 1, 1, hairLight);
}

function drawBun(r: Pen, { hairColor, hairLight }: Look, x: number, y: number): void {
  r(x, y - 1, 4, 3, P.outline);
  r(x + 1, y, 2, 2, hairColor);
  r(x + 1, y, 1, 1, hairLight);
}

/** How far hair hangs below the top of the head, or 0 when it stays above the ears. */
const hairLength = (hair: Hair): number => (hair === 'long' ? 13 : hair === 'bob' ? 10 : 0);

const isHeadwear = (hair: Hair): boolean => hair === 'ghutra' || hair === 'hijab';

/** Beard along the jaw, seen from the front. */
function drawBeard(r: Pen, { beardColor, hairLight }: Look, y: number): void {
  const color = beardColor ?? hairLight;
  r(4, y + 8, 1, 1, color);
  r(11, y + 8, 1, 1, color);
  r(4, y + 9, 8, 1, color);
}

/** The cord around a ghutra, and its pattern: small checks, or folds if it is plain. */
function drawGhutraDetails(r: Pen, { hairLight }: Look, x: number, y: number, w: number): void {
  for (let i = 0; i < w; i += 2) r(x + i, y + 1, 1, 1, hairLight);
  r(x, y + 3, w, 1, P.outline);
}

function drawHeadwearFront(r: Pen, look: Look, y: number): void {
  const { hair, hairColor, hairLight } = look;
  if (hair === 'hijab') {
    r(4, y + 1, 8, 3, hairColor);
    r(5, y + 1, 4, 1, hairLight);
    for (const x of [3, 11]) r(x, y + 2, 2, 8, hairColor);
    // Wrapped under the chin and over the shoulders
    r(4, y + 9, 8, 3, hairColor);
    r(5, y + 11, 6, 1, hairLight);
    return;
  }
  for (const [edge, cloth] of [[1, 2], [14, 12]] as const) {
    r(edge, y + 4, 1, 9, P.outline);
    r(cloth, y + 2, 2, 11, hairColor);
    r(cloth, y + 13, 2, 1, P.outline);
    for (let row = 5; row < 13; row += 2) r(cloth + ((row - 5) / 2) % 2, y + row, 1, 1, hairLight);
  }
  r(3, y + 1, 10, 3, hairColor);
  drawGhutraDetails(r, look, 3, y, 10);
}

function drawHeadwearBack(r: Pen, look: Look, y: number): void {
  const { hair, hairColor, hairLight } = look;
  if (hair === 'hijab') {
    r(3, y + 2, 10, 10, hairColor);
    r(4, y + 1, 8, 2, hairColor);
    r(5, y + 1, 4, 1, hairLight);
    r(6, y + 8, 5, 1, hairLight);
    r(3, y + 12, 10, 1, P.outline);
    return;
  }
  r(1, y + 4, 14, 10, P.outline);
  r(2, y + 3, 12, 10, hairColor);
  r(3, y + 1, 10, 3, hairColor);
  for (let row = 5; row < 13; row += 2) {
    for (let x = 2 + ((row - 5) / 2) % 2; x < 14; x += 2) r(x, y + row, 1, 1, hairLight);
  }
  drawGhutraDetails(r, look, 3, y, 10);
}

/** Facing left. */
function drawHeadwearSide(r: Pen, look: Look, y: number): void {
  const { hair, hairColor, hairLight } = look;
  if (hair === 'hijab') {
    r(4, y + 1, 8, 3, hairColor);
    r(5, y + 1, 4, 1, hairLight);
    r(8, y + 2, 5, 9, hairColor);
    r(5, y + 9, 8, 3, hairColor);
    r(7, y + 11, 5, 1, hairLight);
    return;
  }
  r(14, y + 4, 1, 9, P.outline);
  r(9, y + 2, 5, 11, hairColor);
  r(9, y + 13, 5, 1, P.outline);
  for (let row = 5; row < 13; row += 2) {
    for (let x = 9 + ((row - 5) / 2) % 2; x < 14; x += 2) r(x, y + row, 1, 1, hairLight);
  }
  r(3, y + 1, 10, 3, hairColor);
  drawGhutraDetails(r, look, 3, y, 10);
}

function drawHeadFront(r: Pen, look: Look, y: number): void {
  const { skin, hair, hairColor, hairLight } = look;
  roundBox(r, 3, y, 10, 11, skin);
  if (look.beard) {
    drawBeard(r, look, y);
  } else {
    r(5, y + 8, 1, 1, P.coral);
    r(10, y + 8, 1, 1, P.coral);
  }
  r(6, y + 6, 1, 2, P.outline);
  r(9, y + 6, 1, 2, P.outline);
  if (look.glasses) {
    r(4, y + 5, 8, 1, P.outline);
    r(5, y + 6, 1, 2, P.glassLight);
    r(10, y + 6, 1, 2, P.glassLight);
  }
  if (isHeadwear(hair)) {
    drawHeadwearFront(r, look, y);
    return;
  }

  r(4, y + 1, 8, hair === 'buzz' ? 2 : 3, hairColor);
  r(5, y + 1, 4, 1, hairLight);
  if (hair !== 'buzz') {
    r(4, y + 4, 1, 2, hairColor);
    r(11, y + 4, 1, 2, hairColor);
  }
  if (hair === 'short') r(8, y + 4, 3, 1, hairColor);
  if (hair === 'curly') {
    drawCurls(r, look, y);
    r(2, y + 2, 1, 4, P.outline);
    r(13, y + 2, 1, 4, P.outline);
    r(3, y + 2, 1, 4, hairColor);
    r(12, y + 2, 1, 4, hairColor);
  }
  const length = hairLength(hair);
  if (length) {
    for (const [edge, lock] of [[2, 3], [13, 11]] as const) {
      r(edge, y + 3, 1, length - 3, P.outline);
      r(lock, y + 2, 2, length - 2, hairColor);
      r(lock, y + length, 2, 1, P.outline);
    }
  }
  if (hair === 'bun') drawBun(r, look, 6, y);
  if (hair === 'ponytail') {
    r(13, y + 3, 2, 7, P.outline);
    r(12, y + 4, 2, 5, hairColor);
    r(12, y + 4, 1, 1, P.gold);
  }
}

function drawHeadBack(r: Pen, look: Look, y: number): void {
  const { skin, hair, hairColor, hairLight } = look;
  roundBox(r, 3, y, 10, 11, skin);
  if (isHeadwear(hair)) {
    drawHeadwearBack(r, look, y);
    return;
  }
  r(4, y + 1, 8, hair === 'buzz' ? 6 : 8, hairColor);
  r(5, y + 1, 4, 1, hairLight);
  if (hair === 'curly') {
    drawCurls(r, look, y);
    r(2, y + 2, 1, 6, P.outline);
    r(13, y + 2, 1, 6, P.outline);
    r(3, y + 2, 1, 6, hairColor);
    r(12, y + 2, 1, 6, hairColor);
  }
  const length = hairLength(hair);
  if (length) {
    r(2, y + 3, 12, length - 3, P.outline);
    r(3, y + 2, 10, length - 2, hairColor);
    r(3, y + length, 10, 1, P.outline);
    r(5, y + 4, 1, length - 6, hairLight);
  }
  if (hair === 'bun') drawBun(r, look, 6, y);
  if (hair === 'ponytail') {
    r(6, y + 4, 4, 10, P.outline);
    r(7, y + 5, 2, 8, hairColor);
    r(7, y + 4, 2, 1, P.gold);
  }
}

/** Head facing left. */
function drawHeadSide(r: Pen, look: Look, y: number): void {
  const { skin, hair, hairColor, hairLight } = look;
  roundBox(r, 3, y, 10, 11, skin);
  if (look.beard) {
    r(4, y + 9, 6, 1, look.beardColor ?? hairLight);
    r(8, y + 7, 1, 2, look.beardColor ?? hairLight);
  }
  r(5, y + 6, 1, 2, P.outline);
  if (look.glasses) {
    r(4, y + 5, 6, 1, P.outline);
    r(4, y + 6, 1, 2, P.glassLight);
  }
  if (isHeadwear(hair)) {
    drawHeadwearSide(r, look, y);
    return;
  }
  r(4, y + 1, 8, hair === 'buzz' ? 2 : 3, hairColor);
  r(9, y + 2, 3, hair === 'buzz' ? 4 : 6, hairColor);
  r(5, y + 1, 4, 1, hairLight);
  if (hair === 'curly') {
    drawCurls(r, look, y);
    r(13, y + 2, 1, 6, P.outline);
    r(12, y + 2, 1, 6, hairColor);
  }
  const length = hairLength(hair);
  if (length) {
    r(13, y + 3, 1, length - 3, P.outline);
    r(8, y + 2, 5, length - 2, hairColor);
    r(8, y + length, 5, 1, P.outline);
  }
  if (hair === 'bun') drawBun(r, look, 11, y);
  if (hair === 'ponytail') {
    r(12, y + 3, 4, 8, P.outline);
    r(12, y + 4, 3, 6, hairColor);
    r(12, y + 4, 1, 2, P.gold);
  }
}

function drawFrame(canvas: PixelCanvas, look: Look, facing: Facing, pose: Pose, column: number, row: number): void {
  const r = penFor(canvas, column, row, facing === 'right');
  const side = facing === 'left' || facing === 'right';
  // The upper body dips by a pixel while breathing in or mid-step.
  const head = pose === 'stand' ? 1 : 2;
  const shoulders = head + 9;
  r(3, 21, 10, 1, P.shadow);
  r(2, 22, 12, 1, P.shadow);
  r(3, 23, 10, 1, P.shadow);
  drawLegs(r, look, pose, side);
  if (side) {
    drawTorsoSide(r, look, pose, shoulders);
    drawHeadSide(r, look, head);
  } else {
    drawTorso(r, look, pose, shoulders, facing === 'up');
    if (facing === 'up') drawHeadBack(r, look, head);
    else drawHeadFront(r, look, head);
  }
}

/**
 * Register a character sheet with numbered frames, row by row. As with other
 * textures, a spritesheet already loaded under the key is left alone.
 */
function registerSheet(textures: Phaser.Textures.TextureManager, key: string, look: Look, poses: readonly Pose[]): void {
  if (textures.exists(key)) return;
  const canvas = new PixelCanvas(poses.length * CHAR_WIDTH, FACINGS.length * CHAR_HEIGHT);
  FACINGS.forEach((facing, row) =>
    poses.forEach((pose, column) => drawFrame(canvas, look, facing, pose, column, row)));
  const texture = textures.addCanvas(key, canvas.canvas);
  FACINGS.forEach((_, row) =>
    poses.forEach((_pose, column) =>
      texture?.add(row * poses.length + column, 0, column * CHAR_WIDTH, row * CHAR_HEIGHT, CHAR_WIDTH, CHAR_HEIGHT)));
}

export const playerTexture = (gender: AvatarGender): string => `char-player-${gender}`;
const founderKey = (variant: string): string => `char-founder-${variant}`;

/** Texture for a `founder.spriteVariant`, with a stand-in for names that do not exist. */
export function founderTexture(variant: string): string {
  if (Object.hasOwn(FOUNDER_LOOKS, variant)) return founderKey(variant);
  console.warn(`[startups] Unknown spriteVariant "${variant}"; using "${FALLBACK_VARIANT}". ` +
    `Available: ${Object.keys(FOUNDER_LOOKS).join(', ')}`);
  return founderKey(FALLBACK_VARIANT);
}

export const playerIdleFrame = (facing: Facing): number => FACINGS.indexOf(facing) * PLAYER_POSES.length;
export const walkAnim = (texture: string, facing: Facing): string => `${texture}-walk-${facing}`;
export const idleAnim = (texture: string, facing: Facing): string => `${texture}-idle-${facing}`;

/** Create every character sheet along with its animations. */
export function generateCharacters(
  textures: Phaser.Textures.TextureManager,
  anims: Phaser.Animations.AnimationManager,
): void {
  for (const gender of ['male', 'female'] as const) {
    const key = playerTexture(gender);
    registerSheet(textures, key, PLAYER_LOOKS[gender], PLAYER_POSES);
    for (const facing of FACINGS) {
      const idle = playerIdleFrame(facing);
      anims.create({
        key: walkAnim(key, facing),
        frames: [idle + 1, idle, idle + 2, idle].map((frame) => ({ key, frame })),
        frameRate: 9,
        repeat: -1,
      });
    }
  }
  for (const [variant, look] of Object.entries(FOUNDER_LOOKS)) {
    const key = founderKey(variant);
    registerSheet(textures, key, look, FOUNDER_POSES);
    FACINGS.forEach((facing, row) => {
      const first = row * FOUNDER_POSES.length;
      anims.create({
        key: idleAnim(key, facing),
        frames: [first, first + 1].map((frame) => ({ key, frame })),
        frameRate: 1.5,
        repeat: -1,
      });
    });
  }
}
