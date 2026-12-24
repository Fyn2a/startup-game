# Technical & Visual Design Document (DESIGN.md)
## Silicon Valley Biotech Explorer

---

## 1. Tech Stack & Project Configuration

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| **Game Engine** | **Phaser 3** (`phaser@^3.88.x`, 2D Canvas/WebGL) | Mature 2D camera tweening, Arcade Physics, tilemap/sprite pipeline, first-class pixel-art config. |
| **Language** | **TypeScript** (`typescript@^5.7.x`, strict mode) | Strong typing across startup JSON schema, Phaser scenes, event bus, and chat payloads. |
| **Bundler & Dev Proxy** | **Vite** (`vite@^6.x`) | Instant HMR, zero-config TS bundling, and built-in `configureServer` middleware for `/api/chat`. |
| **UI Overlay** | **Vanilla HTML + CSS** (semantic DOM layer over `#game-root`) | Crisp typography, native keyboard/scroll/accessibility for the Startup Info Card and Chat Box with zero React/framework overhead. |
| **Assets** | **Procedural Pixel-Art Generator** (Offscreen HTML5 Canvas -> Phaser Texture Manager) | 100% self-contained, crisp pixel art on day one, consistent palette, and semantic texture keys (`tile-*`, `prop-*`, `char-*`) so static PNGs can drop in later. |

### Phaser 3 Pixel-Art Config (`src/game/config.ts`)
```ts
const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'phaser-container',
  width: 1280,
  height: 720,
  backgroundColor: '#87CEEB',
  pixelArt: true,           // Enables nearest-neighbor filtering & roundPixels
  antialias: false,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, TitleScene, WorldScene, HudScene],
};
```
CSS enforces `canvas { image-rendering: pixelated; image-rendering: crisp-edges; }` so browser scaling never introduces blur.

---

## 2. Folder & File Structure

```text
startup-game/
├── PRD.md
├── DESIGN.md
├── PLAN.md
├── .env.example                    # LLM_API_KEY, LLM_BASE_URL, LLM_MODEL template
├── .gitignore                      # Ignores node_modules, dist, .env
├── index.html                      # Mounts #phaser-container + #ui-overlay root
├── package.json
├── tsconfig.json
├── vite.config.ts                  # Registers /api/chat dev middleware plugin
├── public/
│   └── data/
│       └── startups.json           # Editable biotech startup dataset (7 founders)
├── server/
│   └── chatProxyPlugin.ts          # Vite plugin: POST /api/chat + GET /api/chat/status
└── src/
    ├── main.ts                     # Bootstraps Phaser game + DOM overlay controller
    ├── styles/
    │   └── main.css                # Pixel-crisp DOM layout, Info Card, Chat Box, HUD styles
    ├── types/
    │   └── startup.ts              # StartupProfile, ChatMessage, ZoneId, AvatarGender types
    ├── data/
    │   └── startupLoader.ts        # Fetches & validates /data/startups.json at runtime
    ├── chat/
    │   ├── chatService.ts          # Calls /api/chat, tracks Live AI vs Offline Mode, fallback trigger
    │   └── offlineResponder.ts     # Deterministic starter Q&A + keyword/topic matcher
    └── game/
        ├── config.ts               # Phaser GameConfig & world constants
        ├── events.ts               # Typed EventEmitter bus bridging Phaser <-> DOM
        ├── art/
        │   ├── palette.ts          # Sunny Silicon Valley & biotech color palette
        │   ├── pixelRenderer.ts    # Offscreen canvas pixel-grid drawing helpers
        │   ├── tilesetGenerator.ts # Generates 16x16 terrain, road, sidewalk, building tiles
        │   ├── propGenerator.ts    # Generates tables, laptops, espresso, lab benches, palms, train
        │   └── spriteGenerator.ts  # Generates Male/Female player & 7 founder 16x24 spritesheets
        ├── map/
        │   ├── valleyMapData.ts    # 60x40 tile grid, zone rects, collision grid, prop placements
        │   └── pathfinder.ts       # Lightweight 4-directional grid A* pathfinder
        ├── entities/
        │   ├── Player.ts           # Movement controller (WASD/Arrows + A* path follower)
        │   └── FounderNpc.ts       # NPC sprite, name/stage label, visited checkmark, proximity check
        └── scenes/
            ├── BootScene.ts        # Runs procedural art generators + loads startups.json
            ├── TitleScene.ts       # Sunny preview backdrop + Male/Female avatar selector
            ├── WorldScene.ts       # Map rendering, collisions, player, NPCs, camera zoom state machine
            └── HudScene.ts         # Subtle top bar: current zone name + Founders Met (X/7)
```

