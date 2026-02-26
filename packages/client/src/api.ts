import type { Session, VerifyResult, ScoreEntry, TraceEntry } from '@nimhop/shared';

const BASE = '/api';

export async function startSession(): Promise<Session> {
  const res = await fetch(`${BASE}/session`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to start session');
  return res.json();
}

export async function submitTrace(
  sessionId: string,
  trace: TraceEntry[],
  score: number,
  name: string,
  gameOverTick: number,
): Promise<VerifyResult> {
  const res = await fetch(`${BASE}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, trace: { entries: trace }, score, name, gameOverTick }),
  });
  if (!res.ok) throw new Error('Failed to verify trace');
  return res.json();
}

export async function getLeaderboard(): Promise<ScoreEntry[]> {
  const res = await fetch(`${BASE}/leaderboard`);
  if (!res.ok) throw new Error('Failed to fetch leaderboard');
  return res.json();
}
