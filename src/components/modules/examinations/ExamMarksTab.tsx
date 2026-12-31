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

export const ExamMarksTab: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { activeExam, activeTab, classes, entryMode, exams, filteredStudents, getExamEnrolledClasses, gradeCounts, handleApplyGraceMarks, handleApplyMaxMarks, handleExportCSV, handleKeyDown, handleOpenReportCard, handleResetSheet, handleSaveMarks, handleSaveStudentMarks, isExamSchoolWide, isSaving, marksState, maxMarksInput, searchQuery, sections, selectedClassId, selectedExamId, selectedSectionId, selectedStudentId, selectedSubjectId, setEntryMode, setMarksState, setMaxMarksInput, setSearchQuery, setSelectedClassId, setSelectedExamId, setSelectedSectionId, setSelectedStudentId, setSelectedSubjectId, setShowBatchReportModal, setShowBulkPanel, setStudentMarksState, showBulkPanel, studentMarksState, students, subjects, classAverage, passRate, highestScorerName, highestPercentage } = ctx;
  return (
    <>
      {/* TAB 4: MARKS ENTRY & MARKSHEET */}
      {activeTab === 'marks' && (
        <div className="space-y-6">
          {/* Entry Mode Switcher */}
          <div className="flex items-center justify-between bg-slate-950/60 p-3 rounded-2xl border border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2">Entry Mode:</span>
              <button
                onClick={() => setEntryMode('subject')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  entryMode === 'subject'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Subject-wise Entry</span>
              </button>
              <button
                onClick={() => setEntryMode('student')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  entryMode === 'student'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Student-wise Entry</span>
              </button>
            </div>
            <div className="text-xs text-slate-400 font-mono pr-2">
              {entryMode === 'subject' ? '📚 Enter marks for all students per subject' : '👨‍🎓 Enter marks across all subjects per student'}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Examination / Term
                </label>
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                >
                  {exams.map((exam) => (
                    <option key={exam.id} value={exam.id} className="bg-slate-900 text-white">
                      {exam.name} ({exam.type})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Class {activeExam && !isExamSchoolWide(activeExam) && <span className="text-purple-400 font-bold">(Targeted)</span>}
                </label>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                >
                  {getExamEnrolledClasses(selectedExamId).map((cls) => (
                    <option key={cls.id} value={cls.id} className="bg-slate-900 text-white">
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Section
                </label>
                <select
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                >
                  {sections.filter(s => s.classId === selectedClassId).map((sec) => (
                    <option key={sec.id} value={sec.id} className="bg-slate-900 text-white">
                      Section {sec.name}
                    </option>
                  ))}
                </select>
              </div>

              {entryMode === 'subject' ? (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Subject
                  </label>
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                    className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id} className="bg-slate-900 text-white">
                        {sub.name} ({sub.code})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Student
                  </label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-indigo-400 focus:outline-none"
                  >
                    {students.map((std) => (
                      <option key={std.id} value={std.id} className="bg-slate-900 text-white">
                        {std.rollNumber ? `[${std.rollNumber}] ` : ''}{std.firstName} {std.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {entryMode === 'subject' && (
                <button
                  onClick={() => setShowBulkPanel(!showBulkPanel)}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-colors border ${
                    showBulkPanel
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Bulk Adjustments</span>
                </button>
              )}

              {entryMode === 'subject' && (
                <button
                  onClick={handleExportCSV}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-white/5 hover:bg-white/10 rounded-xl transition-colors border border-white/15"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              )}

              <button
                onClick={() => setShowBatchReportModal(true)}
                disabled={students.length === 0}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 rounded-xl transition-all shadow-lg shadow-amber-600/30 disabled:opacity-50"
              >
                <Award className="w-4 h-4" />
                <span>Batch Result Cards ({students.length})</span>
              </button>

              <button
                onClick={entryMode === 'subject' ? handleSaveMarks : handleSaveStudentMarks}
                disabled={isSaving}
                className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl transition-all shadow-lg disabled:opacity-50 ${
                  entryMode === 'subject'
                    ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30'
                    : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30'
                }`}
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : (entryMode === 'subject' ? 'Save Marks' : 'Save Student Marks')}</span>
              </button>
            </div>
          </div>

          {/* Scope Banner if class-specific test */}
          {activeExam && !isExamSchoolWide(activeExam) && (
            <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl flex items-center justify-between gap-3 text-xs text-purple-200">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-purple-400 flex-shrink-0" />
                <span>
                  <strong>Targeted Test Active:</strong> This assessment applies specifically to{' '}
                  <strong className="text-white">
                    {getExamEnrolledClasses(selectedExamId).map(c => c.name).join(', ')}
                  </strong>. Only participating classes are shown in the dropdown.
                </span>
              </div>
              <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono text-[11px] font-bold border border-purple-500/30">
                {getExamEnrolledClasses(selectedExamId).length} Classes Enrolled
              </span>
            </div>
          )}

          {/* Bulk Panel */}
          {showBulkPanel && (
            <div className="glass-panel p-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 flex flex-wrap items-center justify-between gap-4 animate-in fade-in">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-emerald-300">Set Max Marks for All:</span>
                  <input
                    type="number"
                    value={maxMarksInput}
                    onChange={(e) => setMaxMarksInput(e.target.value)}
                    className="w-20 px-2 py-1 text-xs font-bold rounded-lg border border-white/20 bg-slate-900 text-white text-center focus:ring-1 focus:ring-emerald-400"
                  />
                  <button
                    onClick={handleApplyMaxMarks}
                    className="px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-500"
                  >
                    Apply Max
                  </button>
                </div>

                <div className="flex items-center gap-2 border-l border-white/10 pl-4">
                  <span className="text-xs font-semibold text-emerald-300">Grace Marks:</span>
                  <button
                    onClick={() => handleApplyGraceMarks(2)}
                    className="px-2 py-1 text-xs font-semibold bg-white/10 text-emerald-300 border border-white/15 rounded-lg hover:bg-white/20"
                  >
                    +2 Marks
                  </button>
                  <button
                    onClick={() => handleApplyGraceMarks(5)}
                    className="px-2 py-1 text-xs font-semibold bg-white/10 text-emerald-300 border border-white/15 rounded-lg hover:bg-white/20"
                  >
                    +5 Marks
                  </button>
                </div>
              </div>

              <button
                onClick={handleResetSheet}
                className="text-xs font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset Current Sheet</span>
              </button>
            </div>
          )}

          {/* Live Statistics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Class Average</span>
                <span className="text-xs text-emerald-400 font-bold">%</span>
              </div>
              <p className="text-2xl font-black text-white mt-1">{classAverage}%</p>
              <span className="text-[11px] text-slate-400">Overall subject mean score</span>
            </div>

            <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pass Rate</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-black text-emerald-400 mt-1">{passRate}%</p>
              <span className="text-[11px] text-slate-400">Students ≥ 40% passing benchmark</span>
            </div>

            <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Subject Topper</span>
                <Trophy className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-sm font-bold text-white mt-1 truncate">
                {highestScorerName || 'N/A'}
              </p>
              <span className="text-[11px] text-emerald-400 font-bold">
                {highestPercentage >= 0 ? `${highestPercentage}% score` : 'Pending entry'}
              </span>
            </div>

            <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Grade A+/A Count</span>
                <Sparkles className="w-4 h-4 text-indigo-400" />
              </div>
              <p className="text-2xl font-black text-indigo-300 mt-1">
                {gradeCounts['A+'] + gradeCounts['A']} <span className="text-xs text-slate-400 font-normal">Students</span>
              </p>
              <span className="text-[11px] text-indigo-400">Distinction achievers</span>
            </div>
          </div>

          {/* Marksheet Spreadsheet Table */}
          {entryMode === 'student' ? (
            <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
              <div className="p-4 bg-indigo-950/20 border-b border-indigo-500/20 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-300 font-bold">
                    👨‍🎓
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {students.find(s => s.id === selectedStudentId)?.firstName || ''} {students.find(s => s.id === selectedStudentId)?.lastName || ''}
                    </h3>
                    <span className="text-[11px] text-slate-400 font-mono">
                      Roll: {students.find(s => s.id === selectedStudentId)?.rollNumber || 'N/A'} | Code: {students.find(s => s.id === selectedStudentId)?.studentCode || 'N/A'}
                    </span>
                  </div>
                </div>

                {selectedStudentId && (
                  <button
                    onClick={() => {
                      const std = students.find(s => s.id === selectedStudentId);
                      if (std) handleOpenReportCard(std);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 rounded-xl transition-colors flex items-center gap-1.5"
                  >
                    <Award className="w-4 h-4" />
                    <span>View Result Card</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                    <tr>
                      <th className="py-3 px-4">Subject Name</th>
                      <th className="py-3 px-4">Code</th>
                      <th className="py-3 px-4 text-center">Max Marks</th>
                      <th className="py-3 px-4 text-center">Obtained Marks</th>
                      <th className="py-3 px-4 text-center">Percentage</th>
                      <th className="py-3 px-4 text-center">Grade</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4">Teacher Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-slate-200 font-medium">
                    {subjects.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                          No subjects configured for this class.
                        </td>
                      </tr>
                    ) : (
                      subjects.map((sub) => {
                        const entry = studentMarksState[sub.id] || { obtained: 0, total: sub.totalMarks || 100, remarks: '' };
                        const isAbsent = entry.remarks === 'ABSENT';
                        const pct = entry.total > 0 && !isAbsent ? Math.round((entry.obtained / entry.total) * 100) : 0;
                        const grade = isAbsent ? 'F' : pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : 'F';
                        const isPassed = !isAbsent && pct >= 40;

                        return (
                          <tr key={sub.id} className="hover:bg-white/5 transition-colors">
                            <td className="py-3 px-4 font-bold text-white">
                              {sub.name}
                            </td>
                            <td className="py-3 px-4 font-mono text-slate-400">
                              {sub.code}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <input
                                type="number"
                                min="1"
                                value={entry.total}
                                onChange={(e) => {
                                  const newTot = parseInt(e.target.value, 10) || 1;
                                  setStudentMarksState({
                                    ...studentMarksState,
                                    [sub.id]: { ...entry, total: newTot, obtained: Math.min(entry.obtained, newTot) }
                                  });
                                }}
                                className="w-16 px-2 py-1 text-center font-mono font-bold bg-slate-900/90 border border-white/15 rounded-lg text-xs text-white focus:ring-1 focus:ring-indigo-400 focus:outline-none"
                              />
                            </td>
                            <td className="py-3 px-4 text-center">
                              <div className="inline-flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min="0"
                                  max={entry.total}
                                  disabled={isAbsent}
                                  value={isAbsent ? '' : entry.obtained}
                                  onChange={(e) => {
                                    const val = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                                    const clamped = Math.max(0, Math.min(isNaN(val) ? 0 : val, entry.total));
                                    setStudentMarksState({
                                      ...studentMarksState,
                                      [sub.id]: { ...entry, obtained: clamped }
                                    });
                                  }}
                                  className={`w-20 px-2 py-1 text-center font-mono font-bold text-sm border rounded-lg focus:ring-1 focus:ring-indigo-400 focus:outline-none ${
                                    isAbsent ? 'bg-slate-950/60 text-slate-500 border-white/10' : 'bg-slate-900/90 border-white/20 text-white'
                                  }`}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStudentMarksState({
                                      ...studentMarksState,
                                      [sub.id]: { ...entry, remarks: isAbsent ? '' : 'ABSENT', obtained: 0 }
                                    });
                                  }}
                                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                    isAbsent ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
                                  }`}
                                >
                                  {isAbsent ? 'ABSENT' : 'A'}
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-slate-200">
                              {isAbsent ? <span className="text-slate-500">-</span> : `${pct}%`}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                isAbsent ? 'bg-white/10 text-slate-400' :
                                grade === 'A+' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                                grade === 'A' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                                grade === 'B' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' :
                                grade === 'C' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                                'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              }`}>
                                {grade}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-[11px]">
                              {isAbsent ? (
                                <span className="text-slate-400">ABSENT</span>
                              ) : (
                                <span className={isPassed ? 'text-emerald-400' : 'text-rose-400'}>
                                  {isPassed ? 'PASS' : 'FAIL'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <input
                                type="text"
                                value={entry.remarks}
                                placeholder="Teacher remarks..."
                                onChange={(e) => {
                                  setStudentMarksState({
                                    ...studentMarksState,
                                    [sub.id]: { ...entry, remarks: e.target.value }
                                  });
                                }}
                                className="w-full px-2.5 py-1 text-xs bg-slate-900/90 border border-white/15 rounded-lg text-white placeholder-slate-500 focus:bg-slate-900 focus:ring-1 focus:ring-indigo-400 focus:outline-none"
                              />
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
          <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
            <div className="p-4 bg-white/5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter student by name or roll number..."
                  className="text-xs font-medium bg-slate-900/80 border border-white/15 rounded-xl px-3 py-1.5 w-64 text-white placeholder-slate-400 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Keyboard className="w-4 h-4 text-slate-400" />
                <span>Press <strong className="text-white">Enter</strong> or <strong className="text-white">↓</strong> to jump to next student</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4">Roll</th>
                    <th className="py-3 px-4">Student Info</th>
                    <th className="py-3 px-4 text-center">Max Marks</th>
                    <th className="py-3 px-4 text-center">Obtained Marks</th>
                    <th className="py-3 px-4 text-center">Percentage</th>
                    <th className="py-3 px-4 text-center">Grade</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4">Teacher Remarks / Notes</th>
                    <th className="py-3 px-4 text-center">Result Card</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-slate-200 font-medium">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                        No students enrolled in this class section.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((std, index) => {
                      const entry = marksState[std.id] || { obtained: 0, total: 100, remarks: '' };
                      const isAbsent = entry.remarks === 'ABSENT';
                      const pct = entry.total > 0 && !isAbsent ? Math.round((entry.obtained / entry.total) * 100) : 0;
                      const grade = isAbsent ? 'F' : pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : 'F';
                      const isPassed = !isAbsent && pct >= 40;

                      return (
                        <tr key={std.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-slate-300">
                            {std.rollNumber || `0${index + 1}`}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-white">{std.firstName} {std.lastName}</div>
                            <span className="text-[11px] text-slate-400 font-mono">{std.studentCode}</span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <input
                              type="number"
                              min="1"
                              value={entry.total}
                              onChange={(e) => {
                                const newTot = parseInt(e.target.value, 10) || 1;
                                setMarksState({
                                  ...marksState,
                                  [std.id]: { ...entry, total: newTot, obtained: Math.min(entry.obtained, newTot) }
                                });
                              }}
                              className="w-16 px-2 py-1 text-center font-mono font-bold bg-slate-900/90 border border-white/15 rounded-lg text-xs text-white focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                id={`obt-marks-${index}`}
                                type="number"
                                min="0"
                                max={entry.total}
                                disabled={isAbsent}
                                value={isAbsent ? '' : entry.obtained}
                                onKeyDown={(e) => handleKeyDown(e, index, 'obtained')}
                                onChange={(e) => {
                                  const val = e.target.value === '' ? 0 : parseInt(e.target.value, 10);
                                  const clamped = Math.max(0, Math.min(isNaN(val) ? 0 : val, entry.total));
                                  setMarksState({
                                    ...marksState,
                                    [std.id]: { ...entry, obtained: clamped }
                                  });
                                }}
                                className={`w-20 px-2 py-1 text-center font-mono font-bold text-sm border rounded-lg focus:ring-1 focus:ring-emerald-400 focus:outline-none ${
                                  isAbsent ? 'bg-slate-950/60 text-slate-500 border-white/10' : 'bg-slate-900/90 border-white/20 text-white'
                                }`}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setMarksState({
                                    ...marksState,
                                    [std.id]: { ...entry, remarks: isAbsent ? '' : 'ABSENT', obtained: 0 }
                                  });
                                }}
                                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                                  isAbsent ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
                                }`}
                              >
                                {isAbsent ? 'ABSENT' : 'A'}
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-200">
                            {isAbsent ? <span className="text-slate-500">-</span> : `${pct}%`}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              isAbsent ? 'bg-white/10 text-slate-400' :
                              grade === 'A+' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                              grade === 'A' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                              grade === 'B' ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' :
                              grade === 'C' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                              'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            }`}>
                              {grade}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-[11px]">
                            {isAbsent ? (
                              <span className="text-slate-400">ABSENT</span>
                            ) : (
                              <span className={isPassed ? 'text-emerald-400' : 'text-rose-400'}>
                                {isPassed ? 'PASS' : 'FAIL'}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <input
                              id={`remarks-${index}`}
                              type="text"
                              value={entry.remarks}
                              placeholder="e.g. Excellent conceptual clarity"
                              onKeyDown={(e) => handleKeyDown(e, index, 'remarks')}
                              onChange={(e) => {
                                setMarksState({
                                  ...marksState,
                                  [std.id]: { ...entry, remarks: e.target.value }
                                });
                              }}
                              className="w-full px-2.5 py-1 text-xs bg-slate-900/90 border border-white/15 rounded-lg text-white placeholder-slate-500 focus:bg-slate-900 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => handleOpenReportCard(std)}
                              className="px-2.5 py-1 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors flex items-center gap-1 mx-auto"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>Result Card</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
          )}
        </div>
      )}

    </>
  );
};
