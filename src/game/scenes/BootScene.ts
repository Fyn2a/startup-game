import Phaser from 'phaser';
import { loadStartups } from '../../data/startupLoader';
import type { StartupProfile } from '../../types/startup';
import { generateProps } from '../art/propGenerator';
import { generateCharacters } from '../art/spriteGenerator';
import { generateTileset } from '../art/tilesetGenerator';
import { generateUi } from '../art/uiGenerator';

const STARTUPS_KEY = 'startups';

/** The startups loaded at boot. */
export const getStartups = (scene: Phaser.Scene): StartupProfile[] =>
  (scene.registry.get(STARTUPS_KEY) as StartupProfile[] | undefined) ?? [];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    generateTileset(this.textures);
    generateProps(this.textures);
    generateCharacters(this.textures, this.anims);
    generateUi(this.textures);
    void loadStartups().then((startups) => {
      this.registry.set(STARTUPS_KEY, startups);
      this.scene.start('TitleScene');
    });
  }
}
