import Phaser from 'phaser';
import { loadStartups } from '../../data/startupLoader';
import type { CityId, StartupProfile } from '../../types/startup';
import { generateProps } from '../art/propGenerator';
import { generateCharacters } from '../art/spriteGenerator';
import { generateTileset } from '../art/tilesetGenerator';
import { generateUi } from '../art/uiGenerator';
import type { VisitProgress } from '../events';
import { CITY_IDS } from '../map/cityMap';

const STARTUPS_KEY = 'startupsByCity';
const VISITED_KEY = 'visitedByCity';

/** A city's startups, loaded at boot. */
export const getStartups = (scene: Phaser.Scene, city: CityId): readonly StartupProfile[] =>
  (scene.registry.get(STARTUPS_KEY) as Record<CityId, StartupProfile[]>)[city];

/** Ids of the startups met in a city this session. Add to the set to mark one as met. */
export const getVisited = (scene: Phaser.Scene, city: CityId): Set<string> =>
  (scene.registry.get(VISITED_KEY) as Record<CityId, Set<string>>)[city];

export function getProgress(scene: Phaser.Scene, city: CityId): VisitProgress {
  const sum = (count: (id: CityId) => number): number => CITY_IDS.reduce((total, id) => total + count(id), 0);
  return {
    visited: getVisited(scene, city).size,
    total: getStartups(scene, city).length,
    visitedOverall: sum((id) => getVisited(scene, id).size),
    totalOverall: sum((id) => getStartups(scene, id).length),
  };
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    generateTileset(this.textures);
    generateProps(this.textures);
    generateCharacters(this.textures, this.anims);
    generateUi(this.textures);
    const visited: Record<CityId, Set<string>> = { silicon_valley: new Set(), riyadh: new Set() };
    this.registry.set(VISITED_KEY, visited);
    void Promise.all([loadStartups('silicon_valley'), loadStartups('riyadh')]).then(([valley, riyadh]) => {
      const startups: Record<CityId, StartupProfile[]> = { silicon_valley: valley, riyadh };
      this.registry.set(STARTUPS_KEY, startups);
      this.scene.start('TitleScene');
    });
  }
}
