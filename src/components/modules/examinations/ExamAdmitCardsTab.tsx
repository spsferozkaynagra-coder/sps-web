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

export const ExamAdmitCardsTab: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { activeAdmitExam, activeTab, admitClassId, admitClassSchedules, admitExamId, admitSectionId, admitStudentsList, exams, getExamEnrolledClasses, isExamSchoolWide, sections, setAdmitClassId, setAdmitExamId, setAdmitSectionId, setPreviewAdmitStudent, setShowAdmitCardModal } = ctx;
  return (
    <>
      {/* TAB 5: ROLL NO. SLIPS / ADMIT CARDS */}
      {activeTab === 'admitcards' && (
        <div className="space-y-6">
          <div className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Examination
                </label>
                <select
                  value={admitExamId}
                  onChange={(e) => setAdmitExamId(e.target.value)}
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
                  Class {exams.find(e => e.id === admitExamId) && !isExamSchoolWide(exams.find(e => e.id === admitExamId)!) && <span className="text-purple-400 font-bold">(Targeted)</span>}
                </label>
                <select
                  value={admitClassId}
                  onChange={(e) => {
                    setAdmitClassId(e.target.value);
                    setAdmitSectionId('');
                  }}
                  className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                >
                  {getExamEnrolledClasses(admitExamId).map(c => (
                    <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Section
                </label>
                <select
                  value={admitSectionId}
                  onChange={(e) => setAdmitSectionId(e.target.value)}
                  className="text-xs font-semibold text-white bg-slate-900/90 border border-white/15 rounded-xl px-3 py-2 focus:ring-1 focus:ring-emerald-400 focus:outline-none"
                >
                  <option value="" className="bg-slate-900 text-white">All Sections</option>
                  {sections.filter(s => s.classId === admitClassId).map(s => (
                    <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                      Section {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <PrintButton
              id="print-batch-admit-cards-button"
              targetId="printable-batch-admit-cards"
              documentTitle="Batch_Admit_Cards"
              pageSize="A4"
              orientation="portrait"
              label={`Batch Print Admit Cards (${admitStudentsList.length})`}
              variant="emerald"
              disabled={admitStudentsList.length === 0}
            />
          </div>

          {/* Student Admit Card List */}
          <PrintableDocument id="printable-batch-admit-cards" pageSize="A4" orientation="portrait" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {admitStudentsList.map((std) => (
              <div key={std.id} className="glass-panel p-4 rounded-2xl shadow-xl shadow-black/20 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider font-mono">
                      ROLL NO. SLIP
                    </span>
                    <span className="text-xs font-mono font-bold text-white">
                      Roll #{std.rollNumber || '01'}
                    </span>
                  </div>

                  <div className="mt-3 flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center font-bold text-white text-base">
                      {std.firstName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{std.firstName} {std.lastName}</h4>
                      <p className="text-[11px] text-slate-400">Father: {std.fatherName || 'N/A'}</p>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">Code: {std.studentCode}</p>
                    </div>
                  </div>

                  <div className="mt-3 bg-white/5 p-2 rounded-xl border border-white/10 text-[11px] text-slate-300">
                    <div>Exam: <strong className="text-white">{activeAdmitExam?.name || 'Exam'}</strong></div>
                    <div>Papers Scheduled: <strong className="text-emerald-400">{admitClassSchedules.length}</strong></div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Supreme Public School</span>
                  <button
                    onClick={() => {
                      setPreviewAdmitStudent(std);
                      setShowAdmitCardModal(true);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-lg transition-colors"
                  >
                    View & Print Slip
                  </button>
                </div>
              </div>
            ))}
          </PrintableDocument>
        </div>
      )}

    </>
  );
};
