# Milestone Build Plan (PLAN.md)
## Silicon Valley Biotech Explorer

Implementation is broken into **6 small, testable milestones** (Milestones 1–4 complete the desktop Silicon Valley v1 build; Milestone 5 adds Vercel production deployment and mobile/touch support; Milestone 6 adds the Riyadh Biotech District and dual-city travel). Each milestone ends in a runnable browser build with clear manual verification checks before moving to the next.

---

## Milestone 1: Phaser Shell, Procedural Pixel Art & Silicon Valley Map

**Goal:** Stand up the Vite + TypeScript + Phaser 3 project with crisp pixel-art scaling, procedural tile/prop generation, and the complete walkable 4-zone Silicon Valley neighborhood (viewable with a temporary camera pan or static spawn before player controls arrive in M2).

### Files to Create / Edit
- `package.json` — Dependencies (`phaser`), devDependencies (`vite`, `typescript`), npm scripts (`dev`, `build`, `typecheck`).
- `tsconfig.json` — Strict TypeScript config for browser + Vite plugin.
- `vite.config.ts` — Base Vite configuration.
- `.gitignore` & `.env.example` — Standard ignores and `.env` template.
- `index.html` — `#phaser-container` + `#ui-overlay` mount points.
- `src/styles/main.css` — Full-viewport canvas reset + crisp `image-rendering: pixelated`.
- `src/main.ts` — Initializes Phaser game instance.
- `src/types/startup.ts` — Core TypeScript interfaces (`StartupProfile`, `ZoneId`, `AvatarGender`, etc.).
- `src/game/config.ts` — Phaser `GameConfig` (`pixelArt: true`, `roundPixels: true`, Arcade Physics).
- `src/game/art/palette.ts` — Sunny Silicon Valley + subtle biotech color palette.
- `src/game/art/pixelRenderer.ts` — Offscreen canvas pixel-drawing utilities.
- `src/game/art/tilesetGenerator.ts` — Procedural `16×16` terrain, sidewalk, road, crosswalk, patio, garage floor, and building façade tiles.
- `src/game/art/propGenerator.ts` — Procedural outdoor tables, laptops, espresso stand, wet-lab benches, microscopes, whiteboards, beanbags, glass/brick signs, palm trees, bike racks, food truck, and Caltrain car.
- `src/game/map/valleyMapData.ts` — `60×40` Silicon Valley tile grid, 4 zone bounding rectangles, collision grid, and prop placements.
- `src/game/scenes/BootScene.ts` — Generates textures and launches `WorldScene` (temporarily direct until `TitleScene` is wired in M2).
- `src/game/scenes/WorldScene.ts` — Renders ground/building/prop layers and static collision bodies.

### Dependencies
- `npm install phaser`
- `npm install -D vite typescript`

### Manual Verification Checks
- [ ] `npm run typecheck` and `npm run dev` succeed with zero TypeScript or console errors.
- [ ] Canvas renders razor-sharp pixel art with zero blurriness at 100% and zoomed browser DPI.
- [ ] All four distinct zones are visibly rendered and recognizable: Palo Alto Coffee Shop Patio, Startup Garage & Bio-Co-working Hub (with wet-lab benches/microscopes), Sand Hill Road Office Strip (brick & glass storefronts with biotech signage), and Connecting Bay Area Streets (palms, crosswalks, bike racks, food truck corner, Caltrain stop).
- [ ] Debug collision view (temporarily toggled during verification) confirms every building, table, lab bench, prop, and map edge has accurate physics bounds.

---

## Milestone 2: Title Screen, Male/Female Avatar, A* Click-to-Move & Biotech NPCs

**Goal:** Add the Title / Character Select screen, playable Male/Female pixel-art avatar with WASD + Arrow keys + grid A* click-to-move, data-driven spawning of all 7 biotech startup founders from `public/data/startups.json`, proximity prompts, and the top exploration HUD.

