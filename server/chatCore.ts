import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ChatMessage } from '../src/types/startup';

const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';
const UPSTREAM_TIMEOUT_MS = 12_000;
/** Less patience while there is another model to turn to. */
const SWITCH_TIMEOUT_MS = 7_000;
/** The browser waits 30 seconds, which is enough for this many. */
const MAX_MODELS = 3;
/** Long enough that not every question has to wait for a busy model first. */
const REST_MS = 60_000;

const MAX_BODY_BYTES = 256 * 1024;
const MAX_ID_CHARS = 100;
const MAX_PROMPT_CHARS = 12_000;
const MAX_BRIEF_FIELDS = 20;
const MAX_BRIEF_CHARS = 1_000;
const MAX_MESSAGES = 40;
/** Replies are cut to this too, because they come back as part of the next request. */
const MAX_MESSAGE_CHARS = 2_000;

export interface ChatProxyOptions {
  /** Blank means offline: the game answers from its written replies. */
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  /** Comma-separated models to turn to, in order, while the main one is busy or out of quota. */
  fallbackModels?: string;
}

/** Picks the settings out of `process.env` on Vercel, or out of the `.env` files in Vite. */
export function chatOptionsFromEnv(env: Record<string, string | undefined>): ChatProxyOptions {
  return {
    apiKey: env.LLM_API_KEY,
    baseUrl: env.LLM_BASE_URL,
    model: env.LLM_MODEL,
    fallbackModels: env.LLM_FALLBACK_MODELS,
  };
}

/** Node request handlers for the two endpoints. Both answer other methods than theirs with 405. */
export interface ChatProxy {
  handleStatus: (req: IncomingMessage, res: ServerResponse) => void;
  handleChat: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
}

interface ChatRequest {
  systemPrompt: string;
  companyBrief: Record<string, string>;
  messages: ChatMessage[];
}

/** A failure whose message is safe to show to the browser. */
class HttpError extends Error {
  /** Permanent failures come from the settings, so the browser need not try again. */
  constructor(readonly status: number, message: string, readonly permanent = false) {
    super(message);
  }
}

/** The key was refused, so no model will answer. */
class KeyError extends HttpError {}

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown, maxChars: number): value is string =>
  typeof value === 'string' && value.trim() !== '' && value.length <= maxChars;

function sendJson(res: ServerResponse, status: number, body: Json): void {
  // The player may have left while the reply was on its way.
  if (res.destroyed || res.headersSent) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

/** Whether the method is the allowed one. If not, the request has been answered. */
function checkMethod(req: IncomingMessage, res: ServerResponse, allowed: 'GET' | 'POST'): boolean {
  if (req.method === allowed) return true;
  res.setHeader('Allow', allowed);
  sendJson(res, 405, { error: `Use ${allowed}` });
  return false;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'Request body is not valid JSON');
  }
}

/** The body if the host has read the stream already, as Vercel does. Otherwise undefined. */
function preReadBody(req: IncomingMessage): unknown {
  try {
    return (req as IncomingMessage & { body?: unknown }).body;
  } catch {
    // Vercel parses on first access, and throws if it cannot.
    throw new HttpError(400, 'Request body is not valid JSON');
  }
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  // Other websites cannot send this type here without a CORS preflight, so they cannot spend the key.
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) {
    throw new HttpError(400, 'Content-Type must be application/json');
  }
  const tooLarge = (): HttpError => new HttpError(400, 'Request body is too large');
  const body = preReadBody(req);
  if (body !== undefined) {
    const raw = typeof body === 'string' ? Buffer.from(body) : body instanceof Uint8Array ? Buffer.from(body) : null;
    const size = raw ? raw.length : Buffer.byteLength(JSON.stringify(body));
    // The header still tells the original size of a body that has been parsed.
    if (Math.max(size, Number(req.headers['content-length']) || 0) > MAX_BODY_BYTES) throw tooLarge();
    return raw ? parseJson(raw.toString('utf8')) : body;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  // An oversized body is read to its end but not kept: hanging up early would lose the error response.
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size <= MAX_BODY_BYTES) chunks.push(chunk);
    else chunks.length = 0;
  }
  if (size > MAX_BODY_BYTES) throw tooLarge();
  return parseJson(Buffer.concat(chunks).toString('utf8'));
}

function parseChatRequest(body: unknown): ChatRequest {
  const invalid = (field: string): HttpError => new HttpError(400, `Invalid ${field}`);
  if (!isObject(body)) throw invalid('request body');
  const { startupId, systemPrompt, companyBrief, messages } = body;
  if (!isText(startupId, MAX_ID_CHARS)) throw invalid('startupId');
  if (!isText(systemPrompt, MAX_PROMPT_CHARS)) throw invalid('systemPrompt');
  if (!isObject(companyBrief)) throw invalid('companyBrief');
  const facts = Object.entries(companyBrief);
  if (facts.length > MAX_BRIEF_FIELDS
    || !facts.every(([label, value]) => label.length <= MAX_ID_CHARS && isText(value, MAX_BRIEF_CHARS))) {
    throw invalid('companyBrief');
  }
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) throw invalid('messages');
  const checked = messages.map((message: unknown): ChatMessage => {
    if (!isObject(message)) throw invalid('messages');
    const { role, content } = message;
    if ((role !== 'user' && role !== 'assistant') || !isText(content, MAX_MESSAGE_CHARS)) throw invalid('messages');
    return { role, content };
  });
  if (checked[checked.length - 1]?.role !== 'user') throw invalid('messages');
  return { systemPrompt, companyBrief: companyBrief as Record<string, string>, messages: checked };
}

