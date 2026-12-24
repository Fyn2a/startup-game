# Product Requirements Document (PRD)
## Silicon Valley Biotech Explorer (working title: *Valley Bio Walk*)

---

## 1. Project Summary

**Silicon Valley Biotech Explorer** is a playable, browser-based 2D pixel-art exploration game built with **Phaser 3 (2D)**, **TypeScript**, **Vite**, and a crisp **HTML/CSS DOM overlay**. Players choose a Male or Female pixel-art avatar and stroll through a sunny, walkable slice of Silicon Valley—from a Palo Alto coffee patio and a hardware/wet-lab startup garage to a sleek Sand Hill Road office strip—meeting **7 original, playful biotech startup founders** positioned in locations matching their company stage.

Approaching a founder prompts a focused 1-on-1 conversation: the Phaser camera smoothly zooms in to frame the player and founder on the left side of the viewport while dimming the surroundings, and a sharp right-side DOM panel displays the startup's **Info Card** alongside a **Live Q&A Chat Box**. Chat is powered by a local OpenAI-compatible LLM proxy (`.env`-configured) with a seamless, zero-config **Offline Mode** fallback so the game always works out of the box.

---

## 2. Target Player Experience

- **First 10 Seconds (Zero-Friction Entry):** The player lands on a bright pixel-art title screen, picks either the Male or Female avatar with a single click, and clicks **"Enter Silicon Valley"**—no forms, accounts, or tutorials required.
- **Exploration Feel:** Moving around the sunny Bay Area neighborhood feels responsive and tactile via **WASD / Arrow keys** or **click-to-move** (with grid pathfinding around tables, planters, and buildings). A subtle top HUD shows the current Silicon Valley zone and a `Founders Met (X/7)` counter so the player always has a light sense of place and discovery.
- **Visual Storytelling:** Company maturity is communicated spatially through pixel art—bootstrapped founders tinker beside microscopes in a garage or pitch over espresso on a sunny patio, Seed teams cluster in a bio-co-working hub and food truck corner, and Series A/B companies occupy brick-and-glass storefronts along Sand Hill Road.
- **Focused Founder Conversations:** Walking near a founder reveals a crisp interaction cue (`Press E or Click to talk`). Starting a chat smoothly glides and zooms the camera into an intimate side-by-side frame, lets the player scan the startup's vitals at a glance, and immediately ask starter or custom questions in plain English.

---

## 3. User Stories

| ID | As a... | I want to... | So that... |
| :--- | :--- | :--- | :--- |
| **US-1** | Player | Choose a Male or Female pixel-art avatar on the title screen and enter immediately | I feel represented in the world with zero onboarding friction. |
| **US-2** | Player | Move smoothly in 4 directions using WASD, Arrow keys, or click-to-move | I can explore comfortably with keyboard or mouse without snagging on obstacles. |
| **US-3** | Player | Explore distinct, recognizable Silicon Valley spots with subtle biotech touches | The world feels authentic, sunny, and fun to walk through. |
| **US-4** | Player | See which zone I'm in and how many of the 7 founders I've talked to | I know where I am and can tell which founders I haven't met yet. |
| **US-5** | Player | See an interaction prompt when near a founder and smoothly zoom into a 1-on-1 view | Starting a conversation feels cinematic and keeps both characters visible. |
| **US-6** | Player | Read a clean Startup Info Card while zoomed in | I immediately understand the biotech company's pitch, stage, team size, and core problem. |
| **US-7** | Player | Click starter questions or type my own custom questions to the founder | I can naturally explore their business model, science, and Valley journey. |
| **US-8** | Player | Still have meaningful founder Q&A even without an API key configured | The game is 100% playable offline or in demos without setup failures. |
| **US-9** | Player | Press `Escape` or click **"Back to World"** to smoothly zoom back out | I can seamlessly resume walking around Silicon Valley. |
| **US-10** | Game Creator | Edit startup profiles, positions, prompts, and offline responses in a standalone JSON file | I can add, modify, or replace startups without touching Phaser scene code. |

---

## 4. Functional Requirements

### FR-1: Phaser 2D Engine & Pixel-Art Rendering
- **FR-1.1:** Render the world using Phaser 3 (2D) configured for crisp nearest-neighbor scaling (`pixelArt: true`, `antialias: false`, `roundPixels: true`) so tiles, props, and sprites never blur on standard or high-DPI displays.
- **FR-1.2:** Generate all v1 pixel-art tiles, props, and character sprites procedurally at boot onto offscreen canvases using clean, semantic texture keys so external PNG spritesheets can replace them later without scene refactors.
- **FR-1.3:** Structure Phaser cleanly into dedicated scenes: `BootScene`, `TitleScene`, `WorldScene`, and `HudScene` (plus a decoupled DOM `ConversationOverlay` controller).

