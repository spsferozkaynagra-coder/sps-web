import React from 'react';
import { Student, ExamMark, Subject, School, Examination } from '../../../types';
import { Calendar, CheckCircle2, Award, UserCheck, Star, Sparkles, TrendingUp, AlertCircle } from 'lucide-react';
import { SchoolOfficialHeader } from '../SchoolOfficialHeader';
import { DocumentVerifyQr } from '../DocumentVerifyQr';

export interface MonthlyResultCardProps {
  student: Student;
  exam: Examination | null;
  marks: ExamMark[];
  subjects: Subject[];
  school?: School | null;
  classNameStr?: string;
}

export const MonthlyResultCard: React.FC<MonthlyResultCardProps> = ({
  student,
  exam,
  marks,
  subjects,
  school,
  classNameStr
}) => {
  const schoolName = school?.name || 'Supreme Public School';
  const schoolReg = school?.regNumber || 'SPS-REG-2018-7821';
  const schoolAddress = school?.address || 'Freoz Kay Nagra, Tehsil Pasrur, District Sialkot';
  const schoolPhone = school?.contactNumber || school?.phone || '03471718129';
  const examTitle = exam?.name || 'Monthly Assessment Report';

  // Extract month name from exam date or title
  const monthName = (() => {
    if (exam?.name && /january|february|march|april|may|june|july|august|september|october|november|december/i.test(exam.name)) {
      return exam.name;
    }
    if (exam?.startDate) {
      const d = new Date(exam.startDate);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + ' Assessment';
      }
    }
    return 'Monthly Assessment (Current Session)';
  })();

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
    totalMarks: 100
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
      totalMarks: sub.totalMarks || 100,
      obtainedMarks: 0,
      percentage: 0,
      grade: 'F',
      passStatus: 'fail',
      remarks: 'Pending'
    } as ExamMark;
  });

  const totalMax = rows.reduce((acc, m) => acc + (m.totalMarks || 100), 0);
  const totalObtained = rows.reduce((acc, m) => acc + (m.obtainedMarks || 0), 0);
  const percentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;
  const grade = percentage >= 90 ? 'A+' : percentage >= 80 ? 'A' : percentage >= 70 ? 'B' : percentage >= 60 ? 'C' : percentage >= 50 ? 'D' : 'F';
  const isPassed = rows.length > 0 && rows.every(m => m.passStatus === 'pass' && m.remarks !== 'ABSENT');

  return (
    <div id="printable-monthly-result-card" className="bg-white border-2 border-slate-900 rounded-xl p-6 text-slate-900 font-sans shadow-md printable-report">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
        <SchoolOfficialHeader showBorderBottom={false} />

        <div className="text-left sm:text-right shrink-0">
          <span className="inline-block px-3.5 py-1 bg-blue-900 text-white font-bold text-xs uppercase tracking-wider rounded-md shadow-xs">
            Monthly Progress Report
          </span>
          <p className="text-xs font-black text-blue-950 mt-1">{monthName}</p>
          <p className="text-[11px] text-slate-600 font-semibold">Academic Session: 2025–2026</p>
        </div>
      </div>

      {/* Student Profile Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-b border-slate-200 text-xs bg-blue-50/40 my-4 px-3.5 rounded-lg border border-blue-100 items-center">
        <div className="flex items-center gap-2.5 col-span-2 sm:col-span-1">
          {student.profilePicture ? (
            <img
              src={student.profilePicture}
              alt={`${student.firstName} ${student.lastName}`}
              className="w-12 h-12 rounded-lg object-cover border border-blue-200 shadow-xs flex-shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-blue-200 text-blue-900 flex items-center justify-center font-bold text-xs flex-shrink-0">
              {student.firstName?.[0]}{student.lastName?.[0]}
            </div>
          )}
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Student Name</span>
            <span className="font-extrabold text-slate-900 text-sm">{student.firstName} {student.lastName}</span>
          </div>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-500 uppercase block">Father's Name</span>
          <span className="font-bold text-slate-800">{student.fatherName || 'N/A'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-500 uppercase block">Class & Section</span>
          <span className="font-bold text-blue-950">{classNameStr || 'Class 9 (Section A)'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-500 uppercase block">Roll # / Student Code</span>
          <span className="font-mono font-bold text-slate-900">{student.studentCode || 'SPS-2025'} (Roll #{student.rollNumber || '01'})</span>
        </div>
      </div>

      {/* Monthly Assessment Subject Scores Table */}
      <div className="my-5 border-2 border-slate-300 rounded-xl overflow-hidden shadow-xs">
        <div className="bg-blue-900 text-white px-4 py-2 flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-blue-200" />
            <span>Monthly Subject Evaluations & Teacher Assessment</span>
          </span>
          <span className="text-[11px] font-semibold text-blue-100">
            {marks.length} Subjects Evaluated
          </span>
        </div>

        <table className="w-full text-xs text-left">
          <thead>
            <tr className="bg-slate-100 text-slate-700 uppercase text-[10px] font-black border-b border-slate-300">
              <th className="py-2.5 px-3">Subject</th>
              <th className="py-2.5 px-2 text-center">Max Marks</th>
              <th className="py-2.5 px-2 text-center">Passing</th>
              <th className="py-2.5 px-2 text-center">Marks Obtained</th>
              <th className="py-2.5 px-2 text-center">Percentage</th>
              <th className="py-2.5 px-2 text-center">Grade</th>
              <th className="py-2.5 px-2 text-center">Status</th>
              <th className="py-2.5 px-3">Subject Teacher Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-800 font-medium">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-400 italic">
                  No subjects configured.
                </td>
              </tr>
            ) : (
              rows.map((m) => {
                const sub = subjects.find(s => s.id === m.subjectId);
                const isAbsent = m.remarks === 'ABSENT';
                const subPercent = m.totalMarks > 0 ? Math.round((m.obtainedMarks / m.totalMarks) * 100) : 0;
                return (
                  <tr key={m.id} className="hover:bg-blue-50/20">
                    <td className="py-2 px-3 font-bold text-slate-950">
                      {sub?.name || m.subjectId}
                      {sub?.code && <span className="block text-[10px] font-normal text-slate-500 font-mono">{sub.code}</span>}
                    </td>
                    <td className="py-2 px-2 text-center font-mono text-slate-600">{m.totalMarks || 100}</td>
                    <td className="py-2 px-2 text-center font-mono text-slate-400">
                      {Math.round((m.totalMarks || 100) * 0.4)}
                    </td>
                    <td className="py-2 px-2 text-center font-mono font-black text-slate-950">
                      {isAbsent ? <span className="text-rose-600 font-bold">ABSENT</span> : m.obtainedMarks}
                    </td>
                    <td className="py-2 px-2 text-center font-mono font-bold">
                      {isAbsent ? '-' : `${subPercent}%`}
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                        isAbsent || m.passStatus === 'fail' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-900'
                      }`}>
                        {isAbsent ? 'F' : m.grade}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span className={`text-[10px] font-bold ${
                        isAbsent || m.passStatus === 'fail' ? 'text-rose-600' : 'text-emerald-700'
                      }`}>
                        {isAbsent ? 'ABSENT' : m.passStatus === 'fail' ? 'FAIL' : 'PASS'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-[11px] text-slate-600 italic">
                      {m.remarks && m.remarks !== 'ABSENT' && m.remarks !== 'Pending' ? m.remarks : isAbsent ? 'Absent from test' : 'Satisfactory conceptual understanding.'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {marks.length > 0 && (
            <tfoot>
              <tr className="bg-blue-50/70 font-black text-xs border-t-2 border-slate-300">
                <td className="py-2.5 px-3 uppercase text-blue-950">MONTHLY TOTAL:</td>
                <td className="py-2.5 px-2 text-center font-mono">{totalMax}</td>
                <td className="py-2.5 px-2 text-center font-mono text-slate-400">-</td>
                <td className="py-2.5 px-2 text-center font-mono text-blue-950 text-sm">{totalObtained}</td>
                <td className="py-2.5 px-2 text-center font-mono text-blue-950">{percentage}%</td>
                <td className="py-2.5 px-2 text-center text-blue-900">{grade}</td>
                <td className="py-2.5 px-2 text-center">
                  <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-black ${isPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                    {isPassed ? 'PASSED' : 'RETEST'}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-[11px] text-blue-900 font-bold">
                  {percentage >= 80 ? 'Exceptional performance this month!' : percentage >= 60 ? 'Good progress, keep studying regularly.' : 'Needs focused attention in weaker subjects.'}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Monthly Performance & Behavioral Assessment Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-4">
        {/* Metric 1: Monthly Score & Standing */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Monthly Standing</span>
            <Award className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl font-black text-slate-950">{totalObtained} / {totalMax}</p>
          <div className="mt-1 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Score: <strong className="text-blue-950">{percentage}%</strong></span>
            <span>Grade: <strong className="text-blue-950">{grade}</strong></span>
          </div>
        </div>

        {/* Metric 2: Monthly Attendance Record */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Monthly Attendance</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-black text-emerald-800">23 / 24 Days</p>
          <div className="mt-1 flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Ratio: <strong className="text-emerald-700">95.8%</strong></span>
            <span className="text-emerald-700 font-bold">Regular & Punctual</span>
          </div>
        </div>

        {/* Metric 3: Conduct & Homework Habits */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Habits & Conduct</span>
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
          </div>
          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-600">Discipline & Behavior:</span>
              <strong className="text-slate-900">★★★★★ (Excellent)</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Homework Regularity:</span>
              <strong className="text-slate-900">★★★★☆ (Very Good)</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Class Participation:</span>
              <strong className="text-slate-900">★★★★★ (Active)</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Class Teacher's Monthly Note & Parent Feedback Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-4">
        <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-200 text-xs">
          <span className="text-[10px] font-bold text-blue-900 uppercase block mb-1">
            Class Teacher's Monthly Observation & Advice
          </span>
          <p className="text-slate-800 italic">
            "{student.firstName} is demonstrating steady academic improvement. We recommend continuing 1 hour of daily revision at home, especially for mathematical formulas and English vocabulary."
          </p>
        </div>

        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
              Parent / Guardian Monthly Feedback & Remarks
            </span>
            <div className="h-9 border-b border-dashed border-slate-400" />
          </div>
          <span className="text-[9px] text-slate-400 mt-1 italic">
            *Please write any comments or concerns for the class teacher.
          </span>
        </div>
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-3 gap-6 pt-6 border-t-2 border-slate-300 text-center text-xs text-slate-700">
        <div>
          <div className="h-9 border-b border-dashed border-slate-400 mx-4" />
          <span className="text-[11px] font-bold text-slate-800 block mt-1.5">Parent / Guardian Signature</span>
        </div>
        <div>
          <div className="h-9 border-b border-dashed border-slate-400 mx-4" />
          <span className="text-[11px] font-bold text-slate-800 block mt-1.5">Class Teacher Signature</span>
        </div>
        <div>
          <div className="h-9 border-b border-dashed border-slate-400 mx-4" />
          <span className="text-[11px] font-black text-slate-950 block mt-1.5">Headmaster / Principal</span>
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
        <DocumentVerifyQr
          docType="result_monthly"
          docId={`${exam?.id || 'MONTHLY'}-${student.id}`}
          studentCode={student.studentCode || student.id}
          label="Verify Report"
          verificationDomain={school?.verificationDomain || school?.website}
          size={48}
        />
        <span className="text-[10px] text-slate-500 font-medium">Official Monthly Progress Card · Supreme Public School</span>
      </div>
    </div>
  );
};
