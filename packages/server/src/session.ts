import crypto from 'node:crypto';

interface StoredSession {
  seed: number;
  createdAt: number;
  consumed: boolean;
}

const SESSION_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

class SessionStore {
  private sessions = new Map<string, StoredSession>();

  create(): { sessionId: string; seed: number } {
    const sessionId = crypto.randomUUID();
    const seed = crypto.randomBytes(4).readUInt32BE(0);

    this.sessions.set(sessionId, {
      seed,
      createdAt: Date.now(),
      consumed: false,
    });

    // Cleanup old sessions periodically
    this.cleanup();

    return { sessionId, seed };
  }

  consume(sessionId: string): StoredSession | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    if (session.consumed) return null;
    if (Date.now() - session.createdAt > SESSION_EXPIRY_MS) {
      this.sessions.delete(sessionId);
      return null;
    }

    session.consumed = true;
    return session;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [id, session] of this.sessions) {
      if (now - session.createdAt > SESSION_EXPIRY_MS) {
        this.sessions.delete(id);
      }
    }
  }
}

export const sessionStore = new SessionStore();
