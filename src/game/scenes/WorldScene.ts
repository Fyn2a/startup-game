import Phaser from 'phaser';
import type { AvatarGender, CityId } from '../../types/startup';
import { P } from '../art/palette';
import { CHAR_HEIGHT } from '../art/spriteGenerator';
import { PATH_MARKER_KEY } from '../art/uiGenerator';
import {
  CONVERSATION_ZOOM, DEPTH, EXPLORE_ZOOM, STACKED_BELOW, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH,
} from '../constants';
import { FounderNpc } from '../entities/FounderNpc';
import { Player, facingAlong } from '../entities/Player';
import { TransitStop } from '../entities/TransitStop';
import { gameEvents } from '../events';
import { getCityMap, type CityMapDefinition, type Zone } from '../map/cityMap';
import { PROP_SPECS } from '../map/mapBuilder';
import { DIRECTIONS, findPath, findPathNear, type Tile } from '../map/pathfinder';
import { fitWorldCamera, renderCity } from '../map/valleyRenderer';
import { safeAreaTop } from '../ui';
import { getProgress, getStartups, getVisited } from './BootScene';
import type { HudData } from './HudScene';
import type { TravelData } from './TravelScene';

/** Share of the remaining distance the camera covers per 60 Hz frame. */
const CAMERA_LERP = 0.12;
const ZOOM_IN_MS = 450;
const ZOOM_OUT_MS = 400;
const DIM_ALPHA = 0.58;
/** Where the speakers stand during a conversation, as a share of the screen width. */
const SPEAKERS_SCREEN_X = 0.22;
/** On narrow screens the panel leaves them this share of the height instead, at the top. */
const STACKED_STAGE_HEIGHT = 0.32;
const STACKED_SPEAKERS_Y = 0.17;
/** Room to keep above and below them there, in screen pixels. */
const STACKED_MARGIN = 10;

type Phase = 'EXPLORING' | 'ZOOMING_IN' | 'CONVERSING' | 'ZOOMING_OUT' | 'LEAVING';

interface Point {
  x: number;
  y: number;
}

/** The world point in the middle of the screen, and the zoom. */
interface CameraView extends Point {
  zoom: number;
}

/** Move between views so that the anchor glides across the screen in a straight line. */
function blendViews(from: CameraView, to: CameraView, anchor: Point, progress: number): CameraView {
  const zoom = Phaser.Math.Linear(from.zoom, to.zoom, progress);
  const along = (axis: 'x' | 'y'): number => {
    const start = (anchor[axis] - from[axis]) * from.zoom;
    const end = (anchor[axis] - to[axis]) * to.zoom;
    return anchor[axis] - Phaser.Math.Linear(start, end, progress) / zoom;
  };
  return { x: along('x'), y: along('y'), zoom };
}

export interface WorldData {
  avatar?: AvatarGender;
  city?: CityId;
}

export class WorldScene extends Phaser.Scene {
  /** Everything the player cannot walk through. */
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private city!: CityMapDefinition;
  private avatar: AvatarGender = 'male';
  private player!: Player;
  private founders: FounderNpc[] = [];
  private transitStop!: TransitStop;
  private pathMarker!: Phaser.GameObjects.Image;
  private zone!: Zone;
  /** Founder or transit stop whose prompt is showing. */
  private nearby: FounderNpc | TransitStop | null = null;
  /** Founder last spoken to, who keeps facing the player until the player walks off. */
  private talkingTo: FounderNpc | null = null;
  private phase: Phase = 'EXPLORING';
  private dim!: Phaser.GameObjects.Rectangle;
  /** Where the camera looks, before snapping to whole screen pixels. */
  private view: CameraView = { x: 0, y: 0, zoom: EXPLORE_ZOOM };
  private exploreZoom = EXPLORE_ZOOM;
  /** View the current zoom started from, and how far along it is, already eased. */
  private zoomFrom = this.view;
  private zoomProgress = 0;

  constructor() {
    super('WorldScene');
  }

