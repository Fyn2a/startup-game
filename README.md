# Silicon Valley Biotech Explorer

A 2D pixel-art game for the browser. Stroll through a sunny slice of Silicon Valley, meet the founders of seven fictional biotech startups, and ask them anything.

- A walkable 60 × 40 tile map with four zones, drawn entirely in code (no image files)
- Two avatars, keyboard movement and click-to-move with A* pathfinding
- One-on-one conversations with a camera zoom, a startup info card and a Q&A chat
- Works out of the box in **Offline Mode**; add an API key for **Live AI** replies
- Plays on phones and tablets too, and deploys to Vercel as is
- All startups live in one JSON file

Built with Phaser 3, TypeScript and Vite.

## Quickstart

Needs Node.js 20, or 22 and newer.

```bash
npm install
npm run dev
```

Open the address that Vite prints, usually http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server, including the chat proxy |
| `npm run typecheck` | Type check only |
| `npm run build` | Type check, then build into `dist/` |
| `npm run preview` | Serve `dist/` locally, including the chat proxy |

## Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Choose an avatar | Click a card, or `←` / `→` | Tap a card |
| Walk | `WASD` or arrow keys | |
| Walk to a spot | Click it | Tap it |
| Talk to a founder | Click them, or press `E` / `Space` nearby | Tap them |
| Leave a conversation | `Esc` or **Back to World** | **Back** |

On screens narrower than 820 pixels, the conversation opens below the two speakers. Tap **Details** to unfold the startup info card, and swipe the starter questions sideways to see them all.

## Chat modes

The badge in the chat header shows the current mode.

**Offline Mode** needs no setup. Founders answer starter questions with written replies and match other questions to topics and facts from `startups.json`.

**Live AI** sends questions to any OpenAI-compatible API. Copy `.env.example` to `.env`, fill it in, and restart the server:

```bash
cp .env.example .env
```

| Service | `LLM_BASE_URL` | `LLM_MODEL` (example) |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Gemini | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-2.5-flash` |
| OpenRouter | `https://openrouter.ai/api/v1` | `openai/gpt-4o-mini` |
| Ollama (local) | `http://localhost:11434/v1` | `llama3.2` |

Set `LLM_API_KEY` to your key for the service. Ollama ignores the key, but it must not be blank, so use any text, such as `ollama`.

- The key stays on the server (`server/chatCore.ts`) and is never part of the browser bundle. Do not rename the variables to start with `VITE_`, which would allow them into it.
- `LLM_FALLBACK_MODELS` is optional: up to two more models from the same service, separated by commas. When the main model is busy, out of quota or slower than 7 seconds, the next one answers, and the main model gets another chance a minute later.
- Only when no model answers does the founder reply offline. The terminal shows the reason, and the next question tries Live AI again. After a refused key or wrong model names, fix `.env`, restart the server and reload the page.
- The badge shows **Live AI** as soon as a key is set. Whether the key works only turns out with the first question.
- The proxy runs inside `npm run dev`, `npm run preview` and on Vercel. A static host serving only `dist/` always uses Offline Mode.
- The proxy has no login or rate limit. Do not expose the local servers to the internet with a key set, and see the note below before deploying one.

## Deploying to Vercel

1. Push the project to GitHub and [import the repository](https://vercel.com/new) in Vercel. `vercel.json` has the build settings, and the functions in `api/` become the chat proxy.
2. For Live AI, add these under **Settings → Environment Variables**, with the same values as in `.env`:

   | Variable | Value |
   | --- | --- |
   | `LLM_API_KEY` | Your key |
   | `LLM_BASE_URL` | The service's address, OpenAI if unset |
   | `LLM_MODEL` | The model, `gpt-4o-mini` if unset |
   | `LLM_FALLBACK_MODELS` | Optional backup models |

3. Redeploy after changing a variable. Running deployments keep the old values.

Without `LLM_API_KEY` there is nothing to set up: the site runs in Offline Mode.

Anyone who can open the site can use up your key's quota. Set a spending limit with the AI service, and consider a rate limit for `/api/chat` in Vercel's firewall.

## Customizing the startups

Edit `public/data/startups.json` and reload the page. To add a startup, copy an existing entry and change it. Entries with mistakes are skipped, and the browser console says what is wrong.

| Field | Notes |
| --- | --- |
| `id` | Unique |
| `companyName`, `oneLinePitch`, `industry`, `valleySpot`, `teamSize`, `keyProblem` | Shown on the info card and used in offline answers |
| `stage` | `Garage/Bootstrapped`, `Seed`, `Series A` or `Series B` |
| `zoneId` | `coffee_patio`, `garage_coworking`, `sand_hill` or `bay_streets` |
| `founder` | `name`, `role`, `spriteVariant`, `facing` (`down`, `up`, `left`, `right`), and `tileX` / `tileY`: a free, walkable tile with another one beside it. `spriteVariant` is `maya`, `devon`, `priya`, `mateo`, `elena`, `marcus` or `hannah` |
| `greeting` | Opens every conversation |
| `systemPrompt` | Personality, facts and rules for Live AI, up to 12,000 characters |
| `starterQuestions` | 2 or 3 of `{ question, offlineAnswer }` |
| `offlineTopics` | `{ keywords, response }`; the topic whose keywords match a question best answers it |
| `offlineFallback` | Said when nothing matches |

Including the keywords `money`, `funding`, `science`, `team`, `customers`, `competition`, `challenge`, `origin`, `future` and `fun` in your topics also makes them match common synonyms, such as "profit" for `money`.
