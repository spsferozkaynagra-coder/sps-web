import React from 'react';
import { GraduationCap, Sparkles } from 'lucide-react';

interface LoaderProps {
  message?: string;
  submessage?: string;
}

export const Loader: React.FC<LoaderProps> = ({ 
  message = "Supreme Public School", 
  submessage = "Loading academic portal & management system..." 
}) => {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-100 relative overflow-hidden select-none">
      {/* Background ambient glow circles */}
      <div className="absolute w-96 h-96 bg-blue-600/10 rounded-full blur-3xl -top-20 -left-20 pointer-events-none animate-pulse" />
      <div className="absolute w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl -bottom-20 -right-20 pointer-events-none animate-pulse delay-1000" />

      <div className="relative flex flex-col items-center max-w-sm text-center space-y-6">
        {/* Animated Branded Logo Container */}
        <div className="relative flex items-center justify-center">
          {/* Outer spinning ring */}
          <div className="absolute w-28 h-28 rounded-full border-2 border-dashed border-blue-500/30 animate-spin" style={{ animationDuration: '12s' }} />
          <div className="absolute w-24 h-24 rounded-full border border-emerald-500/40 animate-ping opacity-20" style={{ animationDuration: '3s' }} />
          
          {/* Core Logo Box */}
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-800 p-0.5 shadow-2xl shadow-blue-500/30 transform hover:scale-105 transition-transform duration-300">
            <div className="w-full h-full bg-white rounded-[22px] flex flex-col items-center justify-center p-2 relative overflow-hidden">
              <img
                src="/logo.jpg"
                alt="Supreme Public School Logo"
                className="w-full h-full object-contain rounded-xl animate-pulse"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 animate-pulse">
            <Sparkles className="w-3 h-3" />
          </div>
        </div>

        {/* Text Branding */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold tracking-wide">
            <span>Supreme Public School Portal</span>
          </div>
          <h2 className="text-xl font-black text-white tracking-tight">
            {message}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed max-w-xs">
            {submessage}
          </p>
        </div>

        {/* Loading Progress bar animation */}
        <div className="w-48 h-1.5 bg-slate-900 rounded-full overflow-hidden border border-white/5 relative">
          <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 rounded-full w-1/2 animate-[shimmer_1.5s_infinite_linear]" style={{
            animation: 'indeterminate 2s infinite ease-in-out'
          }} />
        </div>
      </div>

      <style>{`
        @keyframes indeterminate {
          0% { left: -35%; right: 100%; }
          60% { left: 100%; right: -35%; }
          100% { left: 100%; right: -35%; }
        }
      `}</style>
    </div>
  );
};
