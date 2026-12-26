import Phaser from 'phaser';
import type { CityId } from '../../types/startup';
import { P } from '../art/palette';
import { PLANE_ICON_KEY } from '../art/uiGenerator';
import { gameEvents, type VisitProgress } from '../events';
import { getCityMap, type Zone } from '../map/cityMap';
import { drawPanel, isTouchDevice, safeAreaTop, textStyle } from '../ui';

/** Sizes in screen pixels. */
const WIDE = { margin: 14, height: 34, padding: 14, fontSize: 15 } as const;
const COMPACT = { margin: 10, height: 28, padding: 10, fontSize: 12 } as const;
/** Narrower screens get the compact sizes, with the progress and the travel button below the zone. */
const COMPACT_BELOW = 640;
/** Between pills, in both directions. */
const GAP = 8;
const ICON = { size: 9, gap: 7 } as const;
/** Extra height of the travel button's tap area. */
const TOUCH_MARGIN = 14;

export interface HudData {
  city: CityId;
  zone: Zone;
  progress: VisitProgress;
}

/** Bar shown while exploring: where the player is, the founders met, and a button to fly to the other city. */
export class HudScene extends Phaser.Scene {
  private city!: CityId;
  private zone!: Zone;
  private progress!: VisitProgress;
  private panels!: Phaser.GameObjects.Graphics;
  private zoneText!: Phaser.GameObjects.Text;
  private countText!: Phaser.GameObjects.Text;
  private travelText!: Phaser.GameObjects.Text;
  private travelIcon!: Phaser.GameObjects.Image;
  private travelHit!: Phaser.GameObjects.Zone;
  private travelHovered = false;

  constructor() {
    super('HudScene');
  }

  create({ city, zone, progress }: HudData): void {
    this.city = city;
    this.zone = zone;
    this.progress = progress;
    this.travelHovered = false;
    this.panels = this.add.graphics();
    this.zoneText = this.add.text(0, 0, '', textStyle(WIDE.fontSize));
    this.countText = this.add.text(0, 0, '', textStyle(WIDE.fontSize));
    this.travelText = this.add.text(0, 0, '', textStyle(WIDE.fontSize));
    this.travelIcon = this.add.image(0, 0, PLANE_ICON_KEY).setOrigin(0);
    this.createTravelHit();
    this.arrange();

    const unsubscribe = [
      gameEvents.on('zone:changed', (change) => {
        this.zone = change.zone;
        this.arrange();
      }),
      gameEvents.on('founder:visited', (visit) => {
        this.progress = visit.progress;
        this.arrange();
      }),
      gameEvents.on('conversation:start', () => this.setShown(false)),
      gameEvents.on('conversation:end', () => this.setShown(true)),
    ];
    this.scale.on(Phaser.Scale.Events.RESIZE, this.arrange, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubscribe.forEach((off) => off());
      this.scale.off(Phaser.Scale.Events.RESIZE, this.arrange, this);
    });
  }

  /** Hidden scenes still get input, so that has to go separately. */
  private setShown(shown: boolean): void {
    this.scene.setVisible(shown);
    this.input.enabled = shown;
  }

  private createTravelHit(): void {
    const hover = (hovered: boolean): void => {
      this.travelHovered = hovered;
      this.arrange();
    };
    this.travelHit = this.add.zone(0, 0, 1, 1).setInteractive({ useHandCursor: true })
      .on('pointerover', () => hover(true))
      .on('pointerout', () => hover(false))
      .on('pointerdown', (
        _pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData,
      ) => {
        // Or the player would walk to whatever is under the button.
        event.stopPropagation();
        gameEvents.emit('travel:request', { destination: getCityMap(this.city).transitStop.destination });
      });
  }

  private arrange(): void {
    const screenWidth = Math.round(this.scale.width);
    const compact = screenWidth < COMPACT_BELOW;
    const { margin, height, padding, fontSize } = compact ? COMPACT : WIDE;
    const { name, transitStop } = getCityMap(this.city);
    const { visited, total, visitedOverall, totalOverall } = this.progress;
    const room = screenWidth - margin * 2;
    for (const text of [this.zoneText, this.countText, this.travelText]) text.setFontSize(fontSize);
    this.countText.setText(`Met ${visited} / ${total}`);
    this.travelText.setText(
      `Fly to ${getCityMap(transitStop.destination).name} · ${visitedOverall}${compact ? '/' : ' / '}${totalOverall}`,
    );

    const widthOf = (text: Phaser.GameObjects.Text): number => Math.ceil(text.width) + padding * 2;
    const countWidth = widthOf(this.countText);
    const travelWidth = widthOf(this.travelText) + ICON.size + ICON.gap;
    const setZone = (zoneName: string): number => widthOf(this.zoneText.setText(`${name} · ${zoneName}`));
    let zoneWidth = setZone(compact ? this.zone.shortName : this.zone.name);
    const fitsOneRow = (): boolean => zoneWidth + countWidth + travelWidth + GAP * 2 <= room;
    if (!compact && !fitsOneRow()) zoneWidth = setZone(this.zone.shortName);

    const top = margin + safeAreaTop();
    const below = top + height + GAP;
    const right = screenWidth - margin;
    this.panels.clear();
    this.placeText(this.zoneText, margin, top, zoneWidth, height, padding);
    if (!compact && fitsOneRow()) {
      this.placeText(this.countText, right - travelWidth - GAP - countWidth, top, countWidth, height, padding);
      this.placeTravel(right - travelWidth, top, travelWidth, height, padding);
      return;
    }
    this.placeText(this.countText, margin, below, countWidth, height, padding);
    const beside = countWidth + GAP + travelWidth <= room;
    this.placeTravel(
      beside ? right - travelWidth : margin, beside ? below : below + height + GAP, travelWidth, height, padding,
    );
  }

  private placeText(
    text: Phaser.GameObjects.Text, x: number, y: number, w: number, h: number, padding: number, fill?: string,
  ): void {
    drawPanel(this.panels, x, y, w, h, { shadow: 3, ...(fill && { fill }) });
    text.setPosition(x + padding, y + Math.round((h - text.height) / 2));
  }

  private placeTravel(x: number, y: number, w: number, h: number, padding: number): void {
    this.placeText(this.travelText, x, y, w, h, padding, this.travelHovered ? P.gold : P.glassLight);
    this.travelIcon.setPosition(x + padding, y + Math.round((h - ICON.size) / 2));
    this.travelText.x += ICON.size + ICON.gap;
    this.travelHit.setPosition(x + w / 2, y + h / 2).setSize(w, isTouchDevice() ? h + TOUCH_MARGIN : h);
  }
}
