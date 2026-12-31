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

export const ExamModals: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { activeAdmitClass, activeAdmitExam, activeExam, admitClassSchedules, allStudents, allSubjects, classes, dateSheetSubjects, editingExam, editingSchedule, exams, filteredSchedules, getSubjectById, handleSaveExam, handleSaveScheduleSlot, previewAdmitStudent, reportStudent, schedules, school, selectedClassId, selectedDateSheetClass, selectedDateSheetExam, selectedSectionId, sessions, setEditingExam, setEditingSchedule, setShowAdmitCardModal, setShowBatchReportModal, setShowExamModal, setShowPrintDateSheetModal, setShowReportCard, setShowScheduleModal, showAdmitCardModal, showBatchReportModal, showExamModal, showPrintDateSheetModal, showReportCard, showScheduleModal, status, studentMarksForReport, students, subjects } = ctx;
  return (
    <>
      {/* Date Sheet Schedule Slot Modal */}
      {showScheduleModal && (
        <Modal
          isOpen={showScheduleModal}
          onClose={() => setShowScheduleModal(false)}
          title="Schedule Examination Paper"
        >
          {(() => {
            const activeClassId = editingSchedule?.classId || selectedDateSheetClass;
            const activeClassObj = classes.find(c => c.id === activeClassId);
            const classSubjects = (dateSheetSubjects.filter(s => s.classId === activeClassId).length > 0)
              ? dateSheetSubjects.filter(s => s.classId === activeClassId)
              : (allSubjects.filter(s => s.classId === activeClassId).length > 0
                  ? allSubjects.filter(s => s.classId === activeClassId)
                  : subjects.filter(s => s.classId === activeClassId));

            return (
              <form onSubmit={handleSaveScheduleSlot} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Subject ({activeClassObj?.name || 'Selected Class'}) *
                  </label>
                  <select
                    value={editingSchedule?.subjectId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      const selectedSub = classSubjects.find(s => s.id === val);
                      setEditingSchedule({
                        ...editingSchedule,
                        subjectId: val,
                        totalMarks: selectedSub?.totalMarks || editingSchedule?.totalMarks || 100,
                        passingMarks: selectedSub?.passingMarks || editingSchedule?.passingMarks || 40
                      });
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    required
                  >
                    <option value="">-- Select Subject ({activeClassObj?.name || 'Class'}) --</option>
                    {classSubjects.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code}) • {s.totalMarks} Marks (Pass: {s.passingMarks})
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400">
                    <span>Class: <strong className="text-emerald-400">{activeClassObj?.name || 'Selected Class'}</strong></span>
                    <span className="text-slate-400 font-medium">
                      {classSubjects.length} subjects found
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Exam Date *</label>
                    <input
                      type="date"
                      value={editingSchedule?.examDate || ''}
                      onChange={(e) => setEditingSchedule({ ...editingSchedule, examDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Hall / Room</label>
                    <input
                      type="text"
                      value={editingSchedule?.roomNumber || 'Exam Hall 1'}
                      onChange={(e) => setEditingSchedule({ ...editingSchedule, roomNumber: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Start Time</label>
                    <input
                      type="text"
                      value={editingSchedule?.startTime || '09:00 AM'}
                      onChange={(e) => setEditingSchedule({ ...editingSchedule, startTime: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">End Time</label>
                    <input
                      type="text"
                      value={editingSchedule?.endTime || '12:00 PM'}
                      onChange={(e) => setEditingSchedule({ ...editingSchedule, endTime: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Total Marks</label>
                    <input
                      type="number"
                      value={editingSchedule?.totalMarks || 100}
                      onChange={(e) => setEditingSchedule({ ...editingSchedule, totalMarks: parseInt(e.target.value, 10) || 100 })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Passing Marks</label>
                    <input
                      type="number"
                      value={editingSchedule?.passingMarks || 40}
                      onChange={(e) => setEditingSchedule({ ...editingSchedule, passingMarks: parseInt(e.target.value, 10) || 40 })}
                      className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setShowScheduleModal(false)}
                    className="px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-white/5 rounded-xl"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl"
                  >
                    Save Schedule Slot
                  </button>
                </div>
              </form>
            );
          })()}
        </Modal>
      )}

      {/* Exam Create/Edit Modal */}
      {showExamModal && (
        <Modal
          isOpen={showExamModal}
          onClose={() => setShowExamModal(false)}
          title="Create / Edit Assessment"
        >
          <form onSubmit={handleSaveExam} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Assessment Name *</label>
              <input
                type="text"
                placeholder="e.g. First Semester Final Examination 2025"
                value={editingExam?.name || ''}
                onChange={(e) => setEditingExam({ ...editingExam, name: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">System Type</label>
                <select
                  value={editingExam?.type || 'Semester Exam'}
                  onChange={(e) => setEditingExam({ ...editingExam, type: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                >
                  <option value="Semester Exam">Semester Exam</option>
                  <option value="Monthly Test">Monthly Test</option>
                  <option value="Weekly Test">Weekly Test</option>
                  <option value="Mid Term">Mid Term</option>
                  <option value="Final Term">Final Term</option>
                  <option value="Annual Examination">Annual Examination</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Status</label>
                <select
                  value={editingExam?.status || 'scheduled'}
                  onChange={(e) => setEditingExam({ ...editingExam, status: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Start Date</label>
                <input
                  type="date"
                  value={editingExam?.startDate || ''}
                  onChange={(e) => setEditingExam({ ...editingExam, startDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">End Date</label>
                <input
                  type="date"
                  value={editingExam?.endDate || ''}
                  onChange={(e) => setEditingExam({ ...editingExam, endDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
            </div>

            {/* Target Scope & Participating Classes Selection */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <label className="block text-xs font-bold text-white flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-emerald-400" />
                    <span>Target Classes Scope *</span>
                  </label>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Decide whether this assessment is conducted for the entire school or only specific classes.
                  </p>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  (editingExam?.classIds?.length || classes.length) === classes.length
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}>
                  {(editingExam?.classIds?.length || classes.length)} of {classes.length} Classes Selected
                </span>
              </div>

              {/* Scope Mode Selector Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingExam({
                      ...editingExam,
                      classIds: classes.map(c => c.id)
                    });
                  }}
                  className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    (editingExam?.classIds?.length || classes.length) === classes.length
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-white shadow-lg shadow-emerald-500/10'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-slate-200'
                  }`}
                >
                  <Building2 className={`w-4 h-4 mt-0.5 ${
                    (editingExam?.classIds?.length || classes.length) === classes.length ? 'text-emerald-400' : 'text-slate-400'
                  }`} />
                  <div>
                    <div className="text-xs font-bold text-white">Whole School (All Classes)</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Applies uniformly across all classes</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    // Default to high classes (or first 2) if currently all
                    if ((editingExam?.classIds?.length || classes.length) === classes.length) {
                      const highClasses = classes.filter(c => c.gradeLevel >= 9).map(c => c.id);
                      setEditingExam({
                        ...editingExam,
                        classIds: highClasses.length > 0 ? highClasses : [classes[0]?.id].filter(Boolean)
                      });
                    }
                  }}
                  className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    (editingExam?.classIds?.length || classes.length) < classes.length
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-white shadow-lg shadow-emerald-500/10'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-slate-200'
                  }`}
                >
                  <Target className={`w-4 h-4 mt-0.5 ${
                    (editingExam?.classIds?.length || classes.length) < classes.length ? 'text-emerald-400' : 'text-slate-400'
                  }`} />
                  <div>
                    <div className="text-xs font-bold text-white">Specific Classes Only</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">Targeted test, pre-board or single class</div>
                  </div>
                </button>
              </div>

              {/* Class Filter Presets & Grid (Visible when specific or customizable) */}
              <div className="p-3 bg-white/5 rounded-xl border border-white/10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <span className="text-[11px] font-bold text-slate-300">Quick Section Presets:</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingExam({ ...editingExam, classIds: classes.map(c => c.id) })}
                      className="px-2 py-0.5 text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-slate-200 rounded border border-white/10 transition-colors"
                    >
                      All Classes
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const primary = classes.filter(c => c.gradeLevel <= 5).map(c => c.id);
                        setEditingExam({ ...editingExam, classIds: primary });
                      }}
                      className="px-2 py-0.5 text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-slate-200 rounded border border-white/10 transition-colors"
                    >
                      Primary (Playgroup–5th)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const middle = classes.filter(c => c.gradeLevel >= 6 && c.gradeLevel <= 8).map(c => c.id);
                        setEditingExam({ ...editingExam, classIds: middle });
                      }}
                      className="px-2 py-0.5 text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-slate-200 rounded border border-white/10 transition-colors"
                    >
                      Middle (6th–8th)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const high = classes.filter(c => c.gradeLevel >= 9).map(c => c.id);
                        setEditingExam({ ...editingExam, classIds: high });
                      }}
                      className="px-2 py-0.5 text-[11px] font-semibold bg-white/10 hover:bg-white/20 text-slate-200 rounded border border-white/10 transition-colors"
                    >
                      High / Matric (9th–10th)
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingExam({ ...editingExam, classIds: [] })}
                      className="px-2 py-0.5 text-[11px] font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 rounded border border-rose-500/30 transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Checkbox Grid of All School Classes */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                  {classes.map((cls) => {
                    const currentSelected = editingExam?.classIds || classes.map(c => c.id);
                    const isSelected = currentSelected.includes(cls.id);
                    const stdCount = allStudents.filter(s => s.classId === cls.id).length;

                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          const existing = editingExam?.classIds || classes.map(c => c.id);
                          const next = isSelected
                            ? existing.filter(id => id !== cls.id)
                            : [...existing, cls.id];
                          setEditingExam({ ...editingExam, classIds: next });
                        }}
                        className={`p-2 rounded-xl text-left border transition-all flex items-center gap-2 ${
                          isSelected
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-white shadow-sm'
                            : 'bg-slate-900/80 border-white/10 text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded flex items-center justify-center border text-[11px] font-bold ${
                          isSelected ? 'bg-emerald-500 border-emerald-400 text-white' : 'border-slate-500 bg-transparent'
                        }`}>
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div className="truncate">
                          <div className="text-xs font-bold truncate text-white">{cls.name}</div>
                          <div className="text-[11px] text-slate-400">{stdCount} Students</div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {(editingExam?.classIds?.length === 0) && (
                  <p className="text-[11px] text-rose-400 font-semibold flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Please select at least 1 class for this examination.</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowExamModal(false)}
                className="px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-white/5 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editingExam?.classIds?.length === 0}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-50"
              >
                Save Assessment
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Official Date Sheet Printable Modal */}
      {showPrintDateSheetModal && (
        <Modal
          isOpen={showPrintDateSheetModal}
          onClose={() => setShowPrintDateSheetModal(false)}
          title="Print Official Examination Date Sheet"
        >
          <div className="space-y-4">
            <PrintableDocument id="printable-date-sheet" pageSize="A4" orientation="portrait" className="p-6 bg-white text-slate-900 rounded-xl border border-slate-300 space-y-4 font-sans text-xs">
              <div className="text-center border-b-2 border-slate-900 pb-3">
                <h2 className="text-lg font-black tracking-tight text-emerald-900 uppercase">
                  {school?.name || 'SUPREME PUBLIC SCHOOL'}
                </h2>
                <p className="text-[11px] text-slate-600 font-semibold mt-0.5">
                  {school?.address || 'Feroz Kay Nagra, Tehsil Pasrur, District Sialkot'}
                </p>
                <div className="mt-2 inline-block px-3 py-1 bg-slate-100 rounded border border-slate-300 font-bold uppercase tracking-wider text-xs">
                  OFFICIAL DATE SHEET: {exams.find(e => e.id === selectedDateSheetExam)?.name}
                </div>
              </div>

              <div className="flex justify-between text-xs font-bold text-slate-800 border-b border-slate-200 pb-2">
                <span>Class: {classes.find(c => c.id === selectedDateSheetClass)?.name}</span>
                <span>Session: {sessions[0]?.name || '2025-2026'}</span>
                <span>Issuance: {new Date().toLocaleDateString()}</span>
              </div>

              <table className="w-full text-xs text-left border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 font-bold text-slate-900 border-b border-slate-300">
                    <th className="p-2 border border-slate-300">Date & Day</th>
                    <th className="p-2 border border-slate-300">Subject</th>
                    <th className="p-2 border border-slate-300 text-center">Timings</th>
                    <th className="p-2 border border-slate-300 text-center">Total Marks</th>
                    <th className="p-2 border border-slate-300 text-center">Room #</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchedules.map((s) => (
                    <tr key={s.id} className="border-b border-slate-200">
                      <td className="p-2 border border-slate-300 font-bold">
                        {s.examDate} ({new Date(s.examDate).toLocaleDateString('en-US', { weekday: 'short' })})
                      </td>
                      <td className="p-2 border border-slate-300">
                        {getSubjectById(s.subjectId)?.name || 'Subject'}
                      </td>
                      <td className="p-2 border border-slate-300 text-center font-mono">
                        {s.startTime} - {s.endTime}
                      </td>
                      <td className="p-2 border border-slate-300 text-center font-bold">
                        {s.totalMarks}
                      </td>
                      <td className="p-2 border border-slate-300 text-center">
                        {s.roomNumber}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pt-8 flex justify-between text-center text-[11px] font-bold text-slate-700">
                <div className="border-t border-slate-400 pt-1 w-32">Class Teacher</div>
                <div className="border-t border-slate-400 pt-1 w-36">Controller of Examinations</div>
                <div className="border-t border-slate-400 pt-1 w-32">Principal SPS</div>
              </div>
            </PrintableDocument>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowPrintDateSheetModal(false)}
                className="px-3 py-2 text-xs font-semibold text-slate-300 bg-white/5 rounded-xl"
              >
                Close
              </button>
              <PrintButton
                id="print-date-sheet-button"
                targetId="printable-date-sheet"
                documentTitle="Official_Date_Sheet"
                pageSize="A4"
                orientation="portrait"
                label="Print Document"
                variant="emerald"
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Individual Student Admit Card Modal */}
      {showAdmitCardModal && previewAdmitStudent && (
        <Modal
          isOpen={showAdmitCardModal}
          onClose={() => setShowAdmitCardModal(false)}
          title="Student Examination Admit Slip"
        >
          <div className="space-y-4">
            <PrintableDocument id="printable-admit-card" pageSize="A4" orientation="portrait" className="p-5 bg-white text-slate-900 rounded-xl border border-slate-300 space-y-4 text-xs">
              <div className="text-center border-b border-slate-300 pb-2">
                <h3 className="font-black text-base text-emerald-950 uppercase">{school?.name || 'SUPREME PUBLIC SCHOOL'}</h3>
                <p className="text-[11px] text-slate-500">{school?.address || 'Feroz Kay Nagra, Pasrur, Sialkot'}</p>
                <span className="inline-block mt-1 px-3 py-0.5 bg-emerald-50 text-emerald-900 font-bold border border-emerald-300 rounded text-[11px]">
                  CANDIDATE ADMIT CARD & ROLL NUMBER SLIP
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>Candidate: <strong>{previewAdmitStudent.firstName} {previewAdmitStudent.lastName}</strong></div>
                <div>Roll Number: <strong className="font-mono">{previewAdmitStudent.rollNumber || '01'}</strong></div>
                <div>Father Name: <strong>{previewAdmitStudent.fatherName || 'N/A'}</strong></div>
                <div>Reg No: <strong className="font-mono">{previewAdmitStudent.studentCode}</strong></div>
                <div>Class: <strong>{activeAdmitClass?.name}</strong></div>
                <div>Exam: <strong>{activeAdmitExam?.name}</strong></div>
              </div>

              <table className="w-full text-xs text-left border border-slate-300">
                <thead>
                  <tr className="bg-slate-100 font-bold">
                    <th className="p-1.5 border border-slate-300">Date</th>
                    <th className="p-1.5 border border-slate-300">Subject</th>
                    <th className="p-1.5 border border-slate-300 text-center">Timing</th>
                    <th className="p-1.5 border border-slate-300 text-center">Room</th>
                    <th className="p-1.5 border border-slate-300 text-center">Invigilator Sign</th>
                  </tr>
                </thead>
                <tbody>
                  {admitClassSchedules.map(s => (
                    <tr key={s.id}>
                      <td className="p-1.5 border border-slate-300 font-mono">{s.examDate}</td>
                      <td className="p-1.5 border border-slate-300">{getSubjectById(s.subjectId)?.name || 'Subject'}</td>
                      <td className="p-1.5 border border-slate-300 text-center font-mono">{s.startTime}</td>
                      <td className="p-1.5 border border-slate-300 text-center">{s.roomNumber}</td>
                      <td className="p-1.5 border border-slate-300 text-center text-slate-400">__________</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pt-4 flex justify-between text-center text-[11px] font-bold text-slate-700">
                <div className="border-t border-slate-300 pt-1 w-28">Candidate Sign</div>
                <div className="border-t border-slate-300 pt-1 w-32">Controller of Exams</div>
                <div className="border-t border-slate-300 pt-1 w-28">Principal SPS</div>
              </div>
            </PrintableDocument>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowAdmitCardModal(false)}
                className="px-3 py-2 text-xs font-semibold text-slate-300 bg-white/5 rounded-xl"
              >
                Close
              </button>
              <PrintButton
                id="print-admit-card-slip-button"
                targetId="printable-admit-card"
                documentTitle={`Admit_Slip_${previewAdmitStudent.studentCode || 'Student'}`}
                pageSize="A4"
                orientation="portrait"
                label="Print Slip"
                variant="emerald"
              />
            </div>
          </div>
        </Modal>
      )}

      {/* Single Student Report Card Modal */}
      {showReportCard && reportStudent && (
        <ReportCardModal
          isOpen={showReportCard}
          onClose={() => setShowReportCard(false)}
          student={reportStudent}
          exam={activeExam || exams[0]}
          marks={studentMarksForReport}
          subjects={(() => {
            const targetExam = activeExam || exams[0];
            const classId = reportStudent.classId;
            const examSchedules = schedules.filter(s => (!targetExam || s.examId === targetExam.id) && s.classId === classId);
            if (examSchedules.length > 0) {
              const subIds = new Set(examSchedules.map(s => s.subjectId));
              const filtered = subjects.filter(sub => subIds.has(sub.id));
              examSchedules.forEach(sched => {
                if (!filtered.some(f => f.id === sched.subjectId)) {
                  const globalSub = allSubjects.find(s => s.id === sched.subjectId) || {
                    id: sched.subjectId,
                    name: sched.subjectId,
                    code: 'SUB',
                    totalMarks: sched.totalMarks
                  };
                  filtered.push(globalSub as Subject);
                }
              });
              return filtered;
            }
            return subjects;
          })()}
          school={school}
        />
      )}

      {/* Batch Report Cards Modal */}
      {showBatchReportModal && (
        <BatchReportCardsModal
          isOpen={showBatchReportModal}
          onClose={() => setShowBatchReportModal(false)}
          exam={activeExam || exams[0]}
          classId={selectedClassId}
          sectionId={selectedSectionId}
          students={students}
          subjects={subjects}
          school={school}
        />
      )}
    </>
  );
};
