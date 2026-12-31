import React from 'react';
import { Student, ExamMark, Subject, School, Examination } from '../../../types';
import { Award, CheckCircle2, TrendingUp, Sparkles, BookOpen, UserCheck, Calendar } from 'lucide-react';
import { SchoolOfficialHeader } from '../SchoolOfficialHeader';
import { DocumentVerifyQr } from '../DocumentVerifyQr';

export interface ResultCardProps {
  student: Student;
  exam: Examination | null;
  marks: ExamMark[];
  subjects: Subject[];
  school?: School | null;
  classNameStr?: string;
}

export const YearlyResultCard: React.FC<ResultCardProps> = ({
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

  // Categorize marks into First Semester and Second Semester
  const rawSem1 = marks.filter(m => 
    m.examId === 'exam-first-semester' || 
    m.examId?.toLowerCase().includes('sem1') || 
    m.examId?.toLowerCase().includes('first') || 
    m.examId?.toLowerCase().includes('mid')
  );
  const rawSem2 = marks.filter(m => 
    m.examId === 'exam-second-semester' || 
    m.examId?.toLowerCase().includes('sem2') || 
    m.examId?.toLowerCase().includes('second') || 
    m.examId?.toLowerCase().includes('final') || 
    m.examId?.toLowerCase().includes('annual')
  );

  const fallbackMarks = rawSem1.length === 0 && rawSem2.length === 0 ? marks : rawSem1;

  const sem1Map = new Map<string, ExamMark>();
  (rawSem1.length === 0 && rawSem2.length === 0 ? fallbackMarks : rawSem1).forEach(m => {
    if (m.studentId === student.id || !m.studentId) sem1Map.set(m.subjectId, m);
  });

  const sem2Map = new Map<string, ExamMark>();
  rawSem2.forEach(m => {
    if (m.studentId === student.id || !m.studentId) sem2Map.set(m.subjectId, m);
  });

  const displaySubjects = subjects.length > 0 ? subjects : Array.from(new Set(marks.map(m => m.subjectId))).map(subId => ({
    id: subId,
    name: subId,
    code: 'SUB',
    totalMarks: 100
  } as Subject));

  const sem1Marks = displaySubjects.map(sub => {
    const existing = sem1Map.get(sub.id);
    if (existing) return existing;
    return {
      id: `placeholder-sem1-${sub.id}`,
      examId: 'exam-first-semester',
      studentId: student.id,
      subjectId: sub.id,
      totalMarks: sub.totalMarks || 100,
      obtainedMarks: 0,
      percentage: 0,
      grade: 'F',
      passStatus: 'fail'
    } as ExamMark;
  });

  const sem2Marks = displaySubjects.map(sub => {
    const existing = sem2Map.get(sub.id);
    if (existing) return existing;
    return {
      id: `placeholder-sem2-${sub.id}`,
      examId: 'exam-second-semester',
      studentId: student.id,
      subjectId: sub.id,
      totalMarks: sub.totalMarks || 100,
      obtainedMarks: 0,
      percentage: 0,
      grade: 'F',
      passStatus: 'fail'
    } as ExamMark;
  });

  // Semester 1 stats
  const sem1Max = sem1Marks.reduce((acc, m) => acc + (m.totalMarks || 100), 0);
  const sem1Obtained = sem1Marks.reduce((acc, m) => acc + (m.obtainedMarks || 0), 0);
  const sem1Percent = sem1Max > 0 ? Math.round((sem1Obtained / sem1Max) * 100) : 0;
  const sem1Grade = sem1Percent >= 90 ? 'A+' : sem1Percent >= 80 ? 'A' : sem1Percent >= 70 ? 'B' : sem1Percent >= 60 ? 'C' : sem1Percent >= 50 ? 'D' : 'F';
  const sem1Passed = sem1Marks.length > 0 && sem1Marks.every(m => m.passStatus === 'pass');

  // Semester 2 stats
  const sem2Max = sem2Marks.reduce((acc, m) => acc + (m.totalMarks || 100), 0);
  const sem2Obtained = sem2Marks.reduce((acc, m) => acc + (m.obtainedMarks || 0), 0);
  const sem2Percent = sem2Max > 0 ? Math.round((sem2Obtained / sem2Max) * 100) : 0;
  const sem2Grade = sem2Percent >= 90 ? 'A+' : sem2Percent >= 80 ? 'A' : sem2Percent >= 70 ? 'B' : sem2Percent >= 60 ? 'C' : sem2Percent >= 50 ? 'D' : 'F';
  const sem2Passed = sem2Marks.length > 0 && sem2Marks.every(m => m.passStatus === 'pass');

  // Combined stats
  const totalMax = sem1Max + sem2Max;
  const totalObtained = sem1Obtained + sem2Obtained;
  const overallPercent = totalMax > 0 ? Math.round((totalObtained / totalMax) * 10) / 10 : 0;
  const overallGrade = overallPercent >= 90 ? 'A+' : overallPercent >= 80 ? 'A' : overallPercent >= 70 ? 'B' : overallPercent >= 60 ? 'C' : overallPercent >= 50 ? 'D' : 'F';
  const isPassed = (sem1Marks.length === 0 || sem1Passed) && (sem2Marks.length === 0 || sem2Passed);

  return (
    <div id="printable-yearly-result-card" className="bg-white border-2 border-slate-900 rounded-xl p-6 text-slate-900 font-sans shadow-md printable-report">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
        <SchoolOfficialHeader showBorderBottom={false} />

        <div className="text-left sm:text-right shrink-0">
          <span className="inline-block px-3.5 py-1 bg-[#004d30] text-white font-bold text-xs uppercase tracking-wider rounded-md shadow-xs" style={{ backgroundColor: '#004d30' }}>
            Annual Consolidated Transcript
          </span>
          <p className="text-xs font-bold text-[#004d30] mt-1">2-Semester Academic Evaluation</p>
          <p className="text-[11px] text-slate-600 font-semibold">Academic Session: 2025–2026</p>
        </div>
      </div>

      {/* Student Profile Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-b border-slate-200 text-xs bg-slate-50/80 my-4 px-3.5 rounded-lg border border-slate-200 items-center">
        <div className="flex items-center gap-2.5 col-span-2 sm:col-span-1">
          {student.profilePicture ? (
            <img
              src={student.profilePicture}
              alt={`${student.firstName} ${student.lastName}`}
              className="w-12 h-12 rounded-lg object-cover border border-slate-300 shadow-xs flex-shrink-0"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-emerald-200 text-emerald-900 flex items-center justify-center font-bold text-xs flex-shrink-0">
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
          <span className="font-bold text-emerald-950">{classNameStr || 'Class 9 (Section A)'}</span>
        </div>
        <div>
          <span className="text-[10px] font-bold text-slate-500 uppercase block">Roll # / Reg Code</span>
          <span className="font-mono font-bold text-slate-900">{student.studentCode || 'SPS-2025'} (Roll #{student.rollNumber || '01'})</span>
        </div>
      </div>

      {/* TWO SEMESTER BOXES SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 print:grid-cols-2 my-5">
        {/* Box 1: First Semester */}
        <div className="border-2 border-emerald-900/40 rounded-xl p-3.5 bg-emerald-50/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-emerald-800/40 pb-2 mb-3 bg-emerald-900 text-white px-3 py-1.5 rounded-lg shadow-xs">
              <span className="font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>1st Semester (Midterm)</span>
              </span>
              {sem1Marks.length > 0 && (
                <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded font-mono">
                  {sem1Percent}% ({sem1Grade})
                </span>
              )}
            </div>

            <table className="w-full text-[11px] text-left">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600 uppercase text-[9px] font-black">
                  <th className="pb-1.5">Subject</th>
                  <th className="pb-1.5 text-center">Max</th>
                  <th className="pb-1.5 text-center">Pass</th>
                  <th className="pb-1.5 text-center">Obt</th>
                  <th className="pb-1.5 text-center">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-slate-800">
                {sem1Marks.map((m) => {
                  const sub = subjects.find(s => s.id === m.subjectId);
                  return (
                    <tr key={m.id} className="hover:bg-slate-100/60">
                      <td className="py-1.5 font-bold text-slate-900">
                        {sub?.name || m.subjectId}
                      </td>
                      <td className="py-1.5 text-center font-mono text-slate-600">{m.totalMarks || 100}</td>
                      <td className="py-1.5 text-center font-mono text-slate-400">40</td>
                      <td className={`py-1.5 text-center font-mono font-black ${m.passStatus === 'fail' && m.obtainedMarks < 40 ? 'text-rose-600' : 'text-slate-950'}`}>
                        {m.obtainedMarks}
                      </td>
                      <td className="py-1.5 text-center font-bold">
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-black ${m.passStatus === 'fail' && m.obtainedMarks < 40 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'}`}>
                          {m.grade}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {sem1Marks.length > 0 && (
            <div className="mt-3 pt-2 border-t-2 border-emerald-900/30 flex items-center justify-between text-[11px] font-black bg-emerald-100/60 px-2.5 py-1.5 rounded-lg">
              <span>1st Term Total:</span>
              <span className="font-mono text-slate-950">{sem1Obtained} / {sem1Max} ({sem1Percent}%)</span>
              <span className="text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300">Grade {sem1Grade}</span>
            </div>
          )}
        </div>

        {/* Box 2: Second Semester */}
        <div className="border-2 border-indigo-900/40 rounded-xl p-3.5 bg-indigo-50/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-indigo-800/40 pb-2 mb-3 bg-indigo-950 text-white px-3 py-1.5 rounded-lg shadow-xs">
              <span className="font-black text-xs uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>2nd Semester (Final Term)</span>
              </span>
              {sem2Marks.length > 0 && (
                <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded font-mono">
                  {sem2Percent}% ({sem2Grade})
                </span>
              )}
            </div>

            <table className="w-full text-[11px] text-left">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600 uppercase text-[9px] font-black">
                  <th className="pb-1.5">Subject</th>
                  <th className="pb-1.5 text-center">Max</th>
                  <th className="pb-1.5 text-center">Pass</th>
                  <th className="pb-1.5 text-center">Obt</th>
                  <th className="pb-1.5 text-center">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-slate-800">
                {sem2Marks.map((m) => {
                  const sub = subjects.find(s => s.id === m.subjectId);
                  return (
                    <tr key={m.id} className="hover:bg-slate-100/60">
                      <td className="py-1.5 font-bold text-slate-900">
                        {sub?.name || m.subjectId}
                      </td>
                      <td className="py-1.5 text-center font-mono text-slate-600">{m.totalMarks || 100}</td>
                      <td className="py-1.5 text-center font-mono text-slate-400">40</td>
                      <td className={`py-1.5 text-center font-mono font-black ${m.passStatus === 'fail' && m.obtainedMarks < 40 ? 'text-rose-600' : 'text-slate-950'}`}>
                        {m.obtainedMarks}
                      </td>
                      <td className="py-1.5 text-center font-bold">
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-black ${m.passStatus === 'fail' && m.obtainedMarks < 40 ? 'bg-rose-100 text-rose-700' : 'bg-indigo-100 text-indigo-800'}`}>
                          {m.grade}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {sem2Marks.length > 0 && (
            <div className="mt-3 pt-2 border-t-2 border-indigo-900/30 flex items-center justify-between text-[11px] font-black bg-indigo-100/60 px-2.5 py-1.5 rounded-lg">
              <span>2nd Term Total:</span>
              <span className="font-mono text-slate-950">{sem2Obtained} / {sem2Max} ({sem2Percent}%)</span>
              <span className="text-indigo-900 bg-white px-2 py-0.5 rounded border border-indigo-300">Grade {sem2Grade}</span>
            </div>
          )}
        </div>
      </div>

      {/* ANNUAL CONSOLIDATED SUMMARY */}
      {totalMax > 0 && (
        <div className="border-2 border-slate-900 rounded-xl p-4 bg-gradient-to-r from-emerald-50 via-slate-50 to-indigo-50 flex flex-col sm:flex-row items-center justify-between gap-4 my-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-600 shrink-0">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-950">
                Combined Annual Consolidated Assessment
              </h4>
              <p className="text-[11px] text-slate-600 font-medium">
                Comprehensive evaluation covering both 1st & 2nd Semester curriculum.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-xs">
            <div className="text-center bg-white p-2 rounded-lg border border-slate-200 shadow-xs">
              <span className="text-[9px] font-bold text-slate-500 block uppercase">Total Score</span>
              <span className="font-mono font-black text-slate-950 text-sm">
                {totalObtained} / {totalMax}
              </span>
            </div>
            <div className="text-center bg-white p-2 rounded-lg border border-slate-200 shadow-xs">
              <span className="text-[9px] font-bold text-slate-500 block uppercase">Cumulative %</span>
              <span className="font-mono font-black text-indigo-950 text-sm">
                {overallPercent}% ({overallGrade})
              </span>
            </div>
            <div className="text-center bg-white p-2 rounded-lg border border-slate-200 shadow-xs">
              <span className="text-[9px] font-bold text-slate-500 block uppercase">Final Decision</span>
              <span className={`inline-block px-2 py-0.5 font-black text-[10px] rounded uppercase ${
                isPassed 
                  ? 'bg-emerald-100 text-emerald-800' 
                  : 'bg-rose-100 text-rose-800'
              }`}>
                {isPassed ? '🏆 PROMOTED' : 'RETAINED'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Academic Highlights & Character Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 my-4 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
        <div>
          <span className="text-[10px] text-slate-500 font-bold uppercase block">Attendance Ratio</span>
          <span className="font-bold text-emerald-800 text-xs">96.8% (182 / 188 Days)</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 font-bold uppercase block">Conduct & Behavior</span>
          <span className="font-bold text-slate-900 text-xs">Exemplary / Good</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 font-bold uppercase block">Co-Curricular</span>
          <span className="font-bold text-slate-900 text-xs">Debates & Science Club</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-500 font-bold uppercase block">Class Standing</span>
          <span className="font-bold text-indigo-900 text-xs">Top 10% Bracket</span>
        </div>
      </div>

      {/* Teacher's Comprehensive Remarks */}
      <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 text-xs mb-6">
        <span className="text-[10px] font-bold text-slate-500 uppercase block mb-0.5">Class Teacher's Annual Remarks</span>
        <p className="text-slate-800 italic font-serif">
          "{student.firstName} has demonstrated commendable academic dedication and analytical discipline throughout the academic year. Shows remarkable potential for higher grade studies."
        </p>
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-3 gap-6 pt-6 border-t-2 border-slate-300 text-center text-xs text-slate-700">
        <div>
          <div className="h-9 border-b border-dashed border-slate-400 mx-4" />
          <span className="text-[11px] font-bold text-slate-800 block mt-1.5">Class Teacher</span>
        </div>
        <div>
          <div className="h-9 border-b border-dashed border-slate-400 mx-4" />
          <span className="text-[11px] font-bold text-slate-800 block mt-1.5">Controller of Examinations</span>
        </div>
        <div>
          <div className="h-9 border-b border-dashed border-slate-400 mx-4" />
          <span className="text-[11px] font-black text-slate-950 block mt-1.5">Principal SPS</span>
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
        <DocumentVerifyQr
          docType="result_yearly"
          docId={`${exam?.id || 'ANNUAL'}-${student.id}`}
          studentCode={student.studentCode || student.id}
          label="Verify Transcript"
          verificationDomain={school?.verificationDomain || school?.website}
          size={52}
        />
        <span className="text-[10px] text-slate-500 font-medium">Computer-generated official transcript · Supreme Public School</span>
      </div>
    </div>
  );
};