  create({ avatar = 'male', city = 'silicon_valley' }: WorldData): void {
    this.city = getCityMap(city);
    this.avatar = avatar;
    this.phase = 'EXPLORING';
    this.nearby = null;
    this.talkingTo = null;
    this.solids = this.physics.add.staticGroup();
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    renderCity(this, this.city);
    this.createMapBodies();
    this.founders = getStartups(this, city).map((profile) => new FounderNpc(this, profile, this.solids));
    const visited = getVisited(this, city);
    for (const founder of this.founders) {
      if (visited.has(founder.profile.id)) founder.markVisited();
    }
    this.transitStop = new TransitStop(this, this.city.transitStop);
    this.pathMarker = this.add.image(0, 0, PATH_MARKER_KEY).setOrigin(0).setDepth(DEPTH.marker).setVisible(false);
    this.player = new Player(this, this.city.playerSpawn, avatar);
    this.physics.add.collider(this.player, this.solids);
    // Reaches well past the map, because conversations at its edge can see beyond.
    this.dim = this.add.rectangle(
      WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH * 3, WORLD_HEIGHT * 3,
      Phaser.Display.Color.HexStringToColor(P.outline).color,
    ).setDepth(DEPTH.dim).setAlpha(0);

    this.setUpCamera();
    this.setUpInput();
    this.zone = this.city.zoneAt(this.player.x, this.player.y);
    const hud: HudData = { city, zone: this.zone, progress: getProgress(this, city) };
    this.scene.launch('HudScene', hud);
    const stopListening = [
      gameEvents.on('conversation:close', () => this.endConversation()),
      gameEvents.on('travel:request', ({ destination }) => this.travelTo(destination)),
    ];
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopListening.forEach((off) => off());
      this.scene.stop('HudScene');
    });
  }

  override update(_time: number, delta: number): void {
    if (this.isExploring()) this.player.move(delta);
    this.pathMarker.setVisible(this.player.isFollowingPath);
    // Asked again because arriving at a founder starts a conversation.
    if (this.isExploring()) {
      this.trackZone();
      this.trackNearby();
    } else {
      for (const speaker of [this.player, this.talkingTo]) speaker?.setDepth(DEPTH.speakers + speaker.y);
    }
  }

  private createMapBodies(): void {
    for (const { x, y, w, h } of this.city.solidTerrainRects()) {
      this.addSolid(x * TILE_SIZE, y * TILE_SIZE, w * TILE_SIZE, h * TILE_SIZE);
    }
    for (const { key, x, y } of this.city.props) {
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
      this.exploreZoom = this.cameras.main.zoom;
      if (!this.isExploring()) this.cameras.main.removeBounds();
      this.updateCamera(0);
    };
    const follow = (_time: number, delta: number): void => this.updateCamera(delta);
    this.view = { x: this.player.x, y: this.player.y, zoom: EXPLORE_ZOOM };
    fit();
    // After physics has moved the sprite for this frame.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, follow);
    this.scale.on(Phaser.Scale.Events.RESIZE, fit);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, follow);
      this.scale.off(Phaser.Scale.Events.RESIZE, fit);
    });
  }

  /** Targets are worked out afresh every frame, so a resize is picked up in any phase. */
  private updateCamera(delta: number): void {
    const { player } = this;
    switch (this.phase) {
      case 'EXPLORING': {
        // Same easing at any frame rate.
        const share = 1 - (1 - CAMERA_LERP) ** ((delta * 60) / 1000);
        const { x, y } = this.view;
        // Held inside the map every frame, to ease from its edge and not from out of bounds.
        this.view = this.exploreView(
          Phaser.Math.Linear(x, player.x, share), Phaser.Math.Linear(y, player.y, share),
        );
        break;
      }
      case 'ZOOMING_IN':
        this.view = blendViews(this.zoomFrom, this.conversationView(), this.speakersCentre(), this.zoomProgress);
        break;
      case 'CONVERSING':
        this.view = this.conversationView();
        break;
      case 'ZOOMING_OUT':
        this.view = blendViews(this.zoomFrom, this.exploreView(player.x, player.y), player, this.zoomProgress);
        break;
    }
    this.applyView();
  }

  /** Point the camera at the view, on a whole screen pixel so art never shimmers. */
  private applyView(): void {
    const { x, y, zoom } = this.view;
    const camera = this.cameras.main;
    const snap = (value: number): number => Math.round(value * zoom) / zoom;
    camera.setZoom(zoom).setScroll(snap(x - camera.width / 2), snap(y - camera.height / 2));
    for (const labelled of [...this.founders, this.transitStop]) labelled.setLabelZoom(zoom);
  }

  /** Centred on a point, but held inside the map. */
  private exploreView(x: number, y: number): CameraView {
    const zoom = this.exploreZoom;
    const { width, height } = this.cameras.main;
    const hold = (value: number, half: number, size: number): number =>
      half * 2 >= size ? size / 2 : Phaser.Math.Clamp(value, half, size - half);
    return { x: hold(x, width / zoom / 2, WORLD_WIDTH), y: hold(y, height / zoom / 2, WORLD_HEIGHT), zoom };
  }

  /**
   * Speakers on the left, clear of the panel, or at the top if the panel is
   * below. May look past the map's edge, mostly behind the panel.
   */
  private conversationView(): CameraView {
    // Big windows raise the explore zoom; keep the same step between the two.
    const zoom = this.exploreZoom * (CONVERSATION_ZOOM / EXPLORE_ZOOM);
    const { width } = this.cameras.main;
    if (width < STACKED_BELOW) return this.stackedView(zoom);
    const { x, y } = this.speakersCentre();
    return { x: x + ((0.5 - SPEAKERS_SCREEN_X) * width) / zoom, y, zoom };
  }

  /** Zooms in less if the speakers would not fit between the top of the screen and the panel. */
  private stackedView(maxZoom: number): CameraView {
    const { height } = this.cameras.main;
    const { x, y } = this.speakersCentre();
    const top = safeAreaTop() + STACKED_MARGIN;
    const bottom = height * STACKED_STAGE_HEIGHT - STACKED_MARGIN;
    const tall = Math.abs(this.player.y - (this.talkingTo ?? this.player).y) + CHAR_HEIGHT;
    const zoom = Phaser.Math.Clamp((bottom - top) / tall, 1, maxZoom);
    const half = (tall * zoom) / 2;
    const screenY = Math.max(height * STACKED_SPEAKERS_Y, top + half);
    return { x, y: y + (height / 2 - screenY) / zoom, zoom };
  }

  private speakersCentre(): Point {
    const { player } = this;
    const other = this.talkingTo ?? player;
    return { x: (player.x + other.x) / 2, y: (player.y + other.y - CHAR_HEIGHT) / 2 };
  }

  /** Move the camera and the dimming together, starting from the current view. */
  private startZoom(duration: number, dimTo: number, onComplete: () => void): void {
    this.zoomFrom = this.view;
    this.zoomProgress = 0;
    const dimFrom = this.dim.alpha;
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration,
      ease: 'Cubic.easeOut',
      onUpdate: (tween) => {
        this.zoomProgress = tween.getValue() ?? 0;
        this.dim.setAlpha(Phaser.Math.Linear(dimFrom, dimTo, this.zoomProgress));
      },
      onComplete,
    });
  }

  // ---- Input

  private setUpInput(): void {
    this.input.on(
      Phaser.Input.Events.POINTER_DOWN,
      (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
        // Fingers have no buttons to check.
        if (!this.isExploring() || !(pointer.wasTouch || pointer.leftButtonDown())) return;
        const target = over.map((it) => it.getData('target') as FounderNpc | TransitStop | undefined).find(Boolean);
        if (target instanceof TransitStop) this.walkToTransitStop(target);
        else if (target) this.walkToFounder(target);
        else this.walkToPoint(this.cameras.main.getWorldPoint(pointer.x, pointer.y));
      },
    );
    const { keyboard } = this.input;
    if (!keyboard) return;
    keyboard.addCapture('SPACE');
    for (const key of ['E', 'SPACE']) {
      keyboard.on(`keydown-${key}`, (event: KeyboardEvent) => {
        if (event.repeat || !this.nearby) return;
        if (this.nearby instanceof TransitStop) this.travelTo(this.nearby.destination);
        else this.startConversation(this.nearby);
      });
    }
  }

  /** Like the map's own check, but founders block their tiles too. */
  private readonly canWalk = (x: number, y: number): boolean =>
    this.city.isWalkable(x, y) && !this.founders.some(({ tile }) => tile.x === x && tile.y === y);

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
    if (path) this.startPath(path, () => this.startConversation(founder));
  }

  private walkToTransitStop(stop: TransitStop): void {
    const path = findPath(this.pathStart(), stop.boardingTiles, this.canWalk);
    if (path) this.startPath(path, () => this.travelTo(stop.destination));
  }

  private startPath(path: Tile[], onArrive?: () => void): void {
    const end = path[path.length - 1]!;
    this.pathMarker.setPosition(end.x * TILE_SIZE, end.y * TILE_SIZE);
    this.player.followPath(path, onArrive);
  }

  // ---- Zones and founders

  private trackZone(): void {
    const { x, y } = this.player.body.center;
    const zone = this.city.zoneAt(x, y);
    if (zone === this.zone) return;
    this.zone = zone;
    gameEvents.emit('zone:changed', { zone });
  }

  /** Show the prompt on the closest founder or transit stop within reach only. */
  private trackNearby(): void {
    const { x, y } = this.player;
    const [nearest = null] = [...this.founders, this.transitStop]
      .filter((option) => option.isInReach(x, y))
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

  // ---- Travel

  private travelTo(destination: CityId): void {
    if (!this.isExploring() || destination === this.city.id) return;
    this.phase = 'LEAVING';
    this.player.cancelPath();
    this.player.setVelocity(0, 0);
    const travel: TravelData = { avatar: this.avatar, destination };
    this.scene.start('TravelScene', travel);
  }

  // ---- Conversation: EXPLORING -> ZOOMING_IN -> CONVERSING -> ZOOMING_OUT -> EXPLORING

  private isExploring(): boolean {
    return this.phase === 'EXPLORING';
  }

  private startConversation(founder: FounderNpc): void {
    if (!this.isExploring()) return;
    this.phase = 'ZOOMING_IN';
    this.setWorldInput(false);

    const { player } = this;
    player.cancelPath();
    player.face(facingAlong(founder.x - player.x, founder.y - player.y));
    founder.facePoint(player.x, player.y);
    if (this.talkingTo !== founder) this.talkingTo?.lookAhead();
    this.talkingTo = founder;
    this.nearby?.setPromptVisible(false);
    this.nearby = null;
    founder.setLabelVisible(false);

    const startup = founder.profile;
    const startupId = startup.id;
    const visited = getVisited(this, this.city.id);
    if (!visited.has(startupId)) {
      visited.add(startupId);
      founder.markVisited();
      gameEvents.emit('founder:visited', { startupId, progress: getProgress(this, this.city.id) });
    }
    gameEvents.emit('conversation:start', { startupId });

    // Founders near the edge of the map could not be framed on the left otherwise.
    this.cameras.main.removeBounds();
    this.startZoom(ZOOM_IN_MS, DIM_ALPHA, () => {
      this.phase = 'CONVERSING';
      gameEvents.emit('conversation:open', { startup });
    });
  }

  /** The panel has already hidden itself by now. */
  private endConversation(): void {
    const founder = this.talkingTo;
    if (this.phase !== 'CONVERSING' || !founder) return;
    this.phase = 'ZOOMING_OUT';
    this.startZoom(ZOOM_OUT_MS, 0, () => {
      this.phase = 'EXPLORING';
      // Any earlier and the bounds would yank a camera that is still past the edge.
      this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      for (const speaker of [this.player, founder]) speaker.setDepth(DEPTH.ySort + speaker.y);
      founder.setLabelVisible(true);
      this.setWorldInput(true);
      gameEvents.emit('conversation:end', { startupId: founder.profile.id });
    });
  }

  /** While off, every key belongs to the page, so typing works and nothing reaches the game. */
  private setWorldInput(enabled: boolean): void {
    this.input.enabled = enabled;
    if (!enabled) this.input.manager.canvas.style.cursor = '';
    const { keyboard } = this.input;
    if (!keyboard) return;
    // A key released while the game was not listening would otherwise stay held.
    keyboard.resetKeys();
    keyboard.enabled = enabled;
    if (enabled) keyboard.enableGlobalCapture();
    else keyboard.disableGlobalCapture();
  }
}
