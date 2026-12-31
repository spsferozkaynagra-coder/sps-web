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

export const TimetableViews: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { activeTab, activeTeacher, classes, days, filteredClasses, handleDeletePeriod, handleDeleteSlot, handleOpenSlotModal, isLandscape, periods, sections, selectedClassId, selectedSectionId, selectedSubjectId, selectedTeacherId, setEditingPeriod, setPeriodEnd, setPeriodName, setPeriodNum, setPeriodStart, setPeriodType, setSelectedClassId, setSelectedSectionId, setSelectedSubjectId, setSelectedTeacherId, setShowPeriodModal, slots, subjects, teachers } = ctx;
  return (
    <>
      {/* ----------------- 2. WEEKLY GRID TAB ----------------- */}
      {(activeTab === 'weekly' || activeTab === 'class') && (
        <div className="space-y-4">
          {/* Custom style to enforce landscape printing */}
          <style>{`
            @media print {
              @page { size: landscape !important; }
              body { background: white !important; color: black !important; }
              .glass-panel { border: 1px solid #ddd !important; background: transparent !important; color: black !important; box-shadow: none !important; }
              button, .no-print { display: none !important; }
            }
          `}</style>

          {/* Class & Section Selector or Subject Selector */}
          <div className="flex items-center justify-between gap-4 glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex-wrap no-print">
            {activeTab === 'class' ? (
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-300">Class:</span>
                  <select
                    value={selectedClassId}
                    onChange={(e) => {
                      setSelectedClassId(e.target.value);
                      const sec = sections.find(s => s.classId === e.target.value);
                      setSelectedSectionId(sec?.id || '');
                    }}
                    className="px-3 py-1.5 text-xs bg-slate-900 border border-white/20 rounded-xl text-white font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-400"
                  >
                    {filteredClasses.map(c => (
                      <option key={c.id} value={c.id} className="bg-slate-900 text-white">{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-300">Section:</span>
                  <select
                    value={selectedSectionId}
                    onChange={(e) => setSelectedSectionId(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-slate-900 border border-white/20 rounded-xl text-white font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-400"
                  >
                    {sections.filter(s => s.classId === selectedClassId).map(s => (
                      <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name}</option>
                    ))}
                  </select>
                </div>

                <span className="text-xs text-indigo-300 font-bold bg-indigo-500/20 px-3 py-1 rounded-xl border border-indigo-500/30">
                  Total Weekly Periods: {slots.filter(s => s.classId === selectedClassId && s.sectionId === selectedSectionId).length}
                </span>
                <span className="text-xs text-emerald-300 font-bold bg-emerald-500/20 px-3 py-1 rounded-xl border border-emerald-500/30">
                  Active Subjects: {new Set(slots.filter(s => s.classId === selectedClassId && s.sectionId === selectedSectionId).map(s => s.subjectId)).size}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xs font-bold text-slate-300">Select Subject:</span>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-slate-900 border border-amber-500/30 rounded-xl text-amber-300 font-semibold focus:outline-none focus:ring-1 focus:ring-amber-500"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name} ({s.code})</option>
                  ))}
                </select>
                <span className="text-xs text-indigo-300 font-bold bg-indigo-500/20 px-3 py-1 rounded-xl border border-indigo-500/30">
                  Weekly Classes for this Subject: {slots.filter(s => s.subjectId === selectedSubjectId).length}
                </span>
              </div>
            )}

            <div className="flex items-center gap-3 flex-wrap">
              {/* Landscape / Portrait Orientation Toggles */}


              <button
                onClick={() => handleOpenSlotModal()}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Period Entry</span>
              </button>
            </div>
          </div>

          {/* Weekly Matrix Table */}
          <div className={`glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden border border-white/10 transition-all duration-300 ${isLandscape ? 'w-full max-w-none' : 'max-w-7xl mx-auto'}`}>
            <div className="overflow-x-auto">
              <table className={`w-full text-xs text-center border-collapse transition-all ${isLandscape ? 'min-w-[1250px]' : 'min-w-[950px]'}`}>
                <thead className="bg-white/10 text-slate-200 font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3.5 px-4 text-left w-28 uppercase text-[11px] tracking-wider bg-slate-900/80">Period / Day</th>
                    {days.map((day) => (
                      <th key={day} className="py-3.5 px-3 min-w-[140px] border-l border-white/10 uppercase text-[11px] text-indigo-300 font-extrabold">
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {periods.map((prd) => {
                    const isBreak = prd.type === 'Break';

                    if (isBreak) {
                      return (
                        <tr key={prd.id} className="bg-amber-500/10 border-y border-amber-500/30">
                          <td className="py-2.5 px-4 text-left font-bold text-amber-300 font-mono text-[11px]">
                            {prd.name} <span className="block text-[11px] text-slate-400 font-normal">{prd.startTime} - {prd.endTime}</span>
                          </td>
                          <td colSpan={days.length} className="py-2.5 px-3 text-center font-black tracking-widest text-amber-300 uppercase text-xs">
                            ☕ {prd.name} ({prd.startTime} - {prd.endTime})
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={prd.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3.5 px-4 text-left font-bold text-white bg-slate-900/60 border-r border-white/10">
                          <span className="block text-indigo-300 text-[11px] font-extrabold">{prd.name}</span>
                          <span className="text-[11px] font-mono text-slate-400 font-normal block">{prd.startTime} - {prd.endTime}</span>
                        </td>

                        {days.map((day) => {
                          const isWeeklyTab = activeTab === 'weekly';
                          const matchedSlots = isWeeklyTab
                            ? slots.filter(s => s.subjectId === selectedSubjectId && s.day === day && s.periodNumber === prd.periodNumber)
                            : slots.filter(s => s.classId === selectedClassId && s.sectionId === selectedSectionId && s.day === day && s.periodNumber === prd.periodNumber);

                          if (matchedSlots.length === 0) {
                            return (
                              <td
                                key={day}
                                onClick={() => handleOpenSlotModal(undefined, day, prd.periodNumber)}
                                className="py-3 px-2 border-l border-white/5 text-slate-500 text-[11px] hover:bg-indigo-500/10 cursor-pointer transition-all group"
                              >
                                <span className="opacity-0 group-hover:opacity-100 text-[11px] text-indigo-400 font-bold flex items-center justify-center gap-1">
                                  <Plus className="w-3 h-3" /> Assign
                                </span>
                              </td>
                            );
                          }

                          return (
                            <td key={day} className="py-2 px-1.5 border-l border-white/5 align-top">
                              <div className="space-y-2">
                                {matchedSlots.map((slot) => {
                                  const clsName = classes.find(c => c.id === slot.classId)?.name || slot.classId;
                                  const secName = sections.find(s => s.id === slot.sectionId)?.name || slot.sectionId;

                                  return (
                                    <div
                                      key={slot.id || `${slot.classId}-${slot.sectionId}`}
                                      className={`p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-left relative group hover:border-indigo-400/60 transition-all shadow-md ${
                                        isLandscape && !isWeeklyTab ? 'min-h-[85px] flex flex-col justify-between' : 'space-y-1'
                                      }`}
                                    >
                                      <div className="space-y-1">
                                        <div className="flex items-start justify-between gap-1">
                                          <span className="font-extrabold text-white block text-[11px] truncate leading-tight">
                                            {isWeeklyTab ? `${clsName} (${secName})` : slot.subjectName}
                                          </span>
                                          <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity shrink-0">
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenSlotModal(slot);
                                              }}
                                              className="p-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-[11px]"
                                              title="Edit Slot"
                                            >
                                              <Edit className="w-2.5 h-2.5" />
                                            </button>
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteSlot(slot.id!);
                                              }}
                                              className="p-1 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[11px]"
                                              title="Delete Slot"
                                            >
                                              <Trash2 className="w-2.5 h-2.5" />
                                            </button>
                                          </div>
                                        </div>

                                        <span className="text-[11px] text-slate-300 flex items-center gap-1">
                                          <User className="w-3 h-3 text-slate-400 shrink-0" />
                                          <span className="truncate">{slot.teacherName}</span>
                                        </span>
                                      </div>

                                      <div className="flex items-center justify-between gap-1 mt-1.5 pt-1.5 border-t border-indigo-500/10">
                                        <span className="text-[11px] font-mono text-indigo-300 block font-bold truncate">
                                          📍 {slot.roomNumber || 'Room 301'}
                                        </span>
                                        {slot.customStartTime && slot.customEndTime && (
                                          <span className="text-[11px] font-mono text-amber-300 font-extrabold bg-amber-500/20 px-1 py-0.5 rounded-md border border-amber-500/20 shrink-0" title="Custom manual time override">
                                            ⏰ {slot.customStartTime}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------- 3. PERIOD MANAGEMENT TAB ----------------- */}
      {activeTab === 'periods' && (
        <div className="space-y-4">
          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400" />
                <span>School Period & Bell Schedule Configuration</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Define school period durations, break times, assemblies, and lecture slots.
              </p>
            </div>

            <button
              onClick={() => {
                setEditingPeriod(null);
                setPeriodNum(periods.length + 1);
                setPeriodName(`${periods.length + 1}th Period`);
                setPeriodStart('01:00 PM');
                setPeriodEnd('01:40 PM');
                setPeriodType('Lecture');
                setShowPeriodModal(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Period</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {periods.map((prd) => (
              <div
                key={prd.id}
                className={`glass-panel p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                  prd.type === 'Break' ? 'border-amber-500/40 bg-amber-950/20' : 'border-white/10 hover:border-indigo-400/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <span className="font-extrabold text-sm text-white">{prd.name}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      prd.type === 'Break' ? 'bg-amber-500/20 text-amber-300' : 'bg-indigo-500/20 text-indigo-300'
                    }`}>
                      {prd.type}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 font-mono text-xs text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Start Time:</span>
                      <span className="font-bold text-white">{prd.startTime}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">End Time:</span>
                      <span className="font-bold text-white">{prd.endTime}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-end gap-2">
                  <button
                    onClick={() => {
                      setEditingPeriod(prd);
                      setPeriodNum(prd.periodNumber);
                      setPeriodName(prd.name);
                      setPeriodStart(prd.startTime);
                      setPeriodEnd(prd.endTime);
                      setPeriodType(prd.type);
                      setShowPeriodModal(true);
                    }}
                    className="p-1.5 bg-white/10 hover:bg-indigo-600 text-white rounded-lg text-xs"
                    title="Edit Period"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeletePeriod(prd.id)}
                    className="p-1.5 bg-rose-900/40 hover:bg-rose-600 text-rose-300 hover:text-white rounded-lg text-xs"
                    title="Delete Period"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ----------------- 4. TEACHER TIMETABLE TAB ----------------- */}
      {activeTab === 'teacher' && (
        <div className="space-y-4">
          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-300">Select Faculty / Teacher:</span>
              <select
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="px-3 py-1.5 bg-slate-900 border border-white/20 rounded-xl text-white font-bold text-xs focus:ring-1 focus:ring-indigo-400"
              >
                {teachers.map(t => (
                  <option key={t.id} value={t.id}>{t.name} ({t.designation || 'Faculty'})</option>
                ))}
              </select>
            </div>

            {activeTeacher && (
              <div className="flex items-center gap-3">
                <span className="text-xs text-indigo-300 font-bold bg-indigo-500/20 px-3 py-1 rounded-xl border border-indigo-500/30">
                  Weekly Teaching Load: {slots.filter(s => s.teacherId === selectedTeacherId).length} Periods / Week
                </span>

                <button
                  onClick={() => handleOpenSlotModal()}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Period Entry</span>
                </button>
              </div>
            )}
          </div>

          <div className="glass-panel p-5 rounded-2xl border border-white/10">
            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3 flex-wrap gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-indigo-400" />
                <span>Weekly Individual Workload Schedule for {activeTeacher?.name || 'Selected Faculty'}</span>
              </h3>
              <span className="text-[11px] font-mono text-slate-400">
                Department: {activeTeacher?.department || 'Faculty'} • Designation: {activeTeacher?.designation || 'Teacher'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-center border-collapse min-w-[950px]">
                <thead className="bg-white/10 text-slate-200 font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3.5 px-4 text-left w-28 uppercase text-[11px] tracking-wider bg-slate-900/80">Period / Day</th>
                    {days.map((day) => (
                      <th key={day} className="py-3.5 px-3 min-w-[140px] border-l border-white/10 uppercase text-[11px] text-indigo-300 font-extrabold">
                        {day}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/5">
                  {periods.map((prd) => {
                    const isBreak = prd.type === 'Break';

                    if (isBreak) {
                      return (
                        <tr key={prd.id} className="bg-amber-500/10 border-y border-amber-500/30">
                          <td className="py-2.5 px-4 text-left font-bold text-amber-300 font-mono text-[11px]">
                            {prd.name} <span className="block text-[11px] text-slate-400 font-normal">{prd.startTime} - {prd.endTime}</span>
                          </td>
                          <td colSpan={days.length} className="py-2.5 px-3 text-center font-black tracking-widest text-amber-300 uppercase text-xs">
                            ☕ {prd.name} ({prd.startTime} - {prd.endTime})
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={prd.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3.5 px-4 text-left font-bold text-white bg-slate-900/60 border-r border-white/10">
                          <span className="block text-indigo-300 text-[11px] font-extrabold">{prd.name}</span>
                          <span className="text-[11px] font-mono text-slate-400 font-normal block">{prd.startTime} - {prd.endTime}</span>
                        </td>

                        {days.map((day) => {
                          const slot = slots.find(s => s.teacherId === selectedTeacherId && s.day === day && s.periodNumber === prd.periodNumber);

                          if (!slot) {
                            return (
                              <td
                                key={day}
                                onClick={() => handleOpenSlotModal(undefined, day, prd.periodNumber)}
                                className="py-3 px-2 border-l border-white/5 text-slate-500 text-[11px] hover:bg-indigo-500/10 cursor-pointer transition-all group"
                              >
                                <span className="opacity-0 group-hover:opacity-100 text-[11px] text-indigo-400 font-bold flex items-center justify-center gap-1">
                                  <Plus className="w-3 h-3" /> Assign
                                </span>
                              </td>
                            );
                          }

                          const clsName = classes.find(c => c.id === slot.classId)?.name || slot.classId;
                          const secName = sections.find(s => s.id === slot.sectionId)?.name || slot.sectionId;

                          return (
                            <td key={day} className="py-2 px-1.5 border-l border-white/5">
                              <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-left relative group hover:border-indigo-400/60 transition-all shadow-md space-y-1">
                                <div className="space-y-1">
                                  <div className="flex items-start justify-between gap-1">
                                    <span className="font-extrabold text-white block text-[11px] truncate leading-tight">{slot.subjectName}</span>
                                    <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity shrink-0 no-print">
                                      <button
                                        onClick={() => handleOpenSlotModal(slot)}
                                        className="p-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-[11px]"
                                        title="Edit Slot"
                                      >
                                        <Edit className="w-2.5 h-2.5" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteSlot(slot.id!)}
                                        className="p-1 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-[11px]"
                                        title="Delete Slot"
                                      >
                                        <Trash2 className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  </div>
                                  
                                  <span className="text-[11px] text-slate-300 flex items-center gap-1 font-bold">
                                    <Users className="w-3 h-3 text-indigo-400 shrink-0" />
                                    <span className="truncate">{clsName} ({secName})</span>
                                  </span>
                                </div>

                                <div className="flex items-center justify-between gap-1 mt-1.5 pt-1.5 border-t border-indigo-500/10">
                                  <span className="text-[11px] font-mono text-indigo-300 block font-bold truncate">
                                    📍 {slot.roomNumber || 'Room 301'}
                                  </span>
                                </div>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
