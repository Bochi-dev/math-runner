export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  BOSS_INTRO = 'BOSS_INTRO',
  BOSS_FIGHT = 'BOSS_FIGHT',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export enum EntityType {
  GATE = 'GATE',
  OBSTACLE = 'OBSTACLE',
  COIN = 'COIN' // Not used for money, just score/particles
}

export enum MathOperation {
  ADD = 'ADD',
  SUBTRACT = 'SUBTRACT',
  MULTIPLY = 'MULTIPLY',
  DIVIDE = 'DIVIDE'
}

export interface Entity {
  id: string;
  type: EntityType;
  lane: 0 | 1 | 2; // Left, Center, Right
  y: number; // Distance from player (starts far, moves to 0)
  value: number;
  operation?: MathOperation;
  color?: string;
  hit: boolean; // Has it been processed?
}

export interface LevelConfig {
  level: number;
  startValue: number;
  bossValue: number;
  spawnRate: number; // Lower is faster
  speed: number;
  length: number; // How many ticks until boss
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}