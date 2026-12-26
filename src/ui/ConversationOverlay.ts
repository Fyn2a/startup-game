import { gameEvents } from '../game/events';
import { getCityMap } from '../game/map/cityMap';
import { isTouchDevice } from '../game/ui';
import type { ChatMessage, StartupProfile, StartupStage } from '../types/startup';

export type ChatStatus = 'live' | 'offline';

/**
 * Answers the player. The conversation so far starts with the founder's
 * greeting and ends with the question to answer. The signal is aborted when the
 * player leaves before the reply is in.
 */
export type MessageHandler = (
  startup: StartupProfile, messages: readonly ChatMessage[], signal: AbortSignal,
) => Promise<string>;

const STATUS_LABELS: Record<ChatStatus, string> = { live: 'Live AI', offline: 'Offline Mode' };

const STAGE_CLASSES: Record<StartupStage, string> = {
  'Garage/Bootstrapped': 'stage-garage',
  Seed: 'stage-seed',
  'Series A': 'stage-series-a',
  'Series B': 'stage-series-b',
  'Early Stage': 'stage-early',
  Growth: 'stage-growth',
  'National Anchor': 'stage-anchor',
  Foundation: 'stage-foundation',
};

/** Browser toolbars cover less of the page than this, on-screen keyboards more. In pixels. */
const MIN_KEYBOARD_HEIGHT = 120;

/** Used until setMessageHandler is called. */
const fallbackReply: MessageHandler = async (startup) => startup.offlineFallback;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  element.append(...children);
  return element;
}

/** Panel with the startup's info card and the chat with its founder: on the right, or at the bottom of narrow screens. */
export class ConversationOverlay {
  private readonly panel = el('section', 'conversation');
  private readonly card = el('article', 'pixel-card info-card');
  /** Shown on narrow screens only, where the rest of the card starts out hidden. */
  private readonly detailsToggle = el('button', 'pixel-button info-toggle', 'Details');
  private readonly companyName = el('h2', 'info-name');
  private readonly stage = el('span', 'stage-pill');
  private readonly pitch = el('p', 'info-pitch');
  private readonly industry = el('dd');
  private readonly spotLabel = el('dt');
  private readonly spot = el('dd');
  private readonly teamSize = el('dd');
  private readonly problem = el('dd');
  private readonly founderName = el('h3', 'chat-founder');
  private readonly founderRole = el('p', 'chat-role');
  private readonly status = el('span', 'status-pill');
  private readonly log = el('div', 'chat-log');
  /** In the log only while waiting for a reply. */
  private readonly typing = el('div', 'chat-message from-assistant');
  private readonly chips = el('div', 'chat-chips');
  private readonly input = el('input', 'chat-input');
  private readonly send = el('button', 'pixel-button chat-send', 'Send');

  private startup: StartupProfile | null = null;
  /** Replaced on every open, which also tells a late reply that its conversation is over. */
  private messages: ChatMessage[] = [];
  private waiting = false;
  /** Cancels the reply being waited for. */
  private pending: AbortController | null = null;
  /** The key that started the conversation may still be held down, repeating into the input. */
  private ignoreRepeats = false;

  constructor(private readonly root: HTMLElement, private handler: MessageHandler = fallbackReply) {
    this.build();
    this.setStatus('offline');
    root.append(this.panel);
    gameEvents.on('conversation:open', ({ startup }) => this.open(startup));
    window.addEventListener('keydown', this.onKeyDown);
    window.visualViewport?.addEventListener('resize', this.fitKeyboard);
    window.visualViewport?.addEventListener('scroll', this.fitKeyboard);
  }

  setMessageHandler(handler: MessageHandler): void {
    this.handler = handler;
  }

  setStatus(status: ChatStatus): void {
    this.status.dataset.status = status;
    this.status.textContent = STATUS_LABELS[status];
  }