### Files to Create / Edit
- `public/data/startups.json` — Full dataset for all 7 original Silicon Valley biotech startups (2 Garage/Bootstrapped, 2 Seed, 3 Series A+), including stage, brief, spawn tiles, greetings, system prompts, starter Q&As, and offline topic rules.
- `src/data/startupLoader.ts` — Fetches `/data/startups.json` and validates schema at boot.
- `src/game/events.ts` — Typed `gameEvents` bus (`zone:changed`, `founder:visited`, `conversation:open`, `conversation:close`, etc.).
- `src/game/art/spriteGenerator.ts` — Generates Male & Female 4-directional walk/idle spritesheets (`16×24`) and 7 distinct founder spritesheets.
- `src/game/map/pathfinder.ts` — Lightweight 4-directional grid A* pathfinder operating on the `60×40` walkability grid.
- `src/game/entities/Player.ts` — 4-directional Arcade Physics movement, walk/idle animation state, keyboard priority over click-to-move, and path waypoint follower.
- `src/game/entities/FounderNpc.ts` — NPC entity with static collision body, subtle company/name label, proximity prompt (`Press E or Click to talk`), facing helper, and visited checkmark badge.
- `src/game/scenes/TitleScene.ts` — Sunny Silicon Valley backdrop, Male/Female animated avatar toggle, and **"Enter Silicon Valley"** button.
- `src/game/scenes/HudScene.ts` — Top HUD bar displaying current Valley zone name and `Founders Met: X / 7`.
- `src/game/scenes/BootScene.ts` *(edit)* — Also generates character sprites, loads `startups.json`, and routes to `TitleScene`.
- `src/game/scenes/WorldScene.ts` *(edit)* — Spawns chosen player avatar, attaches smooth camera follow, instantiates 7 `FounderNpc`s from JSON, wires click-to-move + click-on-NPC pathing, `y`-depth sorting, and zone-tracking events.

### Dependencies
- Milestone 1 complete.

### Manual Verification Checks
- [ ] Title screen loads cleanly; selecting Male vs Female highlights the active avatar and spawns the matching pixel sprite in `WorldScene`.
- [ ] WASD and Arrow keys move smoothly in all 4 directions with crisp animations; player cannot clip through buildings, props, NPCs, or map borders.
- [ ] Clicking across an obstacle (e.g., behind a patio table or around a building corner) smoothly routes the player via A* without snagging; pressing any movement key immediately cancels the path.
- [ ] All 7 biotech founders appear in their stage-appropriate spots with readable labels; walking near any founder displays `"Press E or Click to talk"`.
- [ ] Walking across zones updates the top HUD zone name accurately (`Palo Alto Coffee Patio`, `Startup Garage & Bio-Co-working Hub`, `Sand Hill Road Office Strip`, `Bay Area Streets`).
- [ ] Editing a company name in `public/data/startups.json` and reloading updates the in-world label with zero code changes.

---

## Milestone 3: Camera Zoom-In State Machine, Vignette & Startup Info Card Overlay

**Goal:** Implement the smooth camera zoom-in / left-shifted framing state machine, world dimming/vignette layer, and the right-side HTML/DOM panel showing the complete Startup Info Card and interactive Chat Box shell (with fresh greetings and clickable starter questions wired to the UI).

### Files to Create / Edit
- `src/game/scenes/WorldScene.ts` *(edit)* — Add `EXPLORING → ZOOMING_IN → CONVERSING → ZOOMING_OUT` state machine, left-shifted camera zoom math (`2.5× → 4.5×`), depth-layered dim/vignette backdrop keeping player & founder bright, character face-each-other logic, input locking, and window resize recalibration.
- `src/game/scenes/HudScene.ts` *(edit)* — Hide HUD cleanly during `CONVERSING`, increment `Founders Met (X/7)` on first conversation with each founder, and update NPC visited badge.
- `src/ui/ConversationOverlay.ts` — Vanilla TypeScript DOM controller building and managing the right-side panel: Startup Info Card (all 7 required fields + color-coded stage badge), Chat Box header (founder name, status pill, `"Back to World"` button), fresh greeting rendering, clickable starter question chips, input box + Send button, and `Escape` key handler.
- `src/styles/main.css` *(edit)* — Crisp pixel-accented styling for the right-side DOM panel, Startup Info Card grid, stage badges, chat bubbles, starter chips, and responsive desktop viewport behavior (`1280×720` and wider).
- `src/main.ts` *(edit)* — Instantiates `ConversationOverlay` and connects it to `gameEvents`.

