import type { LaneConfig, LaneDirection, EntityConfig } from './types.js';
import { Mulberry32 } from './rng.js';
import {
  COLS, ROWS, FP_SCALE,
  ROAD_ROWS, RIVER_ROWS,
  SPEED_INCREASE_PER_LEVEL,
} from './constants.js';

/** Generate all lane configs for a level from a seeded PRNG */
export function generateLanes(rng: Mulberry32, level: number): LaneConfig[] {
  const speedMultiplier = 1 + SPEED_INCREASE_PER_LEVEL * level;
  const lanes: LaneConfig[] = [];

  for (let row = 0; row < ROWS; row++) {
    if (ROAD_ROWS.includes(row as typeof ROAD_ROWS[number])) {
      lanes.push(generateRoadLane(rng, speedMultiplier));
    } else if (RIVER_ROWS.includes(row as typeof RIVER_ROWS[number])) {
      lanes.push(generateRiverLane(rng, speedMultiplier));
    } else if (row === 14) {
      lanes.push({ type: 'goal', speed: 0, direction: 'left', entities: [], coins: [] });
    } else {
      lanes.push({ type: 'safe', speed: 0, direction: 'left', entities: [], coins: [] });
    }
  }

  // Place coins on safe zones and between entities
  placeCoins(rng, lanes);

  return lanes;
}

function generateRoadLane(rng: Mulberry32, speedMul: number): LaneConfig {
  const direction: LaneDirection = rng.nextBool() ? 'left' : 'right';
  const baseSpeed = rng.nextInt(2, 4); // grid cells per second
  // Convert to fixed-point per tick: speed * FP_SCALE / TPS
  const speed = Math.round((baseSpeed * FP_SCALE * speedMul) / 20);
  const entities = generateVehicles(rng);
  return { type: 'road', speed, direction, entities, coins: [] };
}

function generateRiverLane(rng: Mulberry32, speedMul: number): LaneConfig {
  const direction: LaneDirection = rng.nextBool() ? 'left' : 'right';
  const baseSpeed = rng.nextInt(1, 3);
  const speed = Math.round((baseSpeed * FP_SCALE * speedMul) / 20);
  const entities = generateLogs(rng);
  return { type: 'river', speed, direction, entities, coins: [] };
}

function generateVehicles(rng: Mulberry32): EntityConfig[] {
  const count = rng.nextInt(2, 4);
  const entities: EntityConfig[] = [];
  const totalSlots = COLS + 4; // extra space for wrapping

  for (let i = 0; i < count; i++) {
    const width = rng.nextInt(1, 2);
    const gap = totalSlots / count;
    const x = Math.round((i * gap + rng.nextInt(0, 2)) * FP_SCALE);
    entities.push({ x, width, colorIndex: rng.nextInt(0, 1) });
  }
  return entities;
}

function generateLogs(rng: Mulberry32): EntityConfig[] {
  const count = rng.nextInt(2, 3);
  const entities: EntityConfig[] = [];
  const totalSlots = COLS + 4;

  for (let i = 0; i < count; i++) {
    const width = rng.nextInt(2, 4);
    const gap = totalSlots / count;
    const x = Math.round((i * gap + rng.nextInt(0, 2)) * FP_SCALE);
    entities.push({ x, width, colorIndex: 0 });
  }
  return entities;
}

function placeCoins(rng: Mulberry32, lanes: LaneConfig[]): void {
  // Place 3-6 coins per level on various rows
  const coinCount = rng.nextInt(3, 6);
  const eligibleRows = [1, 7, 13, ...ROAD_ROWS, ...RIVER_ROWS];

  for (let i = 0; i < coinCount; i++) {
    const row = eligibleRows[rng.nextInt(0, eligibleRows.length - 1)];
    const col = rng.nextInt(1, COLS - 2);
    lanes[row].coins.push(col);
  }
}
