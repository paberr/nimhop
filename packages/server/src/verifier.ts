import { GameEngine } from '@nimhop/shared';
import type { Trace, VerifyResult } from '@nimhop/shared';
import { analyzeTrace } from './anti-cheat.js';

export function verifyTrace(
  seed: number,
  trace: Trace,
  claimedScore: number,
  name: string,
  gameOverTick: number,
): VerifyResult {
  // Anti-cheat behavioral analysis
  const cheatResult = analyzeTrace(trace);
  if (!cheatResult.valid) {
    return { valid: false, verifiedScore: 0, reason: cheatResult.reason };
  }

  // Re-simulate the game
  const engine = new GameEngine(seed);
  const finalState = engine.simulate(trace, gameOverTick);
  const verifiedScore = finalState.score;

  // Score mismatch check
  if (claimedScore !== verifiedScore) {
    return {
      valid: false,
      verifiedScore,
      reason: 'score_mismatch',
    };
  }

  return { valid: true, verifiedScore };
}
