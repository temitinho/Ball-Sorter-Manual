
import { Ball, BallType, Vector2D } from '../types';
import { WIDTH, HEIGHT, WALL_WIDTH, GATE_HEIGHT, BALL_RADIUS, CENTER_X } from '../constants';

export const createBall = (id: string, type: BallType): Ball => {
  const isRed = type === BallType.RED;
  const margin = 50;
  
  // Red balls start on the blue side (right) and blue on red side (left) to be sorted
  const x = isRed 
    ? CENTER_X + margin + Math.random() * (WIDTH / 2 - margin - BALL_RADIUS)
    : margin + Math.random() * (CENTER_X - margin - BALL_RADIUS);
    
  const y = margin + Math.random() * (HEIGHT - margin * 2);
  
  const vx = (Math.random() > 0.5 ? 1 : -1);
  const vy = (Math.random() > 0.5 ? 1 : -1);

  return {
    id,
    type,
    pos: { x, y },
    vel: { x: vx, y: vy },
    radius: BALL_RADIUS
  };
};

export const updateBall = (ball: Ball, gateY: number, ballSpeed: number): { 
  ball: Ball; 
  crossedCorrect: boolean; 
  crossedWrong: boolean; 
} => {
  let { x, y } = ball.pos;
  let { x: vx, y: vy } = ball.vel;
  let crossedCorrect = false;
  let crossedWrong = false;

  let nextX = x + vx * ballSpeed;
  let nextY = y + vy * ballSpeed;

  // Bounce off top/bottom
  if (nextY - BALL_RADIUS < 0 || nextY + BALL_RADIUS > HEIGHT) vy *= -1;
  // Bounce off left/right edges
  if (nextX - BALL_RADIUS < 0 || nextX + BALL_RADIUS > WIDTH) vx *= -1;

  const wallLeft = CENTER_X - WALL_WIDTH / 2;
  const wallRight = CENTER_X + WALL_WIDTH / 2;

  const movingTowardsWall = (vx > 0 && x < wallLeft) || (vx < 0 && x > wallRight);
  
  if (movingTowardsWall) {
    const willHitWallX = vx > 0 
      ? (nextX + BALL_RADIUS >= wallLeft) 
      : (nextX - BALL_RADIUS <= wallRight);

    if (willHitWallX) {
      const inGateRange = nextY >= gateY && nextY <= gateY + GATE_HEIGHT;
      
      if (!inGateRange) {
        vx *= -1;
      } else {
        // Correct sorting logic: 
        // RED should be on the LEFT (x < CENTER_X)
        // BLUE should be on the RIGHT (x > CENTER_X)
        if (ball.type === BallType.RED && vx < 0 && x > CENTER_X && nextX < CENTER_X) crossedCorrect = true;
        else if (ball.type === BallType.BLUE && vx > 0 && x < CENTER_X && nextX > CENTER_X) crossedCorrect = true;
        else if (ball.type === BallType.RED && vx > 0 && x < CENTER_X && nextX > CENTER_X) crossedWrong = true;
        else if (ball.type === BallType.BLUE && vx < 0 && x > CENTER_X && nextX < CENTER_X) crossedWrong = true;
      }
    }
  }

  return {
    ball: {
      ...ball,
      pos: { x: x + vx * ballSpeed, y: y + vy * ballSpeed },
      vel: { x: vx, y: vy }
    },
    crossedCorrect,
    crossedWrong
  };
};

export const checkWin = (balls: Ball[]): boolean => {
  return balls.every(ball => {
    if (ball.type === BallType.RED) return ball.pos.x < CENTER_X;
    return ball.pos.x > CENTER_X;
  });
};
