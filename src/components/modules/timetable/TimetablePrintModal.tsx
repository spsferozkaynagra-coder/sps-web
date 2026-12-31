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

export const TimetablePrintModal: React.FC<{ ctx: any }> = ({ ctx }) => {
  const { a4Mode, a4Orientation, a4Scale, a4ShowSignatures, activeSchool, classes, days, handleDownloadPDF, isGeneratingPDF, periods, sections, selectedClassId, selectedSectionId, selectedSubjectId, selectedTeacherId, setA4Mode, setA4Orientation, setA4Scale, setA4ShowSignatures, setSelectedClassId, setSelectedSectionId, setSelectedSubjectId, setSelectedTeacherId, setShowA4Modal, showA4Modal, slots, subjects, teachers } = ctx;
  return (
    <>
      {/* ----------------- MODAL: A4 PAPER TIMETABLE PREVIEW ----------------- */}
      {showA4Modal && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col p-4 md:p-6 overflow-y-auto">
          {/* Controls Panel */}
          <div className="w-full max-w-5xl mx-auto bg-slate-900 border border-white/10 rounded-2xl p-4 mb-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 no-print">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-500/10 rounded-xl border border-amber-500/20">
                <Printer className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">📄 Professional A4 Paper Print Preview</h3>
                <p className="text-[10px] text-slate-400">Configure parameters to generate a perfectly formatted A4 sheet.</p>
              </div>
            </div>

            {/* Quick configuration selectors */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-white/5">
                <button
                  onClick={() => setA4Orientation('portrait')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                    a4Orientation === 'portrait' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Portrait
                </button>
                <button
                  onClick={() => setA4Orientation('landscape')}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                    a4Orientation === 'landscape' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Landscape
                </button>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl border border-white/5">
                <span className="text-[10px] text-slate-400 px-1 font-semibold">Scale:</span>
                {[80, 90, 100, 110].map(s => (
                  <button
                    key={s}
                    onClick={() => setA4Scale(s)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                      a4Scale === s ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {s}%
                  </button>
                ))}
              </div>

              <button
                onClick={() => setA4ShowSignatures(!a4ShowSignatures)}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-bold border transition-all ${
                  a4ShowSignatures ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30' : 'bg-slate-800 text-slate-400 border-white/5'
                }`}
              >
                {a4ShowSignatures ? '✍️ Signatures On' : '✍️ Signatures Off'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                id="download-timetable-pdf-button"
                type="button"
                disabled={isGeneratingPDF}
                onClick={handleDownloadPDF}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-md transition-all border border-blue-400/30 cursor-pointer ${
                  isGeneratingPDF ? 'bg-blue-700 text-blue-200 cursor-wait' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20'
                }`}
                title="Download Official High-Definition Timetable PDF"
              >
                {isGeneratingPDF ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>PDF</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setShowA4Modal(false)}
                className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-xl border border-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Filters Panel Inside Modal */}
          <div className="w-full max-w-5xl mx-auto bg-slate-950/60 border border-white/5 rounded-xl p-3 mb-4 flex flex-wrap items-center gap-4 shrink-0 no-print text-[11px]">
            {/* Selector drop downs */}
            <div className="flex items-center gap-4 flex-wrap w-full justify-between">
              <div className="flex items-center gap-4 flex-wrap">
                {/* A4 Mode selector tabs */}
                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-white/10 mr-4">
                  <button
                    onClick={() => setA4Mode('class')}
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${
                      a4Mode === 'class' ? 'bg-indigo-600 text-white font-extrabold shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Class Wise
                  </button>
                  <button
                    onClick={() => setA4Mode('teacher')}
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${
                      a4Mode === 'teacher' ? 'bg-indigo-600 text-white font-extrabold shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Teacher Wise
                  </button>
                  <button
                    onClick={() => setA4Mode('subject')}
                    className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${
                      a4Mode === 'subject' ? 'bg-indigo-600 text-white font-extrabold shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Subject Wise
                  </button>
                </div>

                {a4Mode === 'class' && (
                  <>
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400 font-bold">Class:</span>
                      <select
                        value={selectedClassId}
                        onChange={(e) => {
                          setSelectedClassId(e.target.value);
                          const sec = sections.find(s => s.classId === e.target.value);
                          if (sec) setSelectedSectionId(sec.id);
                        }}
                        className="bg-slate-900 border border-white/10 rounded px-2.5 py-1 text-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-amber-500"
                      >
                        {classes.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400 font-bold">Section:</span>
                      <select
                        value={selectedSectionId}
                        onChange={(e) => setSelectedSectionId(e.target.value)}
                        className="bg-slate-900 border border-white/10 rounded px-2.5 py-1 text-white text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-amber-500"
                      >
                        {sections.filter(s => s.classId === selectedClassId).map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {a4Mode === 'teacher' && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-amber-400 font-black">Teacher Schedule:</span>
                    <select
                      value={selectedTeacherId}
                      onChange={(e) => setSelectedTeacherId(e.target.value)}
                      className="bg-slate-900 border border-amber-500/30 rounded px-2.5 py-1 text-amber-300 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-amber-500"
                    >
                      {teachers.map(t => (
                        <option key={t.id} value={t.id} className="text-white">{t.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {a4Mode === 'subject' && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-indigo-400 font-black">Subject Timetable:</span>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className="bg-slate-900 border border-indigo-500/30 rounded px-2.5 py-1 text-indigo-300 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-amber-500"
                    >
                      {subjects.map(s => (
                        <option key={s.id} value={s.id} className="text-white">{s.name} ({s.code})</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="text-slate-400 font-semibold text-[10px] bg-slate-900/60 px-3 py-1 rounded-lg border border-white/5">
                💡 {a4Mode === 'subject' ? 'Adjust Subject to dynamically rebuild the Weekly Subject-Wise A4 Preview' : 'Change filters to dynamically rebuild the A4 Preview'}
              </div>
            </div>
          </div>

          {/* Dynamic Print Styles for exact A4 Scaling and Portrait/Landscape forcing */}
          <style>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              #a4-timetable-sheet, #a4-timetable-sheet * {
                visibility: visible !important;
              }
              #a4-timetable-sheet {
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
                max-width: 100% !important;
                background: white !important;
                color: black !important;
                border: none !important;
                box-shadow: none !important;
                margin: 0 !important;
                padding: 12mm !important;
                box-sizing: border-box !important;
              }
              @page {
                size: ${a4Orientation === 'landscape' ? 'landscape' : 'portrait'} !important;
                margin: 0 !important;
              }
              .no-print {
                display: none !important;
              }
            }
          `}</style>

          {/* Paper Canvas Preview */}
          <div className="flex-1 flex items-start justify-center p-4 overflow-auto bg-slate-950 rounded-2xl border border-white/5 shadow-inner">
            <PrintableDocument
              id="a4-timetable-sheet"
              pageSize="A4"
              orientation={a4Orientation}
              className="bg-white text-slate-900 p-8 md:p-12 shadow-2xl transition-all duration-300 relative border border-slate-300"
              style={{
                width: a4Orientation === 'landscape' ? '297mm' : '210mm',
                minHeight: a4Orientation === 'landscape' ? '210mm' : '297mm',
                transform: `scale(${a4Scale / 100})`,
                transformOrigin: 'top center',
              }}
            >
              {/* Official Academic Header */}
              <div className="border-b-2 border-double border-slate-800 pb-5 mb-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {activeSchool?.logo ? (
                    <img
                      src={activeSchool.logo}
                      alt="School Logo"
                      className="w-16 h-16 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center text-slate-700 font-extrabold text-xl">
                      SPS
                    </div>
                  )}
                  <div>
                    <h1 className="text-xl md:text-2xl font-black tracking-tight text-slate-900 uppercase">
                      {activeSchool?.name || 'SUPREME PUBLIC SCHOOL'}
                    </h1>
                    <p className="text-xs text-slate-600 font-bold uppercase tracking-wider mt-0.5">
                      {activeSchool?.address || 'Education Sector, Pakistan'}
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium">
                      Phone: {activeSchool?.phone || '+92 300 1234567'} • Email: {activeSchool?.email || 'info@supremepublicschool.edu'}
                    </p>
                  </div>
                </div>

                <div className="text-right border-l pl-4 border-slate-300">
                  <span className="inline-block bg-slate-100 text-slate-800 border border-slate-300 text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-widest mb-1.5">
                    Official Document
                  </span>
                  <p className="text-xs font-black text-indigo-900 uppercase tracking-wider">
                    {a4Mode === 'teacher' ? 'Teacher Schedule' : a4Mode === 'subject' ? 'Subject Timetable' : 'Class Timetable'}
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                    Academic Year: {new Date().getFullYear()}
                  </p>
                </div>
              </div>

              {/* Document Sub-Header Metadata */}
              <div className="grid grid-cols-2 bg-slate-50 border border-slate-300 rounded-lg p-3.5 mb-6 text-xs text-slate-700 font-medium leading-relaxed">
                <div>
                  {a4Mode === 'teacher' ? (
                    <>
                      <p className="font-extrabold text-slate-900">
                        Teacher Name:{' '}
                        <span className="text-indigo-800 font-black">
                          {teachers.find(t => t.id === selectedTeacherId)?.name || 'Dr. Muhammad Tariq'}
                        </span>
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        Designation: {teachers.find(t => t.id === selectedTeacherId)?.designation || 'Senior Educator'}
                      </p>
                      <p className="text-slate-500">
                        Department: {teachers.find(t => t.id === selectedTeacherId)?.department || 'Mathematics'}
                      </p>
                    </>
                  ) : a4Mode === 'subject' ? (
                    <>
                      <p className="font-extrabold text-slate-900">
                        Subject Name:{' '}
                        <span className="text-indigo-800 font-black">
                          {subjects.find(s => s.id === selectedSubjectId)?.name || 'Subject'}
                        </span>
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        Subject Code:{' '}
                        <span className="font-bold text-slate-800">
                          {subjects.find(s => s.id === selectedSubjectId)?.code || 'N/A'}
                        </span>
                      </p>
                      <p className="text-slate-500">
                        Type: Core Academic Curriculum
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-extrabold text-slate-900">
                        Class & Grade:{' '}
                        <span className="text-indigo-800 font-black">
                          {classes.find(c => c.id === selectedClassId)?.name || 'Class 9th'}
                        </span>
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        Section:{' '}
                        <span className="font-bold text-slate-800">
                          {sections.find(s => s.id === selectedSectionId)?.name || 'Section A'}
                        </span>
                      </p>
                      <p className="text-slate-500">
                        Room Assignment: Room{' '}
                        {sections.find(s => s.id === selectedSectionId)?.roomNumber || '301'}
                      </p>
                    </>
                  )}
                </div>
                <div className="text-right flex flex-col justify-between items-end">
                  <p className="text-slate-500">
                    Generated Date: <span className="font-mono text-slate-800">{new Date().toLocaleDateString('en-GB')}</span>
                  </p>
                  <p className="text-slate-500 text-[10px]">
                    System Status: <span className="text-emerald-700 font-bold">Verified & Active</span>
                  </p>
                </div>
              </div>

              {/* Printable Table Grid */}
              <div className="border border-slate-400 rounded-lg overflow-hidden mb-8">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 border-b border-slate-400 font-black">
                      <th className="py-3 px-3 border-r border-slate-300 text-left bg-slate-200 w-28 uppercase text-[10px] tracking-wider text-slate-900">
                        Period / Day
                      </th>
                      {days.map(day => (
                        <th key={day} className="py-3 px-2 border-l border-slate-300 uppercase text-[10px] tracking-wide text-slate-800 font-black">
                          {day}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {periods.map(prd => {
                      const isBreak = prd.type === 'Break';

                      if (isBreak) {
                        return (
                          <tr key={prd.id} className="bg-amber-50/70 text-slate-800 font-bold border-y border-slate-300">
                            <td className="py-2 px-3 text-left font-black text-amber-800 font-mono text-[10px] bg-amber-100/40 border-r border-slate-300">
                              {prd.name}
                              <span className="block text-[8px] text-slate-500 font-normal">{prd.startTime} - {prd.endTime}</span>
                            </td>
                            <td colSpan={days.length} className="py-2 px-3 text-center font-black tracking-widest text-amber-800 uppercase text-[10px]">
                              ☕ {prd.name} BREAK ({prd.startTime} - {prd.endTime})
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={prd.id} className="divide-x divide-slate-300">
                          <td className="py-3 px-3 text-left font-bold text-slate-900 bg-slate-50 border-r border-slate-300">
                            <span className="block text-indigo-900 text-[10px] font-black">{prd.name}</span>
                            <span className="text-[9px] font-mono text-slate-500 font-normal block">{prd.startTime} - {prd.endTime}</span>
                          </td>

                          {days.map(day => {
                            let cellContent = null;

                            if (a4Mode === 'teacher') {
                              const slot = slots.find(s => s.teacherId === selectedTeacherId && s.day === day && s.periodNumber === prd.periodNumber);
                              if (slot) {
                                const clsName = classes.find(c => c.id === slot.classId)?.name || 'Class';
                                const secName = sections.find(s => s.id === slot.sectionId)?.name || 'Sec';
                                cellContent = (
                                  <div className="space-y-1">
                                    <div className="font-extrabold text-slate-900 text-[10px] leading-snug">
                                      {slot.subjectName}
                                    </div>
                                    <div className="text-[9px] text-indigo-700 font-black">
                                      {clsName} ({secName})
                                    </div>
                                    <div className="text-[8px] font-mono text-slate-500 font-semibold flex items-center justify-between">
                                      <span>📍 {slot.roomNumber || 'Room 301'}</span>
                                    </div>
                                  </div>
                                );
                              }
                            } else if (a4Mode === 'subject') {
                              const matchedSlots = slots.filter(s => s.subjectId === selectedSubjectId && s.day === day && s.periodNumber === prd.periodNumber);
                              if (matchedSlots.length > 0) {
                                cellContent = (
                                  <div className="space-y-2">
                                    {matchedSlots.map((slot, sIdx) => {
                                      const clsName = classes.find(c => c.id === slot.classId)?.name || 'Class';
                                      const secName = sections.find(s => s.id === slot.sectionId)?.name || 'Sec';
                                      return (
                                        <div key={sIdx} className="border-b border-slate-100 last:border-0 pb-1 last:pb-0">
                                          <div className="font-extrabold text-indigo-900 text-[9px] leading-snug">
                                            {clsName} ({secName})
                                          </div>
                                          <div className="text-[8px] text-slate-600 font-semibold">
                                            👤 {slot.teacherName}
                                          </div>
                                          <div className="text-[7px] font-mono text-slate-400 font-bold">
                                            📍 {slot.roomNumber || 'Room 301'}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                );
                              }
                            } else {
                              const slot = slots.find(s => s.classId === selectedClassId && s.sectionId === selectedSectionId && s.day === day && s.periodNumber === prd.periodNumber);
                              if (slot) {
                                cellContent = (
                                  <div className="space-y-1">
                                    <div className="font-extrabold text-slate-900 text-[10px] leading-snug">
                                      {slot.subjectName}
                                    </div>
                                    <div className="text-[9px] text-indigo-700 font-black">
                                      {slot.teacherName}
                                    </div>
                                    <div className="text-[8px] font-mono text-slate-500 font-semibold flex items-center justify-between">
                                      <span>📍 {slot.roomNumber || 'Room 301'}</span>
                                      {slot.customStartTime && slot.customEndTime && (
                                        <span className="text-amber-800 font-bold bg-amber-100 px-1 rounded text-[8px] ml-1">
                                          ⏰ {slot.customStartTime}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              }
                            }

                            if (!cellContent) {
                              return (
                                <td key={day} className="py-3 px-2 text-slate-300 text-[10px] italic font-medium bg-slate-50/20">
                                  -
                                </td>
                              );
                            }

                            return (
                              <td key={day} className="py-2 px-2 text-left bg-slate-50/40 font-medium align-top">
                                {cellContent}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Bottom Instructions and Custom Note Block */}
              <div className="text-[9px] text-slate-500 leading-relaxed space-y-1 mb-8 border-l-2 border-slate-300 pl-3">
                <p className="font-bold text-slate-700">Important Instructions for Faculty & Students:</p>
                <p>1. Attendance is mandatory at the beginning of each designated period slot.</p>
                <p>2. Period slots must be adhered to. Any temporary class adjustment must be approved by the Academic Coordinator.</p>
                <p>3. Special subject teachers should coordinate classroom transfers at least 5 minutes prior to the bell schedule.</p>
              </div>

              {/* Signature Block */}
              {a4ShowSignatures && (
                <div className="grid grid-cols-3 gap-8 pt-12 text-slate-800 text-[10px] font-semibold text-center mt-12">
                  <div>
                    <div className="border-t border-slate-400 mx-auto w-36 pt-1.5" />
                    <p className="text-slate-500 font-medium">Prepared By</p>
                    <p className="text-slate-800 font-bold">Timetable In-Charge</p>
                  </div>
                  <div>
                    <div className="border-t border-slate-400 mx-auto w-36 pt-1.5" />
                    <p className="text-slate-500 font-medium">Verified By</p>
                    <p className="text-slate-800 font-bold">Academic Coordinator</p>
                  </div>
                  <div>
                    <div className="border-t border-slate-400 mx-auto w-36 pt-1.5" />
                    <p className="text-slate-500 font-medium">Approved By</p>
                    <p className="text-slate-800 font-bold">School Principal / Vice Principal</p>
                  </div>
                </div>
              )}
            </PrintableDocument>
          </div>
        </div>
      )}
    </>
  );
};
