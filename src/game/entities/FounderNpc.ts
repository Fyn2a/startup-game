import Phaser from 'phaser';
import type { Facing, StartupProfile } from '../../types/startup';
import { CHAR_HEIGHT, CHAR_WIDTH, founderTexture, idleAnim } from '../art/spriteGenerator';
import { CHECK_BADGE_KEY } from '../art/uiGenerator';
import { DEPTH, TILE_SIZE } from '../constants';
import type { Tile } from '../map/pathfinder';
import { isTouchDevice } from '../ui';
import { Nameplate } from './Nameplate';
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
  private readonly nameplate: Nameplate;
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

    this.nameplate = new Nameplate(
      scene, centreX, this.y - CHAR_HEIGHT - 2, this.y,
      profile.companyName, founder.name, touch ? TOUCH_PROMPT : PROMPT,
    );
    this.badge = scene.add.image(0, 0, CHECK_BADGE_KEY).setScale(BADGE_SCALE).setVisible(false);
    this.nameplate.addBadge(this.badge);
    // Lets the scene trace a click on either object back to this founder.
    for (const target of [this, this.nameplate.promptHit]) target.setData('target', this);
  }

  /** Match the label to the camera zoom. */
  setLabelZoom(zoom: number): void {
    this.nameplate.setZoom(zoom);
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
    this.nameplate.setVisible(visible);
  }

  setPromptVisible(visible: boolean): void {
    this.nameplate.setPromptVisible(visible);
  }

  face(facing: Facing): void {
    this.play(idleAnim(this.texture.key, facing), true);
  }

  facePoint(x: number, y: number): void {
    this.face(facingAlong(x - this.x, y - this.y));
  }

  /** Go back to the direction set in the startup data. */
  lookAhead(): void {
    this.face(this.profile.founder.facing);
  }

  markVisited(): void {
    this.badge.setVisible(true);
  }
}
