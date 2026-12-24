# Milestone Build Plan (PLAN.md)
## Silicon Valley Biotech Explorer

Implementation is broken into **4 small, testable milestones**. Each milestone ends in a runnable browser build with clear manual verification checks before moving to the next.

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
