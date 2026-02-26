import type {
  GameState, PlayerState, LaneState, Coin,
  Trace, Action, LaneConfig,
} from './types.js';
import { Mulberry32 } from './rng.js';
import { generateLanes } from './levels.js';
import { calculateScore } from './scoring.js';
import {
  COLS, ROWS, FP_SCALE,
  INITIAL_LIVES, MOVE_COOLDOWN,
  ROAD_ROWS, RIVER_ROWS, GOAL_ROW,
  MAX_GAME_TICKS, SCORE_PER_ROW,
} from './constants.js';

export class GameEngine {
  state: GameState;
  private rng: Mulberry32;
  private laneConfigs: LaneConfig[];

  constructor(seed: number) {
    this.rng = new Mulberry32(seed);
    this.laneConfigs = generateLanes(this.rng, 0);

    this.state = {
      tick: 0,
      player: {
        col: Math.floor(COLS / 2),
        row: 0,
        lives: INITIAL_LIVES,
        alive: true,
        moveCooldown: 0,
        carryX: 0,
      },
      lanes: this.laneConfigs.map(lc => ({
        type: lc.type,
        speed: lc.speed,
        direction: lc.direction,
        entities: lc.entities.map(e => ({ x: e.x, width: e.width, colorIndex: e.colorIndex })),
      })),
      coins: this.buildCoins(this.laneConfigs),
      level: 0,
      score: 0,
      maxRow: 0,
      totalMaxRow: 0,
      coinsCollected: 0,
      gameOver: false,
      levelComplete: false,
      startTick: 0,
    };
  }

  private buildCoins(configs: LaneConfig[]): Coin[] {
    const coins: Coin[] = [];
    for (let row = 0; row < configs.length; row++) {
      for (const col of configs[row].coins) {
        coins.push({ col, row, collected: false });
      }
    }
    return coins;
  }

  /** Simulate a full trace and return final state */
  simulate(trace: Trace, gameOverTick: number): GameState {
    // Build a map of tick → actions for fast lookup
    const actionMap = new Map<number, Action[]>();
    for (const entry of trace.entries) {
      const existing = actionMap.get(entry.tick);
      if (existing) {
        existing.push(entry.action);
      } else {
        actionMap.set(entry.tick, [entry.action]);
      }
    }

    const maxTick = gameOverTick;

    while (this.state.tick <= maxTick && !this.state.gameOver) {
      const actions = actionMap.get(this.state.tick);
      if (actions) {
        for (const action of actions) {
          this.applyAction(action);
        }
      }
      this.tick();
    }

    return this.state;
  }

  /** Apply a player action. Returns true if the action was accepted. */
  applyAction(action: Action): boolean {
    const p = this.state.player;
    if (!p.alive || p.moveCooldown > 0 || this.state.gameOver) return false;

    let newCol = p.col;
    let newRow = p.row;

    switch (action) {
      case 'up': newRow = Math.min(ROWS - 1, p.row + 1); break;
      case 'down': newRow = Math.max(0, p.row - 1); break;
      case 'left': newCol = Math.max(0, p.col - 1); break;
      case 'right': newCol = Math.min(COLS - 1, p.col + 1); break;
    }

    if (newCol !== p.col || newRow !== p.row) {
      p.col = newCol;
      p.row = newRow;
      p.moveCooldown = MOVE_COOLDOWN;
      p.carryX = 0;

      // Track max row
      if (p.row > this.state.maxRow) {
        this.state.maxRow = p.row;
      }
      if (p.row > this.state.totalMaxRow) {
        this.state.totalMaxRow = p.row;
      }
      return true;
    }
    return false;
  }

