import Phaser from 'phaser';
import type { AvatarGender, ZoneId } from '../../types/startup';
import { PATH_MARKER_KEY } from '../art/uiGenerator';
import { DEPTH, EXPLORE_ZOOM, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from '../constants';
import { FounderNpc } from '../entities/FounderNpc';
import { Player, facingAlong } from '../entities/Player';
import { gameEvents } from '../events';
import { DIRECTIONS, findPath, findPathNear, type Tile } from '../map/pathfinder';
import { PLAYER_SPAWN, PROPS, PROP_SPECS, isWalkable, solidTerrainRects, zoneAt } from '../map/valleyMapData';
import { fitWorldCamera, renderValley } from '../map/valleyRenderer';
import { getStartups } from './BootScene';
import type { HudData } from './HudScene';

/** Share of the remaining distance the camera covers per 60 Hz frame. */
const CAMERA_LERP = 0.12;

export interface WorldData {
  avatar?: AvatarGender;
}

export class WorldScene extends Phaser.Scene {
  /** Everything the player cannot walk through. */
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private player!: Player;
  private founders: FounderNpc[] = [];
  private pathMarker!: Phaser.GameObjects.Image;
  private zoneId!: ZoneId;
  /** Founder whose prompt is showing. */
  private nearby: FounderNpc | null = null;
  /** Founder who turned to face the player, until the player walks off. */
  private talkingTo: FounderNpc | null = null;
  private readonly visited = new Set<string>();
  /** Where the camera looks, before snapping to whole screen pixels. */
  private readonly focus = new Phaser.Math.Vector2();

  constructor() {
    super('WorldScene');
  }

  create({ avatar = 'male' }: WorldData): void {
    this.nearby = null;
    this.talkingTo = null;
    this.visited.clear();
    this.solids = this.physics.add.staticGroup();
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    renderValley(this);
    this.createMapBodies();
    this.founders = getStartups(this).map((profile) => new FounderNpc(this, profile, this.solids));
    this.pathMarker = this.add.image(0, 0, PATH_MARKER_KEY).setOrigin(0).setDepth(DEPTH.marker).setVisible(false);
    this.player = new Player(this, PLAYER_SPAWN, avatar);
    this.physics.add.collider(this.player, this.solids);

    this.setUpCamera();
    this.setUpInput();
    const zone = zoneAt(this.player.x, this.player.y);
    this.zoneId = zone.id;
    const hud: HudData = { zoneName: zone.name, visited: 0, total: this.founders.length };
    this.scene.launch('HudScene', hud);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop('HudScene'));
  }

  override update(_time: number, delta: number): void {
    this.player.move(delta);
    this.pathMarker.setVisible(this.player.isFollowingPath);
    this.trackZone();
    this.trackNearby();
  }

  private createMapBodies(): void {
    for (const { x, y, w, h } of solidTerrainRects()) {
      this.addSolid(x * TILE_SIZE, y * TILE_SIZE, w * TILE_SIZE, h * TILE_SIZE);
    }
    for (const { key, x, y } of PROPS) {
      const [bx, by, bw, bh] = PROP_SPECS[key].body;
      this.addSolid(x * TILE_SIZE + bx, y * TILE_SIZE + by, bw, bh);
    }
  }

  private addSolid(x: number, y: number, w: number, h: number): void {
    // Zones are invisible and, being static group members, get a body their size.
    this.solids.add(this.add.zone(x + w / 2, y + h / 2, w, h));
  }

  // ---- Camera

  private setUpCamera(): void {
    // Rounding to whole world pixels would make the camera move in visible steps.
    this.cameras.main.setRoundPixels(false);
    const fit = (): void => {
      fitWorldCamera(this, EXPLORE_ZOOM);
      for (const founder of this.founders) founder.setLabelZoom(this.cameras.main.zoom);
      this.focusCamera();
    };
    const target = new Phaser.Math.Vector2();
    const follow = (_time: number, delta: number): void => {
      // Same easing at any frame rate.
      const share = 1 - (1 - CAMERA_LERP) ** ((delta * 60) / 1000);
      this.focus.lerp(target.set(this.player.x, this.player.y), share);
      this.focusCamera();
    };
    this.focus.set(this.player.x, this.player.y);
    fit();
    // After physics has moved the sprite for this frame.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
    this.scale.on(Phaser.Scale.Events.RESIZE, fit);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, follow);
      this.scale.off(Phaser.Scale.Events.RESIZE, fit);
    });
  }

  /** Centre on the focus point, held inside the map and on a whole screen pixel so art never shimmers. */
  private focusCamera(): void {
    const camera = this.cameras.main;
    const halfWidth = camera.width / 2;
    const halfHeight = camera.height / 2;
    const scrollX = camera.clampX(this.focus.x - halfWidth);
    const scrollY = camera.clampY(this.focus.y - halfHeight);
    // Ease from the edge of the map, not from out of bounds.
    this.focus.set(scrollX + halfWidth, scrollY + halfHeight);
    const snap = (value: number): number => Math.round(value * camera.zoom) / camera.zoom;
    camera.setScroll(snap(scrollX), snap(scrollY));
  }

  // ---- Input

  private setUpInput(): void {
    this.input.on(
      Phaser.Input.Events.POINTER_DOWN,
      (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
        if (!pointer.leftButtonDown()) return;
        const founder = over.map((target) => target.getData('founder') as FounderNpc | undefined).find(Boolean);
        if (founder) this.walkToFounder(founder);
        else this.walkToPoint(this.cameras.main.getWorldPoint(pointer.x, pointer.y));
      },
    );
    const { keyboard } = this.input;
    if (!keyboard) return;
    keyboard.addCapture('SPACE');
    for (const key of ['E', 'SPACE']) {
      keyboard.on(`keydown-${key}`, (event: KeyboardEvent) => {
        if (!event.repeat && this.nearby) this.talkTo(this.nearby);
      });
    }
  }

  /** Like the map's own check, but founders block their tiles too. */
  private readonly canWalk = (x: number, y: number): boolean =>
    isWalkable(x, y) && !this.founders.some(({ tile }) => tile.x === x && tile.y === y);

  /**
   * Tile to route from. Props rarely fill their tiles, so the player can stand
   * on a blocked one; then it is the closest free tile with a clear way in.
   */
  private pathStart(): Tile {
    const { tile, body } = this.player;
    if (this.canWalk(tile.x, tile.y)) return tile;
    const options = [-1, 0, 1]
      .flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: tile.x + dx, y: tile.y + dy })))
      .filter(({ x, y }) => this.canWalk(x, y))
      .map((option) => {
        const dx = (option.x + 0.5) * TILE_SIZE - body.center.x;
        const dy = (option.y + 0.5) * TILE_SIZE - body.center.y;
        // Everything the body could pass over on the way, less a hair so that touching is fine.
        const blocked = this.physics.overlapRect(
          body.x + Math.min(dx, 0) + 0.1, body.y + Math.min(dy, 0) + 0.1,
          body.width + Math.abs(dx) - 0.2, body.height + Math.abs(dy) - 0.2, false, true,
        ).length > 0;
        return { option, blocked, distance: Math.hypot(dx, dy) };
      })
      .sort((a, b) => Number(a.blocked) - Number(b.blocked) || a.distance - b.distance);
    return options[0]?.option ?? tile;
  }

  private walkToPoint({ x, y }: Phaser.Math.Vector2): void {
    const goal = { x: Math.floor(x / TILE_SIZE), y: Math.floor(y / TILE_SIZE) };
    const path = findPathNear(this.pathStart(), goal, this.canWalk);
    if (path) this.startPath(path);
  }

  /** Stand to the left or right if possible: from below, the player would cover the founder. */
  private walkToFounder(founder: FounderNpc): void {
    const start = this.pathStart();
    const beside = DIRECTIONS.map(({ x, y }) => ({ x: founder.tile.x + x, y: founder.tile.y + y }));
    const alreadyThere = beside.filter(({ x, y }) => x === start.x && y === start.y);
    const sides = beside.filter(({ y }) => y === founder.tile.y);
    const path = findPath(start, alreadyThere, this.canWalk)
      ?? findPath(start, sides, this.canWalk)
      ?? findPath(start, beside, this.canWalk);
    if (path) this.startPath(path, () => this.talkTo(founder));
  }

  private startPath(path: Tile[], onArrive?: () => void): void {
    const end = path[path.length - 1]!;
    this.pathMarker.setPosition(end.x * TILE_SIZE, end.y * TILE_SIZE);
    this.player.followPath(path, onArrive);
  }

  // ---- Zones and founders

  private trackZone(): void {
    const { x, y } = this.player.body.center;
    const { id, name } = zoneAt(x, y);
    if (id === this.zoneId) return;
    this.zoneId = id;
    gameEvents.emit('zone:changed', { id, name });
  }

  /** Show the prompt on the closest founder within reach only. */
  private trackNearby(): void {
    const { x, y } = this.player;
    const [nearest = null] = this.founders
      .filter((founder) => founder.isInReach(x, y))
      .sort((a, b) => a.distanceTo(x, y) - b.distanceTo(x, y));
    if (nearest !== this.nearby) {
      this.nearby?.setPromptVisible(false);
      nearest?.setPromptVisible(true);
      this.nearby = nearest;
    }
    if (this.talkingTo && !this.talkingTo.isInReach(x, y)) {
      this.talkingTo.lookAhead();
      this.talkingTo = null;
    }
  }

  /** Turn to each other and announce the conversation. M3 adds the zoom and the panel. */
  private talkTo(founder: FounderNpc): void {
    const { player } = this;
    player.cancelPath();
    player.face(facingAlong(founder.x - player.x, founder.y - player.y));
    founder.facePoint(player.x, player.y);
    if (this.talkingTo !== founder) this.talkingTo?.lookAhead();
    this.talkingTo = founder;

    const startupId = founder.profile.id;
    if (!this.visited.has(startupId)) {
      this.visited.add(startupId);
      founder.markVisited();
      gameEvents.emit('founder:visited', { startupId, visited: this.visited.size, total: this.founders.length });
    }
    gameEvents.emit('conversation:open', { startupId });
  }
}