---

## 3. Pixel-Art Dimensions, Scale & Visual Palette

### Grid & Sprite Specs
- **Base Tile Size:** `16 × 16 px`
- **World Dimensions:** `60 × 40 tiles` (`960 × 640` native pixels)
- **Default Exploration Camera Zoom:** `2.5×` (renders each `16 px` tile as `40 × 40` crisp screen pixels at `1280×720`, showing ~32 × 18 tiles at once—spacious yet richly detailed).
- **Conversation Camera Zoom:** `4.5×` (each `16 px` tile renders at `72 × 72` screen pixels, making the `16 × 24` player & founder stand `72 × 108` screen pixels tall on the left ~40% of the screen).
- **Character Sprites:** `16 × 24 px` (3/4 top-down RPG proportions: expressive head, hairstyle/glasses/lab coat/hoodie cues, feet aligned to the bottom 16×10 collision hitbox for natural depth overlap with `y`-sorting).
  - **Player Animations (Male & Female):** 4 directions (`down`, `up`, `left`, `right`) × 3 frames (`idle`, `walk-1`, `walk-2`) = 12 frames per spritesheet.
  - **Founder NPC Sprites:** 4 facing directions (`down`, `up`, `left`, `right`) × 2 idle frames (subtle breathing shift) so founders look alive and immediately turn to face the player when spoken to.
- **Props:** Multiples of 16px (`16×16` chairs/laptops/bike racks/microscopes, `32×16` café tables/lab benches/whiteboards, `32×32` palm trees/espresso stand, `48×32` food truck, `96×32` parked commuter train car).

### Sunny Silicon Valley Palette (`src/game/art/palette.ts`)
- **Warm Sunlight & Ground:** Palo Alto cream sidewalks (`#EFE6D5`), sunlit asphalt (`#4B5263`), terracotta patio tiles (`#D98A6C`), California grass (`#7CC46B`), golden accent signage (`#F4B942`).
- **Biotech & Modern Architecture:** Sand Hill glass teal (`#7AC7D8` with crisp `#DDF6FA` specular stripes), warm brick (`#B85C4B`), stainless wet-lab steel (`#C5D1DB`), emerald bio-accent (`#2ECC71`), cobalt lab-coat highlight (`#3B82F6`).
- **Outlines:** Deep slate (`#1F2430`) rather than pure `#000000` for a warm, sunny indie pixel-art look.

---

## 4. Silicon Valley Map Layout (`60 × 40` Tiles)

All four zones form a cohesive, loopable Bay Area block with generous walkways (`3–4 tiles` wide) so both keyboard and A* click-to-move feel effortless.

```text
  x=0              x=18             x=36                           x=59
y=0 +----------------+----------------+------------------------------+
    | PALO ALTO      |  EL CAMINO /   |  SAND HILL ROAD              |
    | COFFEE PATIO   |  NORTH STREET  |  OFFICE STRIP (Series A/B)   |
    | [Espresso Bar] |  [Crosswalk]   |  +--------+ +------+ +-----+ |
    | (Tables+Laptop)|  [Palm Trees]  |  |Brick HQ| |Glass | | Bio | |
    |   *F2 BrewBiome|                |  |HelixHrb| |Telmr | |Cpsd | |
    |                |                |  |  *F5   | | *F6  | | *F7 | |
y=16+-----======-----+=====[  ]=======+=====[  ]======[  ]=====[  ]==+
    |                MAIN BAY AREA BOULEVARD (Palms, Bike Racks)     |
    |   [Crosswalk]  <--- Player Spawn (x=22, y=19) ---> [Crosswalk] |
y=22+-----======-----+=====[  ]=======+==============================+
    | STARTUP GARAGE & BIO-COWORKING  |  FOOD TRUCK CORNER &         |
    | HUB (Garage/Bootstrapped & Seed)|  CALTRAIN COMMUTER STOP      |
    | [Roll-Up Garage] [Co-Working]   |  [Bio-Bites Food Truck]      |
    | [Wet-Lab Bench]  [Whiteboards]  |    *F4 PatchPulse Bio        |
    | [Microscopes]    [Beanbags]     |  [Bike Racks]  [Palm Plaza]  |
    |   *F1 PipettePal   *F3 FoldSpark|  ==========================  |
    |                                 |  [  CALTRAIN STATION & CAR ] |
y=39+---------------------------------+------------------------------+
```

