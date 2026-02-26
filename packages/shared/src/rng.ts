/**
 * Mulberry32 — seeded 32-bit PRNG.
 * Deterministic: same seed always produces the same sequence.
 */
export class Mulberry32 {
  private state: number;

  constructor(seed: number) {
    this.state = seed | 0;
  }

  /** Returns a float in [0, 1) */
  next(): number {
    this.state = (this.state + 0x6D2B79F5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns an integer in [min, max] inclusive */
  nextInt(min: number, max: number): number {
    return min + ((this.next() * (max - min + 1)) | 0);
  }

  /** Returns a boolean with the given probability of being true */
  nextBool(probability = 0.5): boolean {
    return this.next() < probability;
  }
}
