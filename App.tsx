import React, { useState, useEffect } from 'react';
import GameRunner from './components/GameRunner';
import LevelSelect from './components/LevelSelect';
import { LEVELS } from './constants';
import { Play, Trophy, RotateCcw, Calculator, GraduationCap, Menu, List } from 'lucide-react';
import { DebugProvider } from './components/DebugContext';
import DebugOverlay from './components/DebugOverlay';

enum AppState {
  MENU,
  LEVEL_SELECT,
  GAME,
  RESULT
}

const AppContent: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.MENU);
  const [levelIndex, setLevelIndex] = useState(0);
  const [maxUnlockedLevel, setMaxUnlockedLevel] = useState(1);
  const [lastResult, setLastResult] = useState<{ won: boolean; score: number } | null>(null);
  const [gameKey, setGameKey] = useState(0); // To force remount of GameRunner

  // Load progress on mount
  useEffect(() => {
    const saved = localStorage.getItem('mathRunner_maxLevel');
    if (saved) {
      setMaxUnlockedLevel(parseInt(saved, 10));
    }
  }, []);

  const saveProgress = (newMax: number) => {
    setMaxUnlockedLevel(newMax);
    localStorage.setItem('mathRunner_maxLevel', newMax.toString());
  };

  const goToLevelSelect = () => {
    setAppState(AppState.LEVEL_SELECT);
  };

  const startLevel = (idx: number) => {
    setLevelIndex(idx);
    setGameKey(prev => prev + 1); // Ensure fresh game instance
    setAppState(AppState.GAME);
  };

  const handleGameOver = (won: boolean, score: number) => {
    setLastResult({ won, score });

    if (won) {
      // Unlock next level logic
      const currentLevelNum = levelIndex + 1;
      if (currentLevelNum === maxUnlockedLevel && currentLevelNum < LEVELS.length) {
        saveProgress(maxUnlockedLevel + 1);
      }
    }

    setAppState(AppState.RESULT);
  };

  const nextLevel = () => {
    if (levelIndex + 1 < LEVELS.length) {
      startLevel(levelIndex + 1);
    } else {
      // All levels done
      goToLevelSelect();
    }
  };

  const retryLevel = () => {
    startLevel(levelIndex);
  };

  const goToMenu = () => {
    setAppState(AppState.MENU);
  };

  const hasNextLevel = levelIndex + 1 < LEVELS.length;

  return (
    <div className="w-full h-screen bg-slate-900 flex items-center justify-center overflow-hidden font-sans">
      <DebugOverlay />
      <div className="w-full h-full max-w-lg bg-slate-800 relative shadow-2xl overflow-hidden">

        {/* Main Menu */}
        {appState === AppState.MENU && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-gradient-to-br from-indigo-900 to-purple-900 text-white z-50 animate-fade-in">
            <div className="mb-8 p-6 bg-white/10 rounded-full backdrop-blur-md animate-pulse">
              <Calculator size={64} className="text-yellow-400" />
            </div>
            <h1 className="text-5xl font-black mb-2 text-center drop-shadow-lg tracking-tight">
              MATH <span className="text-yellow-400">RUNNER</span>
            </h1>
            <p className="text-slate-300 mb-12 text-center text-lg">
              Scholastic Edition
            </p>

            <button
              onClick={goToLevelSelect}
              className="group relative w-full max-w-xs bg-green-500 hover:bg-green-400 text-white font-bold py-4 px-8 rounded-2xl shadow-[0_8px_0_rgb(21,128,61)] hover:shadow-[0_4px_0_rgb(21,128,61)] active:shadow-none active:translate-y-2 transition-all flex items-center justify-center gap-3 text-xl"
            >
              <Play className="fill-current" />
              PLAY
            </button>

            <div className="mt-8 text-center text-slate-400 text-sm">
              <p>Controls: Arrow Keys to move, 'P' to Pause</p>
              <p className="mt-2">Grow your number to defeat the boss!</p>
            </div>
          </div>
        )}

        {/* Level Selection */}
        {appState === AppState.LEVEL_SELECT && (
          <LevelSelect
            maxUnlockedLevel={maxUnlockedLevel}
            onSelectLevel={startLevel}
            onBack={goToMenu}
          />
        )}

        {/* Game Instance */}
        {appState === AppState.GAME && (
          <GameRunner
            key={gameKey}
            levelIndex={levelIndex}
            onGameOver={handleGameOver}
            onRestart={retryLevel}
            onExit={goToMenu}
          />
        )}

        {/* Results Screen */}
        {appState === AppState.RESULT && lastResult && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-black/80 backdrop-blur-lg text-white z-50 animate-fade-in">
            {lastResult.won ? (
              <>
                <Trophy size={80} className="text-yellow-400 mb-6 animate-bounce" />
                <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500 mb-4">
                  VICTORY!
                </h2>
                <p className="text-xl mb-2">Level {levelIndex + 1} Complete</p>
                <p className="text-lg text-slate-400 mb-8">Final Score: {lastResult.score}</p>

                <div className="flex flex-col gap-3 w-full max-w-xs">
                  {hasNextLevel ? (
                    <button
                      onClick={nextLevel}
                      className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 px-8 rounded-2xl shadow-[0_6px_0_rgb(30,58,138)] active:translate-y-1 transition-all flex items-center justify-center gap-2"
                    >
                      <GraduationCap />
                      NEXT LEVEL
                    </button>
                  ) : (
                    <div className="p-4 bg-yellow-500/20 rounded-xl text-center border border-yellow-500/50 mb-2">
                      <span className="text-yellow-300 font-bold">ALL LEVELS COMPLETE!</span>
                    </div>
                  )}

                  <button
                    onClick={retryLevel}
                    className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 px-8 rounded-2xl shadow-[0_6px_0_rgb(51,65,85)] active:translate-y-1 transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw size={20} />
                    REPLAY LEVEL
                  </button>

                  <button
                    onClick={goToLevelSelect}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 px-8 rounded-2xl border border-slate-600 transition-all flex items-center justify-center gap-2"
                  >
                    <List size={20} />
                    LEVEL SELECT
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="mb-6 relative">
                  <div className="absolute inset-0 bg-red-500 rounded-full blur-xl opacity-20"></div>
                  <RotateCcw size={80} className="text-red-500 relative z-10" />
                </div>
                <h2 className="text-5xl font-black text-red-500 mb-4">DEFEATED</h2>
                <p className="text-xl text-slate-300 mb-8 text-center">
                  The boss was too strong.<br />Try to catch more green gates!
                </p>
                <div className="flex flex-col gap-3 w-full max-w-xs">
                  <button
                    onClick={retryLevel}
                    className="w-full bg-slate-600 hover:bg-slate-500 text-white font-bold py-4 px-8 rounded-2xl shadow-[0_6px_0_rgb(51,65,85)] active:translate-y-1 transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw />
                    TRY AGAIN
                  </button>

                  <button
                    onClick={goToLevelSelect}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 px-8 rounded-2xl border border-slate-600 transition-all flex items-center justify-center gap-2"
                  >
                    <List size={20} />
                    LEVEL SELECT
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <DebugProvider>
      <AppContent />
    </DebugProvider>
  );
};

export default App;