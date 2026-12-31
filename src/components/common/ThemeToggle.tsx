import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ compact = false, className = '' }) => {
  const { isLight, toggleTheme } = useTheme();

  return (
    <button
      id="global-theme-toggle-btn"
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
      title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
      className={`theme-toggle-btn inline-flex items-center justify-center gap-1.5 rounded-xl border transition-all duration-200 cursor-pointer shrink-0 ${
        compact ? 'p-2' : 'px-3 py-1.5 text-xs font-semibold'
      } ${
        isLight
          ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800 shadow-xs'
          : 'bg-white/5 hover:bg-white/10 border-white/15 text-slate-200'
      } ${className}`}
    >
      {isLight ? (
        <Moon className="w-4 h-4 text-slate-700" />
      ) : (
        <Sun className="w-4 h-4 text-amber-400" />
      )}
      {!compact && <span className="hidden sm:inline">{isLight ? 'Dark' : 'Light'}</span>}
    </button>
  );
};
