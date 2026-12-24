import Phaser from 'phaser';
import type { AvatarGender, Facing } from '../../types/startup';
import { CHAR_HEIGHT, CHAR_WIDTH, playerIdleFrame, playerTexture, walkAnim } from '../art/spriteGenerator';
import { DEPTH, TILE_SIZE } from '../constants';
import type { Tile } from '../map/pathfinder';

/** World pixels per second. */
const SPEED = 92;
/** Collision box at the feet: narrower than a tile, so one-tile gaps are comfortable. */
const BODY = { width: 10, height: 8 } as const;
/** How far the body centre may sit from a tile centre while the body stays inside the tile. */
const SLACK = { x: (TILE_SIZE - BODY.width) / 2, y: (TILE_SIZE - BODY.height) / 2 } as const;
/** Close enough to a waypoint to move on to the next, in pixels. */
const ARRIVE_DISTANCE = 0.6;
/** Give up on a path after this long without progress, in milliseconds. */
const STUCK_AFTER = 400;

type MoveKeys = Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

const VECTORS: Record<Facing, Tile> = {
  down: { x: 0, y: 1 }, up: { x: 0, y: -1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};

const tileCentre = (tile: Tile): Phaser.Math.Vector2 =>
  new Phaser.Math.Vector2((tile.x + 0.5) * TILE_SIZE, (tile.y + 0.5) * TILE_SIZE);

/** The direction that best matches an offset. */
export const facingAlong = (dx: number, dy: number): Facing =>
  Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  private facing: Facing = 'down';
  private readonly keys?: MoveKeys;
  /** Points for the body centre to pass through, nearest first. */
  private waypoints: Phaser.Math.Vector2[] = [];
  private onArrive?: () => void;
  /** Smallest distance to the current waypoint so far, to notice a lack of progress. */
  private closest = Infinity;
  private stuckFor = 0;

  constructor(scene: Phaser.Scene, tile: Tile, gender: AvatarGender) {
    const centre = tileCentre(tile);
    super(scene, centre.x, centre.y + BODY.height / 2, playerTexture(gender), playerIdleFrame('down'));
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setCollideWorldBounds(true).setDepth(DEPTH.ySort + this.y);
    this.body.setSize(BODY.width, BODY.height, false)
      .setOffset((CHAR_WIDTH - BODY.width) / 2, CHAR_HEIGHT - BODY.height);
    this.keys = scene.input.keyboard?.addKeys({
      up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D',
    }) as MoveKeys | undefined;
  }

  /** The tile under the player's feet. */
  get tile(): Tile {
    const { x, y } = this.body.center;
    return { x: Math.floor(x / TILE_SIZE), y: Math.floor(y / TILE_SIZE) };
  }

  get isFollowingPath(): boolean {
    return this.waypoints.length > 0;
  }

  /** Stand still, looking in a direction. */
  face(facing: Facing): void {
    this.facing = facing;
    this.setVelocity(0, 0);
    this.stop().setFrame(playerIdleFrame(facing));
  }

  /** Walk a path from findPath, whose first tile is the one the player is on. */
  followPath(path: readonly Tile[], onArrive?: () => void): void {
    this.cancelPath();
    const [start, next] = path;
    if (!start) return;
    // Line up with the first leg rather than backtracking to the middle of the tile.
    const { x, y } = this.body.center;
    const lineUp = tileCentre(start);
    if (next && next.y === start.y && Math.abs(x - lineUp.x) <= SLACK.x) lineUp.x = x;
    if (next && next.x === start.x && Math.abs(y - lineUp.y) <= SLACK.y) lineUp.y = y;
    this.waypoints = [lineUp, ...path.slice(1).map(tileCentre)];
    this.onArrive = onArrive;
  }

  cancelPath(): void {
    this.waypoints = [];
    this.onArrive = undefined;
    this.closest = Infinity;
    this.stuckFor = 0;
  }

  /** Call once per frame. A held movement key always takes over from a path. */
  move(delta: number): void {
    const held = this.heldDirection();
    if (held) {
      this.cancelPath();
      this.walk(held, VECTORS[held].x * SPEED, VECTORS[held].y * SPEED);
    } else if (this.isFollowingPath) {
      this.followWaypoints(delta);
    } else {
      this.face(this.facing);
    }
    this.setDepth(DEPTH.ySort + this.y);
  }

  private walk(facing: Facing, vx: number, vy: number): void {
    this.facing = facing;
    this.setVelocity(vx, vy);
    this.play(walkAnim(this.texture.key, facing), true);
  }

  /** The most recently pressed movement key wins, so changing direction never needs a release. */
  private heldDirection(): Facing | null {
    const { keys } = this;
    if (!keys) return null;
    const bindings: readonly (readonly [Facing, Phaser.Input.Keyboard.Key])[] = [
      ['up', keys.up], ['up', keys.w], ['down', keys.down], ['down', keys.s],
      ['left', keys.left], ['left', keys.a], ['right', keys.right], ['right', keys.d],
    ];
    let latest: Facing | null = null;
    let pressedAt = -Infinity;
    for (const [facing, key] of bindings) {
      if (key.isDown && key.timeDown > pressedAt) {
        latest = facing;
        pressedAt = key.timeDown;
      }
    }
    return latest;
  }

  private followWaypoints(delta: number): void {
    // Use the body: it has already moved this frame, while the sprite catches up afterwards.
    const { center } = this.body;
    let target = this.waypoints[0];
    while (target && center.distance(target) <= ARRIVE_DISTANCE) {
      this.waypoints.shift();
      this.closest = Infinity;
      target = this.waypoints[0];
    }
    if (!target) {
      const { onArrive } = this;
      this.cancelPath();
      this.face(this.facing);
      onArrive?.();
      return;
    }

    const distance = center.distance(target);
    if (distance < this.closest - 0.1) {
      this.closest = distance;
      this.stuckFor = 0;
    } else {
      this.stuckFor += delta;
      if (this.stuckFor > STUCK_AFTER) {
        this.cancelPath();
        this.face(this.facing);
        return;
      }
    }
    // Slow down for the last step so that the body lands on the waypoint, not past it.
    const speed = Math.min(SPEED, distance / Math.max(delta / 1000, 1 / 60));
    const dx = target.x - center.x;
    const dy = target.y - center.y;
    this.walk(facingAlong(dx, dy), (dx / distance) * speed, (dy / distance) * speed);
  }
}