### Dependencies
- Milestone 2 complete.

### Manual Verification Checks
- [ ] Pressing `E` near a founder (or clicking a founder from across the street so the player walks over first) smoothly zooms the camera in (~450ms) and frames the player + founder clearly on the left ~40% of the screen.
- [ ] The surrounding Silicon Valley map smoothly dims while the player and conversing founder remain brightly lit and facing each other.
- [ ] The right-side DOM panel displays all Startup Info Card fields (company name, one-line pitch, industry, Valley spot, stage, team size, key problem) with zero overflow or clipping.
- [ ] Pressing `Escape` or clicking `"Back to World"` closes the overlay, removes the dim layer, smoothly zooms back out, and restores WASD/Arrow/click movement immediately.
- [ ] Typing `W`, `A`, `S`, `D`, `E`, or `Space` inside the chat input does not move the player or re-trigger interactions.
- [ ] Returning to a founder later starts with a fresh greeting, shows the visited checkmark on the NPC, and does not double-count `Founders Met`.

---

## Milestone 4: Live AI Chat Proxy, Offline Fallback & End-to-End Polish

**Goal:** Wire the live OpenAI-compatible LLM chat proxy via Vite server middleware (`.env`-driven), build the smart Offline Mode responder, add the `Live AI / Offline Mode` header badge, and perform full end-to-end verification and polish.

### Files to Create / Edit
- `server/chatProxyPlugin.ts` — Vite server middleware exposing `GET /api/chat/status` (reports whether `LLM_API_KEY` is configured) and `POST /api/chat` (reads `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` from `.env`, calls OpenAI-compatible `/v1/chat/completions` with a 12s timeout, returns clean JSON reply or error status).
- `vite.config.ts` *(edit)* — Loads `.env` and registers `chatProxyPlugin()`.
- `src/chat/offlineResponder.ts` — Deterministic offline chat handler: exact starter-question answers, keyword/topic rule scoring, structured startup-brief matching, and graceful in-character fallback.
- `src/chat/chatService.ts` — Orchestrates status check, `/api/chat` requests, loading state, automatic seamless failover to `offlineResponder` if unconfigured or on API error, and status badge updates (`Live AI` vs `Offline Mode`).
- `src/ui/ConversationOverlay.ts` *(edit)* — Connects starter chips & free-text submit to `chatService`, shows typing indicator during replies, auto-scrolls message list, and updates the `Live AI / Offline Mode` badge dynamically.
- `README.md` — Concise setup, controls, `.env` Live AI configuration, and `public/data/startups.json` customization guide.

### Dependencies
- Milestone 3 complete.

### Manual Verification Checks
- [ ] **Offline Mode (No `.env`):** Starting `npm run dev` without `LLM_API_KEY` displays the `Offline Mode` badge; clicking every starter question and asking custom questions (e.g., *"How do you make money?"*, *"What's your team size?"*, *"Tell me about your science"*) produces coherent, in-character biotech founder answers for all 7 startups.
- [ ] **Live AI Mode (With `.env`):** Setting `LLM_API_KEY` (+ optional `LLM_BASE_URL` / `LLM_MODEL`) in `.env` switches the badge to `Live AI`, routes requests through `/api/chat`, and returns grounded in-character LLM responses without exposing the API key in browser DevTools or bundles.
- [ ] **Graceful Failover:** Providing an invalid API key or unreachable `LLM_BASE_URL` automatically falls back to `Offline Mode` with a valid in-character response and zero unhandled exceptions.
- [ ] **Full Playthrough:** Select Male or Female → explore all 4 zones → talk to all 7 biotech founders (`Founders Met: 7 / 7`) → test `Esc`, `"Back to World"`, window resize during zoom, and `npm run build` + `npm run typecheck` passing cleanly.

