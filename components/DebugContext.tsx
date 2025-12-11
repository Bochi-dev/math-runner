import React, { createContext, useState, useContext, ReactNode } from 'react';

export type LogType = 'info' | 'warning' | 'error' | 'success';

export interface LogEntry {
    id: number;
    timestamp: number;
    message: string;
    type: LogType;
}

interface DebugContextProps {
    logs: LogEntry[];
    addLog: (message: string, type?: LogType) => void;
    clearLogs: () => void;
    isVisible: boolean;
    toggleVisibility: () => void;
}

const DebugContext = createContext<DebugContextProps | undefined>(undefined);

export const DebugProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [isVisible, setIsVisible] = useState(true);

    const addLog = (message: string, type: LogType = 'info') => {
        setLogs(prev => {
            const newLog = {
                id: Date.now() + Math.random(),
                timestamp: Date.now(),
                message,
                type
            };
            // Keep last 100 logs
            return [newLog, ...prev].slice(0, 100);
        });
    };

    const clearLogs = () => setLogs([]);
    const toggleVisibility = () => setIsVisible(prev => !prev);

    return (
        <DebugContext.Provider value={{ logs, addLog, clearLogs, isVisible, toggleVisibility }}>
            {children}
        </DebugContext.Provider>
    );
};

export const useDebug = () => {
    const context = useContext(DebugContext);
    if (!context) {
        throw new Error('useDebug must be used within a DebugProvider');
    }
    return context;
};