### Biotech Startup Placement (7 Founders)
| # | Company | Founder | Stage | Valley Zone | Tile (x, y) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **F1** | **PipettePal** | Dr. Maya Lin | `Garage/Bootstrapped` | Startup Garage (wet-lab bench) | `(8, 29)` |
| **F2** | **BrewBiome** | Devon Park | `Garage/Bootstrapped` | Palo Alto Coffee Shop Patio | `(10, 10)` |
| **F3** | **FoldSpark** | Priya Nair | `Seed` | Bio-Co-working Hub (whiteboards) | `(26, 29)` |
| **F4** | **PatchPulse Bio** | Mateo Morales | `Seed` | Food Truck Corner Plaza | `(43, 27)` |
| **F5** | **HelixHarbor** | Elena Vance | `Series A` | Sand Hill Office Strip (Brick HQ) | `(40, 13)` |
| **F6** | **TelomereLabs** | Dr. Marcus Sterling | `Series B` | Sand Hill Office Strip (Glass Lab) | `(48, 13)` |
| **F7** | **CapsidCloud** | Hannah Cho | `Series A` | Sand Hill Office Strip (Corner HQ) | `(55, 13)` |

---

## 5. Phaser Scene Flow & Camera Zoom State Machine

### Scene Architecture
```text
[BootScene]
  ├─ Generates procedural pixel textures (tiles, props, Male/Female, 7 founders)
  ├─ Fetches & validates /data/startups.json
  └─ Transitions to ──▶ [TitleScene]
                          ├─ Renders sunny Silicon Valley preview vignette
                          ├─ Male / Female pixel avatar toggle + "Enter Silicon Valley"
                          └─ Launches ──▶ [WorldScene] + parallel [HudScene]
                                              │
                                    (Typed Event Bus: gameEvents)
                                              │
                                              ▼
                                  [DOM ConversationOverlay]
```

### Camera Zoom State Machine (inside `WorldScene`)
```text
                     ┌─────────────────────────────────────────┐
                     │                                         │
                     ▼                                         │
              ┌─────────────┐    Press E / Click NPC     ┌─────┴───────┐
              │  EXPLORING  │ ─────────────────────────▶ │  ZOOMING_IN │
              └─────────────┘                            └─────────────┘
                     ▲                                         │
                     │ Tween Complete (~400ms)                 │ Tween Complete (~450ms)
                     │ + Unlock input + Resume follow          │ + Show DOM panel
              ┌──────┴──────┐                            ┌─────▼───────┐
              │ ZOOMING_OUT │ ◀───────────────────────── │  CONVERSING │
              └─────────────┘  Esc / "Back to World"     └─────────────┘
```

#### Left-Shifted Zoom Math (`ZOOMING_IN` & `CONVERSING`)
To frame the player and founder clearly inside the **left ~40%** of the viewport while the right-side DOM panel occupies **~55%**:
1. Stop `camera.startFollow(player)` and disable keyboard/click movement.
2. Turn player and founder sprites to face each other.
3. Compute the midpoint `(midX, midY)` between the player and the founder in world coordinates.
4. Calculate the horizontal world offset so `(midX, midY)` lands at `x = 22%` of the viewport width (the center of the visible left ~44% window):
   - `screenShiftPx = viewportWidth * 0.28` (shift camera target to the right of midpoint in world space so midpoint appears on the left).
   - `targetScrollX = midX + (screenShiftPx / CONVERSATION_ZOOM) - (viewportWidth / 2)`
   - `targetScrollY = midY - (viewportHeight / 2)`
