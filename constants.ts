import { LevelConfig, MathOperation } from "./types";

export const LANE_WIDTH = 33.33; // Percentage
export const GAME_SPEED_BASE = 0.8; 
export const SPAWN_INTERVAL_BASE = 60; // Frames

export const OP_COLORS: Record<MathOperation, string> = {
  [MathOperation.ADD]: 'bg-green-500',
  [MathOperation.SUBTRACT]: 'bg-red-500',
  [MathOperation.MULTIPLY]: 'bg-blue-500',
  [MathOperation.DIVIDE]: 'bg-yellow-500',
};

export const OP_SYMBOLS: Record<MathOperation, string> = {
  [MathOperation.ADD]: '+',
  [MathOperation.SUBTRACT]: '-',
  [MathOperation.MULTIPLY]: '×',
  [MathOperation.DIVIDE]: '÷',
};

export const LEVELS: LevelConfig[] = [
  { level: 1, startValue: 10, bossValue: 50, spawnRate: 80, speed: 0.6, length: 1500 },
  { level: 2, startValue: 15, bossValue: 120, spawnRate: 70, speed: 0.7, length: 2000 },
  { level: 3, startValue: 20, bossValue: 250, spawnRate: 60, speed: 0.8, length: 2500 },
  { level: 4, startValue: 25, bossValue: 450, spawnRate: 55, speed: 0.9, length: 3000 },
  { level: 5, startValue: 30, bossValue: 800, spawnRate: 50, speed: 1.0, length: 3500 },
];

export const PLAYER_Z_INDEX = 50;