---

## Milestone 5: Vercel Production Deployment & Mobile / Touch Support

**Goal:** Make the game production-deployable on Vercel (with live serverless `/api/chat` and `/api/chat/status` endpoints sharing the proxy core) and smoothly playable on phones and tablets via tap-to-walk, responsive HUD/Title scaling, and a stacked mobile conversation layout.

### Files to Create / Edit
- `server/chatCore.ts` — Extract shared chat proxy logic (config parsing, strict request validation, OpenAI-compatible completions, multi-model fallback, timeouts, sanitized error handling) out of `server/chatProxyPlugin.ts` so Vite dev/preview and Vercel serverless functions share one implementation.
- `server/chatProxyPlugin.ts` *(edit)* — Thin Vite `configureServer` / `configurePreviewServer` wrapper delegating to `server/chatCore.ts`.
- `api/chat/status.ts` — Vercel Serverless Function exposing `GET /api/chat/status` via `server/chatCore.ts` and `process.env`.
- `api/chat.ts` — Vercel Serverless Function exposing `POST /api/chat` via `server/chatCore.ts` and `process.env` (handling both pre-parsed `req.body` and raw streams).
- `vercel.json` — Vercel config setting Vite build/output defaults and `maxDuration: 30` on `api/chat.ts`.
- `tsconfig.json` *(edit)* — Add `"api"` to `"include"` so `npm run typecheck` validates serverless functions.
- `index.html` *(edit)* — Add `viewport-fit=cover` to the viewport meta tag.
- `src/game/scenes/TitleScene.ts` *(edit)* — Scale layout by both width and height (`Math.min(1, width / LAYOUT_WIDTH, height / LAYOUT_HEIGHT)`) so portrait phones never clip horizontally, and show touch-friendly helper copy on coarse pointers.
- `src/game/scenes/HudScene.ts` *(edit)* — Responsive compact/stacked HUD layout on narrow screens (`< 640px`) with safe-area top padding so zone name and `Founders Met` pills never collide.
- `src/game/entities/FounderNpc.ts` *(edit)* — Use `"Tap to talk"` cue on coarse pointers and slightly expand interactive tap bounds for touch ergonomics.
- `src/game/scenes/WorldScene.ts` *(edit)* — Ensure touch taps reliably trigger A* walk-to-point and walk-to-founder; update `conversationView()` to frame speakers centered in the **top ~32%** on narrow/portrait viewports (`< 820px`) and left-shifted on desktop (`>= 820px`), recalibrating live on resize/orientation change.
- `src/ui/ConversationOverlay.ts` *(edit)* — Skip auto-focusing `#chat-input` on open for coarse-pointer touch devices (preventing instant virtual-keyboard popup), and add a clean collapsible Startup Info Card toggle on compact/mobile viewports so chat stays spacious while typing.
- `src/styles/main.css` *(edit)* — Add `touch-action: none` on `#phaser-container` / canvas, `100dvh` + `env(safe-area-inset-*)` sizing, stacked bottom-sheet `.conversation` layout at `@media (max-width: 819px)`, compact collapsible Info Card styling, and comfortable touch targets (`>= 40px`) for buttons and starter chips.
- `README.md` *(edit)* — Add a **Deploying to Vercel** section (connecting GitHub repo, setting `LLM_API_KEY` / `LLM_BASE_URL` / `LLM_MODEL` / `LLM_FALLBACK_MODELS`, Offline Mode behavior when unset) and note touch/mobile controls.

### Dependencies
- Milestone 4 complete.

