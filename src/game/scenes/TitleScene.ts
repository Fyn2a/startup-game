import Phaser from 'phaser';
import type { AvatarGender } from '../../types/startup';
import { P } from '../art/palette';
import { CHAR_HEIGHT, CHAR_WIDTH, playerIdleFrame, playerTexture, walkAnim } from '../art/spriteGenerator';
import { LOGO_KEY } from '../art/uiGenerator';
import { DEPTH, TILE_SIZE } from '../constants';
import { fitWorldCamera, renderValley } from '../map/valleyRenderer';
import { drawPanel, isTouchDevice, textStyle } from '../ui';

const BACKDROP_ZOOM = 2;
/** Tile in the middle of the backdrop: coffee patio to the left, Sand Hill Road to the right. */
const BACKDROP_CENTRE = { x: 30, y: 11.5 } as const;

/** Layout in screen pixels, relative to the middle of the screen. */
const LOGO = { y: -238, scale: 8 } as const;
const PANEL = { w: 460, h: 368, top: -130 } as const;
const CARD = { w: 176, h: 186, gap: 20, top: -76 } as const;
const BUTTON = { w: CARD.w * 2 + CARD.gap, h: 52, top: 132 } as const;
const SPRITE_SCALE = 6;
/** Size that the whole layout needs, margins included; smaller windows shrink it. */
const LAYOUT_WIDTH = 552;
const LAYOUT_HEIGHT = 640;
/** Extra height of the button's tap area, which phones shrink along with the layout. */
const TOUCH_MARGIN = 20;

const AVATARS: readonly { gender: AvatarGender; label: string }[] = [
  { gender: 'male', label: 'Male' },
  { gender: 'female', label: 'Female' },
];

interface AvatarCard {
  gender: AvatarGender;
  frame: Phaser.GameObjects.Graphics;
  sprite: Phaser.GameObjects.Sprite;
  x: number;
}

export class TitleScene extends Phaser.Scene {
  private selected: AvatarGender = 'male';
  private hovered: AvatarGender | null = null;
  private cards: AvatarCard[] = [];
  private layout!: Phaser.GameObjects.Container;
  private texts: { text: Phaser.GameObjects.Text; size: number }[] = [];

  constructor() {
    super('TitleScene');
  }

