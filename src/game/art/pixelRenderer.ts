import type Phaser from 'phaser';

/** 3x5 bitmap font: each glyph is five rows of three bits. */
const FONT: Record<string, readonly number[]> = {
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6],
  E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5],
  I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7],
  M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], P: [6, 5, 6, 4, 4],
  Q: [2, 5, 5, 7, 3], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7], '-': [0, 0, 7, 0, 0], ' ': [0, 0, 0, 0, 0],
};

/** Whole-pixel drawing on an offscreen canvas, so nothing is ever antialiased. */
export class PixelCanvas {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(readonly width: number, readonly height: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context is unavailable');
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
  }

  rect(x: number, y: number, w: number, h: number, color: string): this {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
    return this;
  }

  px(x: number, y: number, color: string): this {
    return this.rect(x, y, 1, 1, color);
  }

  fill(color: string): this {
    return this.rect(0, 0, this.width, this.height, color);
  }

  /** Filled box with a one-pixel border. */
  box(x: number, y: number, w: number, h: number, color: string, border: string): this {
    return this.rect(x, y, w, h, border).rect(x + 1, y + 1, w - 2, h - 2, color);
  }

  /** Box with its four corner pixels left empty. */
  roundBox(x: number, y: number, w: number, h: number, color: string, border: string): this {
    return this.rect(x + 1, y, w - 2, h, border)
      .rect(x, y + 1, w, h - 2, border)
      .rect(x + 1, y + 1, w - 2, h - 2, color);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      const dy = (y + 0.5 - cy) / ry;
      if (Math.abs(dy) >= 1) continue;
      const half = rx * Math.sqrt(1 - dy * dy);
      const left = Math.round(cx - half);
      const right = Math.round(cx + half);
      if (right > left) this.rect(left, y, right - left, 1, color);
    }
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string): this {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      this.px(
        Math.round(x0 + ((x1 - x0) * i) / steps),
        Math.round(y0 + ((y1 - y0) * i) / steps),
        color,
      );
    }
    return this;
  }

  /** Scatter single pixels deterministically, so art is identical on every boot. */
  speckle(count: number, color: string, seed: number): this {
    for (let i = 0; i < count; i++) {
      this.px(hash(i, seed) % this.width, hash(seed + 7, i) % this.height, color);
    }
    return this;
  }

  /** Text in the 3x5 font, horizontally centred on `cx`. */
  textCentered(text: string, cx: number, y: number, color: string): this {
    let x = Math.round(cx - (text.length * 4 - 1) / 2);
    for (const char of text) {
      const glyph = FONT[char];
      if (!glyph) throw new Error(`Pixel font has no glyph for "${char}"`);
      glyph.forEach((bits, row) => {
        for (let col = 0; col < 3; col++) {
          if (bits & (4 >> col)) this.px(x + col, y + row, color);
        }
      });
      x += 4;
    }
    return this;
  }

  /** Copy a region of another canvas. */
  copy(
    source: PixelCanvas,
    sx: number, sy: number, w: number, h: number,
    dx: number, dy: number,
  ): this {
    this.ctx.drawImage(source.canvas, sx, sy, w, h, dx, dy, w, h);
    return this;
  }
}

/** Small deterministic integer hash, used for scatter and tile variation. */
export function hash(a: number, b: number): number {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Register a canvas as a Phaser texture. A key that is already loaded (for
 * example from a PNG in BootScene.preload) wins over the procedural version.
 */
export function registerTexture(
  textures: Phaser.Textures.TextureManager,
  key: string,
  draw: () => PixelCanvas,
): void {
  if (!textures.exists(key)) textures.addCanvas(key, draw().canvas);
}
