/** Grid dimensions */
export const COLS = 13;
export const ROWS = 15;

/** Tick rate */
export const TICKS_PER_SECOND = 20;
export const TICK_MS = 1000 / TICKS_PER_SECOND; // 50ms

/** Player move cooldown in ticks */
export const MOVE_COOLDOWN = 4; // 200ms

/** Fixed-point scale factor */
export const FP_SCALE = 256;

/** Lives */
export const INITIAL_LIVES = 3;

/** Scoring */
export const SCORE_PER_ROW = 10;
export const SCORE_PER_COIN = 50;
export const TIME_BONUS_BASE = 500;
export const LEVEL_MULTIPLIER = 1.5;

/** Level speed increase */
export const SPEED_INCREASE_PER_LEVEL = 0.15;

/** Lane layout (row indices, bottom to top) */
export const START_ROW = 0;
export const SAFE_ROW_1 = 1;
export const ROAD_ROWS = [2, 3, 4, 5, 6] as const;
export const SAFE_ROW_MID = 7;
export const RIVER_ROWS = [8, 9, 10, 11, 12] as const;
export const SAFE_ROW_TOP = 13;
export const GOAL_ROW = 14;

/** Max game duration in ticks (5 minutes) */
export const MAX_GAME_TICKS = TICKS_PER_SECOND * 60 * 5;

/** Nimiq colors */
export const COLORS = {
  NIMIQ_BLUE: '#1F2348',
  NIMIQ_GOLD: '#E9B213',
  NIMIQ_GREEN: '#21BCA5',
  NIMIQ_RED: '#D94432',
  NIMIQ_ORANGE: '#FC8702',
  BG_ROAD: '#2B1F4E',
  BG_RIVER: '#0E1A3A',
  BG_SAFE: '#1A2740',
  BG_GOAL: '#3D2E0A',
  BG_START: '#1A2740',
} as const;

/** Time bonus ticks threshold (60 seconds per level) */
export const TIME_BONUS_TICKS = TICKS_PER_SECOND * 60;
