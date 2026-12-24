import type Phaser from 'phaser';
import { P } from './palette';
import { PixelCanvas, registerTexture } from './pixelRenderer';

export const CHECK_BADGE_KEY = 'ui-check-badge';
export const PATH_MARKER_KEY = 'ui-path-marker';
export const LOGO_KEY = 'ui-logo';

const LOGO_LINES = [
  { text: 'SILICON VALLEY', y: 1, color: P.ivory },
  { text: 'BIOTECH EXPLORER', y: 8, color: P.gold },
] as const;

/** Lettering on a dark block per word, so it reads over the map. */
function drawLogo(): PixelCanvas {
  const p = new PixelCanvas(65, 16);
  for (const { text, y } of LOGO_LINES) {
    let x = Math.round(32.5 - (text.length * 4 - 1) / 2);
    for (const word of text.split(' ')) {
      p.rect(x - 1, y - 1, word.length * 4 + 1, 8, P.outline);
      x += (word.length + 1) * 4;
    }
  }
  for (const { text, y, color } of LOGO_LINES) p.textCentered(text, 32.5, y, color);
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
  registerTexture(textures, LOGO_KEY, drawLogo);
}
