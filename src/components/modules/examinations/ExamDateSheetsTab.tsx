import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  Examination,
  ClassItem,
  Section,
  Subject,
  Student,
  ExamMark,
  School,
  AcademicSession,
  ExamSubjectSchedule
} from '../../../types';
import { api } from '../../../services/api';
import { ReportCardModal } from '../../common/ReportCardModal';
import { BatchReportCardsModal } from '../../common/BatchReportCardsModal';
import { printDocument } from '../../../utils/printDocument';
import { PrintableDocument } from '../../common/PrintableDocument';
import { PrintButton } from '../../common/PrintButton';
import { Modal } from '../../common/Modal';
import {
  Award,
  Calendar,
  Save,
  Printer,
  Search,
  CheckCircle2,
  TrendingUp,
  FileText,
  AlertCircle,
  Users,
  Sliders,
  Sparkles,
  RefreshCw,
  X,
  Keyboard,
  Layers,
  Trophy,
  Ticket,
  Plus,
  Trash2,
  Edit2,
  Clock,
  MapPin,
  Check,
  Download,
  BookOpen,
  HelpCircle,
  Target,
  Building2,
  CheckSquare,
  Square,
  Filter,
  UserCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const ExamDateSheetsTab: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { activeTab, allSubjects, classes, dateSheetSubjects, exams, filteredSchedules, getExamEnrolledClasses, getSubjectById, handleDeleteSchedule, isExamSchoolWide, isLoadingDateSheetSubjects, selectedDateSheetClass, selectedDateSheetExam, setDateSheetSubjects, setEditingSchedule, setSelectedDateSheetClass, setSelectedDateSheetExam, setShowPrintDateSheetModal, setShowScheduleModal, subjects } = ctx;
  return (
    <>
      {/* TAB 2: DATE SHEETS & TIMETABLES */}
      {activeTab === 'datesheets' && (
        <div className="space-y-6">
          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Examination
                </label>
                <select
                  value={selectedDateSheetExam}
                  onChange={(e) => setSelectedDateSheetExam(e.target.value)}
                  className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                >
                  {exams.map(e => (
                    <option key={e.id} value={e.id} className="bg-slate-900 text-white">
                      {e.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Class {exams.find(e => e.id === selectedDateSheetExam) && !isExamSchoolWide(exams.find(e => e.id === selectedDateSheetExam)!) && <span className="text-purple-400 font-bold">(Targeted)</span>}
                </label>
                <select
                  value={selectedDateSheetClass}
                  onChange={(e) => setSelectedDateSheetClass(e.target.value)}
                  className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                >
                  {getExamEnrolledClasses(selectedDateSheetExam).map(c => (
                    <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPrintDateSheetModal(true)}
                disabled={filteredSchedules.length === 0}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-white/5 hover:bg-white/10 rounded-xl border border-white/15 transition-all disabled:opacity-50"
              >
                <Printer className="w-4 h-4 text-emerald-400" />
                <span>Print Official Date Sheet</span>
              </button>

              <button
                onClick={async () => {
                  const targetClass = selectedDateSheetClass;
                  let targetSubs = dateSheetSubjects.filter(s => s.classId === targetClass);
                  if (targetSubs.length === 0) {
                    try {
                      targetSubs = await api.getSubjects(targetClass);
                      setDateSheetSubjects(targetSubs);
                    } catch (e) {
                      targetSubs = allSubjects.filter(s => s.classId === targetClass);
                    }
                  }
                  const initialSub = targetSubs[0] || null;
                  setEditingSchedule({
                    examId: selectedDateSheetExam,
                    classId: selectedDateSheetClass,
                    subjectId: initialSub?.id || '',
                    examDate: new Date().toISOString().split('T')[0],
                    startTime: '09:00 AM',
                    endTime: '12:00 PM',
                    totalMarks: initialSub?.totalMarks || 100,
                    passingMarks: initialSub?.passingMarks || 40,
                    roomNumber: 'Exam Hall 1'
                  });
                  setShowScheduleModal(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all shadow-lg shadow-emerald-600/30"
              >
                <Plus className="w-4 h-4" />
                <span>Add Exam Slot</span>
              </button>
            </div>
          </div>

          {/* Scope Banner if class-specific test */}
          {exams.find(e => e.id === selectedDateSheetExam) && !isExamSchoolWide(exams.find(e => e.id === selectedDateSheetExam)!) && (
            <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl flex items-center justify-between gap-3 text-xs text-purple-200">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-400 flex-shrink-0" />
                <span>
                  <strong>Class-Specific Schedule:</strong> Timetable configuration is restricted to enrolled classes ({getExamEnrolledClasses(selectedDateSheetExam).map(c => c.name).join(', ')}).
                </span>
              </div>
            </div>
          )}

          {/* Date Sheet Table */}
          <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
            <div className="p-4 bg-white/5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {exams.find(e => e.id === selectedDateSheetExam)?.name || 'Examination'} — {classes.find(c => c.id === selectedDateSheetClass)?.name || 'Class'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Scheduled assessment papers and timing allocations
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isLoadingDateSheetSubjects && (
                  <span className="text-[11px] text-emerald-400 animate-pulse font-medium">
                    Syncing subjects...
                  </span>
                )}
                <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                  {filteredSchedules.length} Papers Scheduled
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4">Date & Day</th>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4 text-center">Timings</th>
                    <th className="py-3 px-4 text-center">Total Marks</th>
                    <th className="py-3 px-4 text-center">Passing Marks</th>
                    <th className="py-3 px-4 text-center">Hall / Room</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-slate-200">
                  {filteredSchedules.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 italic">
                        No examination slots scheduled for this class yet. Click "Add Exam Slot" to build the timetable.
                      </td>
                    </tr>
                  ) : (
                    filteredSchedules.map((slot) => {
                      const sub = getSubjectById(slot.subjectId);
                      return (
                        <tr key={slot.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-bold text-white">{slot.examDate}</div>
                            <span className="text-[11px] text-slate-400">
                              {new Date(slot.examDate).toLocaleDateString('en-US', { weekday: 'long' })}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-white">{sub?.name || 'Subject'}</div>
                            <span className="text-[11px] text-slate-400 font-mono">{sub?.code || ''}</span>
                          </td>
                          <td className="py-3 px-4 text-center font-mono text-slate-300">
                            {slot.startTime} – {slot.endTime}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-white">
                            {slot.totalMarks}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-emerald-400">
                            {slot.passingMarks}
                          </td>
                          <td className="py-3 px-4 text-center font-medium text-slate-300">
                            {slot.roomNumber}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setEditingSchedule(slot);
                                  setShowScheduleModal(true);
                                }}
                                className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteSchedule(slot.id)}
                                className="p-1.5 hover:bg-rose-500/20 rounded-lg text-slate-400 hover:text-rose-300 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

    </>
  );
};
