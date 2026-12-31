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

export const ExamDirectoryTab: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { activeTab, classes, directoryScopeFilter, directorySearchQuery, exams, getExamEnrolledClasses, handleDeleteExam, isExamSchoolWide, school, sessions, setActiveTab, setDirectoryScopeFilter, setDirectorySearchQuery, setEditingExam, setSelectedClassId, setSelectedDateSheetClass, setSelectedDateSheetExam, setSelectedExamId, setShowExamModal, status } = ctx;
  return (
    <>
      {/* TAB 1: EXAMS & TESTS DIRECTORY */}
      {activeTab === 'directory' && (
        <div className="space-y-6">
          {/* Top Bar with Filter & Actions */}
          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setDirectoryScopeFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  directoryScopeFilter === 'all'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>All Assessments ({exams.length})</span>
              </button>

              <button
                onClick={() => setDirectoryScopeFilter('school-wide')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  directoryScopeFilter === 'school-wide'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 text-blue-400" />
                <span>Whole School ({exams.filter(e => isExamSchoolWide(e)).length})</span>
              </button>

              <button
                onClick={() => setDirectoryScopeFilter('class-specific')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  directoryScopeFilter === 'class-specific'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/10'
                }`}
              >
                <Target className="w-3.5 h-3.5 text-purple-400" />
                <span>Class-Specific Tests ({exams.filter(e => !isExamSchoolWide(e)).length})</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search exam by name..."
                  value={directorySearchQuery}
                  onChange={(e) => setDirectorySearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-900/90 border border-white/15 rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-400 w-48 sm:w-60"
                />
              </div>

              <button
                onClick={() => {
                  setEditingExam({
                    name: '',
                    type: 'Semester Exam',
                    status: 'scheduled',
                    startDate: new Date().toISOString().split('T')[0],
                    endDate: new Date().toISOString().split('T')[0],
                    academicSessionId: sessions[0]?.id || 'sess-2025-26',
                    classIds: classes.map(c => c.id)
                  });
                  setShowExamModal(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all shadow-lg shadow-emerald-600/30 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Create Exam / Test</span>
              </button>
            </div>
          </div>

          {/* Exams Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exams
              .filter(e => {
                if (directoryScopeFilter === 'school-wide' && !isExamSchoolWide(e)) return false;
                if (directoryScopeFilter === 'class-specific' && isExamSchoolWide(e)) return false;
                if (directorySearchQuery) {
                  const q = directorySearchQuery.toLowerCase();
                  return e.name.toLowerCase().includes(q) || e.type.toLowerCase().includes(q);
                }
                return true;
              })
              .map((exam) => {
                const enrolled = getExamEnrolledClasses(exam.id);
                const isSchoolWide = isExamSchoolWide(exam);

                return (
                  <div key={exam.id} className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20 flex flex-col justify-between border border-white/10 hover:border-white/20 transition-all">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          exam.type === 'Semester Exam' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          exam.type === 'Monthly Test' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                          'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                        }`}>
                          {exam.type}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold uppercase ${
                          exam.status === 'published' ? 'bg-emerald-500/20 text-emerald-300' :
                          exam.status === 'ongoing' ? 'bg-amber-500/20 text-amber-300' :
                          exam.status === 'completed' ? 'bg-blue-500/20 text-blue-300' :
                          'bg-white/10 text-slate-300'
                        }`}>
                          {exam.status}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-white mt-3">{exam.name}</h3>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{exam.startDate} &mdash; {exam.endDate}</span>
                      </p>

                      {/* Scope Badge & Class Chips */}
                      <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Class Scope</span>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            isSchoolWide
                              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                              : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          }`}>
                            {isSchoolWide ? <Building2 className="w-3 h-3" /> : <Target className="w-3 h-3" />}
                            <span>{isSchoolWide ? `Whole School (${classes.length} Classes)` : `Specific (${enrolled.length} Classes)`}</span>
                          </span>
                        </div>

                        {!isSchoolWide && (
                          <div className="flex flex-wrap gap-1 pt-1 max-h-16 overflow-y-auto">
                            {enrolled.map(cls => (
                              <span key={cls.id} className="px-2 py-0.5 bg-white/10 rounded-md text-[11px] font-semibold text-slate-200 border border-white/10">
                                {cls.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-5 pt-4 border-t border-white/10">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedDateSheetExam(exam.id);
                            if (enrolled[0]) setSelectedDateSheetClass(enrolled[0].id);
                            setActiveTab('datesheets');
                          }}
                          className="px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors flex items-center gap-1"
                          title="View Date Sheet"
                        >
                          <Calendar className="w-3 h-3 text-emerald-400" />
                          <span>Date Sheet</span>
                        </button>

                        <button
                          onClick={() => {
                            setSelectedExamId(exam.id);
                            if (enrolled[0]) setSelectedClassId(enrolled[0].id);
                            setActiveTab('marks');
                          }}
                          className="px-2 py-1 text-[11px] font-semibold text-emerald-300 hover:text-white bg-emerald-500/10 hover:bg-emerald-500/25 rounded-lg border border-emerald-500/30 transition-colors flex items-center gap-1"
                          title="Enter Marks"
                        >
                          <FileText className="w-3 h-3 text-emerald-400" />
                          <span>Marks</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingExam(exam);
                            setShowExamModal(true);
                          }}
                          className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"
                          title="Edit Assessment"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteExam(exam.id)}
                          className="p-1.5 hover:bg-rose-500/20 rounded-lg text-slate-400 hover:text-rose-300 transition-colors"
                          title="Delete Assessment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

    </>
  );
};