5. Simultaneously tween:
   - `camera.zoom` from `2.5` → `4.5` (`450ms`, `Cubic.easeOut`)
   - `camera.scrollX` / `camera.scrollY` → `(targetScrollX, targetScrollY)` (`450ms`, `Cubic.easeOut`)
   - Fullscreen dark dim/vignette Graphics layer alpha from `0` → `0.58` (placed behind the player and active founder via Phaser depth layers, so the two conversing characters stay bright and crisp while the surrounding map dims!).
6. On `ZOOMING_OUT`: Hide DOM panel first, tween zoom `4.5` → `2.5`, dim alpha `0.58` → `0`, scroll back to player center, re-attach `camera.startFollow(player, true, 0.12, 0.12)`, and re-enable movement.
7. Handle browser window `resize` cleanly in both `EXPLORING` and `CONVERSING` states by recomputing the offset.

---

## 6. DOM Overlay Layout (Startup Info Card & Chat Box)

The `#ui-overlay` sits directly over `#phaser-container` with `pointer-events: none` by default; only active panels enable `pointer-events: auto`.

```text
+-----------------------------------------------------------------------------+
| [Zone: Sand Hill Road Office Strip]                 [Founders Met: 3 / 7]   |  <-- Top HUD (hidden during chat)
+--------------------------------+--------------------------------------------+
|                                | +----------------------------------------+ |
|                                | | STARTUP INFO CARD                      | |
|      PHASER CANVAS             | | HelixHarbor             [Series A]     | |
|   (Left ~42% visible)          | | "Cell-free protein micro-factories..." | |
|                                | | Industry: SynBio | Spot: Sand Hill Rd  | |
|       [P]   [F]                | | Team: 28 people                        | |
|      Player Founder            | | Problem: Traditional bioreactors take  | |
|   (Bright, 4.5x zoom;          | | months and millions to scale proteins. | |
|    map dimmed around)          | +----------------------------------------+ |
|                                | | CHAT WITH ELENA VANCE   [Live AI] [X]  | |
|                                | | -------------------------------------- | |
|                                | | Elena: "Welcome to HelixHarbor! Pull   | |
|                                | | up a chair—what brings you to Sand     | |
|                                | | Hill today?"                           | |
|                                | |                                        | |
|                                | | [Why start in the Valley?]             | |
|                                | | [How do you make money?]               | |
|                                | | [What's your biggest challenge?]       | |
|                                | | -------------------------------------- | |
|                                | | [ Ask Elena a question...    ] [Send]  | |
|                                | |                 [Esc / Back to World]  | |
|                                | +----------------------------------------+ |
+--------------------------------+--------------------------------------------+
```

### Visual Styling Rules
- Crisp pixel-accent borders (`2px solid #1F2430`, subtle hard drop shadow `4px 4px 0 rgba(31, 36, 48, 0.35)`), warm parchment/ivory card surfaces (`#FAF7F0`) paired with readable modern sans/mono typography for effortless reading.
- Stage pill color coding:
  - `Garage/Bootstrapped`: warm amber (`#F59E0B`)
  - `Seed`: emerald bio-green (`#10B981`)
  - `Series A` / `Series B`: Silicon Valley cobalt (`#3B82F6` / `#6366F1`)
- Status pill in Chat header:
  - `Live AI`: emerald dot + `"Live AI"`
  - `Offline Mode`: amber dot + `"Offline Mode"`
- Keyboard hygiene: While `#chat-input` is focused, Phaser keyboard capture is paused so typing `W`, `A`, `S`, `D`, `E`, or `Space` never triggers game actions; `Escape` always closes the conversation cleanly.

---

## 7. Startup JSON Schema (`public/data/startups.json`)

