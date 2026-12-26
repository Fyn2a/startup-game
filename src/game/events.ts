import Phaser from 'phaser';
import type { CityId, StartupProfile } from '../types/startup';
import type { Zone } from './map/cityMap';

/** Founders met this session. */
export interface VisitProgress {
  /** In the current city. */
  visited: number;
  total: number;
  /** In both cities together. */
  visitedOverall: number;
  totalOverall: number;
}

/** Everything that crosses between scenes, or between Phaser and the DOM. */
export interface GameEventMap {
  'zone:changed': { zone: Zone };
  /** First conversation with a founder this session. */
  'founder:visited': { startupId: string; progress: VisitProgress };
  /** The player asked to fly to another city. Ignored unless exploring. */
  'travel:request': { destination: CityId };
  /** The camera starts moving in. */
  'conversation:start': { startupId: string };
  /** The camera has arrived: time to show the panel. */
  'conversation:open': { startup: StartupProfile };
  /** The player dismissed the panel. */
  'conversation:close': { startupId: string };
  /** The camera is back on the player, who can walk again. */
  'conversation:end': { startupId: string };
}

type Handler<K extends keyof GameEventMap> = (payload: GameEventMap[K]) => void;

class GameEvents {
  private readonly emitter = new Phaser.Events.EventEmitter();

  /** Subscribe; call the returned function to unsubscribe. */
  on<K extends keyof GameEventMap>(event: K, handler: Handler<K>): () => void {
    this.emitter.on(event, handler);
    return () => this.emitter.off(event, handler);
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    this.emitter.emit(event, payload);
  }
}

export const gameEvents = new GameEvents();
