
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameState, BallType, Ball } from './types';
import { createBall, updateBall, checkWin } from './engine/physics';
import { 
  WIDTH, HEIGHT, GATE_HEIGHT, BALL_SPEED, MAX_STEPS, 
  COLORS, CENTER_X, WALL_WIDTH
} from './constants';

const App: React.FC = () => {
  const [state, setState] = useState<GameState>({
    phase: 1,
    balls: [],
    gateY: (HEIGHT - GATE_HEIGHT) / 2,
    steps: 0,
    score: 0,
    isGameOver: false,
    win: false,
    isPaused: false
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);
  const mouseYRef = useRef<number>((HEIGHT - GATE_HEIGHT) / 2);
  const phaseRef = useRef(1);

  const initPhase = useCallback((phase: number, keepScore: boolean = false) => {
    const balls: Ball[] = [];
    
    // Rule: Phase N = N balls of each color
    const countPerSide = phase;
    
    for (let i = 0; i < countPerSide; i++) {
      balls.push(createBall(`red-${phase}-${i}`, BallType.RED));
      balls.push(createBall(`blue-${phase}-${i}`, BallType.BLUE));
    }

    phaseRef.current = phase;

    setState(prev => ({
      phase,
      balls,
      gateY: (HEIGHT - GATE_HEIGHT) / 2,
      steps: 0,
      score: keepScore ? prev.score : 0,
      isGameOver: false,
      win: false,
      isPaused: false
    }));
    mouseYRef.current = (HEIGHT - GATE_HEIGHT) / 2;
  }, []);

  const handleNextPhase = useCallback(() => {
    initPhase(phaseRef.current + 1, true);
  }, [initPhase]);

  const handleRestart = useCallback(() => {
    initPhase(1, false);
  }, [initPhase]);

  const togglePause = useCallback(() => {
    setState(s => ({ ...s, isPaused: !s.isPaused }));
  }, []);

  useEffect(() => {
    initPhase(1, false);
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyR') handleRestart();
      if (e.code === 'KeyP') togglePause();
      
      setState(current => {
        if (e.code === 'Space' && current.isGameOver && current.win) {
          setTimeout(() => handleNextPhase(), 0);
        }
        return current;
      });
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const scaleY = HEIGHT / rect.height;
      const canvasY = (e.clientY - rect.top) * scaleY;
      mouseYRef.current = canvasY - GATE_HEIGHT / 2;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousemove', handleMouseMove);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [initPhase, handleNextPhase, handleRestart, togglePause]);

  const update = useCallback(() => {
    setState(prev => {
      if (prev.isPaused || prev.isGameOver) return prev;

      const newGateY = Math.max(0, Math.min(HEIGHT - GATE_HEIGHT, mouseYRef.current));

      const updatedBalls: Ball[] = [];
      let scoreDelta = 0;

      prev.balls.forEach(b => {
        const { ball, crossedCorrect, crossedWrong } = updateBall(b, newGateY, BALL_SPEED);
        updatedBalls.push(ball);
        if (crossedCorrect) scoreDelta += 20 + (prev.phase * 5);
        if (crossedWrong) scoreDelta -= 15;
      });

      const isWin = checkWin(updatedBalls);
      const isGameOver = isWin || prev.steps >= MAX_STEPS;

      return {
        ...prev,
        balls: updatedBalls,
        gateY: newGateY,
        steps: prev.steps + 1,
        score: prev.score + scoreDelta,
        isGameOver,
        win: isWin,
      };
    });
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    
    ctx.fillStyle = COLORS.RED_ZONE;
    ctx.fillRect(0, 0, WIDTH / 2, HEIGHT);
    ctx.fillStyle = COLORS.BLUE_ZONE;
    ctx.fillRect(WIDTH / 2, 0, WIDTH / 2, HEIGHT);

    const halfWall = WALL_WIDTH / 2;

    ctx.fillStyle = COLORS.WALL;
    ctx.fillRect(WIDTH / 2 - halfWall, 0, WALL_WIDTH, state.gateY);
    ctx.fillRect(WIDTH / 2 - halfWall, state.gateY + GATE_HEIGHT, WALL_WIDTH, HEIGHT - (state.gateY + GATE_HEIGHT));

    ctx.strokeStyle = state.win ? COLORS.SUCCESS : COLORS.GATE;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.strokeRect(WIDTH / 2 - halfWall, state.gateY, WALL_WIDTH, GATE_HEIGHT);
    ctx.setLineDash([]);

    state.balls.forEach(ball => {
      ctx.beginPath();
      ctx.arc(ball.pos.x, ball.pos.y, ball.radius, 0, Math.PI * 2);
      ctx.fillStyle = ball.type === BallType.RED ? COLORS.RED_BALL : COLORS.BLUE_BALL;
      ctx.shadowBlur = 10;
      ctx.shadowColor = ball.type === BallType.RED ? 'rgba(239, 68, 68, 0.5)' : 'rgba(59, 130, 246, 0.5)';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.closePath();
    });

    if (state.isPaused) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 64px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', WIDTH / 2, HEIGHT / 2);
    }

    if (state.isGameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = state.win ? COLORS.SUCCESS : COLORS.FAILURE;
      ctx.font = 'bold 56px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(state.win ? `PHASE ${state.phase} COMPLETE!` : 'PHASE FAILED', WIDTH / 2, HEIGHT / 2 - 20);
      
      ctx.fillStyle = '#fff';
      ctx.font = '24px Inter';
      ctx.fillText(`Total Score: ${state.score}`, WIDTH / 2, HEIGHT / 2 + 40);
      
      ctx.font = '16px Inter';
      if (state.win) {
        ctx.fillText('Press SPACE to enter Next Phase', WIDTH / 2, HEIGHT / 2 + 80);
      } else {
        ctx.fillText('Press R to restart from Phase 1', WIDTH / 2, HEIGHT / 2 + 80);
      }
    }
  }, [state]);

  useEffect(() => {
    const loop = () => {
      update();
      draw();
      requestRef.current = requestAnimationFrame(loop);
    };
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [update, draw]);

  const sortedCount = state.balls.filter(b => (b.type === BallType.RED ? b.pos.x < CENTER_X : b.pos.x > CENTER_X)).length;
  const totalBalls = state.phase * 2;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-900 font-sans text-slate-100 selection:bg-indigo-500/30">
      <div className="flex flex-col gap-6 w-full max-w-5xl">
        <header className="flex justify-between items-end">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-indigo-400 to-blue-500 bg-clip-text text-transparent uppercase">PHYSI-SORT</h1>
              <p className="text-slate-400 font-medium tracking-wide">Phase {state.phase}: {state.phase} Per Side ({totalBalls} Total)</p>
            </div>
            <div className="px-4 py-1 bg-indigo-500/20 border border-indigo-400/40 rounded-full shadow-[0_0_15px_rgba(129,140,248,0.2)]">
              <span className="text-sm font-bold text-indigo-300 uppercase tracking-widest">PHASE {state.phase}</span>
            </div>
          </div>
          <div className="flex gap-6">
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1 text-center">Score</p>
              <p className="text-3xl font-mono font-black text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]">{state.score}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1 text-center">Sorted</p>
              <p className="text-3xl font-mono font-black text-blue-400 drop-shadow-[0_0_8px_rgba(96,165,250,0.3)]">{sortedCount} / {state.balls.length}</p>
            </div>
          </div>
        </header>

        <div className="relative rounded-2xl overflow-hidden shadow-[0_30px_60px_rgba(0,0,0,0.6)] border-4 border-slate-800 bg-black group transition-all duration-500 hover:border-indigo-500/40">
          <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="max-w-full h-auto cursor-none" />
          
          <div className="absolute top-4 left-4 flex gap-2">
            <span className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-mono border border-white/10 uppercase tracking-widest text-slate-300">
              {state.isPaused ? 'PAUSED' : 'LIVE'}
            </span>
            <span className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-mono border border-white/10 text-slate-300">
              TICK: {MAX_STEPS - state.steps}
            </span>
          </div>

          {!state.isPaused && !state.isGameOver && (
             <div 
               className="absolute pointer-events-none w-8 h-8 border-2 border-indigo-400/50 rounded-full flex items-center justify-center"
               style={{ 
                 left: `${WIDTH / 2}px`, 
                 top: `${state.gateY + GATE_HEIGHT / 2}px`,
                 transform: 'translate(-50%, -50%)'
               }}
             >
               <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse" />
             </div>
          )}

          {state.isGameOver && state.win && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <button 
                onClick={handleNextPhase}
                className="pointer-events-auto px-10 py-5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xl rounded-2xl transition-all transform hover:scale-110 active:scale-95 shadow-[0_0_30px_rgba(16,185,129,0.5)] uppercase tracking-tight"
              >
                Start Phase {state.phase + 1}
              </button>
            </div>
          )}
          
          {state.isGameOver && !state.win && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <button 
                onClick={handleRestart}
                className="pointer-events-auto px-10 py-5 bg-red-500 hover:bg-red-400 text-slate-950 font-black text-xl rounded-2xl transition-all transform hover:scale-110 active:scale-95 shadow-[0_0_30px_rgba(239,68,68,0.5)] uppercase tracking-tight"
              >
                Restart Game
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-center gap-6 py-2">
           <div className="flex items-center gap-3 bg-slate-800/40 px-5 py-3 rounded-2xl border border-white/5 shadow-inner">
             <span className="px-2 py-1 bg-indigo-500/20 text-indigo-300 rounded text-[10px] font-black font-mono border border-indigo-500/30">MOUSE</span>
             <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Move Gate</span>
           </div>
           <div className="flex items-center gap-3 bg-slate-800/40 px-5 py-3 rounded-2xl border border-white/5 shadow-inner">
             <span className="px-2 py-1 bg-indigo-500/20 text-indigo-300 rounded text-[10px] font-black font-mono border border-indigo-500/30">SPACE</span>
             <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Advance</span>
           </div>
           <div className="flex items-center gap-3 bg-slate-800/40 px-5 py-3 rounded-2xl border border-white/5 shadow-inner">
             <span className="px-2 py-1 bg-indigo-500/20 text-indigo-300 rounded text-[10px] font-black font-mono border border-indigo-500/30">R</span>
             <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Restart Run</span>
           </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
           <div className="p-6 rounded-3xl bg-gradient-to-br from-red-500/10 to-transparent border border-red-500/20 shadow-lg">
              <h3 className="text-red-400 font-black mb-2 flex items-center gap-3 uppercase tracking-tighter text-lg">
                <div className="w-4 h-4 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.6)] animate-pulse" />
                Red Zone (Left)
              </h3>
              <p className="text-[11px] text-slate-500 leading-relaxed uppercase font-bold tracking-widest">Guide {state.phase} red sphere{state.phase > 1 ? 's' : ''} to the left. Accuracy scales your score.</p>
           </div>
           <div className="p-6 rounded-3xl bg-gradient-to-bl from-blue-500/10 to-transparent border border-blue-500/20 text-right shadow-lg">
              <h3 className="text-blue-400 font-black mb-2 flex items-center justify-end gap-3 uppercase tracking-tighter text-lg">
                Blue Zone (Right)
                <div className="w-4 h-4 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.6)] animate-pulse" />
              </h3>
              <p className="text-[11px] text-slate-500 leading-relaxed uppercase font-bold tracking-widest">Collect {state.phase} blue orb{state.phase > 1 ? 's' : ''} in the right terminal. Difficulty grows each phase.</p>
           </div>
        </div>
      </div>
    </div>
  );
};

export default App;