### Manual Verification Checks
- [ ] `npm run typecheck` and `npm run build` succeed cleanly (covering `src/`, `server/`, and `api/`), and `dist/` contains zero server secrets or proxy code.
- [ ] **Local Parity:** `npm run dev` and `npm run preview` continue serving `GET /api/chat/status` and `POST /api/chat` identically via the shared `server/chatCore.ts`.
- [ ] **Vercel Serverless Handlers:** Verified with `vercel dev` or unit/smoke test (and after deploying to Vercel): `GET /api/chat/status` returns `{ mode: "live" | "offline" }`, `POST /api/chat` returns grounded AI replies when `LLM_API_KEY` is set in Vercel env vars, and falls back gracefully to Offline Mode when unset.
- [ ] **Mobile Portrait (`390×844` & `360×740`) + Orientation Flip:**
  - Title screen logo, Male/Female cards, and button fit cleanly with zero horizontal overflow.
  - Top HUD zone pill and `Founders Met` counter never overlap.
  - Tapping the map walks smoothly around obstacles via A* without scrolling/zooming the page; tapping a founder walks up and opens the conversation.
  - Conversation zooms in with player & founder centered cleanly in the top ~32%, bottom sheet shows collapsible Startup Info Card + chat without auto-popping the keyboard, and focusing the input keeps the send bar usable above the mobile keyboard.
- [ ] **Desktop Regression Check (`1280×720+`):** Left-shifted camera zoom, right-side overlay, WASD/Arrows, `E`/`Space`, `Esc`, and auto-focus on desktop remain completely intact.

---

## Milestone 6: Riyadh Biotech District & Dual-City Travel (All English)

**Goal:** Refactor map/data loading to support multiple cities, build the dedicated `60×40` Riyadh pixel-art biotech district with 7 real Saudi biotech organizations in `public/data/riyadh-startups.json`, and wire seamless dual-city selection on the Title Screen plus in-world flight travel via both the HUD button and interactive transit stops.

