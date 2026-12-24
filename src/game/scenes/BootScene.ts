import Phaser from 'phaser';
import { generateProps } from '../art/propGenerator';
import { generateTileset } from '../art/tilesetGenerator';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    generateTileset(this.textures);
    generateProps(this.textures);
    this.scene.start('WorldScene');
  }
}
