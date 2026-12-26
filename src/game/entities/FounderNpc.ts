import Phaser from 'phaser';
import type { Facing, StartupProfile } from '../../types/startup';
import { P } from '../art/palette';
import { CHAR_HEIGHT, CHAR_WIDTH, founderTexture, idleAnim } from '../art/spriteGenerator';
import { CHECK_BADGE_KEY } from '../art/uiGenerator';
import { DEPTH, TILE_SIZE } from '../constants';
import type { Tile } from '../map/pathfinder';
import { drawPanel, isTouchDevice, textStyle } from '../ui';
import { facingAlong } from './Player';

/** How close the player must be to start talking, in world pixels. */
const TALK_RADIUS = 30;
const PROMPT = 'Press E or Click to talk';
const TOUCH_PROMPT = 'Tap to talk';
/** Fingers are less precise than a mouse: how far around the sprite a tap still counts, in world pixels. */
const TOUCH_MARGIN = 6;
const BADGE_SCALE = 2;

export class FounderNpc extends Phaser.GameObjects.Sprite {
  readonly tile: Tile;
  /** Laid out in screen pixels and scaled down by the camera zoom, so text stays sharp. */
  private readonly label: Phaser.GameObjects.Container;
  private readonly prompt: Phaser.GameObjects.Container;
  private readonly badge: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, readonly profile: StartupProfile, solids: Phaser.Physics.Arcade.StaticGroup) {
    const { founder } = profile;
    const centreX = (founder.tileX + 0.5) * TILE_SIZE;
    const groundLine = (founder.tileY + 1) * TILE_SIZE;
    super(scene, centreX, groundLine - 4, founderTexture(founder.spriteVariant));
    this.tile = { x: founder.tileX, y: founder.tileY };
    scene.add.existing(this);
    const touch = isTouchDevice();
    const margin = touch ? TOUCH_MARGIN : 0;
    this.setOrigin(0.5, 1).setDepth(DEPTH.ySort + this.y).setInteractive({
      hitArea: new Phaser.Geom.Rectangle(-margin, -margin, CHAR_WIDTH + margin * 2, CHAR_HEIGHT + margin * 2),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      useHandCursor: true,
    });
    this.lookAhead();
    // Kept inside the tile, which the pathfinder treats as blocked.
    solids.add(scene.add.zone(centreX, groundLine - 6, 12, 10));

    const name = scene.add.text(0, 0, profile.companyName, textStyle(14, P.white)).setOrigin(0.5, 0);
    const person = scene.add.text(0, 0, founder.name, textStyle(11, P.steelLight)).setOrigin(0.5, 0);
    const width = Math.ceil(Math.max(name.width, person.width)) + 14;
    const height = name.height + person.height + 5;
    name.setY(-height + 3);
    person.setY(-height + 2 + name.height);
    const plate = scene.add.graphics();
    plate.fillStyle(Phaser.Display.Color.HexStringToColor(P.outline).color, 0.78)
      .fillRect(-width / 2, -height, width, height);
    this.badge = scene.add.image(width / 2, -height, CHECK_BADGE_KEY).setScale(BADGE_SCALE).setVisible(false);

    const cue = scene.add.text(0, 0, touch ? TOUCH_PROMPT : PROMPT, textStyle(13)).setOrigin(0.5);
    const cueBox = { w: Math.ceil(cue.width) + 18, h: Math.ceil(cue.height) + 10 };
    const cuePanel = scene.add.graphics();
    drawPanel(cuePanel, -cueBox.w / 2, -cueBox.h / 2, cueBox.w, cueBox.h, { fill: P.gold, shadow: 3 });
    const cueHit = scene.add.zone(0, 0, cueBox.w, cueBox.h).setInteractive({ useHandCursor: true });
    this.prompt = scene.add.container(0, -height - cueBox.h / 2 - 10, [cuePanel, cue, cueHit]).setVisible(false);

    this.label = scene.add.container(centreX, this.y - CHAR_HEIGHT - 2, [plate, name, person, this.badge, this.prompt])
      .setDepth(DEPTH.labels + this.y);
    // Lets the scene trace a click on either object back to this founder.
    for (const target of [this, cueHit]) target.setData('founder', this);
  }

  /** Match the label to the camera zoom. */
  setLabelZoom(zoom: number): void {
    this.label.setScale(1 / zoom);
  }

  /** Distance from a point on the ground to the founder's feet. */
  distanceTo(x: number, y: number): number {
    return Phaser.Math.Distance.Between(x, y, this.x, this.y);
  }

  isInReach(x: number, y: number): boolean {
    return this.distanceTo(x, y) <= TALK_RADIUS;
  }

  /** Hidden while talking, when the info card says it all. */
  setLabelVisible(visible: boolean): void {
    this.label.setVisible(visible);
  }

  setPromptVisible(visible: boolean): void {
    if (this.prompt.visible === visible) return;
    this.prompt.setVisible(visible);
    // Nearest founder's label goes above any neighbour's.
    this.label.setDepth(DEPTH.labels + this.y + (visible ? 1000 : 0));
  }

  face(facing: Facing): void {
    this.play(idleAnim(this.texture.key, facing), true);
  }

  facePoint(x: number, y: number): void {
    this.face(facingAlong(x - this.x, y - this.y));
  }

  /** Go back to the direction set in startups.json. */
  lookAhead(): void {
    this.face(this.profile.founder.facing);
  }

  markVisited(): void {
    this.badge.setVisible(true);
  }
}
