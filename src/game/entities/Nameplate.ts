import Phaser from 'phaser';
import { P } from '../art/palette';
import { DEPTH } from '../constants';
import { drawPanel, textStyle } from '../ui';

/** Two lines on a dark plate over something in the world, and above them a prompt to interact with it. */
export class Nameplate extends Phaser.GameObjects.Container {
  /** The clickable part of the prompt. */
  readonly promptHit: Phaser.GameObjects.Zone;
  private readonly prompt: Phaser.GameObjects.Container;
  private readonly corner: { x: number; y: number };

  /** (x, y) is the middle of the bottom edge; `groundLine` decides which of two plates is in front. */
  constructor(
    scene: Phaser.Scene, x: number, y: number, private readonly groundLine: number,
    title: string, subtitle: string, promptText: string,
  ) {
    super(scene, x, y);
    scene.add.existing(this);
    const name = scene.add.text(0, 0, title, textStyle(14, P.white)).setOrigin(0.5, 0);
    const detail = scene.add.text(0, 0, subtitle, textStyle(11, P.steelLight)).setOrigin(0.5, 0);
    const width = Math.ceil(Math.max(name.width, detail.width)) + 14;
    const height = name.height + detail.height + 5;
    name.setY(-height + 3);
    detail.setY(-height + 2 + name.height);
    const plate = scene.add.graphics();
    plate.fillStyle(Phaser.Display.Color.HexStringToColor(P.outline).color, 0.78)
      .fillRect(-width / 2, -height, width, height);
    this.corner = { x: width / 2, y: -height };

    const cue = scene.add.text(0, 0, promptText, textStyle(13)).setOrigin(0.5);
    const cueBox = { w: Math.ceil(cue.width) + 18, h: Math.ceil(cue.height) + 10 };
    const cuePanel = scene.add.graphics();
    drawPanel(cuePanel, -cueBox.w / 2, -cueBox.h / 2, cueBox.w, cueBox.h, { fill: P.gold, shadow: 3 });
    this.promptHit = scene.add.zone(0, 0, cueBox.w, cueBox.h).setInteractive({ useHandCursor: true });
    this.prompt = scene.add.container(0, -height - cueBox.h / 2 - 10, [cuePanel, cue, this.promptHit]).setVisible(false);

    this.add([plate, name, detail, this.prompt]);
    this.setDepth(DEPTH.labels + groundLine);
  }

  /** Put something on the plate's top right corner. */
  addBadge(badge: Phaser.GameObjects.Image): void {
    this.addAt(badge.setPosition(this.corner.x, this.corner.y), this.getIndex(this.prompt));
  }

  /** Laid out in screen pixels and scaled down by the camera zoom, so text stays sharp. */
  setZoom(zoom: number): void {
    this.setScale(1 / zoom);
  }

  setPromptVisible(visible: boolean): void {
    if (this.prompt.visible === visible) return;
    this.prompt.setVisible(visible);
    // The nearest one's plate goes above any neighbour's.
    this.setDepth(DEPTH.labels + this.groundLine + (visible ? 1000 : 0));
  }
}
