import Phaser from 'phaser';
import { ChatService } from './chat/chatService';
import { gameConfig } from './game/config';
import { gameEvents } from './game/events';
import { ConversationOverlay } from './ui/ConversationOverlay';

const game = new Phaser.Game(gameConfig);

// When a phone is turned, Phaser fits the canvas to the old page size and only
// then measures the new one, so it never notices that the two differ.
game.events.once(Phaser.Core.Events.READY, () => {
  const { scale } = game;
  new ResizeObserver(() => {
    scale.getParentBounds();
    const { width, height } = scale.parentSize;
    if (scale.width !== width || scale.height !== height) scale.refresh();
  }).observe(scale.parent);
});

const overlayRoot = document.getElementById('ui-overlay');
if (!overlayRoot) throw new Error('index.html is missing #ui-overlay');
// Listens for conversations on gameEvents.
const overlay = new ConversationOverlay(overlayRoot);
const chatService = new ChatService();
overlay.setMessageHandler(chatService.reply);
chatService.onStatus((status) => overlay.setStatus(status));
void chatService.detectStatus();
// Asks again only if the server has not answered yet.
gameEvents.on('conversation:open', () => void chatService.detectStatus());

// Handy for inspecting scenes from the browser console; stripped from builds.
if (import.meta.env.DEV) {
  (window as Window & { __game?: Phaser.Game }).__game = game;
}
