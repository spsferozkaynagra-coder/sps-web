import React from 'react';
import { Calendar as CalendarIcon, X, Clock, Award, Shield } from 'lucide-react';

interface ScheduleEntry {
  id: string;
  title: string;
  date: string;
  time: string;
  status: string;
}

interface ScheduleListModalProps {
  schedulesList: ScheduleEntry[];
  role: string;
  onClose: () => void;
  onGoToExams: () => void;
}

export const ScheduleListModal: React.FC<ScheduleListModalProps> = ({
  schedulesList,
  role,
  onClose,
  onGoToExams
}) => {
  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200 overflow-hidden">
      <div className="bg-slate-900/95 border border-purple-500/30 rounded-3xl max-w-2xl w-full max-h-[85vh] sm:max-h-[80vh] flex flex-col p-5 sm:p-6 shadow-2xl shadow-purple-950/50 relative overflow-hidden backdrop-blur-xl my-auto">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500" />
        <button
          id="calendar-schedule-close-btn"
          onClick={onClose}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 p-2 text-slate-400 hover:text-white rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors z-10"
          title="Close Schedule Modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-3.5 pr-10 shrink-0 pb-3 border-b border-white/10">
          <div className="p-3 rounded-2xl bg-purple-500/15 text-purple-300 border border-purple-500/30 shadow-inner shrink-0">
            <CalendarIcon className="w-5 h-5 sm:w-6 sm:h-6 text-purple-400" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">Educational &amp; Examination Schedule</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 font-semibold text-[11px] uppercase tracking-wider">
                SPS 2026 Session
              </span>
            </div>
            <p className="text-xs text-slate-400">Integrated schedule of active tests, date sheets &amp; campus events</p>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar py-3 my-1 space-y-2.5 pr-1">
          {schedulesList.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-slate-950/60 border border-white/5 space-y-3 my-auto">
              <div className="w-12 h-12 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mx-auto">
                <CalendarIcon className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <p className="text-sm font-semibold text-slate-200">No Active Exam Schedules Found</p>
                <p className="text-xs text-slate-400">There are currently no date sheets or scheduled assessments created in the system.</p>
              </div>
              <button
                onClick={() => { onClose(); onGoToExams(); }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/30 font-semibold text-xs transition-all"
              >
                <span>Go to Examinations to Schedule</span>
                <Award className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            schedulesList.map((item) => (
              <div key={item.id} className="group relative p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 hover:border-purple-500/40 hover:bg-slate-950 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
                <div className="space-y-1.5 min-w-0">
                  <h4 className="font-bold text-sm text-slate-100 group-hover:text-purple-200 transition-colors line-clamp-2">{item.title}</h4>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono font-bold text-[11px]">
                      <CalendarIcon className="w-3 h-3 text-emerald-400" />
                      {item.date}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-slate-300 text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      {item.time}
                    </span>
                  </div>
                </div>
                <span className={`shrink-0 px-3 py-1 rounded-full font-bold text-[11px] self-start sm:self-center transition-all ${
                  item.status === 'Active Today' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm shadow-emerald-500/20 animate-pulse' :
                  item.status === 'Upcoming' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'bg-slate-800 text-slate-300 border border-slate-700'
                }`}>
                  {item.status}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-slate-400 w-full sm:w-auto">
            <Shield className="w-4 h-4 text-purple-400 shrink-0" />
            <span>RBAC Access Protected • Current Role: <strong className="text-purple-300 capitalize">{role}</strong></span>
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0 justify-end">
            <button id="calendar-schedule-footer-close-btn" onClick={onClose} className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 hover:text-white font-semibold text-xs transition-colors">Close</button>
            <button id="calendar-view-more-examinations-btn" onClick={() => { onClose(); onGoToExams(); }} className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]">
              <span>View More on Examinations Tab</span>
              <Award className="w-4 h-4 text-amber-300" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
