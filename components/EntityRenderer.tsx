import React from 'react';
import { Entity, EntityType, MathOperation } from '../types';
import { OP_COLORS, OP_SYMBOLS } from '../constants';
import { ShieldAlert, Zap, Star } from 'lucide-react';

interface Props {
  entity: Entity;
}

const EntityRenderer: React.FC<Props> = ({ entity }) => {
  // Calculated simple visual perspective scale based on Y position (0-100 range mostly)
  // Y=100 is far away, Y=0 is at player.
  // Note: In our game loop, Y goes from 100 -> 0.
  
  const isGate = entity.type === EntityType.GATE;
  const isObstacle = entity.type === EntityType.OBSTACLE;
  const isCoin = entity.type === EntityType.COIN;

  // Scale calculation helper
  const scale = 0.5 + (100 - entity.y) / 100;
  const zIndex = 100 - Math.floor(entity.y);
  const opacity = Math.min(1, (100 - entity.y) / 10); // Quick fade in

  if (isGate && entity.operation) {
    const bgColor = OP_COLORS[entity.operation];
    const symbol = OP_SYMBOLS[entity.operation];
    
    return (
      <div
        className={`absolute flex items-center justify-center border-4 border-white/20 rounded-lg shadow-lg ${bgColor} text-white font-bold backdrop-blur-sm`}
        style={{
          left: `${entity.lane * 33.33}%`,
          bottom: `${entity.y}%`,
          width: '30%', // Slightly less than 33% to leave gaps
          height: '60px', 
          transform: `translateX(5%) scale(${scale})`,
          opacity,
          zIndex,
        }}
      >
        <div className="flex flex-col items-center">
          <span className="text-3xl drop-shadow-md">{symbol}{entity.value}</span>
        </div>
      </div>
    );
  }

  if (isCoin) {
    return (
      <div
        className="absolute flex items-center justify-center"
        style={{
          left: `${entity.lane * 33.33}%`,
          bottom: `${entity.y}%`,
          width: '33.33%',
          height: '60px',
          transform: `scale(${scale})`,
          zIndex,
          opacity
        }}
      >
         <div className="relative animate-pulse">
            <div className="absolute inset-0 bg-yellow-400 blur-lg opacity-50 rounded-full"></div>
            <Star size={48} className="text-yellow-300 fill-yellow-500 drop-shadow-lg relative z-10" />
            <div className="absolute top-full left-1/2 -translate-x-1/2 text-yellow-200 font-bold text-lg drop-shadow-md">
                +{entity.value}
            </div>
         </div>
      </div>
    );
  }

  if (isObstacle) {
    // Drop animation logic
    // Obstacles fall from sky between y=100 and y=40
    // Height in pixels relative to the perspective plane
    const dropHeight = Math.max(0, (entity.y - 40) * 8); 

    return (
      <div
            className="absolute flex items-center justify-center"
            style={{
            left: `${entity.lane * 33.33}%`,
            bottom: `${entity.y}%`,
            width: '33.33%',
            height: '60px',
            transform: `scale(${scale})`,
            zIndex,
            }}
        >
            {/* Shadow indicator on the floor - fades in as object gets closer to ground */}
            <div 
                className="absolute bottom-0 w-2/3 h-4 bg-black/50 rounded-full blur-sm transition-all"
                style={{ 
                    opacity: Math.max(0, 1 - dropHeight / 300), 
                    transform: `scale(${Math.max(0, 1 - dropHeight / 500)})` 
                }}
            />

            {/* Falling Obstacle Body */}
            <div 
                className="w-2/3 h-full bg-red-600 border-b-4 border-red-800 rounded-t-lg shadow-xl flex items-center justify-center relative overflow-hidden ring-2 ring-red-400 ring-offset-2 ring-offset-transparent"
                style={{
                    transform: `translateY(-${dropHeight}px)`
                }}
            >
                {/* Hazard Stripes */}
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, #000 10px, #000 20px)' }}></div>
                <ShieldAlert size={32} className="text-white relative z-10" />
                <span className="text-white font-bold ml-2 relative z-10">-{entity.value}</span>
            </div>
      </div>
    );
  }

  return null;
};

export default EntityRenderer;