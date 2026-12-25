import Phaser from 'phaser';
import { gameConfig } from './game/config';
import { ConversationOverlay } from './ui/ConversationOverlay';

const game = new Phaser.Game(gameConfig);

const overlayRoot = document.getElementById('ui-overlay');
if (!overlayRoot) throw new Error('index.html is missing #ui-overlay');
// Listens for conversations on gameEvents. M4 plugs its chat service in here
// with setMessageHandler and setStatus.
new ConversationOverlay(overlayRoot);

// Handy for inspecting scenes from the browser console; stripped from builds.
if (import.meta.env.DEV) {
  (window as Window & { __game?: Phaser.Game }).__game = game;
}