/** Gemini reports a wrong key as 400, so that needs a look at the message. */
async function isKeyProblem(response: Response): Promise<boolean> {
  if (response.status === 400) return /api.?key/i.test(await response.text());
  void response.body?.cancel().catch(() => undefined);
  return response.status === 401 || response.status === 403;
}

function replyFrom(completion: unknown): string {
  const choice: unknown = isObject(completion) && Array.isArray(completion.choices) ? completion.choices[0] : null;
  const content = isObject(choice) && isObject(choice.message) ? choice.message.content : null;
  if (typeof content !== 'string' || content.trim() === '') {
    throw new HttpError(502, 'The AI service sent an unexpected response');
  }
  return content.trim().slice(0, MAX_MESSAGE_CHARS);
}

/**
 * Keeps the LLM credentials on the server: the browser only ever talks to
 * GET /api/chat/status and POST /api/chat. Vite serves them through
 * chatProxyPlugin.ts, Vercel through the functions in api/.
 */
export function createChatProxy(options: ChatProxyOptions = {}): ChatProxy {
  const apiKey = options.apiKey?.trim() ?? '';
  const baseUrl = (options.baseUrl?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '');

  const models = [
    options.model?.trim() || DEFAULT_MODEL,
    ...(options.fallbackModels ?? '').split(',').map((name) => name.trim()).filter(Boolean),
  ].slice(0, MAX_MODELS);
  /** When each model that failed goes back to its usual place in the order. */
  const restingUntil = new Map<string, number>();

  async function askModel(model: string, messages: object[], timeoutMs: number, left: AbortSignal): Promise<string> {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        // No max_tokens or temperature: some models reject them, and the prompt already asks for short replies.
        body: JSON.stringify({ model, messages }),
        signal: AbortSignal.any([controller.signal, left]),
      });
      if (!response.ok) {
        const message = `The AI service answered with HTTP ${response.status}`;
        if (await isKeyProblem(response)) throw new KeyError(502, message, true);
        throw new HttpError(502, message, response.status === 404);
      }
      // Still inside the try, so the timeout covers the body as well.
      return replyFrom(await response.json());
    } catch (error) {
      if (error instanceof HttpError) throw error;
      if (timedOut) throw new HttpError(504, 'The AI service took too long to answer');
      throw new HttpError(502, 'The AI service could not be reached or sent an unreadable response');
    } finally {
      clearTimeout(timer);
    }
  }

  /** Asks one model after the other until one answers. Those that failed lately go last. */
  async function complete({ systemPrompt, companyBrief, messages }: ChatRequest, res: ServerResponse): Promise<string> {
    const facts = Object.entries(companyBrief).map(([label, value]) => `- ${label}: ${value}`);
    const system = `${systemPrompt}\n\nCompany brief:\n${facts.join('\n')}`;
    const conversation = [{ role: 'system', content: system }, ...messages];
    const left = new AbortController();
    const hangUp = (): void => left.abort();
    res.once('close', hangUp);
    const now = Date.now();
    const isResting = (model: string): boolean => (restingUntil.get(model) ?? 0) > now;
    const order = [...models.filter((model) => !isResting(model)), ...models.filter(isResting)];
    const failures: HttpError[] = [];
    try {
      for (const [i, model] of order.entries()) {
        try {
          const timeout = i < order.length - 1 ? SWITCH_TIMEOUT_MS : UPSTREAM_TIMEOUT_MS;
          const reply = await askModel(model, conversation, timeout, left.signal);
          restingUntil.delete(model);
          return reply;
        } catch (error) {
          // The other models would get the same key, and nobody is waiting once the player has left.
          if (!(error instanceof HttpError) || error instanceof KeyError || left.signal.aborted) throw error;
          failures.push(error);
          restingUntil.set(model, Date.now() + REST_MS);
          console.warn(`[chat] ${model}: ${error.message}`);
        }
      }
    } finally {
      res.off('close', hangUp);
    }
    // Report a failure that may pass, if there is one.
    throw failures.find((failure) => !failure.permanent) ?? failures[0] ?? new HttpError(500, 'Something went wrong');
  }

  async function handleChat(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (!checkMethod(req, res, 'POST')) return;
    try {
      const request = parseChatRequest(await readJson(req));
      if (!apiKey) throw new HttpError(503, 'Live AI is not configured', true);
      sendJson(res, 200, { reply: await complete(request, res) });
    } catch (error) {
      if (res.destroyed) return;
      const { status, message, permanent } = error instanceof HttpError ? error : new HttpError(500, 'Something went wrong');
      // Upstream details stay out of the log as well: they can quote part of the key.
      if (status >= 500) console.warn(`[chat] ${status}: ${message}`);
      sendJson(res, status, { error: message, permanent });
    }
  }

  function handleStatus(req: IncomingMessage, res: ServerResponse): void {
    if (checkMethod(req, res, 'GET')) sendJson(res, 200, { mode: apiKey ? 'live' : 'offline' });
  }

  return { handleStatus, handleChat };
}
