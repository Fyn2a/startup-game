import Phaser from 'phaser';
import { gameEvents } from '../events';
import { drawPanel, safeAreaTop, textStyle } from '../ui';

/** Sizes in screen pixels. */
const WIDE = { margin: 14, height: 34, padding: 14, fontSize: 15 } as const;
const COMPACT = { margin: 10, height: 28, padding: 10, fontSize: 12 } as const;
/** Narrower screens get the compact sizes, with the progress below the zone. */
const COMPACT_BELOW = 640;
const ROW_GAP = 8;

export interface HudData {
  zoneName: string;
  visited: number;
  total: number;
}

/** Top bar shown while exploring: current zone on the left, progress on the right, or below it on phones. */
export class HudScene extends Phaser.Scene {
  private panels!: Phaser.GameObjects.Graphics;
  private zoneText!: Phaser.GameObjects.Text;
  private countText!: Phaser.GameObjects.Text;

  constructor() {
    super('HudScene');
  }

  create({ zoneName, visited, total }: HudData): void {
    this.panels = this.add.graphics();
    this.zoneText = this.add.text(0, 0, zoneName, textStyle(WIDE.fontSize));
    this.countText = this.add.text(0, 0, '', textStyle(WIDE.fontSize));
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
    const screenWidth = Math.round(this.scale.width);
    const compact = screenWidth < COMPACT_BELOW;
    const { margin, height, padding, fontSize } = compact ? COMPACT : WIDE;
    const top = margin + safeAreaTop();
    const place = (text: Phaser.GameObjects.Text, y: number, alignRight: boolean): void => {
      text.setFontSize(fontSize);
      const width = Math.ceil(text.width) + padding * 2;
      const left = alignRight ? screenWidth - margin - width : margin;
      drawPanel(this.panels, left, y, width, height, { shadow: 3 });
      text.setPosition(left + padding, y + Math.round((height - text.height) / 2));
    };
    place(this.zoneText, top, false);
    place(this.countText, compact ? top + height + ROW_GAP : top, !compact);
  }
}
