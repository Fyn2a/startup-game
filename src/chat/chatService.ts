import { getCityMap } from '../game/map/cityMap';
import type { ChatMessage, StartupProfile } from '../types/startup';
import type { ChatStatus, MessageHandler } from '../ui/ConversationOverlay';
import { offlineReply } from './offlineResponder';

const STATUS_TIMEOUT_MS = 3_000;
/** Longer than the proxy needs to try all its models, so that normally the proxy is the one to give up. */
const REPLY_TIMEOUT_MS = 30_000;
/** Long conversations send only their latest part, to stay within the proxy's limits. */
const MAX_SENT_MESSAGES = 20;
const OFFLINE_DELAY_MS = { min: 250, max: 350 };

type StatusListener = (status: ChatStatus) => void;

/** Live AI failed. Permanent means that asking again cannot help, as with a wrong key. */
class LiveError extends Error {
  constructor(message: string, readonly permanent: boolean) {
    super(message);
  }
}

/** The facts on the info card, labelled for the model. */
function companyBrief(startup: StartupProfile): Record<string, string> {
  const { founder } = startup;
  // Riyadh's organizations are real, but their speakers and places on the map are not.
  const real = startup.cityId === 'riyadh';
  return {
    Company: startup.companyName,
    Pitch: startup.oneLinePitch,
    Industry: startup.industry,
    City: getCityMap(startup.cityId).name,
    [real ? 'Where they stand in the game (not a real address)' : 'Location']: startup.valleySpot,
    Stage: startup.stage,
    'Team size': startup.teamSize,
    'Problem they solve': startup.keyProblem,
    [real ? 'Speaker (fictional)' : 'Founder']: `${founder.name}, ${founder.role}`,
  };
}

async function fetchReply(
  startup: StartupProfile, messages: readonly ChatMessage[], signal: AbortSignal,
): Promise<string> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      startupId: startup.id,
      systemPrompt: startup.systemPrompt,
      companyBrief: companyBrief(startup),
      messages: messages.slice(-MAX_SENT_MESSAGES),
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(REPLY_TIMEOUT_MS)]),
  });
  const body = await response.json() as { reply?: unknown; error?: unknown; permanent?: unknown };
  if (!response.ok) throw new LiveError(`HTTP ${response.status}: ${String(body.error)}`, body.permanent === true);
  if (typeof body.reply !== 'string' || !body.reply) throw new LiveError('The response has no reply', false);
  return body.reply;
}

/** Answers with live AI while that works, and with the written replies otherwise. */
export class ChatService {
  private status: ChatStatus = 'offline';
  private readonly listeners = new Set<StatusListener>();
  private detection: Promise<void> | null = null;
  /** The server has a key that is not known to be bad. */
  private liveAvailable = false;

  /** Calls back now and on every change; call the returned function to unsubscribe. */
  onStatus(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => this.listeners.delete(listener);
  }

  /** Asks the server until it has answered once. Never rejects: without an answer, chat is offline. */
  detectStatus(): Promise<void> {
    this.detection ??= this.askServer().then((answered) => {
      // Forgotten, so that the next call asks again.
      if (!answered) this.detection = null;
    });
    return this.detection;
  }

  /** Stops with an error if the signal is aborted, because nobody is waiting for the reply any more. */
  readonly reply: MessageHandler = async (startup, messages, signal) => {
    await this.detectStatus();
    signal.throwIfAborted();
    const question = messages[messages.length - 1]?.content ?? '';
    // Every question tries live AI first, also right after a failure.
    if (this.liveAvailable) {
      try {
        const reply = await fetchReply(startup, messages, signal);
        this.setStatus('live');
        return reply;
      } catch (error) {
        // A conversation that is over says nothing about whether live AI works.
        signal.throwIfAborted();
        console.warn('[chat] Live AI is unavailable, answering this one offline:', error);
        if (error instanceof LiveError && error.permanent) this.liveAvailable = false;
        this.setStatus('offline');
        return offlineReply(startup, question);
      }
    }
    const { min, max } = OFFLINE_DELAY_MS;
    await new Promise((resolve) => setTimeout(resolve, min + Math.random() * (max - min)));
    return offlineReply(startup, question);
  };

  /** Whether the answer is final. A static host without the endpoint is one; a hiccup is not. */
  private async askServer(): Promise<boolean> {
    try {
      const response = await fetch('/api/chat/status', { signal: AbortSignal.timeout(STATUS_TIMEOUT_MS) });
      if (response.status >= 500) return false;
      const { mode } = await response.json() as { mode?: unknown };
      if (response.ok && mode === 'live') {
        this.liveAvailable = true;
        this.setStatus('live');
      }
      return true;
    } catch (error) {
      // Static hosts answer with a web page, which is not JSON.
      return error instanceof SyntaxError;
    }
  }

  private setStatus(status: ChatStatus): void {
    if (status === this.status) return;
    this.status = status;
    for (const listener of this.listeners) listener(status);
  }
}
