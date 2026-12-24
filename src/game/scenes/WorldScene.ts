import Phaser from 'phaser';
import { P } from '../art/palette';
import { TILESET_KEY, TILESET_MARGIN, TILESET_SPACING, tileIndex } from '../art/tilesetGenerator';
import { CAMERA_NUDGE, DEPTH, EXPLORE_ZOOM, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from '../constants';
import {
  BUILDINGS, PLAYER_SPAWN, PROPS, PROP_SPECS, TABLETOP, VALLEY_MAP, WALL_DECOR, solidTerrainRects,
} from '../map/valleyMapData';

/** Height of a table top above the bottom of its tile. */
const TABLETOP_LIFT = 8;
const PAN_SPEED = 320;

type PanKeys = Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

export class WorldScene extends Phaser.Scene {
  /** Everything the player cannot walk through. */
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private collisionView?: Phaser.GameObjects.Graphics;
  private panKeys?: PanKeys;

  constructor() {
    super('WorldScene');
  }

  create(): void {
    this.collisionView = undefined;
    this.solids = this.physics.add.staticGroup();
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    this.createTileLayers();
    this.createBuildingShadows();
    this.createTerrainBodies();
    this.createProps();
    this.setUpCamera();
    this.setUpPreviewControls();
  }

  override update(_time: number, delta: number): void {
    this.panCamera(delta);
  }

  private createTileLayers(): void {
    const { ground, buildings } = VALLEY_MAP;
    const layers = [
      { depth: DEPTH.ground, data: ground.map((row) => row.map(tileIndex)) },
      { depth: DEPTH.buildings, data: buildings.map((row) => row.map((tile) => (tile ? tileIndex(tile) : -1))) },
    ];
    for (const { depth, data } of layers) {
      const map = this.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
      const tileset = map.addTilesetImage(
        TILESET_KEY, TILESET_KEY, TILE_SIZE, TILE_SIZE, TILESET_MARGIN, TILESET_SPACING,
      );
      if (!tileset) throw new Error(`Tileset texture "${TILESET_KEY}" is missing`);
      map.createLayer(0, tileset)?.setDepth(depth);
    }
  }

  /** Soft shadows cast down and to the right by the afternoon sun. */
  private createBuildingShadows(): void {
    const shadows = this.add.graphics().setDepth(DEPTH.shadow);
    shadows.fillStyle(Phaser.Display.Color.HexStringToColor(P.outline).color, 0.22);
    for (const { x, y, w, h } of BUILDINGS) {
      const right = (x + w) * TILE_SIZE;
      const bottom = (y + h) * TILE_SIZE;
      shadows.fillRect(x * TILE_SIZE + 4, bottom, w * TILE_SIZE, 5);
      shadows.fillRect(right, (y + 1) * TILE_SIZE, 4, (h - 1) * TILE_SIZE);
    }
  }

  private createTerrainBodies(): void {
    for (const { x, y, w, h } of solidTerrainRects()) {
      this.addSolid(x * TILE_SIZE, y * TILE_SIZE, w * TILE_SIZE, h * TILE_SIZE);
    }
  }

  private createProps(): void {
    for (const { key, x, y } of PROPS) {
      const { cols, rows, body } = PROP_SPECS[key];
      const groundLine = (y + rows) * TILE_SIZE;
      this.add.image((x + cols / 2) * TILE_SIZE, groundLine, key)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.ySort + groundLine);
      const [bx, by, bw, bh] = body;
      this.addSolid(x * TILE_SIZE + bx, y * TILE_SIZE + by, bw, bh);
    }
    for (const { key, x, y } of TABLETOP) {
      const groundLine = (y + 1) * TILE_SIZE;
      this.add.image((x + 0.5) * TILE_SIZE, groundLine - TABLETOP_LIFT, key)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.ySort + groundLine + 0.5);
    }
    for (const { key, x, y } of WALL_DECOR) {
      this.add.image(x, y, key).setOrigin(0).setDepth(DEPTH.wallDecor);
    }
  }

  private addSolid(x: number, y: number, w: number, h: number): void {
    // Zones are invisible and, being static group members, get a body their size.
    this.solids.add(this.add.zone(x + w / 2, y + h / 2, w, h));
  }

  private setUpCamera(): void {
    const camera = this.cameras.main;
    camera.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    const fit = (): void => {
      // On very large windows, zoom in just enough that the map still fills them.
      camera.setZoom(Math.max(EXPLORE_ZOOM, this.scale.width / WORLD_WIDTH, this.scale.height / WORLD_HEIGHT));
      camera.setOrigin(0.5 + CAMERA_NUDGE / this.scale.width, 0.5 + CAMERA_NUDGE / this.scale.height);
    };
    fit();
    camera.centerOn((PLAYER_SPAWN.x + 0.5) * TILE_SIZE, (PLAYER_SPAWN.y + 0.5) * TILE_SIZE);
    this.scale.on(Phaser.Scale.Events.RESIZE, fit);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, fit));
  }

  // ---- Temporary M1 preview: replaced by the player and camera follow in M2.

  private setUpPreviewControls(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    this.panKeys = keyboard.addKeys({
      up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D',
    }) as PanKeys;
    keyboard.on('keydown-C', () => this.toggleCollisionView());
  }

  private panCamera(delta: number): void {
    const keys = this.panKeys;
    if (!keys) return;
    const camera = this.cameras.main;
    const dx = Number(keys.right.isDown || keys.d.isDown) - Number(keys.left.isDown || keys.a.isDown);
    const dy = Number(keys.down.isDown || keys.s.isDown) - Number(keys.up.isDown || keys.w.isDown);
    if (dx === 0 && dy === 0) return;
    const step = (PAN_SPEED * delta) / 1000;
    // Clamp here too: scroll itself is not limited by the camera bounds, so
    // holding a key at the edge would otherwise build up hidden distance.
    camera.setScroll(
      camera.clampX(camera.scrollX + dx * step),
      camera.clampY(camera.scrollY + dy * step),
    );
  }

  /** Outline every live physics body, and the world bounds, in magenta. */
  private toggleCollisionView(): void {
    if (this.collisionView) {
      this.collisionView.setVisible(!this.collisionView.visible);
      return;
    }
    const view = this.add.graphics().setDepth(DEPTH.debug);
    view.fillStyle(0xff00ff, 0.3).lineStyle(1, 0xff00ff, 1);
    for (const { x, y, width, height } of this.physics.world.staticBodies.entries) {
      view.fillRect(x, y, width, height).strokeRect(x, y, width, height);
    }
    const { x, y, width, height } = this.physics.world.bounds;
    view.lineStyle(3, 0xffff00, 1).strokeRect(x, y, width, height);
    this.collisionView = view;
  }
}
