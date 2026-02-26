import type { Trace } from '@nimhop/shared';
import { MOVE_COOLDOWN, MAX_GAME_TICKS } from '@nimhop/shared';

interface AnalysisResult {
  valid: boolean;
  reason?: string;
}

export function analyzeTrace(trace: Trace): AnalysisResult {
  const entries = trace.entries;

  if (entries.length === 0) {
    return { valid: true };
  }

  // Check max game duration
  const lastTick = entries[entries.length - 1].tick;
  if (lastTick > MAX_GAME_TICKS) {
    return { valid: false, reason: 'trace_too_long' };
  }

  // Check for inputs faster than move cooldown
  for (let i = 1; i < entries.length; i++) {
    const gap = entries[i].tick - entries[i - 1].tick;
    if (gap < MOVE_COOLDOWN) {
      return { valid: false, reason: 'inputs_too_fast' };
    }
  }

  // Check for bot-like timing (near-zero variance in 20+ consecutive inputs)
  if (entries.length >= 20) {
    const gaps: number[] = [];
    for (let i = 1; i < entries.length; i++) {
      gaps.push(entries[i].tick - entries[i - 1].tick);
    }

    // Check sliding windows of 20
    for (let start = 0; start <= gaps.length - 20; start++) {
      const window = gaps.slice(start, start + 20);
      const mean = window.reduce((a, b) => a + b, 0) / window.length;
      const variance = window.reduce((a, b) => a + (b - mean) ** 2, 0) / window.length;
      if (variance < 2.0) {
        return { valid: false, reason: 'bot_detected' };
      }
    }
  }

  return { valid: true };
}
