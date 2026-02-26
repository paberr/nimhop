/** DOM-based HUD overlay */
export class HUD {
  private scoreEl: HTMLElement;
  private livesEl: HTMLElement;
  private levelEl: HTMLElement;

  constructor() {
    this.scoreEl = document.getElementById('hud-score')!;
    this.livesEl = document.getElementById('hud-lives')!;
    this.levelEl = document.getElementById('hud-level')!;
  }

  update(score: number, lives: number, level: number): void {
    this.scoreEl.textContent = `Score: ${score}`;
    this.livesEl.textContent = `Lives: ${'♥'.repeat(Math.max(0, lives))}`;
    this.levelEl.textContent = `Level: ${level + 1}`;
  }
}
