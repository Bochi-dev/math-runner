import React from 'react';
import { LEVELS } from '../constants';
import { Lock, Star, ArrowLeft, Play } from 'lucide-react';

interface LevelSelectProps {
  maxUnlockedLevel: number;
  onSelectLevel: (levelIndex: number) => void;
  onBack: () => void;
}

const LevelSelect: React.FC<LevelSelectProps> = ({ maxUnlockedLevel, onSelectLevel, onBack }) => {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-slate-900 text-white z-50 animate-fade-in">
      <div className="w-full max-w-lg h-full flex flex-col">
        <div className="flex items-center mb-8 mt-4">
            <button 
                onClick={onBack} 
                className="p-3 bg-slate-800 hover:bg-slate-700 rounded-full transition-colors mr-4 shadow-lg border border-slate-700"
            >
                <ArrowLeft size={24} />
            </button>
            <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 drop-shadow-sm">
                SELECT LEVEL
            </h2>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 overflow-y-auto pb-8 custom-scrollbar">
            {LEVELS.map((levelConfig, index) => {
                const levelNum = index + 1;
                const isLocked = levelNum > maxUnlockedLevel;
                const isCompleted = levelNum < maxUnlockedLevel;
                
                return (
                    <button
                        key={levelConfig.level}
                        disabled={isLocked}
                        onClick={() => onSelectLevel(index)}
                        className={`
                            relative aspect-square rounded-2xl flex flex-col items-center justify-center p-4 transition-all duration-200 group
                            ${isLocked 
                                ? 'bg-slate-800/50 border-2 border-slate-800 opacity-60 grayscale' 
                                : 'bg-slate-800 border-2 border-blue-500/30 hover:border-blue-400 hover:bg-slate-750 hover:shadow-blue-500/20 hover:shadow-lg active:scale-95'
                            }
                        `}
                    >
                        {isLocked ? (
                            <Lock size={32} className="text-slate-600 mb-2" />
                        ) : (
                            <div className="mb-2 bg-blue-600 w-12 h-12 rounded-full flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform">
                                <span className="text-2xl font-bold">{levelNum}</span>
                            </div>
                        )}
                        
                        <span className={`text-xs uppercase tracking-wider font-bold ${isLocked ? 'text-slate-600' : 'text-slate-300'}`}>
                            {isLocked ? 'Locked' : `Level ${levelNum}`}
                        </span>

                        {isCompleted && (
                             <div className="absolute top-2 right-2 text-yellow-400 drop-shadow-md">
                                <Star size={16} fill="currentColor" />
                             </div>
                        )}
                    </button>
                );
            })}
        </div>
      </div>
    </div>
  );
};

export default LevelSelect;