### Files to Create / Edit
- `public/data/riyadh-startups.json` — Curated English dataset for 7 real Riyadh/Saudi biotech organizations (*Nuqta Genomics*, *Nawah Scientific*, *Biotech Innovations (BIC)*, *Novo Genomics*, *Genalive*, *SaudiVax*, *Lifera*), each with an original fictional spokesperson NPC, accurate public mission brief, stage, greeting, Live AI `systemPrompt`, 2–3 starter Q&As, offline keyword rules, and in-character fallback.
- `src/types/startup.ts` *(edit)* — Add `CityId` (`'silicon_valley' | 'riyadh'`), Riyadh `ZoneId` values (`'olaya_cafe' | 'kacst_garage' | 'kafd_strip' | 'king_fahd_metro'`), and real-world `StartupStage` values (`'Early Stage' | 'Growth' | 'National Anchor' | 'Foundation'`).
- `src/game/map/cityMap.ts` — Shared `CityMapDefinition` interface, transit stop spec, walkability factory, and city registry (`getCityMap(cityId)`).
- `src/game/map/valleyMapData.ts` *(edit)* — Export Silicon Valley as a `CityMapDefinition` including the interactive Caltrain / Airport Shuttle transit stop.
- `src/game/map/riyadhMapData.ts` — Dedicated `60×40` Riyadh map definition (Al Olaya / Diriyah Café Courtyard, KACST & The Garage Bio-Innovation Hub, KAFD Biotech Strip, King Fahd Blvd & Riyadh Metro Plaza + interactive Riyadh Metro / Airport Shuttle stop).
- `src/game/art/palette.ts`, `src/game/art/tilesetGenerator.ts`, `src/game/art/propGenerator.ts`, `src/game/art/spriteGenerator.ts` *(edit)* — Add sunlit Riyadh desert-modern palette tokens, Najdi sandstone & KAFD faceted glass tiles, date palms, Arabic coffee stand, Riyadh food truck, Riyadh Metro car, Airport Shuttle sign, and 7 Riyadh representative NPC sprite variants (thobe/ghutra, abaya/business attire, lab coats).
- `src/game/map/valleyRenderer.ts` *(edit)* — Render any `CityMapDefinition` polymorphically (ground, buildings, shadows, props, tabletops, wall decor).
- `src/data/startupLoader.ts` *(edit)* — Load and validate both `/data/startups.json` (against Silicon Valley walkability) and `/data/riyadh-startups.json` (against Riyadh walkability) cleanly per city.
- `src/game/entities/TransitStop.ts` — Interactive transit zone/sign entity (Caltrain Airport Shuttle ↔ Riyadh Metro Airport Shuttle) with proximity/tap prompt (`Press E or Click to fly to Riyadh` / `Tap to fly to Silicon Valley`).
- `src/game/scenes/TravelScene.ts` — Crisp ~1s pixel-art flight banner transition (`Flying to Riyadh...` / `Flying to Silicon Valley...`) between cities.
- `src/game/scenes/BootScene.ts` *(edit)* — Load startup rosters for both cities into `registry` and initialize per-city visited session state (`visitedByCity`).
- `src/game/scenes/TitleScene.ts` *(edit)* — Add a `Silicon Valley` / `Riyadh` destination toggle alongside Male/Female avatar selection, live-updating the sunny pixel backdrop preview (responsive on both desktop and mobile).
- `src/game/scenes/WorldScene.ts` *(edit)* — Accept `cityId`, render active `CityMapDefinition` + its 7 organizations + `TransitStop`, persist visited IDs in `registry` across flights, and launch `TravelScene` when triggered from the HUD or transit stop.
- `src/game/scenes/HudScene.ts` *(edit)* — Show active city + zone name, per-city `Met X / 7` counter, and a clickable/tappable **`Fly to [Other City]`** button (showing total `X / 14` progress, responsive on mobile).
- `src/ui/ConversationOverlay.ts` & `src/styles/main.css` *(edit)* — Dynamically render `Valley spot` vs. `Riyadh spot`, style the new stage pills (`Early Stage`, `Growth`, `National Anchor`, `Foundation`), and pass city context cleanly into `chatService` / `offlineResponder`.
- `src/chat/offlineResponder.ts` *(edit)* — Ensure global topic matchers support Riyadh-specific terms (e.g., Vision 2030, SFDA, KAFD, KACST, Riyadh, genomics, biomanufacturing) cleanly alongside Silicon Valley terms.
- `README.md` *(edit)* — Document both Silicon Valley and Riyadh exploration, dual-city travel, and customizing `public/data/riyadh-startups.json`.

### Dependencies
- Milestone 5 complete (so Riyadh inherits Vercel deployment and mobile/touch layouts automatically).

### Manual Verification Checks
- [ ] `npm run typecheck` and `npm run build` pass cleanly with zero TypeScript errors or console warnings across both cities' JSON datasets.
- [ ] **Title Screen City Picker:** Toggling between **Silicon Valley** and **Riyadh** updates the live pixel backdrop immediately and spawns the chosen Male/Female avatar in the selected city (on both desktop `1280×720` and mobile `390×844`).
- [ ] **Riyadh District & 7 Organizations:** All 4 Riyadh zones render crisply with accurate collisions and A* pathing; all 7 real organizations (*Nuqta Genomics*, *Nawah Scientific*, *BIC*, *Novo Genomics*, *Genalive*, *SaudiVax*, *Lifera*) spawn in their assigned zones with distinct sprites, accurate stage pills, `Riyadh spot` Info Card label, and grounded Live AI + Offline Mode Q&A in English.
- [ ] **Dual-City Flight Travel & State Persistence:** Flying Silicon Valley → Riyadh → Silicon Valley via both the HUD `Fly to ...` button and the interactive transit stop plays the ~1s flight banner, preserves avatar gender and visited checkmarks/counts in both cities (`X / 7` per city, `X / 14` combined), and locks/unlocks input cleanly without camera glitches.
- [ ] **Regression Check:** Silicon Valley map, all 7 original Silicon Valley startups, Vercel `/api/chat` proxy, and mobile stacked conversation layout all continue working without regressions.
