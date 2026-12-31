import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  TimetableSlot,
  SchoolPeriod,
  ClassItem,
  Section,
  Subject,
  Teacher
} from '../../../types';
import { api } from '../../../services/api';
import { downloadElementAsPDF } from '../../../utils/pdfExport';
import { PrintableDocument } from '../../common/PrintableDocument';
import {
  CalendarDays,
  Clock,
  User,
  BookOpen,
  Building2,
  Printer,
  Download,
  Loader2,
  Plus,
  Trash2,
  Edit,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Layers,
  Grid,
  Users,
  X,
  LayoutDashboard,
  Zap,
  ShieldAlert,
  Search,
  Wrench
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const TimetableConflictInspector: React.FC<{ isModal?: boolean; ctx: any }> = ({ isModal = false, ctx }) => {
  const { allConflictsList, classes, handleAutoFixAllConflicts, handleAutoFixSingleConflict, handleDeleteSlot, handleOpenSlotModal, sections, setShowConflictModal, slots, subjects } = ctx;
    return (
    <div className="space-y-5 text-xs">
      {/* Header & Quick Action Banner */}
      <div className="glass-panel p-5 rounded-2xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            <span>🔍 Intelligent Timetable Conflict Inspector & Fixer</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Scans all class sections, teacher schedules, and room allocations for double-bookings or collisions.
          </p>
        </div>

        {allConflictsList.length > 0 && (
          <button
            onClick={handleAutoFixAllConflicts}
            className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-600/20 flex items-center gap-2 border border-emerald-300/30 shrink-0"
          >
            <Sparkles className="w-4 h-4 text-amber-200" />
            <span>🪄 Auto-Fix All Conflicts ({allConflictsList.length})</span>
          </button>
        )}
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-panel p-4 rounded-2xl border border-rose-500/30 bg-rose-950/20">
          <span className="text-[11px] text-rose-300 font-bold uppercase tracking-wider block">Teacher Double-Bookings</span>
          <p className="text-2xl font-black text-rose-400 font-mono mt-1">
            {allConflictsList.filter(c => c.type === 'Teacher').length}
          </p>
          <span className="text-[11px] text-slate-400 block mt-1">Faculty assigned to 2 classes in same period</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-amber-500/30 bg-amber-950/20">
          <span className="text-[11px] text-amber-300 font-bold uppercase tracking-wider block">Class Overlaps</span>
          <p className="text-2xl font-black text-amber-400 font-mono mt-1">
            {allConflictsList.filter(c => c.type === 'Class').length}
          </p>
          <span className="text-[11px] text-slate-400 block mt-1">Sections with multiple subjects in same period</span>
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-purple-500/30 bg-purple-950/20">
          <span className="text-[11px] text-purple-300 font-bold uppercase tracking-wider block">Room Collisions</span>
          <p className="text-2xl font-black text-purple-400 font-mono mt-1">
            {allConflictsList.filter(c => c.type === 'Room').length}
          </p>
          <span className="text-[11px] text-slate-400 block mt-1">Same Room/Lab assigned to 2 classes</span>
        </div>
      </div>

      {/* Conflicts List */}
      {allConflictsList.length === 0 ? (
        <div className="glass-panel p-10 rounded-2xl border border-emerald-500/30 bg-emerald-950/10 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <h3 className="text-base font-bold text-white">🎉 Zero Timetable Conflicts Found!</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            All teacher schedules, class slots, and room numbers are 100% collision-free and properly synchronized.
          </p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {allConflictsList.map((cf, index) => {
            const clsA = classes.find(c => c.id === cf.slotA.classId)?.name || cf.slotA.classId;
            const secA = sections.find(s => s.id === cf.slotA.sectionId)?.name || cf.slotA.sectionId;
            const clsB = classes.find(c => c.id === cf.slotB.classId)?.name || cf.slotB.classId;
            const secB = sections.find(s => s.id === cf.slotB.sectionId)?.name || cf.slotB.sectionId;

            return (
              <div key={cf.id} className="glass-panel p-4 rounded-2xl border border-rose-500/40 bg-rose-950/15 space-y-3 shadow-lg">
                {/* Conflict Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider text-white shadow-md ${
                      cf.type === 'Teacher' ? 'bg-rose-600' : cf.type === 'Class' ? 'bg-amber-600' : 'bg-purple-600'
                    }`}>
                      Conflict #{index + 1}: {cf.type} Overlap
                    </span>
                    <span className="text-xs font-bold text-amber-300 font-mono flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {cf.day} • {cf.periodName}
                    </span>
                  </div>

                  <button
                    onClick={() => handleAutoFixSingleConflict(cf)}
                    className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl text-[11px] font-bold flex items-center gap-1 self-start sm:self-auto"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Auto-Fix Slot</span>
                  </button>
                </div>

                {/* Conflict Details Note */}
                <p className="text-xs text-rose-200 font-medium bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
                  ⚠️ {cf.description}
                </p>

                {/* Slot Cards Side-by-Side Comparison */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {/* Slot A */}
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-indigo-300 text-xs">{clsA} ({secA})</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            if (isModal) setShowConflictModal(false);
                            handleOpenSlotModal(cf.slotA);
                          }}
                          className="p-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-[11px] flex items-center gap-1 px-2 font-bold"
                        >
                          <Edit className="w-3 h-3" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteSlot(cf.slotA.id!)}
                          className="p-1 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[11px] flex items-center gap-1 px-2 font-bold"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-white">{cf.slotA.subjectName}</p>
                      <p className="text-slate-300 flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>{cf.slotA.teacherName}</span>
                      </p>
                      <p className="text-indigo-400 font-mono text-[11px] font-bold">📍 {cf.slotA.roomNumber || 'N/A'}</p>
                    </div>
                  </div>

                  {/* Slot B */}
                  <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-rose-300 text-xs">{clsB} ({secB})</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            if (isModal) setShowConflictModal(false);
                            handleOpenSlotModal(cf.slotB);
                          }}
                          className="p-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-[11px] flex items-center gap-1 px-2 font-bold"
                        >
                          <Edit className="w-3 h-3" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteSlot(cf.slotB.id!)}
                          className="p-1 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[11px] flex items-center gap-1 px-2 font-bold"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-bold text-white">{cf.slotB.subjectName}</p>
                      <p className="text-slate-300 flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>{cf.slotB.teacherName}</span>
                      </p>
                      <p className="text-rose-400 font-mono text-[11px] font-bold">📍 {cf.slotB.roomNumber || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
