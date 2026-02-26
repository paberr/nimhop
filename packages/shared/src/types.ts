/** Grid position (integer coordinates) */
export interface GridPos {
  col: number; // 0–12
  row: number; // 0–14
}

/** Player action recorded in the trace */
export type Action = 'up' | 'down' | 'left' | 'right';

/** A single trace entry: tick number + action */
export interface TraceEntry {
  tick: number;
  action: Action;
}

/** Full gameplay trace submitted for verification */
export interface Trace {
  entries: TraceEntry[];
}

/** Direction of lane movement */
export type LaneDirection = 'left' | 'right';

/** Lane type */
export type LaneType = 'safe' | 'road' | 'river' | 'goal';

/** Configuration for a single lane */
export interface LaneConfig {
  type: LaneType;
  /** Speed in fixed-point units per tick (×256). 0 for safe/goal lanes. */
  speed: number;
  direction: LaneDirection;
  /** Entities on this lane (vehicles or logs). Positions in fixed-point (×256). */
  entities: EntityConfig[];
  /** Coin positions (column indices) */
  coins: number[];
}

/** Entity on a lane (vehicle or log) */
export interface EntityConfig {
  /** Position in fixed-point units (×256). Represents left edge. */
  x: number;
  /** Width in grid columns */
  width: number;
  /** Color index (0 = primary, 1 = secondary) */
  colorIndex: number;
}

/** Runtime entity state (mutable during simulation) */
export interface Entity {
  x: number; // fixed-point ×256
  width: number; // grid columns
  colorIndex: number;
}

/** Runtime coin state */
export interface Coin {
  col: number;
  row: number;
  collected: boolean;
}

/** Player state */
export interface PlayerState {
  col: number;
  row: number;
  lives: number;
  alive: boolean;
  /** Ticks remaining before player can move again */
  moveCooldown: number;
  /** If on a log, the log's movement is applied to the player (fixed-point accumulator) */
  carryX: number;
}

/** Full game state at any tick */
export interface GameState {
  tick: number;
  player: PlayerState;
  lanes: LaneState[];
  coins: Coin[];
  level: number;
  score: number;
  maxRow: number; // highest row reached this level
  totalMaxRow: number; // highest row ever reached (for scoring)
  coinsCollected: number;
  gameOver: boolean;
  levelComplete: boolean;
  startTick: number; // tick when this level started
}

/** Runtime lane state */
export interface LaneState {
  type: LaneType;
  speed: number;
  direction: LaneDirection;
  entities: Entity[];
}

/** Score entry for leaderboard */
export interface ScoreEntry {
  name: string;
  score: number;
  level: number;
  timestamp: number;
}

/** Session from server */
export interface Session {
  sessionId: string;
  seed: number;
}

/** Verification result */
export interface VerifyResult {
  valid: boolean;
  verifiedScore: number;
  reason?: string;
}