  private build(): void {
    const fact = (label: string | HTMLElement, value: HTMLElement, className = ''): HTMLElement =>
      el('div', className, typeof label === 'string' ? el('dt', '', label) : label, value);
    const details = el('div', 'info-details',
      this.pitch,
      el('dl', 'info-facts',
        fact('Industry', this.industry),
        fact(this.spotLabel, this.spot),
        fact('Team size', this.teamSize),
        fact('Problem they solve', this.problem, 'info-problem'),
      ),
    );
    details.id = 'info-details';
    this.detailsToggle.type = 'button';
    this.detailsToggle.setAttribute('aria-controls', details.id);
    this.detailsToggle.addEventListener('click', () => {
      this.setDetailsOpen(this.card.classList.contains('is-collapsed'));
    });
    this.card.append(el('header', 'info-header', this.companyName, this.stage, this.detailsToggle), details);

    const back = el('button', 'pixel-button', 'Back', el('span', 'wide-only', ' to World'));
    back.type = 'button';
    back.setAttribute('aria-label', 'Back to World');
    back.title = 'Esc';
    back.addEventListener('click', () => this.close());

    // Read out when it changes.
    this.status.setAttribute('role', 'status');
    this.log.setAttribute('role', 'log');
    this.log.setAttribute('aria-label', 'Conversation');
    this.log.tabIndex = 0;
    this.typing.setAttribute('role', 'img');
    this.typing.append(el('div', 'chat-bubble chat-typing', el('span'), el('span'), el('span')));
    this.input.id = 'chat-input';
    this.input.type = 'text';
    this.input.autocomplete = 'off';
    this.input.maxLength = 500;
    // Typing needs the room, most of all next to an on-screen keyboard.
    this.input.addEventListener('focus', () => this.setDetailsOpen(false));
    this.send.type = 'submit';
    const form = el('form', 'chat-form', this.input, this.send);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const question = this.input.value.trim();
      if (!question || this.waiting) return;
      this.input.value = '';
      void this.ask(question);
    });

    const chat = el('section', 'pixel-card chat',
      el('header', 'chat-header',
        el('div', 'chat-person', this.founderName, this.founderRole), this.status, back),
      this.log,
      this.chips,
      form,
    );
    this.panel.setAttribute('role', 'dialog');
    this.panel.tabIndex = -1;
    this.panel.hidden = true;
    this.panel.append(this.card, chat);
  }

  /** Always starts over with the greeting; nothing is kept between visits. */
  private open(startup: StartupProfile): void {
    const { founder } = startup;
    this.startup = startup;
    this.messages = [];
    this.ignoreRepeats = true;

    this.companyName.textContent = startup.companyName;
    this.stage.textContent = startup.stage;
    this.stage.className = `stage-pill ${STAGE_CLASSES[startup.stage]}`;
    this.pitch.textContent = startup.oneLinePitch;
    this.industry.textContent = startup.industry;
    this.spotLabel.textContent = getCityMap(startup.cityId).spotLabel;
    this.spot.textContent = startup.valleySpot;
    this.teamSize.textContent = startup.teamSize;
    this.problem.textContent = startup.keyProblem;
    this.founderName.textContent = founder.name;
    this.founderRole.textContent = founder.role;
    this.panel.setAttribute('aria-label', `Conversation with ${founder.name}, ${startup.companyName}`);
    this.typing.setAttribute('aria-label', `${founder.name} is typing`);
    this.input.value = '';
    this.input.placeholder = `Ask ${founder.name} a question`;
    this.input.setAttribute('aria-label', this.input.placeholder);
    this.chips.replaceChildren(...startup.starterQuestions.map(({ question }) => {
      const chip = el('button', 'chat-chip', question);
      chip.type = 'button';
      chip.addEventListener('click', () => void this.ask(question));
      return chip;
    }));
    this.setWaiting(false);
    this.setDetailsOpen(false);
    this.log.replaceChildren();
    this.chips.scrollLeft = 0;

    this.panel.hidden = false;
    this.panel.scrollTop = 0;
    this.addMessage('assistant', startup.greeting);
    // Focusing the input would bring up the on-screen keyboard before anything has been read.
    (isTouchDevice() ? this.panel : this.input).focus({ preventScroll: true });
  }

  private close(): void {
    const { startup } = this;
    if (!startup) return;
    this.startup = null;
    this.messages = [];
    this.pending?.abort();
    this.setWaiting(false);
    this.input.blur();
    this.panel.hidden = true;
    gameEvents.emit('conversation:close', { startupId: startup.id });
  }

  /** Makes a difference on narrow screens only; the stylesheet shows everything on others. */
  private setDetailsOpen(open: boolean): void {
    this.card.classList.toggle('is-collapsed', !open);
    this.detailsToggle.setAttribute('aria-expanded', String(open));
  }

  /** On-screen keyboards cover the page without resizing it, so the panel has to move out of the way itself. */
  private readonly fitKeyboard = (): void => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const pageHeight = this.root.clientHeight;
    const open = document.activeElement === this.input
      // Zooming in makes the visible part smaller too.
      && pageHeight - viewport.height * viewport.scale > MIN_KEYBOARD_HEIGHT;
    this.panel.classList.toggle('keyboard-open', open);
    if (!open) return;
    const covered = Math.max(0, pageHeight - viewport.offsetTop - viewport.height);
    this.panel.style.setProperty('--visible-top', `${viewport.offsetTop}px`);
    this.panel.style.setProperty('--covered-bottom', `${covered}px`);
    this.log.scrollTop = this.log.scrollHeight;
    this.input.scrollIntoView({ block: 'nearest' });
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.startup) return;
    if (event.repeat && this.ignoreRepeats) {
      event.preventDefault();
      return;
    }
    this.ignoreRepeats = false;
    // While composing text with an IME, Escape only cancels the composition.
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      this.close();
    }
  };

  /** Both the starter chips and the text input end up here. */
  private async ask(question: string): Promise<void> {
    const { startup, messages } = this;
    if (!startup || this.waiting) return;
    this.addMessage('user', question);
    this.setWaiting(true);
    if (!isTouchDevice()) this.input.focus({ preventScroll: true });
    const pending = new AbortController();
    this.pending = pending;
    let reply: string;
    try {
      reply = await this.handler(startup, [...messages], pending.signal);
    } catch (error) {
      if (pending.signal.aborted) return;
      console.error('[chat] No reply:', error);
      reply = startup.offlineFallback;
    }
    if (this.messages !== messages) return;
    this.setWaiting(false);
    this.addMessage('assistant', reply);
  }

  /** One question at a time. The input stays usable so the next one can be typed meanwhile. */
  private setWaiting(waiting: boolean): void {
    this.waiting = waiting;
    this.send.disabled = waiting;
    for (const chip of this.chips.querySelectorAll('button')) chip.disabled = waiting;
    if (waiting) this.addToLog(this.typing);
    else this.typing.remove();
  }

  private addMessage(role: ChatMessage['role'], content: string): void {
    this.messages.push({ role, content });
    const speaker = role === 'user' ? 'You' : this.startup?.founder.name ?? '';
    this.addToLog(el('div', `chat-message from-${role}`,
      el('span', 'chat-speaker', speaker), el('p', 'chat-bubble', content)));
  }

  /** The stylesheet makes the scrolling smooth. */
  private addToLog(entry: HTMLElement): void {
    this.log.append(entry);
    this.log.scrollTop = this.log.scrollHeight;
  }
}