  create(): void {
    this.hovered = null;
    this.texts = [];
    renderValley(this);
    this.layout = this.add.container(0, 0).setDepth(DEPTH.labels);
    this.layout.add(this.add.image(0, LOGO.y, LOGO_KEY).setScale(LOGO.scale));

    const panel = this.add.graphics();
    drawPanel(panel, -PANEL.w / 2, PANEL.top, PANEL.w, PANEL.h, { thickness: 3, shadow: 6 });
    this.layout.add([
      panel,
      this.createText(0, PANEL.top + 28, 'Choose your explorer', 20),
    ]);
    this.cards = AVATARS.map(({ gender, label }, i) =>
      this.createCard(gender, label, (i - 0.5) * (CARD.w + CARD.gap)));
    this.createButton();
    this.select(this.selected);

    this.setUpKeyboard();
    this.arrange();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.arrange, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.scale.off(Phaser.Scale.Events.RESIZE, this.arrange, this));
  }

  private createText(x: number, y: number, content: string, size: number, color?: string): Phaser.GameObjects.Text {
    const text = this.add.text(x, y, content, textStyle(size, color)).setOrigin(0.5);
    this.texts.push({ text, size });
    return text;
  }

  private createCard(gender: AvatarGender, label: string, x: number): AvatarCard {
    const frame = this.add.graphics();
    const spriteY = CARD.top + 14 + (CHAR_HEIGHT * SPRITE_SCALE) / 2;
    const sprite = this.add.sprite(x, spriteY, playerTexture(gender), playerIdleFrame('down')).setScale(SPRITE_SCALE);
    const text = this.createText(x, CARD.top + CARD.h - 16, label, 16);
    const hit = this.add.zone(x, CARD.top + CARD.h / 2, CARD.w, CARD.h).setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.select(gender))
      .on('pointerover', () => this.hover(gender))
      .on('pointerout', () => this.hover(null));
    this.layout.add([frame, sprite, text, hit]);
    return { gender, frame, sprite, x };
  }

  private createButton(): void {
    const { w, h, top } = BUTTON;
    const face = this.add.graphics();
    const draw = (hovered: boolean): void => {
      face.clear();
      drawPanel(face, -w / 2, top, w, h, { fill: hovered ? P.gold : P.emerald, thickness: 3, shadow: 4 });
    };
    draw(false);
    const text = this.createText(0, top + h / 2, 'Enter Silicon Valley', 20);
    const touch = isTouchDevice();
    const hit = this.add.zone(0, top + h / 2, w, touch ? h + TOUCH_MARGIN : h).setInteractive({ useHandCursor: true })
      .on('pointerover', () => draw(true))
      .on('pointerout', () => draw(false))
      .on('pointerdown', () => this.enter());
    const hint = touch
      ? this.createText(0, top + h + 28, 'Tap an explorer to choose', 17, P.charcoalLight)
      : this.createText(0, top + h + 26, 'Arrow keys to choose, Enter to start', 13, P.charcoalLight);
    this.layout.add([face, text, hit, hint]);
  }

  private setUpKeyboard(): void {
    const { keyboard } = this.input;
    if (!keyboard) return;
    // addCapture stops Space and the arrows from scrolling the page.
    keyboard.addCapture('SPACE,LEFT,RIGHT');
    for (const key of ['LEFT', 'A']) keyboard.on(`keydown-${key}`, () => this.select('male'));
    for (const key of ['RIGHT', 'D']) keyboard.on(`keydown-${key}`, () => this.select('female'));
    for (const key of ['ENTER', 'SPACE']) keyboard.on(`keydown-${key}`, () => this.enter());
  }

  private hover(gender: AvatarGender | null): void {
    this.hovered = gender;
    this.drawCards();
  }

  private select(gender: AvatarGender): void {
    this.selected = gender;
    this.drawCards();
  }

  /** The chosen avatar stands in a lit card and walks on the spot. */
  private drawCards(): void {
    for (const { gender, frame, sprite, x } of this.cards) {
      const active = gender === this.selected;
      frame.clear();
      drawPanel(frame, x - CARD.w / 2, CARD.top, CARD.w, CARD.h, {
        fill: active ? P.glassLight : P.ivoryDark,
        border: active ? P.emeraldDark : gender === this.hovered ? P.outline : P.steelDark,
        thickness: active ? 6 : 2,
        shadow: active ? 4 : 0,
      });
      sprite.setAlpha(active || gender === this.hovered ? 1 : 0.7);
      if (active) sprite.play(walkAnim(sprite.texture.key, 'down'), true);
      else sprite.stop().setFrame(playerIdleFrame('down'));
    }
  }

  private arrange(): void {
    fitWorldCamera(this, BACKDROP_ZOOM);
    const camera = this.cameras.main;
    const { width, height } = this.scale;
    camera.centerOn(BACKDROP_CENTRE.x * TILE_SIZE, BACKDROP_CENTRE.y * TILE_SIZE);
    camera.setScroll(Math.round(camera.clampX(camera.scrollX)), Math.round(camera.clampY(camera.scrollY)));
    const scale = Math.min(1, width / LAYOUT_WIDTH, height / LAYOUT_HEIGHT);
    // Shrinking drawn text would garble it, so it is drawn at its final size instead.
    for (const { text, size } of this.texts) text.setFontSize(size * scale).setScale(1 / scale);
    // Undo the camera zoom, so the layout is in screen pixels.
    this.layout
      .setPosition(camera.scrollX + Math.round(width / 2), camera.scrollY + Math.round(height / 2))
      .setScale(scale / camera.zoom);
  }

  private enter(): void {
    this.scene.start('WorldScene', { avatar: this.selected });
  }
}

// The sprite preview must fit its card.
if (CHAR_WIDTH * SPRITE_SCALE > CARD.w || CHAR_HEIGHT * SPRITE_SCALE > CARD.h - 40) {
  throw new Error('Avatar preview does not fit its card');
}
