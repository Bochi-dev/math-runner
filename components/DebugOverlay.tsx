import React, { useEffect, useRef } from 'react';
import { useDebug, LogType } from './DebugContext';
import { X, Trash2, Eye, EyeOff, Terminal } from 'lucide-react';

const DebugOverlay: React.FC = () => {
    const { logs, clearLogs, isVisible, toggleVisibility } = useDebug();
    const bottomRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to top of list (since we reverse map, newer is top) is default behavior 
    // but if we want "terminal style" we might want newest at bottom.
    // Actually, usually overlay logs show newest at top for easy reading or bottom if chat style.
    // Let's stick to newest at top as implemented in context (unshift).

    if (!isVisible) {
        return (
            <button
                onClick={toggleVisibility}
                className="fixed bottom-4 right-4 bg-black/80 text-green-400 p-3 rounded-full shadow-lg z-[100] border border-green-500/30 hover:bg-black"
            >
                <Terminal size={24} />
            </button>
        );
    }

    const getTypeColor = (type: LogType) => {
        switch (type) {
            case 'error': return 'text-red-400';
            case 'warning': return 'text-yellow-400';
            case 'success': return 'text-green-400';
            default: return 'text-slate-300';
        }
    };

    return (
        <div className="fixed top-4 right-4 w-96 max-h-[50vh] bg-black/90 backdrop-blur-md border border-slate-700 rounded-lg shadow-2xl flex flex-col z-[100] font-mono text-xs overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-2 bg-slate-800 border-b border-slate-700">
                <div className="flex items-center gap-2 text-slate-300 font-bold">
                    <Terminal size={14} />
                    <span>DEBUG LOG</span>
                    <span className="bg-slate-700 px-1.5 rounded-sm text-[10px] text-slate-400">{logs.length}</span>
                </div>
                <div className="flex items-center gap-1">
                    <button onClick={clearLogs} className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white" title="Clear">
                        <Trash2 size={14} />
                    </button>
                    <button onClick={toggleVisibility} className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white" title="Hide">
                        <X size={14} />
                    </button>
                </div>
            </div>

            {/* Logs Area */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {logs.length === 0 && (
                    <div className="text-slate-500 italic text-center py-4">No logs yet...</div>
                )}
                {logs.map(log => (
                    <div key={log.id} className="flex gap-2 hover:bg-white/5 p-1 rounded transition-colors break-words">
                        <span className="text-slate-500 shrink-0">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 })}
                        </span>
                        <span className={`${getTypeColor(log.type)}`}>
                            {log.message}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default DebugOverlay;
