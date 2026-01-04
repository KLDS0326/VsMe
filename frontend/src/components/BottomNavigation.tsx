import React from 'react';
import { NavLink } from 'react-router-dom';
import { Timer, Trophy } from 'lucide-react';
import { twMerge } from 'tailwind-merge';
import { useStore } from '../store/useStore';

const BottomNavigation = () => {
    const { t } = useStore();

    return (
        <nav className="fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border flex items-center justify-around z-50 px-4 pb-safe">
            <NavLink
                to="/stopwatch"
                className={({ isActive }) => twMerge(
                    "flex flex-col items-center justify-center w-full h-full text-zinc-500 transition-colors duration-200",
                    isActive && "text-primary"
                )}
            >
                <Timer className="w-6 h-6 mb-1" />
                <span className="text-xs font-medium">{t('stopwatch')}</span>
            </NavLink>

            <NavLink
                to="/rank"
                className={({ isActive }) => twMerge(
                    "flex flex-col items-center justify-center w-full h-full text-zinc-500 transition-colors duration-200",
                    isActive && "text-primary"
                )}
            >
                <Trophy className="w-6 h-6 mb-1" />
                <span className="text-xs font-medium">{t('rank')}</span>
            </NavLink>
        </nav>
    );
};

export default BottomNavigation;
