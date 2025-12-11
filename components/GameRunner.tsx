import React, { useState, useRef, useCallback, useEffect } from 'react';
import { GameState, Entity, EntityType, MathOperation, LevelConfig, Particle } from '../types';
import { LEVELS, LANE_WIDTH } from '../constants';
import EntityRenderer from './EntityRenderer';
import { useDebug } from './DebugContext';
import { User, Skull, Crown, Heart, ArrowLeft, ArrowRight, Star, Pause, Play, RotateCcw, Home } from 'lucide-react';

interface GameRunnerProps {
  levelIndex: number;
  onGameOver: (won: boolean, score: number) => void;
  onRestart: () => void;
  onExit: () => void;
}

const GameRunner: React.FC<GameRunnerProps> = ({ levelIndex, onGameOver, onRestart, onExit }) => {
  const { addLog } = useDebug();

  // Config
  const currentLevelConfig = LEVELS[levelIndex] || LEVELS[0];

  // State
  const [gameState, setGameState] = useState<GameState>(GameState.PLAYING);
  const [playerValue, setPlayerValue] = useState(currentLevelConfig.startValue);
  const [playerLane, setPlayerLane] = useState<0 | 1 | 2>(1);
  const [entities, setEntities] = useState<Entity[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [progress, setProgress] = useState(0);
  const [bossHp, setBossHp] = useState(currentLevelConfig.bossValue);
  const [impactEffect, setImpactEffect] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  // Refs for loop to avoid closure staleness
  const requestRef = useRef<number>(0);
  const frameCountRef = useRef(0);
  const gameStateRef = useRef(GameState.PLAYING);
  const playerValueRef = useRef(currentLevelConfig.startValue);
  const playerLaneRef = useRef<0 | 1 | 2>(1);
  const entitiesRef = useRef<Entity[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const progressRef = useRef(0);
  const isPausedRef = useRef(false);

  // Flag to prevent multiple triggers of boss outcome
  const bossOutcomeTriggeredRef = useRef(false);

  // --- Input Handling ---
  const moveLeft = useCallback(() => {
    if (gameStateRef.current !== GameState.PLAYING || isPausedRef.current) return;
    addLog('Action: Move Left', 'info');
    setPlayerLane(prev => {
      const newLane = Math.max(0, prev - 1) as 0 | 1 | 2;
      playerLaneRef.current = newLane;
      return newLane;
    });
  }, []);

  const moveRight = useCallback(() => {
    if (gameStateRef.current !== GameState.PLAYING || isPausedRef.current) return;
    addLog('Action: Move Right', 'info');
    setPlayerLane(prev => {
      const newLane = Math.min(2, prev + 1) as 0 | 1 | 2;
      playerLaneRef.current = newLane;
      return newLane;
    });
  }, []);

  // Helper to spawn particles
  const spawnParticles = (count: number, color: string, lane: number) => {
    const newParticles: Particle[] = [];
    const centerX = lane * 33.33 + 16.66;
    const startY = 15; // Slightly above bottom (player is at 10% bottom)

    for (let i = 0; i < count; i++) {
      newParticles.push({
        id: Math.random(),
        x: centerX + (Math.random() - 0.5) * 10,
        y: startY + (Math.random() * 5),
        vx: (Math.random() - 0.5) * 0.8,
        vy: Math.random() * 1.5 + 0.5,
        life: 1.0,
        color
      });
    }
    particlesRef.current = [...particlesRef.current, ...newParticles];
  };

  // Defined before use in useEffect
  const update = useCallback(() => {
    if (isPausedRef.current) return;
    if (gameStateRef.current === GameState.GAME_OVER || gameStateRef.current === GameState.VICTORY) return;

    // 1. Progress Level
    if (gameStateRef.current === GameState.PLAYING) {
      progressRef.current += 1;
      // Sync State for UI occasionally or derived
      if (progressRef.current % 10 === 0) setProgress(progressRef.current);

      // Check for Boss
      if (progressRef.current >= currentLevelConfig.length) {
        if (gameStateRef.current !== GameState.BOSS_INTRO) {
          addLog(`Boss Intro Triggered (Progress: ${progressRef.current})`, 'warning');
        }
        gameStateRef.current = GameState.BOSS_INTRO;
        setGameState(GameState.BOSS_INTRO);
        // Clear entities to ensure clean arena
        entitiesRef.current = [];
        setEntities([]);

        // Short delay then fight
        setTimeout(() => {
          addLog('Boss Fight Timeout Executed', 'warning');
          if (!isPausedRef.current) {
            gameStateRef.current = GameState.BOSS_FIGHT;
            setGameState(GameState.BOSS_FIGHT);
          } else {
            // If paused during timeout, force state update so loop handles logic next frame
            addLog('Boss Fight Force Unpause State', 'error');
            gameStateRef.current = GameState.BOSS_FIGHT;
            setGameState(GameState.BOSS_FIGHT);
          }
        }, 2000);
        requestRef.current = requestAnimationFrame(update);
        return;
      }

      // 2. Spawn Entities
      frameCountRef.current++;
      if (frameCountRef.current % currentLevelConfig.spawnRate === 0) {
        spawnEntity();
      }

      // 3. Move Entities
      const speed = currentLevelConfig.speed;
      entitiesRef.current = entitiesRef.current.map(e => ({
        ...e,
        y: e.y - speed
      }));

      // 4. Update Particles
      if (particlesRef.current.length > 0) {
        particlesRef.current = particlesRef.current.map(p => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          vy: p.vy - 0.05, // Gravity
          life: p.life - 0.03
        })).filter(p => p.life > 0);
        setParticles([...particlesRef.current]);
      }

      // 5. Collision Detection & Cleanup
      entitiesRef.current = entitiesRef.current.filter(e => {
        // If passed player
        if (e.y < -10) return false;

        // Collision Zone (Player is roughly at y=5 to y=15)
        if (!e.hit && e.y < 15 && e.y > 5 && e.lane === playerLaneRef.current) {
          e.hit = true;

          if (e.type === EntityType.GATE && e.operation) {
            const newVal = applyOperation(playerValueRef.current, e.operation, e.value);
            addLog(`Hit Gate: ${MathOperation[e.operation]} ${e.value} -> ${newVal}`, 'success');
            playerValueRef.current = newVal;
            setPlayerValue(newVal);
            setImpactEffect('text-green-400 pop');
            spawnParticles(12, 'bg-green-400', playerLaneRef.current);
          } else if (e.type === EntityType.COIN) {
            const newVal = playerValueRef.current + e.value;
            addLog(`Collected Coin: +${e.value} -> ${newVal}`, 'success');
            playerValueRef.current = newVal;
            setPlayerValue(newVal);
            setImpactEffect('text-yellow-400 pop');
            spawnParticles(10, 'bg-yellow-400', playerLaneRef.current);
          } else if (e.type === EntityType.OBSTACLE) {
            const newVal = Math.max(0, playerValueRef.current - e.value);
            addLog(`Hit Obstacle: -${e.value} -> ${newVal}`, 'error');
            playerValueRef.current = newVal;
            setPlayerValue(newVal);
            setImpactEffect('text-red-500 shake');
            spawnParticles(8, 'bg-red-500', playerLaneRef.current);
          }

          setTimeout(() => setImpactEffect(null), 400);
          return false; // Remove entity after hit
        }
        return true;
      });

      setEntities([...entitiesRef.current]);

      setEntities([...entitiesRef.current]);

      // Check Death
      if (playerValueRef.current <= 0) {
        addLog('Game Over: Score reached 0', 'error');
        gameStateRef.current = GameState.GAME_OVER;
        setGameState(GameState.GAME_OVER);
        onGameOver(false, 0);
      }
    } else if (gameStateRef.current === GameState.BOSS_FIGHT) {
      // Logic for Boss Fight: Simple Run Impact
      // Use flag to ensure this only runs once
      if (!bossOutcomeTriggeredRef.current) {
        addLog(`Boss Fight Logic Triggered. Player: ${playerValueRef.current}, Boss: ${currentLevelConfig.bossValue}`, 'warning');
        bossOutcomeTriggeredRef.current = true;
        setTimeout(() => {
          const win = playerValueRef.current > currentLevelConfig.bossValue;
          addLog(`Boss Fight Result: ${win ? 'VICTORY' : 'DEFEAT'}`, win ? 'success' : 'error');
          gameStateRef.current = win ? GameState.VICTORY : GameState.GAME_OVER;
          setGameState(win ? GameState.VICTORY : GameState.GAME_OVER);
          onGameOver(win, playerValueRef.current);
        }, 1500);
      }
    }

    requestRef.current = requestAnimationFrame(update);
  }, [currentLevelConfig, onGameOver]); // Dependencies

  const togglePause = useCallback(() => {
    // Don't pause during transitions if possible
    if (gameStateRef.current === GameState.GAME_OVER || gameStateRef.current === GameState.VICTORY) return;

    const next = !isPausedRef.current;
    isPausedRef.current = next;
    setIsPaused(next);

    if (!next) {
      // Resume
      requestRef.current = requestAnimationFrame(update);
    } else {
      // Stop
      cancelAnimationFrame(requestRef.current);
    }
  }, [update]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') moveLeft();
      if (e.key === 'ArrowRight' || e.key === 'd') moveRight();
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') togglePause();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moveLeft, moveRight, togglePause]);


  // --- Game Loop Helpers ---
  const spawnEntity = () => {
    const r = Math.random();
    addLog('Spawning Entity', 'info');
    const lane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
    let entity: Entity;

    // Probabilities
    if (r < 0.5) {
      // GATE
      const ops = [
        MathOperation.ADD, MathOperation.ADD, MathOperation.ADD,
        MathOperation.MULTIPLY, MathOperation.MULTIPLY,
        MathOperation.SUBTRACT
      ];
      const op = ops[Math.floor(Math.random() * ops.length)];
      let val = 1;
      switch (op) {
        case MathOperation.ADD: val = Math.floor(Math.random() * 8) + 3; break;
        case MathOperation.SUBTRACT: val = Math.floor(Math.random() * 5) + 2; break;
        case MathOperation.MULTIPLY: val = 2; break;
        case MathOperation.DIVIDE: val = 2; break;
      }
      entity = {
        id: Math.random().toString(36).substr(2, 9),
        type: EntityType.GATE,
        lane,
        y: 110,
        value: val,
        operation: op,
        hit: false
      };
    } else if (r < 0.8) {
      // COIN
      entity = {
        id: Math.random().toString(36).substr(2, 9),
        type: EntityType.COIN,
        lane,
        y: 110,
        value: 5,
        hit: false
      };
    } else {
      // OBSTACLE
      entity = {
        id: Math.random().toString(36).substr(2, 9),
        type: EntityType.OBSTACLE,
        lane,
        y: 110,
        value: Math.floor(Math.random() * 8) + 4,
        hit: false
      };
    }
    entitiesRef.current.push(entity);
  };

  const applyOperation = (current: number, op: MathOperation, val: number): number => {
    switch (op) {
      case MathOperation.ADD: return current + val;
      case MathOperation.SUBTRACT: return Math.max(0, current - val);
      case MathOperation.MULTIPLY: return current * val;
      case MathOperation.DIVIDE: return Math.floor(current / val);
      default: return current;
    }
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current!);
  }, [update]);


  // --- Rendering ---
  const progressPercent = Math.min(100, (progress / currentLevelConfig.length) * 100);

  return (
    <div className="relative w-full h-full bg-slate-900 overflow-hidden select-none">

      {/* 3D Perspective Container */}
      <div className="absolute inset-0 flex flex-col items-center justify-end" style={{ perspective: '800px' }}>

        {/* The World Floor */}
        <div
          className="relative w-full max-w-lg h-[150%] bg-gradient-to-b from-slate-800 to-slate-900 origin-bottom"
          style={{
            transform: 'rotateX(30deg) translateY(10%)',
            borderLeft: '2px solid rgba(255,255,255,0.1)',
            borderRight: '2px solid rgba(255,255,255,0.1)'
          }}
        >
          {/* Lane Markers */}
          <div className="absolute top-0 bottom-0 left-1/3 w-0.5 bg-white/10"></div>
          <div className="absolute top-0 bottom-0 right-1/3 w-0.5 bg-white/10"></div>

          {/* Grid Effect */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `linear-gradient(to bottom, transparent 90%, #4f46e5 90%)`,
              backgroundSize: '100% 100px',
              animation: (gameState === GameState.PLAYING && !isPaused) ? 'moveGrid 0.5s linear infinite' : 'none'
            }}
          ></div>
          <style>{`
            @keyframes moveGrid {
              0% { background-position: 0 0; }
              100% { background-position: 0 100px; }
            }
          `}</style>

          {/* Entities */}
          {entities.map(e => (
            <EntityRenderer key={e.id} entity={e} />
          ))}

          {/* Boss Entity */}
          {(gameState === GameState.BOSS_INTRO || gameState === GameState.BOSS_FIGHT || gameState === GameState.VICTORY) && (
            <div className="absolute left-1/2 -translate-x-1/2 transition-all duration-1000 ease-in-out z-50"
              style={{
                bottom: gameState === GameState.BOSS_INTRO ? '60%' : '15%'
              }}>
              <div className="relative flex flex-col items-center justify-center animate-bounce-slow">
                <div className="w-32 h-32 md:w-48 md:h-48 bg-purple-900 rounded-full border-8 border-purple-500 shadow-[0_0_80px_rgba(168,85,247,0.8)] flex items-center justify-center relative">
                  <Skull size={64} className="text-white mb-2" />
                  <div className="absolute -top-16 bg-black/90 px-6 py-2 rounded-full border-2 border-red-500 shadow-lg transform scale-110">
                    <span className="text-red-500 font-black text-3xl tracking-widest">BOSS: {bossHp}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Player Character & Particles Overlay */}
      <div className="absolute inset-0 pointer-events-none max-w-lg mx-auto w-full">

        {/* Particles */}
        {particles.map(p => (
          <div
            key={p.id}
            className={`absolute rounded-full ${p.color}`}
            style={{
              left: `${p.x}%`,
              bottom: `${p.y}%`,
              width: '6px',
              height: '6px',
              opacity: p.life,
              transform: 'translate(-50%, 50%)'
            }}
          />
        ))}

        <div
          className={`absolute bottom-[10%] transition-all duration-200 ease-out`}
          style={{
            left: `${playerLane * 33.33}%`,
            width: '33.33%',
            transform: gameState === GameState.BOSS_FIGHT ? 'translateY(-200px) scale(1.5)' : 'none'
          }}
        >
          <div className={`flex flex-col items-center justify-center transition-transform ${impactEffect || ''}`}>
            <div className="relative">
              <div className="w-16 h-16 bg-blue-500 rounded-full border-4 border-white shadow-lg flex items-center justify-center z-20 relative">
                <User size={32} className="text-white" />
              </div>
              {playerValue > 20 && <div className="absolute top-1 -right-2 w-8 h-8 bg-blue-400 rounded-full -z-10 animate-pulse"></div>}
              {playerValue > 50 && <div className="absolute -bottom-1 -left-2 w-10 h-10 bg-blue-600 rounded-full -z-10"></div>}

              <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black/70 px-3 py-1 rounded-full backdrop-blur-sm border border-blue-400 min-w-[60px] text-center">
                <span className="text-2xl font-bold text-white">{playerValue}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* UI Overlay */}
      <div className="absolute inset-0 pointer-events-auto">
        {/* HUD */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start max-w-lg mx-auto text-white">
          <div className="flex flex-col">
            <span className="text-sm uppercase tracking-wider text-slate-400">Level {currentLevelConfig.level}</span>
            <div className="w-32 h-2 bg-slate-700 rounded-full mt-1 overflow-hidden">
              <div className="h-full bg-green-500 transition-all duration-300" style={{ width: `${progressPercent}%` }}></div>
            </div>
          </div>

          <button onClick={togglePause} className="p-2 bg-black/20 rounded-full hover:bg-black/40 backdrop-blur-sm transition-colors">
            {isPaused ? <Play size={24} fill="white" /> : <Pause size={24} fill="white" />}
          </button>
        </div>

        {/* Touch Controls */}
        <div className="absolute inset-y-0 left-0 w-1/2 z-10" onClick={moveLeft}></div>
        <div className="absolute inset-y-0 right-0 w-1/2 z-10" onClick={moveRight}></div>

        {/* Boss Warning */}
        {gameState === GameState.BOSS_INTRO && !isPaused && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-20">
            <div className="bg-red-900/90 border-4 border-red-500 p-8 rounded-xl animate-bounce text-center shadow-2xl">
              <h1 className="text-5xl font-black text-white mb-2 uppercase drop-shadow-md">BOSS FIGHT!</h1>
              <p className="text-2xl text-yellow-300 font-bold">Target: {currentLevelConfig.bossValue}</p>
            </div>
          </div>
        )}

        {/* Pause Menu Overlay */}
        {isPaused && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-50 animate-fade-in">
            <div className="bg-slate-800 p-8 rounded-2xl shadow-2xl border border-slate-700 flex flex-col gap-4 min-w-[250px]">
              <h2 className="text-3xl font-black text-white text-center mb-2">PAUSED</h2>

              <button
                onClick={togglePause}
                className="flex items-center justify-center gap-3 bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg active:scale-95"
              >
                <Play size={20} fill="currentColor" />
                RESUME
              </button>

              <button
                onClick={onRestart}
                className="flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg active:scale-95"
              >
                <RotateCcw size={20} />
                RESTART
              </button>

              <button
                onClick={onExit}
                className="flex items-center justify-center gap-3 bg-red-600 hover:bg-red-500 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg active:scale-95"
              >
                <Home size={20} />
                EXIT TO MENU
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GameRunner;