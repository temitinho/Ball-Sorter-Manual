
export enum BallType {
  RED = 'RED',
  BLUE = 'BLUE'
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface Ball {
  id: string;
  pos: Vector2D;
  vel: Vector2D;
  type: BallType;
  radius: number;
}

export interface GameState {
  phase: number;
  balls: Ball[];
  gateY: number;
  steps: number;
  score: number;
  isGameOver: boolean;
  win: boolean;
  isPaused: boolean;
}
