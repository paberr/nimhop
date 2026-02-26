import type { ScoreEntry } from '@nimhop/shared';

const MAX_ENTRIES = 100;

class Leaderboard {
  private entries: ScoreEntry[] = [];

  add(name: string, score: number, level: number): void {
    this.entries.push({
      name,
      score,
      level,
      timestamp: Date.now(),
    });

    // Sort descending by score
    this.entries.sort((a, b) => b.score - a.score);

    // Keep top N
    if (this.entries.length > MAX_ENTRIES) {
      this.entries.length = MAX_ENTRIES;
    }
  }

  getTop(n = 10): ScoreEntry[] {
    return this.entries.slice(0, n);
  }
}

export const leaderboard = new Leaderboard();
