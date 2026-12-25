import Phaser from 'phaser';
import { gameEvents } from '../events';
import { drawPanel, textStyle } from '../ui';

const MARGIN = 14;
const HEIGHT = 34;
const PADDING = 14;

export interface HudData {
  zoneName: string;
  visited: number;
  total: number;
}

/** Top bar shown while exploring: current zone on the left, progress on the right. */
export class HudScene extends Phaser.Scene {
  private panels!: Phaser.GameObjects.Graphics;
  private zoneText!: Phaser.GameObjects.Text;
  private countText!: Phaser.GameObjects.Text;

  constructor() {
    super('HudScene');
  }

  create({ zoneName, visited, total }: HudData): void {
    this.panels = this.add.graphics();
    this.zoneText = this.add.text(0, 0, zoneName, textStyle(15));
    this.countText = this.add.text(0, 0, '', textStyle(15));
    this.showCount(visited, total);

    const unsubscribe = [
      gameEvents.on('zone:changed', ({ name }) => {
        this.zoneText.setText(name);
        this.arrange();
      }),
      gameEvents.on('founder:visited', (progress) => this.showCount(progress.visited, progress.total)),
      gameEvents.on('conversation:start', () => this.scene.setVisible(false)),
      gameEvents.on('conversation:end', () => this.scene.setVisible(true)),
    ];
    this.scale.on(Phaser.Scale.Events.RESIZE, this.arrange, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubscribe.forEach((off) => off());
      this.scale.off(Phaser.Scale.Events.RESIZE, this.arrange, this);
    });
  }

  private showCount(visited: number, total: number): void {
    this.countText.setText(`Founders Met: ${visited} / ${total}`);
    this.arrange();
  }

  private arrange(): void {
    this.panels.clear();
    const place = (text: Phaser.GameObjects.Text, left: number, width: number): void => {
      drawPanel(this.panels, left, MARGIN, width, HEIGHT, { shadow: 3 });
      text.setPosition(left + PADDING, MARGIN + Math.round((HEIGHT - text.height) / 2));
    };
    const widthOf = (text: Phaser.GameObjects.Text): number => Math.ceil(text.width) + PADDING * 2;
    place(this.zoneText, MARGIN, widthOf(this.zoneText));
    const countWidth = widthOf(this.countText);
    place(this.countText, Math.round(this.scale.width) - MARGIN - countWidth, countWidth);
  }
}
