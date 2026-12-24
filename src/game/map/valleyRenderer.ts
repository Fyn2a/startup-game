import Phaser from 'phaser';
import { P } from '../art/palette';
import { TILESET_KEY, TILESET_MARGIN, TILESET_SPACING, tileIndex } from '../art/tilesetGenerator';
import { CAMERA_NUDGE, DEPTH, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from '../constants';
import { BUILDINGS, PROPS, PROP_SPECS, TABLETOP, VALLEY_MAP, WALL_DECOR } from './valleyMapData';

/** Height of a table top above the bottom of its tile. */
const TABLETOP_LIFT = 8;

/** Draw the whole neighbourhood, without any physics. */
export function renderValley(scene: Phaser.Scene): void {
  createTileLayers(scene);
  createBuildingShadows(scene);
  createProps(scene);
}

/** Zoom to at least `minZoom`, and further on large windows so that the map always fills them. */
export function fitWorldCamera(scene: Phaser.Scene, minZoom: number): void {
  const { width, height } = scene.scale;
  scene.cameras.main
    .setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT)
    .setZoom(Math.max(minZoom, width / WORLD_WIDTH, height / WORLD_HEIGHT))
    .setOrigin(0.5 + CAMERA_NUDGE / width, 0.5 + CAMERA_NUDGE / height);
}

function createTileLayers(scene: Phaser.Scene): void {
  const { ground, buildings } = VALLEY_MAP;
  const layers = [
    { depth: DEPTH.ground, data: ground.map((row) => row.map(tileIndex)) },
    { depth: DEPTH.buildings, data: buildings.map((row) => row.map((tile) => (tile ? tileIndex(tile) : -1))) },
  ];
  for (const { depth, data } of layers) {
    const map = scene.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const tileset = map.addTilesetImage(
      TILESET_KEY, TILESET_KEY, TILE_SIZE, TILE_SIZE, TILESET_MARGIN, TILESET_SPACING,
    );
    if (!tileset) throw new Error(`Tileset texture "${TILESET_KEY}" is missing`);
    map.createLayer(0, tileset)?.setDepth(depth);
  }
}

/** Soft shadows cast down and to the right by the afternoon sun. */
function createBuildingShadows(scene: Phaser.Scene): void {
  const shadows = scene.add.graphics().setDepth(DEPTH.shadow);
  shadows.fillStyle(Phaser.Display.Color.HexStringToColor(P.outline).color, 0.22);
  for (const { x, y, w, h } of BUILDINGS) {
    const right = (x + w) * TILE_SIZE;
    const bottom = (y + h) * TILE_SIZE;
    shadows.fillRect(x * TILE_SIZE + 4, bottom, w * TILE_SIZE, 5);
    shadows.fillRect(right, (y + 1) * TILE_SIZE, 4, (h - 1) * TILE_SIZE);
  }
}

function createProps(scene: Phaser.Scene): void {
  for (const { key, x, y } of PROPS) {
    const { cols, rows } = PROP_SPECS[key];
    const groundLine = (y + rows) * TILE_SIZE;
    scene.add.image((x + cols / 2) * TILE_SIZE, groundLine, key)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.ySort + groundLine);
  }
  for (const { key, x, y } of TABLETOP) {
    const groundLine = (y + 1) * TILE_SIZE;
    scene.add.image((x + 0.5) * TILE_SIZE, groundLine - TABLETOP_LIFT, key)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.ySort + groundLine + 0.5);
  }
  for (const { key, x, y } of WALL_DECOR) {
    scene.add.image(x, y, key).setOrigin(0).setDepth(DEPTH.wallDecor);
  }
}
