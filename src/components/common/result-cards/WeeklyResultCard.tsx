import React from 'react';
import { Student, ExamMark, Subject, School, Examination } from '../../../types';
import { CheckCircle2, Clock, FileText, AlertTriangle, Sparkles, Scissors } from 'lucide-react';
import { SchoolOfficialHeader } from '../SchoolOfficialHeader';
import { DocumentVerifyQr } from '../DocumentVerifyQr';

export interface WeeklyResultCardProps {
  student: Student;
  exam: Examination | null;
  marks: ExamMark[];
  subjects: Subject[];
  school?: School | null;
  classNameStr?: string;
}

export const WeeklyResultCard: React.FC<WeeklyResultCardProps> = ({
  student,
  exam,
  marks,
  subjects,
  school,
  classNameStr
}) => {
  const schoolName = school?.name || 'Supreme Public School';
  const schoolAddress = school?.address || 'Freoz Kay Nagra, Tehsil Pasrur, District Sialkot';
  const schoolPhone = school?.contactNumber || school?.phone || '03471718129';
  const examTitle = exam?.name || 'Weekly Class Test Evaluation';

  const testDate = exam?.startDate || new Date().toISOString().split('T')[0];

  // Ensure all subjects are displayed even if marks are not entered yet
  const studentMarksMap = new Map<string, ExamMark>();
  marks.forEach(m => {
    if (m.studentId === student.id || !m.studentId) {
      studentMarksMap.set(m.subjectId, m);
    }
  });

  const displaySubjects = subjects.length > 0 ? subjects : Array.from(new Set(marks.map(m => m.subjectId))).map(subId => ({
    id: subId,
    name: subId,
    code: 'SUB',
    totalMarks: 25
  } as Subject));

  const rows = displaySubjects.map(sub => {
    const existing = studentMarksMap.get(sub.id);
    if (existing) return existing;
    return {
      id: `placeholder-${sub.id}`,
      examId: exam?.id || '',
      studentId: student.id,
      classId: student.classId,
      sectionId: student.sectionId,
      subjectId: sub.id,
      totalMarks: sub.totalMarks || 25,
      obtainedMarks: 0,
      percentage: 0,
      grade: 'F',
      passStatus: 'fail',
      remarks: 'Pending'
    } as ExamMark;
  });

  const totalMax = rows.reduce((acc, m) => acc + (m.totalMarks || 25), 0);
  const totalObtained = rows.reduce((acc, m) => acc + (m.obtainedMarks || 0), 0);
  const percentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;
  const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F';
  const isPassed = rows.length > 0 && rows.every(m => m.passStatus === 'pass' && m.remarks !== 'ABSENT');

  return (
    <div id="printable-weekly-result-card" className="bg-white border-2 border-slate-900 rounded-xl p-5 text-slate-900 font-sans shadow-md printable-report max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b-2 border-slate-900 pb-3">
        <SchoolOfficialHeader compact showBorderBottom={false} />

        <div className="text-left sm:text-right shrink-0">
          <span className="inline-block px-3 py-0.5 bg-indigo-900 text-white font-bold text-[11px] uppercase tracking-wider rounded">
            Weekly Test Slip
          </span>
          <p className="text-xs font-black text-indigo-950 mt-0.5">{examTitle}</p>
          <p className="text-[10px] text-slate-500 font-mono">Date: {testDate}</p>
        </div>
      </div>

      {/* Student Profile Quick Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 py-2.5 border-b border-slate-200 text-xs bg-indigo-50/40 my-3 px-3 rounded-lg border border-indigo-100 items-center">
        <div className="flex items-center gap-2.5 col-span-2 sm:col-span-1">
          {student.profilePicture ? (
            <img
              src={student.profilePicture}
              alt={`${student.firstName} ${student.lastName}`}
              className="w-11 h-11 rounded-lg object-cover border border-indigo-200 shadow-xs flex-shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-11 h-11 rounded-lg bg-indigo-200 text-indigo-900 flex items-center justify-center font-bold text-xs flex-shrink-0">
              {student.firstName?.[0]}{student.lastName?.[0]}
            </div>
          )}
          <div>
            <span className="text-[9px] font-bold text-slate-500 uppercase block">Candidate Name</span>
            <span className="font-extrabold text-slate-900">{student.firstName} {student.lastName}</span>
          </div>
        </div>
        <div>
          <span className="text-[9px] font-bold text-slate-500 uppercase block">Father's Name</span>
          <span className="font-bold text-slate-800">{student.fatherName || 'N/A'}</span>
        </div>
        <div>
          <span className="text-[9px] font-bold text-slate-500 uppercase block">Class & Section</span>
          <span className="font-bold text-indigo-950">{classNameStr || 'Class 9'}</span>
        </div>
        <div>
          <span className="text-[9px] font-bold text-slate-500 uppercase block">Roll # / Reg</span>
          <span className="font-mono font-bold text-slate-900">Roll #{student.rollNumber || '01'} ({student.studentCode || 'SPS-2025'})</span>
        </div>
      </div>

      {/* Weekly Test Scores Table */}
      <div className="my-3 border border-slate-300 rounded-lg overflow-hidden">
        <div className="bg-indigo-950 text-white px-3 py-1.5 flex items-center justify-between text-[11px] font-bold">
          <span>Weekly Test Subject Scorecard</span>
          <span>Target Benchmark: Min 40% Pass</span>
        </div>

        <table className="w-full text-xs text-left">
          <thead>
            <tr className="bg-slate-100 text-slate-700 uppercase text-[9px] font-black border-b border-slate-300">
              <th className="py-2 px-3">Subject</th>
              <th className="py-2 px-2 text-center">Max Marks</th>
              <th className="py-2 px-2 text-center">Pass Marks</th>
              <th className="py-2 px-2 text-center">Obtained</th>
              <th className="py-2 px-2 text-center">% Score</th>
              <th className="py-2 px-2 text-center">Result Status</th>
              <th className="py-2 px-3">Teacher Note / Key Mistakes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-800 font-medium">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-400 italic text-xs">
                  No subjects configured.
                </td>
              </tr>
            ) : (
              rows.map((m) => {
                const sub = subjects.find(s => s.id === m.subjectId);
                const isAbsent = m.remarks === 'ABSENT';
                const subPct = m.totalMarks > 0 ? Math.round((m.obtainedMarks / m.totalMarks) * 100) : 0;
                return (
                  <tr key={m.id} className="hover:bg-indigo-50/20">
                    <td className="py-1.5 px-3 font-bold text-slate-950">
                      {sub?.name || m.subjectId}
                    </td>
                    <td className="py-1.5 px-2 text-center font-mono text-slate-600">{m.totalMarks || 25}</td>
                    <td className="py-1.5 px-2 text-center font-mono text-slate-400">{Math.round((m.totalMarks || 25) * 0.4)}</td>
                    <td className="py-1.5 px-2 text-center font-mono font-black text-slate-950">
                      {isAbsent ? <span className="text-rose-600 font-bold">ABSENT</span> : m.obtainedMarks}
                    </td>
                    <td className="py-1.5 px-2 text-center font-mono font-bold">
                      {isAbsent ? '-' : `${subPct}%`}
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                        isAbsent || m.passStatus === 'fail' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {isAbsent ? 'ABSENT' : m.passStatus === 'fail' ? 'RETEST' : 'PASSED'}
                      </span>
                    </td>
                    <td className="py-1.5 px-3 text-[11px] text-slate-600">
                      {m.remarks && m.remarks !== 'ABSENT' && m.remarks !== 'Pending' ? m.remarks : isAbsent ? 'Absent from weekly quiz' : 'Good conceptual grasp.'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {marks.length > 0 && (
            <tfoot>
              <tr className="bg-indigo-50/80 font-black text-xs border-t border-slate-300">
                <td className="py-2 px-3 uppercase text-indigo-950">WEEKLY TOTAL:</td>
                <td className="py-2 px-2 text-center font-mono">{totalMax}</td>
                <td className="py-2 px-2 text-center font-mono text-slate-400">-</td>
                <td className="py-2 px-2 text-center font-mono text-indigo-950 font-black">{totalObtained}</td>
                <td className="py-2 px-2 text-center font-mono text-indigo-950">{percentage}%</td>
                <td className="py-2 px-2 text-center">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${isPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                    {isPassed ? 'PASSED' : 'RETEST'}
                  </span>
                </td>
                <td className="py-2 px-3 text-[11px] text-indigo-950 font-bold">
                  Grade: {grade} ({percentage >= 80 ? 'Mastery Level' : percentage >= 50 ? 'Proficient' : 'Needs Practice'})
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Teacher's Quick Feedback */}
      <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs my-2 flex items-center justify-between">
        <div>
          <span className="text-[9px] font-bold text-slate-500 uppercase block">Subject Teacher's Weekly Feedback</span>
          <p className="text-slate-800 italic mt-0.5 text-[11px]">
            {percentage >= 80 
              ? `Outstanding effort this week! Keep up the meticulous problem solving in all class sessions.`
              : percentage >= 50
              ? `Satisfactory weekly progress. Revise today's lecture notes and practice homework questions.`
              : `Kindly ensure student completes daily homework and practices class test mistakes at home.`}
          </p>
        </div>
        <div className="text-right shrink-0 pl-3">
          <span className="text-[9px] text-slate-400 block font-mono">Teacher Sign</span>
          <div className="w-20 border-b border-slate-400 mt-3" />
        </div>
      </div>

      {/* Scissor / Cut line for Parent Acknowledgement Slip */}
      <div className="relative my-3">
        <div className="border-t-2 border-dashed border-slate-300 flex items-center justify-center">
          <span className="bg-white px-3 text-[9px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 -mt-2">
            <Scissors className="w-3 h-3 text-slate-400" />
            <span>Cut Here & Return Signed Slip To School Tomorrow</span>
          </span>
        </div>
      </div>

      {/* Parent Acknowledgment Slip */}
      <div className="p-3 bg-slate-50/90 border border-slate-300 rounded-lg text-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-2">
          <span className="font-bold text-indigo-950 uppercase text-[10px]">
            Parent / Guardian Weekly Acknowledgment Slip
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            {student.firstName} ({student.studentCode}) • Class: {classNameStr || 'Class 9'}
          </span>
        </div>

        <p className="text-[11px] text-slate-600 mb-2">
          I acknowledge receipt of my child's weekly test report for <strong>{examTitle}</strong> (Score: <strong>{totalObtained}/{totalMax} - {percentage}%</strong>).
        </p>

        <div className="grid grid-cols-2 gap-4 pt-1">
          <div>
            <span className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Parent Remarks (Optional)</span>
            <div className="h-6 border-b border-dashed border-slate-400" />
          </div>
          <div className="flex justify-between items-end">
            <div>
              <span className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Parent Signature</span>
              <div className="w-28 border-b border-slate-400" />
            </div>
            <div>
              <span className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Date</span>
              <div className="w-20 border-b border-slate-400" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between gap-3">
        <DocumentVerifyQr
          docType="result_weekly"
          docId={`${exam?.id || 'WEEKLY'}-${student.id}`}
          studentCode={student.studentCode || student.id}
          label="Verify Quiz Slip"
          verificationDomain={school?.verificationDomain || school?.website}
          size={44}
        />
        <span className="text-[9px] text-slate-500 font-medium">Official Weekly Test Performance Slip · Supreme Public School</span>
      </div>
    </div>
  );
};
