import Phaser from 'phaser';
import type { CityId } from '../../types/startup';
import { TILE_SIZE } from '../constants';
import { getCityMap, type TransitStopSpec } from '../map/cityMap';
import type { Tile } from '../map/pathfinder';
import { isTouchDevice } from '../ui';
import { Nameplate } from './Nameplate';

/** How close the player must be to board, in world pixels from the middle of the sign's foot. */
const BOARD_RADIUS = 34;
/** Height of the sign above the ground, in world pixels. */
const SIGN_HEIGHT = 30;
/** Fingers are less precise than a mouse: how far around the sign a tap still counts, in world pixels. */
const TOUCH_MARGIN = 6;

/** The airport shuttle sign, which the renderer has drawn already: its label, prompt and clickable area. */
export class TransitStop extends Phaser.GameObjects.Zone {
  readonly destination: CityId;
  /** Tiles beside the sign, to board from. */
  readonly boardingTiles: readonly Tile[];
  private readonly nameplate: Nameplate;
  private readonly foot: { x: number; y: number };

  constructor(scene: Phaser.Scene, { x, y, w, h, label, destination }: TransitStopSpec) {
    const touch = isTouchDevice();
    const margin = touch ? TOUCH_MARGIN : 0;
    const centreX = (x + w / 2) * TILE_SIZE;
    const groundLine = (y + h) * TILE_SIZE;
    super(scene, centreX, groundLine - SIGN_HEIGHT / 2, w * TILE_SIZE + margin * 2, SIGN_HEIGHT + margin * 2);
    scene.add.existing(this);
    this.setInteractive({ useHandCursor: true });
    this.destination = destination;
    this.foot = { x: centreX, y: groundLine - 4 };
    this.boardingTiles = [
      ...Array.from({ length: h }, (_, i) => [{ x: x - 1, y: y + i }, { x: x + w, y: y + i }]).flat(),
      ...Array.from({ length: w }, (_, i) => [{ x: x + i, y: y - 1 }, { x: x + i, y: y + h }]).flat(),
    ];

    const city = getCityMap(destination).name;
    this.nameplate = new Nameplate(
      scene, centreX, groundLine - SIGN_HEIGHT - 2, groundLine,
      label, `Flights to ${city}`, `${touch ? 'Tap' : 'Press E or Click'} to fly to ${city}`,
    );
    // Lets the scene trace a click on either object back to this stop.
    for (const target of [this, this.nameplate.promptHit]) target.setData('target', this);
  }

  /** Match the label to the camera zoom. */
  setLabelZoom(zoom: number): void {
    this.nameplate.setZoom(zoom);
  }

  distanceTo(x: number, y: number): number {
    return Phaser.Math.Distance.Between(x, y, this.foot.x, this.foot.y);
  }

  isInReach(x: number, y: number): boolean {
    return this.distanceTo(x, y) <= BOARD_RADIUS;
  }

  setPromptVisible(visible: boolean): void {
    this.nameplate.setPromptVisible(visible);
  }
}
