import type { GameState, LaneState, Entity, Coin } from '@nimhop/shared';
import {
  COLS, ROWS, FP_SCALE, COLORS,
  ROAD_ROWS, RIVER_ROWS, GOAL_ROW, SAFE_ROW_MID,
} from '@nimhop/shared';
import { drawHexagon, drawCoin, drawPlayer } from './assets.js';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private cellSize = 0;
  private offsetX = 0;
  private offsetY = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  private resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const maxW = Math.min(window.innerWidth, 600);
    const maxH = window.innerHeight - 60; // leave room for HUD

    // Calculate cell size to fit grid
    const cellW = Math.floor(maxW / COLS);
    const cellH = Math.floor(maxH / ROWS);
    this.cellSize = Math.min(cellW, cellH);

    const gameW = this.cellSize * COLS;
    const gameH = this.cellSize * ROWS;

    this.canvas.width = gameW * dpr;
    this.canvas.height = gameH * dpr;
    this.canvas.style.width = `${gameW}px`;
    this.canvas.style.height = `${gameH}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.offsetX = 0;
    this.offsetY = 0;
  }

  render(state: GameState): void {
    const ctx = this.ctx;
    const cs = this.cellSize;
    const w = cs * COLS;
    const h = cs * ROWS;

    // Clear
    ctx.fillStyle = '#0B1226';
    ctx.fillRect(0, 0, w, h);

    // Draw lanes (bottom to top, but canvas Y is top-down)
    for (let row = 0; row < ROWS; row++) {
      const lane = state.lanes[row];
      const screenY = (ROWS - 1 - row) * cs;

      // Lane background
      ctx.fillStyle = this.getLaneBg(row, lane);
      ctx.fillRect(0, screenY, w, cs);

      // Lane label
      if (row === GOAL_ROW) {
        ctx.fillStyle = COLORS.NIMIQ_GOLD;
        ctx.font = `bold ${cs * 0.35}px Mulish, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CONSENSUS ACHIEVED!', w / 2, screenY + cs / 2);
      } else if (row === SAFE_ROW_MID) {
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.font = `${cs * 0.25}px Mulish, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('— Consensus Checkpoint —', w / 2, screenY + cs / 2);
      }

      // Draw entities
      this.drawEntities(lane, row, screenY);
    }

    // Draw coins
    this.drawCoins(state.coins, state.tick);

    // Draw player
    if (state.player.alive) {
      const px = state.player.col * cs + cs / 2;
      const py = (ROWS - 1 - state.player.row) * cs + cs / 2;
      drawPlayer(ctx, px, py, cs, true);
    }
  }

  private getLaneBg(row: number, lane: LaneState): string {
    if (row === GOAL_ROW) return COLORS.BG_GOAL;
    if (ROAD_ROWS.includes(row as any)) return COLORS.BG_ROAD;
    if (RIVER_ROWS.includes(row as any)) return COLORS.BG_RIVER;
    return COLORS.BG_SAFE;
  }

  private drawEntities(lane: LaneState, row: number, screenY: number): void {
    const ctx = this.ctx;
    const cs = this.cellSize;

    for (const entity of lane.entities) {
      const x = (entity.x / FP_SCALE) * cs;
      const entityW = entity.width * cs;
      const radius = cs * 0.15;

      if (lane.type === 'road') {
        // Vehicles: rounded rects in red/orange
        ctx.fillStyle = entity.colorIndex === 0 ? COLORS.NIMIQ_RED : COLORS.NIMIQ_ORANGE;
        this.roundRect(x, screenY + cs * 0.15, entityW, cs * 0.7, radius);
        // Headlights
        ctx.fillStyle = 'rgba(255,255,200,0.7)';
        const headX = lane.direction === 'right' ? x + entityW - 4 : x + 2;
        ctx.fillRect(headX, screenY + cs * 0.25, 3, 4);
        ctx.fillRect(headX, screenY + cs * 0.6, 3, 4);
      } else if (lane.type === 'river') {
        // Logs: rounded rects in green
        ctx.fillStyle = COLORS.NIMIQ_GREEN;
        this.roundRect(x, screenY + cs * 0.2, entityW, cs * 0.6, radius);
        // Wood grain lines
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 1;
        for (let i = 1; i < entity.width; i++) {
          const lx = x + i * cs;
          ctx.beginPath();
          ctx.moveTo(lx, screenY + cs * 0.25);
          ctx.lineTo(lx, screenY + cs * 0.75);
          ctx.stroke();
        }
      }
    }
  }

  private drawCoins(coins: Coin[], tick: number): void {
    const cs = this.cellSize;
    for (const coin of coins) {
      if (coin.collected) continue;
      const cx = coin.col * cs + cs / 2;
      const cy = (ROWS - 1 - coin.row) * cs + cs / 2;
      drawCoin(this.ctx, cx, cy, cs * 0.25, tick);
    }
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  }

  renderStartScreen(): void {
    const ctx = this.ctx;
    const w = this.cellSize * COLS;
    const h = this.cellSize * ROWS;

    ctx.fillStyle = '#0B1226';
    ctx.fillRect(0, 0, w, h);

    // Title
    ctx.fillStyle = COLORS.NIMIQ_GOLD;
    ctx.font = `bold ${this.cellSize * 1.2}px Mulish, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NimHop', w / 2, h * 0.3);

    // Subtitle
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `${this.cellSize * 0.4}px Mulish, sans-serif`;
    ctx.fillText('Cross the Blockchain', w / 2, h * 0.42);

    // Player hexagon
    drawPlayer(ctx, w / 2, h * 0.55, this.cellSize * 1.5, true);

    // Instructions
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `${this.cellSize * 0.35}px Mulish, sans-serif`;
    ctx.fillText('Arrow Keys / WASD / Swipe', w / 2, h * 0.72);

    // Start prompt
    ctx.fillStyle = COLORS.NIMIQ_GOLD;
    ctx.font = `bold ${this.cellSize * 0.4}px Mulish, sans-serif`;
    const pulse = 0.6 + 0.4 * Math.sin(Date.now() * 0.003);
    ctx.globalAlpha = pulse;
    ctx.fillText('Press any key to start', w / 2, h * 0.85);
    ctx.globalAlpha = 1;
  }

  renderGameOver(score: number, verified?: boolean): void {
    const ctx = this.ctx;
    const w = this.cellSize * COLS;
    const h = this.cellSize * ROWS;

    // Darken
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = COLORS.NIMIQ_RED;
    ctx.font = `bold ${this.cellSize * 0.8}px Mulish, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GAME OVER', w / 2, h * 0.35);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `${this.cellSize * 0.5}px Mulish, sans-serif`;
    ctx.fillText(`Score: ${score}`, w / 2, h * 0.5);

    if (verified !== undefined) {
      ctx.fillStyle = verified ? COLORS.NIMIQ_GREEN : COLORS.NIMIQ_RED;
      ctx.font = `${this.cellSize * 0.35}px Mulish, sans-serif`;
      ctx.fillText(
        verified ? 'Score Verified!' : 'Verification Failed',
        w / 2, h * 0.6,
      );
    }

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `${this.cellSize * 0.3}px Mulish, sans-serif`;
    ctx.fillText('Press any key to play again', w / 2, h * 0.75);
  }
}