  /** Advance one tick */
  tick(): void {
    if (this.state.gameOver) return;

    const s = this.state;
    const p = s.player;

    // Decrement move cooldown
    if (p.moveCooldown > 0) {
      p.moveCooldown--;
    }

    // Move entities
    for (const lane of s.lanes) {
      if (lane.speed === 0) continue;
      const dir = lane.direction === 'right' ? 1 : -1;
      const delta = lane.speed * dir;

      for (const entity of lane.entities) {
        entity.x += delta;

        // Wrap around: grid is COLS wide in fixed-point
        const maxX = (COLS + 2) * FP_SCALE;
        const minX = -2 * FP_SCALE;

        if (entity.x > maxX) {
          entity.x -= (COLS + 4) * FP_SCALE;
        } else if (entity.x + entity.width * FP_SCALE < minX) {
          entity.x += (COLS + 4) * FP_SCALE;
        }
      }
    }

    // Check collisions only if player is alive
    if (p.alive) {
      this.checkCollisions();
      this.checkCoins();
      this.checkGoal();
    }

    // Update score
    s.score = calculateScore(s);

    s.tick++;

    // Max game duration
    if (s.tick >= MAX_GAME_TICKS) {
      s.gameOver = true;
    }
  }

  private checkCollisions(): void {
    const p = this.state.player;
    const row = p.row;
    const lane = this.state.lanes[row];

    if (lane.type === 'road') {
      // Check if player collides with any vehicle
      for (const entity of lane.entities) {
        if (this.entityOverlapsCol(entity, p.col)) {
          this.killPlayer();
          return;
        }
      }
    } else if (lane.type === 'river') {
      // Player must be on a log; if not, drown
      let onLog = false;
      for (const entity of lane.entities) {
        if (this.entityOverlapsCol(entity, p.col)) {
          onLog = true;
          // Carry player with log
          const dir = lane.direction === 'right' ? 1 : -1;
          p.carryX += lane.speed * dir;

          // When carry accumulates a full cell, shift player
          while (p.carryX >= FP_SCALE) {
            p.carryX -= FP_SCALE;
            p.col++;
          }
          while (p.carryX <= -FP_SCALE) {
            p.carryX += FP_SCALE;
            p.col--;
          }

          // Fall off edge
          if (p.col < 0 || p.col >= COLS) {
            this.killPlayer();
            return;
          }
          break;
        }
      }
      if (!onLog) {
        this.killPlayer();
      }
    }
  }

  private entityOverlapsCol(entity: { x: number; width: number }, col: number): boolean {
    const entityLeftCol = entity.x / FP_SCALE;
    const entityRightCol = entityLeftCol + entity.width;
    // Player occupies [col, col+1)
    return col + 0.8 > entityLeftCol && col + 0.2 < entityRightCol;
  }

  private checkCoins(): void {
    const p = this.state.player;
    for (const coin of this.state.coins) {
      if (!coin.collected && coin.row === p.row && coin.col === p.col) {
        coin.collected = true;
        this.state.coinsCollected++;
      }
    }
  }

  private checkGoal(): void {
    if (this.state.player.row === GOAL_ROW) {
      this.state.levelComplete = true;
      this.advanceLevel();
    }
  }

  private killPlayer(): void {
    const p = this.state.player;
    p.lives--;
    if (p.lives <= 0) {
      p.alive = false;
      this.state.gameOver = true;
    } else {
      // Respawn at start
      p.col = Math.floor(COLS / 2);
      p.row = 0;
      p.moveCooldown = MOVE_COOLDOWN * 2; // Brief invulnerability
      p.carryX = 0;
      this.state.maxRow = 0;
    }
  }

  private advanceLevel(): void {
    const s = this.state;
    s.level++;
    s.levelComplete = false;
    s.startTick = s.tick;

    // Generate new lanes
    this.laneConfigs = generateLanes(this.rng, s.level);
    s.lanes = this.laneConfigs.map(lc => ({
      type: lc.type,
      speed: lc.speed,
      direction: lc.direction,
      entities: lc.entities.map(e => ({ x: e.x, width: e.width, colorIndex: e.colorIndex })),
    }));
    s.coins = this.buildCoins(this.laneConfigs);
    s.maxRow = 0;

    // Reset player position
    s.player.col = Math.floor(COLS / 2);
    s.player.row = 0;
    s.player.moveCooldown = MOVE_COOLDOWN;
    s.player.carryX = 0;
  }
}