### FR-2: Sunny Silicon Valley Map & Zones
- **FR-2.1:** Provide a single, continuous, walkable sunny Silicon Valley neighborhood map featuring four clearly distinct zones connected by Bay Area streets:
  1. **Palo Alto Coffee Shop Patio:** Outdoor tables, laptops, espresso stand, planters/umbrellas.
  2. **Startup Garage & Bio-Co-working Hub:** Roll-up garage door, whiteboards, desks, beanbags, and subtle biotech prototype/wet-lab gear (lab benches, microscopes, sample flasks).
  3. **Sand Hill Road Office Strip:** Brick and glass storefronts, manicured trees, and sleek biotech signage.
  4. **Connecting Bay Area Streets:** Palm trees, painted crosswalks, bike racks, a food truck corner, and a commuter train (Caltrain) stop.
- **FR-2.2:** Enforce solid 2D collision boundaries for buildings, outdoor tables, espresso stand, lab benches, bike racks, trees, train platform barriers, map borders, and NPC footprints.

### FR-3: Title Screen & Avatar Selection
- **FR-3.1:** Display a pixel-art Title / Character Select screen before entering the world.
- **FR-3.2:** Allow instant selection between a **Male** and **Female** pixel-art character (with live sprite preview and selected highlight) and a prominent **"Enter Silicon Valley"** action (clickable or `Enter`/`Space`).
- **FR-3.3:** Pass the selected avatar key into `WorldScene` with no name-input friction.

### FR-4: Player Movement & Click-to-Move Pathfinding
- **FR-4.1:** Support smooth 4-directional movement via **WASD** and **Arrow keys**, with matching 4-directional walk animations and idle frames.
- **FR-4.2:** Support **click-to-move** on the Phaser canvas using lightweight grid A* pathfinding over the tile collision grid so the player navigates cleanly around buildings, tables, and props.
- **FR-4.3:** Clicking directly on a founder NPC pathfinds the player to an adjacent walkable tile, faces the founder, and automatically opens the conversation.
- **FR-4.4:** Pressing any movement key immediately cancels an active click-to-move path and hands control back to keyboard input.
- **FR-4.5:** Lock all world movement and click-to-move input while transitioning into, during, or transitioning out of a conversation.

### FR-5: Biotech Startup NPCs & Exploration HUD
- **FR-5.1:** Populate the map with **7 original, playful Silicon Valley biotech startups** loaded from `public/data/startups.json`, placed in zones matching their stage:
  - **2 Garage / Bootstrapped** (Startup Garage, Palo Alto Coffee Shop Patio)
  - **2 Seed** (Bio-Co-working Hub, Food Truck Corner)
  - **3 Series A+** (Sand Hill Road Brick & Glass Office Strip)
- **FR-5.2:** Display a subtle name/company label near each founder, an interaction cue (`Press E or Click to talk`) when the player enters proximity radius, and a visual **visited indicator** (e.g., crisp pixel checkmark badge) once the player has conversed with that founder during the session.
- **FR-5.3:** Render a minimal, non-intrusive top HUD bar showing:
  - Current Valley zone name (updates live as the player crosses zone boundaries).
  - Session progress counter: `Founders Met: X / 7`.

### FR-6: Camera Zoom-In & Conversation Transition
- **FR-6.1:** Triggering interaction (`E`, `Space`, or clicking a founder) starts a smooth Phaser camera tween (~450ms ease-out) that zooms in (`2.5x`–`3x` relative zoom) and frames the player + founder pair inside the **left ~40%** of the viewport.
- **FR-6.2:** During zoom-in, both characters turn to face each other, and a smooth dark vignette/dim overlay softens the rest of the world while keeping the player and founder brightly legible.
- **FR-6.3:** Once zoomed in, reveal the right-side HTML/DOM conversation panel (~55% viewport width).
- **FR-6.4:** Pressing `Escape` or clicking **"Back to World"** dismisses the DOM overlay, fades the dim/vignette out, smoothly tweens the camera back to default follow zoom, and restores player movement.

