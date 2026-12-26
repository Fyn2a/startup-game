import type { CityId, ZoneId } from '../../types/startup';
import type { GroundTile, TileName } from '../art/tilesetGenerator';
import type { Building, PropPlacement, TabletopPlacement, TileRect, WallDecorPlacement } from './mapBuilder';
import type { Tile } from './pathfinder';
import { RIYADH_MAP } from './riyadhMapData';
import { SILICON_VALLEY_MAP } from './valleyMapData';

export interface Zone {
  id: ZoneId;
  name: string;
  /** For the HUD of small screens. */
  shortName: string;
  rect: TileRect;
}

/** Where the player can leave for the other city; the rectangle is the sign's footprint in tiles. */
export interface TransitStopSpec extends TileRect {
  label: string;
  destination: CityId;
}

/** Everything the scenes need to know about a city. */
export interface CityMapDefinition {
  id: CityId;
  name: string;
  /** Label for a startup's location on its info card. */
  spotLabel: string;
  playerSpawn: Tile;
  /** Tile in the middle of the title screen's backdrop. */
  backdropCentre: Tile;
  /** The first match wins; the last zone covers whatever the others leave. */
  zones: readonly Zone[];
  /** ground[row][col] */
  ground: readonly (readonly GroundTile[])[];
  buildings: readonly Building[];
  /** Building tiles by [row][col], or null where there is no building. */
  buildingTiles: readonly (readonly (TileName | null)[])[];
  props: readonly PropPlacement[];
  tabletop: readonly TabletopPlacement[];
  wallDecor: readonly WallDecorPlacement[];
  transitStop: TransitStopSpec;
  isWalkable: (col: number, row: number) => boolean;
  /** Solid ground and buildings, in tiles. Props have bodies of their own. */
  solidTerrainRects: () => TileRect[];
  /** The zone at a point in world pixels. */
  zoneAt: (worldX: number, worldY: number) => Zone;
}

const CITY_MAPS: Record<CityId, CityMapDefinition> = {
  silicon_valley: SILICON_VALLEY_MAP,
  riyadh: RIYADH_MAP,
};

export const CITY_IDS: readonly CityId[] = ['silicon_valley', 'riyadh'];

export const getCityMap = (id: CityId): CityMapDefinition => CITY_MAPS[id];
