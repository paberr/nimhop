import type { Action, TraceEntry } from '@nimhop/shared';

export class InputManager {
  private trace: TraceEntry[] = [];
  private pendingAction: Action | null = null;
  private touchStartX = 0;
  private touchStartY = 0;
  private enabled = false;

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.handleTouchEnd = this.handleTouchEnd.bind(this);
  }

  start(): void {
    this.trace = [];
    this.pendingAction = null;
    this.enabled = true;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    window.addEventListener('touchend', this.handleTouchEnd);
  }

  stop(): void {
    this.enabled = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('touchstart', this.handleTouchStart);
    window.removeEventListener('touchend', this.handleTouchEnd);
  }

  /** Consume the pending action (called once per tick) */
  consumeAction(): Action | null {
    const action = this.pendingAction;
    this.pendingAction = null;
    return action;
  }

  /** Record an accepted action in the trace */
  recordAction(tick: number, action: Action): void {
    this.trace.push({ tick, action });
  }

  getTrace(): TraceEntry[] {
    return this.trace;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (!this.enabled) return;
    const action = keyToAction(e.key);
    if (action) {
      e.preventDefault();
      this.pendingAction = action;
    }
  }

  private handleTouchStart(e: TouchEvent): void {
    if (!this.enabled) return;
    e.preventDefault();
    const touch = e.touches[0];
    this.touchStartX = touch.clientX;
    this.touchStartY = touch.clientY;
  }

  private handleTouchEnd(e: TouchEvent): void {
    if (!this.enabled) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - this.touchStartX;
    const dy = touch.clientY - this.touchStartY;
    const MIN_SWIPE = 30;

    if (Math.abs(dx) < MIN_SWIPE && Math.abs(dy) < MIN_SWIPE) {
      // Tap = move up
      this.pendingAction = 'up';
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      this.pendingAction = dx > 0 ? 'right' : 'left';
    } else {
      this.pendingAction = dy < 0 ? 'up' : 'down';
    }
  }
}

function keyToAction(key: string): Action | null {
  switch (key) {
    case 'ArrowUp': case 'w': case 'W': return 'up';
    case 'ArrowDown': case 's': case 'S': return 'down';
    case 'ArrowLeft': case 'a': case 'A': return 'left';
    case 'ArrowRight': case 'd': case 'D': return 'right';
    default: return null;
  }
}
