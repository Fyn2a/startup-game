import type Phaser from 'phaser';
import { P } from './art/palette';

const FONT_FAMILY = 'Consolas, Menlo, "DejaVu Sans Mono", monospace';

/** Style for text drawn at one texel per screen pixel, which keeps it sharp. */
export const textStyle = (size: number, color: string = P.outline): Phaser.Types.GameObjects.Text.TextStyle => ({
  fontFamily: FONT_FAMILY,
  fontSize: `${size}px`,
  fontStyle: 'bold',
  color,
});

/** Whether the main way to point is a finger, on phones and tablets. */
export const isTouchDevice = (): boolean => window.matchMedia('(pointer: coarse)').matches;

/** Height of a notch or status bar over the top of the page, in screen pixels. */
export const safeAreaTop = (): number =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-top')) || 0;

const toNumber = (hex: string): number => parseInt(hex.slice(1), 16);

interface PanelStyle {
  fill?: string;
  border?: string;
  thickness?: number;
  shadow?: number;
}

/** Outlined card with a hard drop shadow, in screen pixels. */
export function drawPanel(
  g: Phaser.GameObjects.Graphics,
  x: number, y: number, w: number, h: number,
  { fill = P.ivory, border = P.outline, thickness = 2, shadow = 4 }: PanelStyle = {},
): void {
  if (shadow) g.fillStyle(toNumber(P.outline), 0.35).fillRect(x + shadow, y + shadow, w, h);
  g.fillStyle(toNumber(border), 1).fillRect(x, y, w, h);
  g.fillStyle(toNumber(fill), 1).fillRect(x + thickness, y + thickness, w - thickness * 2, h - thickness * 2);
}
