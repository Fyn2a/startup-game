import type Phaser from 'phaser';
import type { CityId } from '../../types/startup';
import { P } from './palette';
import { PixelCanvas, registerTexture } from './pixelRenderer';

export const CHECK_BADGE_KEY = 'ui-check-badge';
export const PATH_MARKER_KEY = 'ui-path-marker';
export const PLANE_ICON_KEY = 'ui-plane-icon';
export const PLANE_KEY = 'ui-plane';
export const CLOUD_KEY = 'ui-cloud';

const LOGO_CITY: Record<CityId, string> = { silicon_valley: 'SILICON VALLEY', riyadh: 'RIYADH' };
export const logoTexture = (city: CityId): string => `ui-logo-${city}`;

/** Lettering on a dark block per word, so it reads over the map. */
function drawLogo(city: string): PixelCanvas {
  const lines = [{ text: city, y: 1, color: P.ivory }, { text: 'BIOTECH EXPLORER', y: 8, color: P.gold }];
  const p = new PixelCanvas(65, 16);
  for (const { text, y } of lines) {
    let x = Math.round(32.5 - (text.length * 4 - 1) / 2);
    for (const word of text.split(' ')) {
      p.rect(x - 1, y - 1, word.length * 4 + 1, 8, P.outline);
      x += (word.length + 1) * 4;
    }
  }
  for (const { text, y, color } of lines) p.textCentered(text, 32.5, y, color);
  return p;
}

export function generateUi(textures: Phaser.Textures.TextureManager): void {
  registerTexture(textures, CHECK_BADGE_KEY, () => {
    const p = new PixelCanvas(9, 9);
    return p.roundBox(0, 0, 9, 9, P.emeraldDark, P.outline)
      .line(2, 4, 3, 5, P.white).line(3, 6, 4, 6, P.white).line(4, 5, 6, 3, P.white).px(6, 2, P.white);
  });
  registerTexture(textures, PATH_MARKER_KEY, () => {
    const p = new PixelCanvas(16, 16);
    for (const [color, inset, length] of [[P.outline, 1, 5], [P.white, 2, 3]] as const) {
      const far = 16 - inset;
      const thickness = color === P.outline ? 3 : 1;
      for (const x of [inset, far - length]) {
        p.rect(x, inset, length, thickness, color).rect(x, far - thickness, length, thickness, color);
      }
      for (const y of [inset, far - length]) {
        p.rect(inset, y, thickness, length, color).rect(far - thickness, y, thickness, length, color);
      }
    }
    return p;
  });
  for (const [city, text] of Object.entries(LOGO_CITY)) {
    registerTexture(textures, logoTexture(city as CityId), () => drawLogo(text));
  }
  registerTexture(textures, PLANE_ICON_KEY, () => {
    // Seen from above, heading right.
    const p = new PixelCanvas(9, 9);
    return p.rect(0, 4, 9, 1, P.outline).rect(4, 3, 2, 3, P.outline).rect(3, 1, 2, 7, P.outline)
      .rect(2, 0, 2, 1, P.outline).rect(2, 8, 2, 1, P.outline).rect(0, 2, 1, 5, P.outline);
  });
  registerTexture(textures, PLANE_KEY, () => {
    const p = new PixelCanvas(56, 24);
    // Tail, fuselage with a blunt nose on the right, windows, then the near wing.
    for (let i = 0; i < 9; i++) p.rect(2 + Math.floor(i / 2), i, 6 + Math.floor(i / 2), 1, P.outline);
    for (let i = 1; i < 9; i++) p.rect(3 + Math.floor(i / 2), i, 4 + Math.floor(i / 2), 1, P.emerald);
    p.roundBox(3, 8, 48, 10, P.ivory, P.outline).rect(50, 10, 4, 6, P.outline).rect(50, 11, 3, 4, P.ivory);
    p.rect(4, 14, 49, 1, P.emerald).rect(4, 15, 48, 2, P.steel);
    for (let x = 12; x < 42; x += 5) p.rect(x, 10, 3, 3, P.outline).rect(x, 10, 2, 2, P.glass);
    p.rect(46, 10, 5, 3, P.outline).rect(47, 10, 4, 2, P.glassLight);
    for (let i = 0; i < 8; i++) p.rect(20 - i, 15 + i, 15 - i, 1, P.outline);
    for (let i = 0; i < 6; i++) p.rect(20 - i, 16 + i, 12 - i, 1, P.steelDark);
    return p.rect(1, 10, 8, 3, P.outline).rect(2, 11, 6, 1, P.steelDark);
  });
  registerTexture(textures, CLOUD_KEY, () => {
    const p = new PixelCanvas(40, 16);
    return p.ellipse(12, 10, 11, 5, P.white).ellipse(20, 7, 9, 6.5, P.white).ellipse(29, 10, 10, 5, P.white)
      .rect(5, 13, 30, 2, P.skyLight);
  });
}
