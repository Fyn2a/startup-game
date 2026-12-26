// Kept apart from config.ts, which imports the scenes, so that scenes and map
// data can use these values without a circular import.
export const TILE_SIZE = 16;
export const WORLD_COLS = 60;
export const WORLD_ROWS = 40;
export const WORLD_WIDTH = WORLD_COLS * TILE_SIZE;
export const WORLD_HEIGHT = WORLD_ROWS * TILE_SIZE;

export const EXPLORE_ZOOM = 2.5;
export const CONVERSATION_ZOOM = 4.5;

/** Narrower screens stack the conversation: speakers on top, panel below. Matches the media queries in main.css. */
export const STACKED_BELOW = 820;

/**
 * Camera offset in world pixels. At 2.5x zoom every other art pixel's edge
 * falls exactly on a screen pixel's centre, and rounding error then picks a
 * side at random, leaving visible tears. This makes the choice consistent.
 */
export const CAMERA_NUDGE = 0.05;

/** Render order. Upright props sort by their ground line on top of DEPTH.ySort. */
export const DEPTH = {
  ground: 0,
  shadow: 1,
  buildings: 2,
  wallDecor: 3,
  marker: 4,
  ySort: 10,
  labels: 5_000,
  /** Conversation backdrop: darkens everything above, but not the two speakers. */
  dim: 10_000,
  speakers: 10_010,
} as const;
