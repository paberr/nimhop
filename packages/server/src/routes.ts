import { Hono } from 'hono';
import { sessionStore } from './session.js';
import { verifyTrace } from './verifier.js';
import { leaderboard } from './scores.js';

export const api = new Hono();

// Start a new game session
api.post('/session', (c) => {
  const session = sessionStore.create();
  return c.json(session);
});

// Verify a completed game trace
api.post('/verify', async (c) => {
  const body = await c.req.json();
  const { sessionId, trace, score, name, gameOverTick } = body;

  if (!sessionId || !trace || score === undefined || gameOverTick === undefined) {
    return c.json({ valid: false, verifiedScore: 0, reason: 'missing_fields' }, 400);
  }

  // Consume session (single-use)
  const session = sessionStore.consume(sessionId);
  if (!session) {
    return c.json({ valid: false, verifiedScore: 0, reason: 'invalid_session' }, 400);
  }

  const result = verifyTrace(session.seed, trace, score, name || 'Anonymous', gameOverTick);

  // Store valid scores
  if (result.valid) {
    leaderboard.add(name || 'Anonymous', result.verifiedScore, 0);
  }

  return c.json(result);
});

// Get leaderboard
api.get('/leaderboard', (c) => {
  return c.json(leaderboard.getTop(10));
});
