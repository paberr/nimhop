import type { GameState } from './types.js';
import {
  SCORE_PER_ROW,
  SCORE_PER_COIN,
  TIME_BONUS_BASE,
  LEVEL_MULTIPLIER,
  TIME_BONUS_TICKS,
} from './constants.js';

/** Calculate score from game state */
export function calculateScore(state: GameState): number {
  const rowScore = state.totalMaxRow * SCORE_PER_ROW;
  const coinScore = state.coinsCollected * SCORE_PER_COIN;

  // Time bonus: decreases linearly over TIME_BONUS_TICKS per level
  const levelTicks = state.tick - state.startTick;
  const timeRatio = Math.max(0, 1 - levelTicks / TIME_BONUS_TICKS);
  const timeBonus = Math.round(TIME_BONUS_BASE * timeRatio);

  // Level multiplier
  const multiplier = Math.pow(LEVEL_MULTIPLIER, state.level);

  return Math.round((rowScore + coinScore + timeBonus) * multiplier);
}
