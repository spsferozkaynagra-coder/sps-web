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

export const TimetableEntryModals: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { classes, convert24hTo12h, days, editingPeriod, editingSlot, formClassId, formCustomTime, formDay, formEndTime, formPeriodNumber, formRoom, formSectionId, formStartTime, formSubjectId, formTeacherId, handleSavePeriod, handleSaveSlot, periodEnd, periodName, periodNum, periodStart, periodType, periods, sections, setFormClassId, setFormCustomTime, setFormDay, setFormEndTime, setFormPeriodNumber, setFormRoom, setFormSectionId, setFormStartTime, setFormSubjectId, setFormTeacherId, setPeriodEnd, setPeriodName, setPeriodNum, setPeriodStart, setPeriodType, setShowConflictModal, setShowEntryModal, setShowPeriodModal, showConflictModal, showEntryModal, showPeriodModal, subjects, teachers, renderConflictInspector } = ctx;
  return (
    <>
      {/* ----------------- MODAL: ENTRY FORM ----------------- */}
      {showEntryModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-lg p-6 rounded-2xl border border-white/20 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-indigo-400" />
                <span>{editingSlot ? '✏️ Edit Timetable Slot' : '➕ Assign Class Timetable Slot'}</span>
              </h3>
              <button onClick={() => setShowEntryModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Day of Week *</label>
                  <select
                    value={formDay}
                    onChange={(e) => setFormDay(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-medium"
                    required
                  >
                    {days.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Period *</label>
                  <select
                    value={formPeriodNumber}
                    onChange={(e) => setFormPeriodNumber(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-medium"
                    required
                  >
                    {periods.filter(p => p.type !== 'Break').map(p => (
                      <option key={p.id} value={p.periodNumber}>{p.name} ({p.startTime})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Class *</label>
                  <select
                    value={formClassId}
                    onChange={(e) => {
                      setFormClassId(e.target.value);
                      const sec = sections.find(s => s.classId === e.target.value);
                      setFormSectionId(sec?.id || '');
                    }}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-medium"
                    required
                  >
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Section *</label>
                  <select
                    value={formSectionId}
                    onChange={(e) => setFormSectionId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-medium"
                    required
                  >
                    {sections.filter(s => s.classId === formClassId).length > 0 ? (
                      sections.filter(s => s.classId === formClassId).map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))
                    ) : (
                      <option value="all">All Sections</option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Subject *</label>
                <select
                  value={formSubjectId}
                  onChange={(e) => setFormSubjectId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-medium"
                  required
                >
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code || 'SUB'})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Assigned Teacher *</label>
                <select
                  value={formTeacherId}
                  onChange={(e) => setFormTeacherId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-medium"
                  required
                >
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.name} ({t.designation || 'Faculty'})</option>)}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Room / Lab Number</label>
                <input
                  type="text"
                  value={formRoom}
                  onChange={(e) => setFormRoom(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-mono"
                  placeholder="e.g. Room 301, Physics Lab"
                />
              </div>

              {/* ⏰ Manual custom time overrides for this slot */}
              <div className="bg-slate-900/60 p-3.5 rounded-xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formCustomTime}
                      onChange={(e) => setFormCustomTime(e.target.checked)}
                      className="rounded border-white/20 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                    />
                    <span>⏰ Manually Enter Custom Slot Timings</span>
                  </label>
                  <span className="text-[11px] text-indigo-300 font-medium">Overrides period time</span>
                </div>

                {formCustomTime && (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div>
                      <label className="block text-[11px] text-slate-400 font-medium mb-1">Start Time *</label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={formStartTime}
                          onChange={(e) => setFormStartTime(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-white font-mono text-xs"
                          placeholder="08:30 AM"
                          required={formCustomTime}
                        />
                        <input
                          type="time"
                          onChange={(e) => {
                            if (e.target.value) setFormStartTime(convert24hTo12h(e.target.value));
                          }}
                          className="px-1 bg-slate-900 border border-white/20 rounded-lg text-white cursor-pointer text-xs"
                          title="Select Start Time"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 font-medium mb-1">End Time *</label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={formEndTime}
                          onChange={(e) => setFormEndTime(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-slate-900 border border-white/20 rounded-lg text-white font-mono text-xs"
                          placeholder="09:15 AM"
                          required={formCustomTime}
                        />
                        <input
                          type="time"
                          onChange={(e) => {
                            if (e.target.value) setFormEndTime(convert24hTo12h(e.target.value));
                          }}
                          className="px-1 bg-slate-900 border border-white/20 rounded-lg text-white cursor-pointer text-xs"
                          title="Select End Time"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowEntryModal(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-lg shadow-indigo-600/20"
                >
                  Save Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------- MODAL: PERIOD FORM ----------------- */}
      {showPeriodModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-md p-6 rounded-2xl border border-white/20 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-400" />
                <span>{editingPeriod ? '✏️ Edit School Period' : '➕ Create New Period'}</span>
              </h3>
              <button onClick={() => setShowPeriodModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePeriod} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Period # *</label>
                  <input
                    type="number"
                    min="0"
                    value={periodNum}
                    onChange={(e) => setPeriodNum(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Period Type *</label>
                  <select
                    value={periodType}
                    onChange={(e) => setPeriodType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white"
                  >
                    <option value="Lecture">Lecture</option>
                    <option value="Break">Break / Recess</option>
                    <option value="Assembly">Assembly</option>
                    <option value="Library">Library</option>
                    <option value="Sports">Sports / PT</option>
                    <option value="Lab">Lab Practical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Period Label Name *</label>
                <input
                  type="text"
                  value={periodName}
                  onChange={(e) => setPeriodName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-semibold"
                  placeholder="e.g. 1st Period, Break"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Start Time *</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={periodStart}
                      onChange={(e) => setPeriodStart(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-mono text-sm"
                      placeholder="08:00 AM"
                      required
                    />
                    <input
                      type="time"
                      onChange={(e) => {
                        if (e.target.value) setPeriodStart(convert24hTo12h(e.target.value));
                      }}
                      className="px-2 bg-slate-900 border border-white/20 rounded-xl text-white cursor-pointer text-sm"
                      title="Select Start Time"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">End Time *</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={periodEnd}
                      onChange={(e) => setPeriodEnd(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-white font-mono text-sm"
                      placeholder="08:40 AM"
                      required
                    />
                    <input
                      type="time"
                      onChange={(e) => {
                        if (e.target.value) setPeriodEnd(convert24hTo12h(e.target.value));
                      }}
                      className="px-2 bg-slate-900 border border-white/20 rounded-xl text-white cursor-pointer text-sm"
                      title="Select End Time"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowPeriodModal(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-lg shadow-indigo-600/20"
                >
                  Save Period
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ----------------- MODAL: CONFLICT INSPECTOR POPUP ----------------- */}
      {showConflictModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-panel w-full max-w-4xl max-h-[90vh] p-6 rounded-2xl border border-white/20 shadow-2xl space-y-4 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-400" />
                <span>🔍 Intelligent Timetable Conflict Inspector</span>
              </h3>
              <button onClick={() => setShowConflictModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 pr-1">
              {renderConflictInspector(true)}
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-white/10 shrink-0">
              <button
                onClick={() => setShowConflictModal(false)}
                className="px-5 py-2 bg-white/10 hover:bg-white/15 text-white font-bold rounded-xl text-xs"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