```ts
export type StartupStage = 'Garage/Bootstrapped' | 'Seed' | 'Series A' | 'Series B';
export type ZoneId = 'coffee_patio' | 'garage_coworking' | 'sand_hill' | 'bay_streets';

export interface StarterQA {
  question: string;
  offlineAnswer: string;
}

export interface OfflineTopicRule {
  keywords: string[];        // e.g. ["revenue", "money", "pricing", "business"]
  response: string;
}

export interface StartupProfile {
  id: string;                // Unique slug, e.g. "pipettepal"
  companyName: string;       // e.g. "PipettePal"
  oneLinePitch: string;      // Crisp 1-sentence pitch
  industry: string;          // e.g. "Lab Automation / Biotech"
  valleySpot: string;        // Human-readable location, e.g. "Startup Garage"
  zoneId: ZoneId;            // Links to map zone
  stage: StartupStage;
  teamSize: string;          // e.g. "3 founders" or "28 people"
  keyProblem: string;        // 1-2 sentences on core problem solved
  founder: {
    name: string;            // e.g. "Dr. Maya Lin"
    role: string;            // e.g. "Co-founder & Bio-engineer"
    spriteVariant: string;   // Visual preset key for procedural sprite generator
    tileX: number;           // Spawn tile X on 60x40 grid
    tileY: number;           // Spawn tile Y on 60x40 grid
    facing: 'down' | 'up' | 'left' | 'right';
  };
  greeting: string;          // Fresh opening line shown each conversation
  systemPrompt: string;      // Persona & grounding instructions for Live AI mode
  starterQuestions: StarterQA[]; // 2-3 clickable starter questions + exact offline answers
  offlineTopics: OfflineTopicRule[]; // Keyword-matched offline answers for custom questions
  offlineFallback: string;   // In-character fallback if no keywords match
}
```

---

## 8. Live AI & Offline Chat Architecture

```text
[DOM Chat Box]
      │  sendMessage(startupId, conversationMessages)
      ▼
[src/chat/chatService.ts]
      │
      ├─ On startup / first open: GET /api/chat/status ──▶ { mode: 'live' | 'offline' }
      │
      ├─ If mode === 'live':
      │     POST /api/chat  { startupId, systemPrompt, companyBrief, messages }
      │          │
      │          ▼
      │     [server/chatProxyPlugin.ts (Vite Dev Middleware)]
      │          │ Reads process.env: LLM_API_KEY, LLM_BASE_URL, LLM_MODEL
      │          │ (Keys stay strictly server-side, never bundled in browser)
      │          ▼
      │     POST ${LLM_BASE_URL}/chat/completions (OpenAI-compatible JSON)
      │          │
      │     ┌────┴──────────────────────┐
      │     │ 200 OK                    │ Missing key / network error / 4xx-5xx / timeout (12s)
      │     ▼                           ▼
      │  Return AI reply         Auto-fallback to offlineResponder.ts
      │  (badge: Live AI)        (badge switches gracefully to Offline Mode)
      │
      └─ If mode === 'offline':
            Directly call [src/chat/offlineResponder.ts] (300ms natural typing feel)
```

### Environment Variables (`.env.example`)
```env
# Optional: Leave blank to run in Offline Mode automatically.
LLM_API_KEY=
# Works with OpenAI, Gemini OpenAI-compat, OpenRouter, or local Ollama:
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o-mini
```

### Offline Responder Strategy (`src/chat/offlineResponder.ts`)
1. **Exact Starter Match:** If the user clicked (or typed) one of the startup's `starterQuestions`, return its curated `offlineAnswer`.
2. **Keyword/Topic Scoring:** Normalize user text (lowercase, strip punctuation), score each rule in `startup.offlineTopics` plus built-in global biotech/Valley topic rules (referencing `companyName`, `stage`, `teamSize`, `valleySpot`, `keyProblem`, `oneLinePitch`), and pick the highest-scoring match.
3. **Graceful In-Character Fallback:** If no topic matches, return `startup.offlineFallback`, subtly steering the player toward topics the founder knows best.
4. **Fresh Session Rule:** Each time a conversation opens, `ConversationOverlay` initializes a brand-new message array `[greeting]` and discards previous turns when closing.
