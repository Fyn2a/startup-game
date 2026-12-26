import Phaser from 'phaser';
import type { AvatarGender, CityId } from '../../types/startup';
import { P } from '../art/palette';
import { CLOUD_KEY, PLANE_KEY } from '../art/uiGenerator';
import { getCityMap } from '../map/cityMap';
import { drawPanel, textStyle } from '../ui';
import type { WorldData } from './WorldScene';

const FLIGHT_MS = 1_100;
/** Clouds as shares of the screen size; the bigger the scale, the nearer and faster. */
const CLOUDS = [
  { x: 0.12, y: 0.16, scale: 3 }, { x: 0.68, y: 0.1, scale: 2 }, { x: 0.9, y: 0.3, scale: 4 },
  { x: 0.3, y: 0.34, scale: 2 }, { x: 0.05, y: 0.72, scale: 4 }, { x: 0.55, y: 0.8, scale: 3 },
  { x: 0.85, y: 0.68, scale: 2 },
] as const;
/** How far a cloud drifts per unit of scale, in screen pixels. */
const CLOUD_DRIFT = 45;
/** Where the plane starts and ends, as shares of the screen width. */
const FLIGHT_PATH = { from: 0.2, to: 0.8 } as const;
/** Layout in screen pixels, relative to the middle of the screen. */
const PLANE_Y = -58;
const BANNER = { h: 56, y: 12, fontSize: 22, padding: 24, margin: 16 } as const;

export interface TravelData {
  avatar: AvatarGender;
  destination: CityId;
}

/** Short flight between the cities, which then opens the world in the destination. */
export class TravelScene extends Phaser.Scene {
  private backdrop!: Phaser.GameObjects.Graphics;
  private clouds: Phaser.GameObjects.Image[] = [];
  private plane!: Phaser.GameObjects.Image;
  private banner!: Phaser.GameObjects.Graphics;
  private text!: Phaser.GameObjects.Text;
  /** From 0 at take-off to 1 on arrival. Stays halfway for those who prefer less motion. */
  private progress = 0;

  constructor() {
    super('TravelScene');
  }

  create({ avatar, destination }: TravelData): void {
    // The button or sign that was clicked is gone, and its hand cursor should be too.
    this.input.manager.canvas.style.cursor = '';
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.progress = still ? 0.5 : 0;
    this.backdrop = this.add.graphics();
    this.clouds = CLOUDS.map(({ scale }) => this.add.image(0, 0, CLOUD_KEY).setScale(scale));
    this.plane = this.add.image(0, 0, PLANE_KEY);
    this.banner = this.add.graphics();
    this.text = this.add.text(0, 0, `Flying to ${getCityMap(destination).name}...`, textStyle(BANNER.fontSize))
      .setOrigin(0.5);
    this.arrange();

    if (!still) {
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: FLIGHT_MS,
        ease: 'Sine.easeInOut',
        onUpdate: (tween) => {
          this.progress = tween.getValue() ?? 0;
          this.moveSky();
        },
      });
    }
    this.time.delayedCall(FLIGHT_MS, () => {
      const world: WorldData = { avatar, city: destination };
      this.scene.start('WorldScene', world);
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, this.arrange, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.scale.off(Phaser.Scale.Events.RESIZE, this.arrange, this));
  }

  private arrange(): void {
    const { width, height } = this.scale;
    const color = (hex: string): number => Phaser.Display.Color.HexStringToColor(hex).color;
    this.backdrop.clear().fillStyle(color(P.sky)).fillRect(0, 0, width, height)
      .fillStyle(color(P.skyLight)).fillRect(0, Math.round(height * 0.6), width, height);
    const centreX = Math.round(width / 2);
    const top = Math.round(height / 2) + BANNER.y;

    this.text.setFontSize(BANNER.fontSize);
    const room = width - (BANNER.margin + BANNER.padding) * 2;
    if (this.text.width > room) this.text.setFontSize(Math.floor((BANNER.fontSize * room) / this.text.width));
    const w = Math.ceil(this.text.width / 2) * 2 + BANNER.padding * 2;
    this.banner.clear();
    drawPanel(this.banner, centreX - w / 2, top, w, BANNER.h, { thickness: 3, shadow: 5 });
    this.text.setPosition(centreX, top + BANNER.h / 2);
    this.plane.setScale(width < 640 ? 2 : 3);
    this.moveSky();
  }

  private moveSky(): void {
    const { width, height } = this.scale;
    const { from, to } = FLIGHT_PATH;
    // Climbs, then comes down again.
    const lift = Math.sin(this.progress * Math.PI) * 14;
    this.plane.setPosition(
      Math.round(width * Phaser.Math.Linear(from, to, this.progress)),
      Math.round(height / 2 + PLANE_Y - lift),
    );
    CLOUDS.forEach(({ x, y, scale }, i) => {
      this.clouds[i]?.setPosition(Math.round(width * x + CLOUD_DRIFT * scale * (0.5 - this.progress)), Math.round(height * y));
    });
  }
}
