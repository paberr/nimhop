import { GameEngine, TICK_MS } from '@nimhop/shared';
import { Renderer } from './renderer.js';
import { InputManager } from './input.js';
import { HUD } from './hud.js';
import { startSession, submitTrace } from './api.js';
import './style.css';

type GamePhase = 'start' | 'playing' | 'gameover';

class Game {
  private canvas: HTMLCanvasElement;
  private renderer: Renderer;
  private input: InputManager;
  private hud: HUD;
  private engine!: GameEngine;
  private phase: GamePhase = 'start';
  private sessionId = '';
  private seed = 0;
  private accumulator = 0;
  private lastTime = 0;
  private animFrame = 0;
  private verified?: boolean;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new Renderer(this.canvas);
    this.input = new InputManager();
    this.hud = new HUD();

    this.showStartScreen();
    this.loop = this.loop.bind(this);
    this.animFrame = requestAnimationFrame(this.loop);
  }

  private showStartScreen(): void {
    this.phase = 'start';
    document.getElementById('hud')!.style.display = 'none';

    const handler = (e: Event) => {
      e.preventDefault();
      window.removeEventListener('keydown', handler);
      window.removeEventListener('touchstart', handler);
      this.startGame();
    };
    window.addEventListener('keydown', handler);
    window.addEventListener('touchstart', handler);
  }

  private async startGame(): Promise<void> {
    // Get session from server, or use local seed
    try {
      const session = await startSession();
      this.sessionId = session.sessionId;
      this.seed = session.seed;
    } catch {
      // Offline mode: random seed
      this.seed = (Math.random() * 0xFFFFFFFF) >>> 0;
      this.sessionId = '';
    }

    this.engine = new GameEngine(this.seed);
    this.input.start();
    this.phase = 'playing';
    this.accumulator = 0;
    this.lastTime = performance.now();
    this.verified = undefined;
    document.getElementById('hud')!.style.display = 'flex';
  }

  private loop(now: number): void {
    if (this.phase === 'start') {
      this.renderer.renderStartScreen();
      this.animFrame = requestAnimationFrame(this.loop);
      return;
    }

    if (this.phase === 'playing') {
      const dt = Math.min(now - this.lastTime, 200); // cap large gaps
      this.lastTime = now;
      this.accumulator += dt;

      while (this.accumulator >= TICK_MS) {
        this.accumulator -= TICK_MS;

        // Process input
        const action = this.input.consumeAction();
        if (action) {
          const accepted = this.engine.applyAction(action);
          if (accepted) {
            this.input.recordAction(this.engine.state.tick, action);
          }
        }
        this.engine.tick();

        if (this.engine.state.gameOver) {
          this.onGameOver();
          break;
        }
      }

      // Render
      this.renderer.render(this.engine.state);
      this.hud.update(
        this.engine.state.score,
        this.engine.state.player.lives,
        this.engine.state.level,
      );
    }

    if (this.phase === 'gameover') {
      this.renderer.render(this.engine.state);
      this.renderer.renderGameOver(this.engine.state.score, this.verified);
    }

    this.animFrame = requestAnimationFrame(this.loop);
  }

  private async onGameOver(): Promise<void> {
    this.phase = 'gameover';
    this.input.stop();
    const trace = this.input.getTrace();
    const score = this.engine.state.score;

    // Submit trace for verification
    if (this.sessionId) {
      try {
        const gameOverTick = this.engine.state.tick;
        const result = await submitTrace(this.sessionId, trace, score, 'Player', gameOverTick);
        this.verified = result.valid;
      } catch {
        this.verified = undefined;
      }
    }

    // Wait for restart
    const handler = (e: Event) => {
      e.preventDefault();
      window.removeEventListener('keydown', handler);
      window.removeEventListener('touchstart', handler);
      this.showStartScreen();
    };
    // Small delay before allowing restart
    setTimeout(() => {
      window.addEventListener('keydown', handler);
      window.addEventListener('touchstart', handler);
    }, 500);
  }
}

// Init
new Game();