### FR-7: Startup Info Card & Live Q&A Chat Overlay
- **FR-7.1:** Render a crisp, pixel-inspired HTML/DOM panel on the right side of the screen containing:
  - **Startup Info Card (Top):** Company name, one-line pitch, industry, Valley spot, stage badge (`Garage/Bootstrapped`, `Seed`, `Series A`, `Series B`), team size, and key problem they solve.
  - **Interactive Chat Box (Bottom):**
    - Header showing founder name/role, **"Back to World"** button, and a subtle status badge (`Live AI` or `Offline Mode`).
    - Scrollable message list starting with a **fresh greeting** every time a conversation opens (no persisted chat history).
    - **2–3 clickable starter question chips** specific to the startup (e.g., *"Why did you start this in the Valley?"*, *"How do you make money?"*, *"What's your biggest challenge?"*).
    - Free-text input box + Send button (submits on `Enter`, disabled during in-flight reply with a subtle typing indicator).
- **FR-7.2:** Support live LLM answers via a thin local Vite dev server proxy (`/api/chat`) reading `LLM_API_KEY`, `LLM_BASE_URL`, and `LLM_MODEL` from `.env` and forwarding OpenAI-compatible `/v1/chat/completions` requests using the startup's `systemPrompt` and structured brief.
- **FR-7.3:** Automatically detect when no API key is configured—or when an upstream request fails/times out—and seamlessly respond via a deterministic **Offline Mode** handler (exact starter-question answers + keyword/topic matching + in-character fallback grounded in the startup's JSON data).

### FR-8: Data-Driven Startup Configuration
- **FR-8.1:** Store all 7 startups in `public/data/startups.json`, decoupled from Phaser scene code.
- **FR-8.2:** Validate the loaded JSON at boot with clear console error reporting if fields are missing or malformed.

---

## 5. Non-Goals for v1

To keep v1 focused, polished, and shippable in four clean milestones, the following are explicitly **out of scope** for v1:
- **No mobile/touch virtual joystick or portrait phone layout** (desktop-first browser experience).
- **No persistent save state or `localStorage` chat history** (each founder conversation starts fresh; `Founders Met` resets on page reload).
- **No ambient environmental animations or audio** (no moving Caltrain, coffee steam particles, wandering NPC patrols, background music, or Web Audio SFX).
- **No collectible Startup Directory modal or minimap** (top HUD zone name + `Founders Met` counter is sufficient for v1).
- **No production cloud backend, user accounts, or database** (local Vite dev proxy + offline fallback only).
- **No external Tiled `.tmj` editor pipeline or third-party sprite packs** (v1 uses procedural pixel-art generation with PNG-ready texture keys).

---

## 6. Acceptance Criteria

| Feature Area | Acceptance Criteria (Verifiable) |
| :--- | :--- |
| **Pixel-Art Visuals** | Canvas scales cleanly on 1x and 2x DPI displays with zero bilinear blur; all 4 Silicon Valley zones (Coffee Patio, Startup Garage & Bio-Co-working Hub, Sand Hill Road Office Strip, Connecting Streets w/ Food Truck & Caltrain Stop) are clearly identifiable with subtle biotech props. |
| **Title & Avatar Select** | Opening the app shows the Title screen; toggling Male/Female visibly updates the highlighted preview; clicking "Enter Silicon Valley" spawns the matching sprite in `WorldScene`. |
| **Movement & Collision** | WASD and Arrow keys move smoothly in 4 directions with walk animations; player cannot pass through buildings, props, NPCs, or world borders; clicking any walkable tile routes around obstacles via A*; clicking an NPC walks adjacent and triggers dialogue; pressing a movement key cancels active click-to-move. |
| **NPCs & HUD** | All 7 biotech startups spawn from `public/data/startups.json` in stage-appropriate spots; top HUD updates zone name dynamically as the player moves; talking to a founder increments `Founders Met (X/7)` once per unique founder and adds a visited indicator above that NPC. |
| **Camera Zoom & Framing** | Pressing `E` or clicking a nearby founder smoothly zooms the camera (~450ms), places the facing player+founder pair cleanly in the left ~40% of the viewport, dims the surroundings, and locks movement; `Esc` or "Back to World" smoothly restores default camera zoom and movement without input leaks. |
| **Info Card & Chat UI** | Right-side DOM panel displays all 7 required Info Card fields cleanly without clipping at 1280×720+; every conversation starts fresh with the founder's greeting and 2–3 clickable starter chips; custom text questions append properly and receive responses. |
| **AI Proxy & Offline Fallback** | With `.env` `LLM_API_KEY` set, `/api/chat` returns an in-character LLM reply and shows the `Live AI` badge (API key never appears in browser network/bundle); without `.env` or if the API errors, the game shows `Offline Mode` and answers both starter and custom questions accurately in character without crashing. |
| **Data Separation** | Editing a company name, pitch, or starter question in `public/data/startups.json` and reloading the browser reflects the change in both world labels and the conversation panel with zero TypeScript edits. |
