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

export const ExamMeritTab: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { activeTab, exams, getExamEnrolledClasses, isExamSchoolWide, meritClassId, meritExamId, meritScope, meritSectionId, meritStudentsList, school, sections, setMeritClassId, setMeritExamId, setMeritScope, setMeritSectionId } = ctx;
  return (
    <>
      {/* TAB 4: MERIT LISTS & POSITIONS */}
      {activeTab === 'merit' && (
        <div className="space-y-6">
          {/* Position Scope Switcher */}
          <div className="flex items-center justify-between bg-slate-950/60 p-3 rounded-2xl border border-white/10">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2">Position Scope:</span>
              <button
                onClick={() => setMeritScope('school')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  meritScope === 'school'
                    ? 'bg-amber-600 text-white shadow-md shadow-amber-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Trophy className="w-3.5 h-3.5 text-amber-300" />
                <span>School-Wide Positions</span>
              </button>
              <button
                onClick={() => setMeritScope('class')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  meritScope === 'class'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Class-Wide Positions</span>
              </button>
              <button
                onClick={() => setMeritScope('section')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  meritScope === 'section'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Section-Wide Positions</span>
              </button>
            </div>
            <div className="text-xs text-slate-400 font-mono pr-2">
              {meritScope === 'school' ? '🏫 Top rankers across entire school' : meritScope === 'class' ? '📚 Top rankers in selected class' : '👥 Top rankers in selected section'}
            </div>
          </div>

          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Examination
                </label>
                <select
                  value={meritExamId}
                  onChange={(e) => setMeritExamId(e.target.value)}
                  className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                >
                  {exams.map(e => (
                    <option key={e.id} value={e.id} className="bg-slate-900 text-white">
                      {e.name}
                    </option>
                  ))}
                </select>
              </div>

              {meritScope !== 'school' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Class {exams.find(e => e.id === meritExamId) && !isExamSchoolWide(exams.find(e => e.id === meritExamId)!) && <span className="text-purple-400 font-bold">(Targeted)</span>}
                  </label>
                  <select
                    value={meritClassId}
                    onChange={(e) => {
                      setMeritClassId(e.target.value);
                      setMeritSectionId('');
                    }}
                    className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                  >
                    {getExamEnrolledClasses(meritExamId).map(c => (
                      <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {meritScope === 'section' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Section
                  </label>
                  <select
                    value={meritSectionId}
                    onChange={(e) => setMeritSectionId(e.target.value)}
                    className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                  >
                    <option value="" className="bg-slate-900 text-white">All Sections</option>
                    {sections.filter(s => s.classId === meritClassId).map(s => (
                      <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                        Section {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <PrintButton
              id="print-merit-list-button"
              targetId="printable-official-merit-list"
              documentTitle="Official_Merit_List"
              pageSize="A4"
              orientation="landscape"
              label="Print Official Merit List"
              variant="emerald"
            />
          </div>

          <PrintableDocument id="printable-official-merit-list" pageSize="A4" orientation="landscape" className="space-y-6">

          {/* Top 3 Podium Highlights */}
          {meritStudentsList.length >= 3 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* 2nd Place */}
              <div className="glass-panel p-5 rounded-2xl border border-slate-400/30 text-center relative order-2 md:order-1">
                <span className="text-3xl">🥈</span>
                <span className="block text-xs font-bold text-slate-400 uppercase mt-2">2nd Position</span>
                <h4 className="text-sm font-bold text-white mt-1">
                  {meritStudentsList[1].student.firstName} {meritStudentsList[1].student.lastName}
                </h4>
                <p className="text-xs text-slate-400">Roll # {meritStudentsList[1].student.rollNumber || 'N/A'}</p>
                <div className="mt-3 inline-block px-3 py-1 bg-white/10 rounded-full font-mono text-xs font-bold text-white">
                  {meritStudentsList[1].totalObt} / {meritStudentsList[1].totalPossible} ({meritStudentsList[1].percentage}%)
                </div>
              </div>

              {/* 1st Place */}
              <div className="glass-panel p-5 rounded-2xl border border-amber-400/50 bg-amber-950/20 text-center relative order-1 md:order-2 shadow-lg shadow-amber-500/10">
                <span className="text-4xl">🏆</span>
                <span className="block text-xs font-black text-amber-400 uppercase mt-2">1st Position Holder</span>
                <h4 className="text-base font-bold text-white mt-1">
                  {meritStudentsList[0].student.firstName} {meritStudentsList[0].student.lastName}
                </h4>
                <p className="text-xs text-slate-300">Roll # {meritStudentsList[0].student.rollNumber || 'N/A'}</p>
                <div className="mt-3 inline-block px-4 py-1.5 bg-amber-500/20 border border-amber-400/40 rounded-full font-mono text-sm font-black text-amber-300">
                  {meritStudentsList[0].totalObt} / {meritStudentsList[0].totalPossible} ({meritStudentsList[0].percentage}%)
                </div>
              </div>

              {/* 3rd Place */}
              <div className="glass-panel p-5 rounded-2xl border border-amber-700/30 text-center relative order-3">
                <span className="text-3xl">🥉</span>
                <span className="block text-xs font-bold text-amber-600 uppercase mt-2">3rd Position</span>
                <h4 className="text-sm font-bold text-white mt-1">
                  {meritStudentsList[2].student.firstName} {meritStudentsList[2].student.lastName}
                </h4>
                <p className="text-xs text-slate-400">Roll # {meritStudentsList[2].student.rollNumber || 'N/A'}</p>
                <div className="mt-3 inline-block px-3 py-1 bg-white/10 rounded-full font-mono text-xs font-bold text-white">
                  {meritStudentsList[2].totalObt} / {meritStudentsList[2].totalPossible} ({meritStudentsList[2].percentage}%)
                </div>
              </div>
            </div>
          )}

          {/* Full Merit Roster Table */}
          <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4 text-center">Rank</th>
                    <th className="py-3 px-4">Roll</th>
                    <th className="py-3 px-4">Student Name & Father</th>
                    <th className="py-3 px-4 text-center">Subjects Tested</th>
                    <th className="py-3 px-4 text-center">Total Marks</th>
                    <th className="py-3 px-4 text-center">Obtained Marks</th>
                    <th className="py-3 px-4 text-center">Percentage</th>
                    <th className="py-3 px-4 text-center">Grade</th>
                    <th className="py-3 px-4 text-center">Result Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-slate-200 font-medium">
                  {meritStudentsList.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                        No marks found for this examination and class.
                      </td>
                    </tr>
                  ) : (
                    meritStudentsList.map((entry, idx) => (
                      <tr key={entry.student.id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3 px-4 text-center font-bold font-mono">
                          {idx === 0 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40">1</span>
                          ) : idx === 1 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-400/20 text-slate-300 border border-slate-400/40">2</span>
                          ) : idx === 2 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-700/20 text-amber-500 border border-amber-700/40">3</span>
                          ) : (
                            idx + 1
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-300">
                          {entry.student.rollNumber || `0${idx + 1}`}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-white">{entry.student.firstName} {entry.student.lastName}</div>
                          <span className="text-[11px] text-slate-400">S/D/O {entry.student.fatherName || 'N/A'}</span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-slate-300">
                          {entry.marksCount}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-white">
                          {entry.totalPossible}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-emerald-400">
                          {entry.totalObt}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-white">
                          {entry.percentage}%
                        </td>
                        <td className="py-3 px-4 text-center font-bold">
                          <span className={`px-2 py-0.5 rounded text-[11px] ${
                            entry.grade === 'A+' ? 'bg-emerald-500/20 text-emerald-300' :
                            entry.grade === 'A' ? 'bg-blue-500/20 text-blue-300' :
                            'bg-white/10 text-slate-300'
                          }`}>
                            {entry.grade}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[11px]">
                          <span className={entry.finalStatus === 'PASS' ? 'text-emerald-400' : 'text-rose-400'}>
                            {entry.finalStatus}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          </PrintableDocument>
        </div>
      )}

    </>
  );
};
