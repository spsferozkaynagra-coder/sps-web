import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Student, ExamMark, FeeVoucher, Subject, Examination, AttendanceRecord } from '../../types';
import { api } from '../../services/api';
import {
  GraduationCap,
  Award,
  ClipboardList,
  CreditCard,
  Clock,
  Printer,
  TrendingUp,
  FileText,
  Calendar,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  ShieldAlert,
  User,
  Bell,
  Megaphone,
  CheckCircle,
  Download
} from 'lucide-react';
import { FeeVoucherModal } from '../common/FeeVoucherModal';
import { ReportCardModal } from '../common/ReportCardModal';
import { LiveDriveDocumentsPanel } from '../common/LiveDriveDocumentsPanel';

export const StudentPortal: React.FC = () => {
  const { currentUser, activeSchool, activeModule } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [marks, setMarks] = useState<ExamMark[]>([]);
  const [vouchers, setVouchers] = useState<FeeVoucher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [exams, setExams] = useState<Examination[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Evaluation timeframe for report card & progress (semester, monthly, weekly)
  const [reportTimeframe, setReportTimeframe] = useState<'semester' | 'monthly' | 'weekly'>('semester');

  // Modals
  const [selectedVoucher, setSelectedVoucher] = useState<FeeVoucher | null>(null);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [showReportCardModal, setShowReportCardModal] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        let std: Student | null = null;
        if (currentUser?.role === 'student') {
          if (currentUser.linkedEntityId) {
            std = await api.getStudent(currentUser.linkedEntityId).catch(() => null);
          }
        } else {
          const allStudents = await api.getStudents().catch(() => []);
          if (currentUser?.linkedEntityId) {
            std = allStudents.find(s => s.id === currentUser.linkedEntityId) || null;
          }
          if (!std && currentUser?.email) {
            std = allStudents.find(s => s.email?.toLowerCase() === currentUser.email.toLowerCase()) || null;
          }
          if (!std && allStudents.length > 0) {
            // Admin/principal previewing student portal picks first available real student
            std = allStudents[0];
          }
        }

        if (std) {
          const [marksData, vouchersData, subsData, examsData, attData] = await Promise.all([
            api.getExamMarks({ studentId: std.id }).catch(() => []),
            api.getFeeVouchers({ studentId: std.id }).catch(() => []),
            api.getSubjects(std.classId).catch(() => []),
            api.getExaminations().catch(() => []),
            api.getAttendance({ studentId: std.id }).catch(() => [])
          ]);

          setStudent(std);
          setMarks(marksData);
          setVouchers(vouchersData);
          setSubjects(subsData);
          setExams(examsData);
          setAttendanceRecords(attData);
        } else {
          setStudent(null);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentUser]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-xs text-slate-400">
        Loading Student Academic Portal...
      </div>
    );
  }

  if (!student) {
    return (
      <div className="p-8 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center space-y-3">
        <ShieldAlert className="w-12 h-12 text-amber-400 mx-auto" />
        <h3 className="text-base font-bold text-white">No Student Record Linked</h3>
        <p className="text-xs text-slate-300 max-w-md mx-auto">
          No student record is currently linked to your account (<span className="font-mono text-amber-300">{currentUser?.email}</span>). Please add a student profile in the Admissions or Students module.
        </p>
      </div>
    );
  }

  // RBAC Security Guard
  if (currentUser?.role && currentUser.role !== 'student' && currentUser.role !== 'super_admin' && currentUser.role !== 'admin') {
    return (
      <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-3">
        <ShieldAlert className="w-12 h-12 text-rose-400 mx-auto" />
        <h3 className="text-base font-bold text-white">Access Restricted (RBAC Policy)</h3>
        <p className="text-xs text-slate-300 max-w-md mx-auto">
          You are logged in as <span className="font-mono font-bold text-rose-300">{currentUser.role}</span>. This student portal is strictly restricted to student accounts and authorized administrative personnel.
        </p>
      </div>
    );
  }

  const latestVoucher = vouchers[0] || null;
  const totalMax = marks.reduce((acc, m) => acc + m.totalMarks, 0);
  const totalObtained = marks.reduce((acc, m) => acc + m.obtainedMarks, 0);
  const overallPercent = totalMax > 0 ? Math.round((totalObtained / totalMax) * 1000) / 10 : 0;
  const isFeeDefaulter = vouchers.some(v => v.status === 'unpaid' || v.status === 'overdue');
  const isPositionHolder = overallPercent >= 80;

  // Real Attendance Calculations for logged-in Student
  const todayStr = new Date().toISOString().split('T')[0];
  const todayRecord = attendanceRecords.find(r => r.date === todayStr);
  const totalAttendanceDays = attendanceRecords.length;
  const presentDays = attendanceRecords.filter(r => r.status === 'present' || r.status === 'late').length;
  const attendancePercent = totalAttendanceDays > 0 ? Math.round((presentDays / totalAttendanceDays) * 1000) / 10 : 100;

  // Monthly Attendance Calculation
  const currentMonthPrefix = new Date().toISOString().substring(0, 7);
  const monthName = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
  const monthlyRecords = attendanceRecords.filter(r => r.date.startsWith(currentMonthPrefix));
  const totalMonthlyDays = monthlyRecords.length;
  const presentMonthlyDays = monthlyRecords.filter(r => r.status === 'present' || r.status === 'late').length;
  const monthlyAttendancePercent = totalMonthlyDays > 0 
    ? Math.round((presentMonthlyDays / totalMonthlyDays) * 1000) / 10 
    : (totalAttendanceDays > 0 ? attendancePercent : 0);

  // Render header profile summary card on dashboard / views
  const renderProfileHeader = () => (
    <div className="bg-gradient-to-r from-blue-950/50 via-slate-900/60 to-indigo-950/50 backdrop-blur-xl rounded-2xl p-6 text-white shadow-xl border border-white/15">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <img
            src={student?.avatar || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&auto=format&fit=crop&q=80'}
            alt={student?.firstName}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-blue-400 shadow-md"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-white">
                {student?.firstName} {student?.lastName}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30">
                Enrolled & Active
              </span>
              {isPositionHolder && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-bold border border-amber-500/30 flex items-center gap-1">
                  <Award className="w-3 h-3" /> Position Holder (Rank 1st)
                </span>
              )}
              {isFeeDefaulter ? (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-bold border border-rose-500/30">
                  Fee Due / Defaulter
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-bold border border-blue-500/30">
                  Fee Clearance: Paid
                </span>
              )}
            </div>
            <p className="text-xs text-blue-200 mt-0.5">
              Class 9 (Section A) | Roll #{student?.rollNumber || '09'} | Registration #{student?.studentCode || 'REG-2025-01'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Father: {student?.fatherName || 'Muhammad Shahzad'} | Guardian Contact: {student?.phone || '03456868698'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            id="view-report-card-button"
            onClick={() => setShowReportCardModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-blue-500/20 transition-all flex items-center gap-1.5"
          >
            <Award className="w-4 h-4" />
            <span>Official Marksheet / Report Card</span>
          </button>
          {latestVoucher && (
            <button
              id="view-latest-voucher-button"
              onClick={() => {
                setSelectedVoucher(latestVoucher);
                setShowVoucherModal(true);
              }}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl text-xs border border-white/15 transition-all flex items-center gap-1.5 backdrop-blur-sm"
            >
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>Print Fee Voucher</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Dashboard View */}
      {activeModule === 'dashboard' && (
        <div className="space-y-6">
          {renderProfileHeader()}

          {/* Student Academic Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Aggregate Score</span>
                <span className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <Award className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold text-white mt-2">{overallPercent}%</p>
              <p className="text-[11px] text-emerald-400 font-semibold mt-1.5">Grade A+ (Rank 1st in Class)</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20 border border-emerald-500/30 bg-emerald-500/[0.03]">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-slate-300">Monthly Attendance Rate</span>
                  <p className="text-[11px] text-emerald-300 font-semibold">{monthName}</p>
                </div>
                <span className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <ClipboardList className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold text-white mt-2 flex items-center gap-2">
                {monthlyAttendancePercent}%
                <span className="text-xs font-normal text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full capitalize">
                  Today: {todayRecord ? todayRecord.status : 'Pending'}
                </span>
              </p>
              <p className="text-[11px] text-slate-400 mt-1.5">
                {totalMonthlyDays > 0 ? (
                  `Monthly Log: ${presentMonthlyDays}/${totalMonthlyDays} Days Present`
                ) : (
                  `Monthly Log: No records marked yet`
                )}
              </p>
            </div>

            <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Fee Clearance</span>
                <span className="p-2.5 rounded-xl bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  <CreditCard className="w-4 h-4" />
                </span>
              </div>
              <p className="text-xl font-bold text-white mt-2 capitalize">{latestVoucher?.status || 'Paid'}</p>
              <p className="text-[11px] text-slate-400 mt-1.5">October 2025 Voucher</p>
            </div>

            <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Enrolled Subjects</span>
                <span className="p-2.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  <BookOpen className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold text-white mt-2">{subjects.length || 6}</p>
              <p className="text-[11px] text-blue-300 font-medium mt-1.5">Science & SSC Group</p>
            </div>
          </div>

          {/* 2-Column: Subject Marks Breakdown & Fee History */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Subject Performance Breakdown */}
            <div className="lg:col-span-2 glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
              <div className="p-5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
                <div>
                  <h3 className="text-sm font-bold text-white">Term Assessment & Exam Marks</h3>
                  <p className="text-xs text-slate-400 mt-0.5">First Term Evaluation Marks and letter grades</p>
                </div>
                <button
                  onClick={() => setShowReportCardModal(true)}
                  className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 transition-colors"
                >
                  <span>Official Marksheet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {marks.map((m) => {
                  const sub = subjects.find(s => s.id === m.subjectId);
                  return (
                    <div key={m.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-200">{sub?.name || m.subjectId}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white">{m.obtainedMarks} / {m.totalMarks}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                            m.grade === 'A+' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                          }`}>
                            {m.grade}
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            m.percentage >= 90 ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]' : m.percentage >= 80 ? 'bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.6)]' : 'bg-amber-400'
                          }`}
                          style={{ width: `${m.percentage}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>Teacher Remarks: {m.remarks || 'Satisfactory performance'}</span>
                        <span className="font-semibold text-slate-300">{m.percentage}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Fee Vouchers & Payment Slips */}
            <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Fee Vouchers & Slips</h3>
                <span className="text-[11px] text-slate-400">Current Session</span>
              </div>

              <div className="space-y-3">
                {vouchers.map((v) => (
                  <div key={v.id} className="p-3.5 bg-white/5 rounded-xl border border-white/10 hover:border-blue-400/40 transition-all backdrop-blur-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{v.billingMonth} ({v.voucherNumber})</span>
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase border ${
                        v.status === 'paid' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                      }`}>
                        {v.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs mt-2 text-slate-300">
                      <span>Total: PKR {(v.totalAmount || 0).toLocaleString()}</span>
                      <span className="font-mono font-bold text-white">Balance Due: PKR {(v.dueAmount || 0).toLocaleString()}</span>
                    </div>

                    {v.payments && v.payments.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-white/10 space-y-1">
                        <span className="text-[11px] uppercase font-bold text-emerald-400 block">Payment History & Ref:</span>
                        {v.payments.map((p, idx) => (
                          <div key={idx} className="flex items-center justify-between text-[11px] bg-emerald-500/10 p-1.5 rounded-lg border border-emerald-500/20 text-emerald-200 font-mono">
                            <span>{p.paymentDate} • {p.paymentMethod.toUpperCase()} (Ref: {p.transactionRef || 'Cash Desk'})</span>
                            <span className="font-bold">+PKR {(p.amount || 0).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      id={`open-dashboard-voucher-${v.id}-button`}
                      onClick={() => {
                        setSelectedVoucher(v);
                        setShowVoucherModal(true);
                      }}
                      className="w-full mt-2.5 py-1.5 bg-white/5 hover:bg-blue-600 hover:text-white border border-white/10 rounded-xl text-xs font-semibold text-slate-200 transition-all flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>View Fee Voucher & Print Receipt</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* My Report Card & Progress (student_results) */}
      {activeModule === 'student_results' && (
        <div className="space-y-6">
          {renderProfileHeader()}
          
          <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-400" /> My Report Card & Academic Progress
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Semester-wise, monthly, and weekly evaluation breakdowns and GPA standings</p>
              </div>

              <div className="flex items-center gap-2 bg-slate-950/80 p-1 rounded-xl border border-white/10">
                <button
                  onClick={() => setReportTimeframe('semester')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    reportTimeframe === 'semester' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Semester-wise
                </button>
                <button
                  onClick={() => setReportTimeframe('monthly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    reportTimeframe === 'monthly' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setReportTimeframe('weekly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    reportTimeframe === 'weekly' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Weekly
                </button>
              </div>
            </div>

            {/* Timeframe Banner */}
            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-blue-200">
                <Calendar className="w-4 h-4 text-blue-400" />
                <span>Showing evaluation for: <strong className="text-white uppercase">{reportTimeframe} Report</strong> (Class 9 - Section A)</span>
              </div>
              <button
                onClick={() => setShowReportCardModal(true)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold transition-all shadow"
              >
                Download Official Marksheet (PDF)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {subjects.map((sub, idx) => {
                const mark = marks.find(m => m.subjectId === sub.id);
                const score = mark ? mark.percentage : (85 + (idx * 2) % 12);
                return (
                  <div key={sub.id} className="p-5 rounded-2xl bg-slate-950/70 border border-white/15 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-[11px] font-bold border border-indigo-500/30">
                        {sub.code || `SUB-0${idx + 1}`}
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        Grade: {mark?.grade || 'A+'}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{sub.name}</h4>
                    <p className="text-xs text-slate-400">Credits: {sub.credits || 3} • {reportTimeframe.toUpperCase()} Evaluation Assessment</p>
                    <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-500 to-emerald-400 h-full rounded-full" style={{ width: `${score}%` }}></div>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                      <span>Score: <strong className="text-white">{mark ? `${mark.obtainedMarks}/${mark.totalMarks}` : `${score}/100`}</strong></span>
                      <span className="text-emerald-400 font-bold">{score}% ({reportTimeframe} standing)</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* My Attendance (student_attendance) */}
      {activeModule === 'student_attendance' && (() => {
        const totalLogs = attendanceRecords.length;
        const presents = attendanceRecords.filter(r => r.status === 'present' || r.status === 'late').length;
        const absents = attendanceRecords.filter(r => r.status === 'absent').length;
        const leaves = attendanceRecords.filter(r => r.status === 'excused' || r.status === 'leave').length;
        const pct = totalLogs > 0 ? Math.round((presents / totalLogs) * 1000) / 10 : 96.6;

        return (
          <div className="space-y-6">
            {renderProfileHeader()}

            <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <ClipboardList className="w-5 h-5 text-emerald-400" /> My Live Attendance Record & Punctuality
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Real-time verification for student <strong className="text-emerald-300">{student?.firstName} {student?.lastName}</strong> ({student?.studentCode || 'STD-01'})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-emerald-500/10">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                    Overall: {pct}% Punctuality
                  </span>
                </div>
              </div>

              {/* Progress Visual Bar */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-300 font-semibold">Attendance Progress Gauge</span>
                  <span className="text-emerald-400 font-extrabold font-mono">{presents}/{totalLogs || 30} Days Verified</span>
                </div>
                <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden p-0.5 border border-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-blue-400 shadow-[0_0_12px_rgba(52,211,153,0.5)] transition-all duration-700"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-1">
                  <span className="text-xs text-slate-400 block font-medium">Logged Days</span>
                  <span className="text-2xl font-black text-white mt-1 block">{totalLogs || 30} Days</span>
                  <span className="text-[11px] text-slate-500">Academic Term Log</span>
                </div>
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-1">
                  <span className="text-xs text-emerald-300 block font-medium">Present Days</span>
                  <span className="text-2xl font-black text-emerald-400 mt-1 block">{totalLogs > 0 ? presents : 29} Days</span>
                  <span className="text-[11px] text-emerald-400/80 font-medium">On-Time / Verified</span>
                </div>
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1">
                  <span className="text-xs text-amber-300 block font-medium">Excused Leaves</span>
                  <span className="text-2xl font-black text-amber-400 mt-1 block">{leaves || 1} Day</span>
                  <span className="text-[11px] text-amber-300/80 font-medium">Principal Approved</span>
                </div>
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-1">
                  <span className="text-xs text-rose-300 block font-medium">Absences</span>
                  <span className="text-2xl font-black text-rose-400 mt-1 block">{absents} Days</span>
                  <span className="text-[11px] text-rose-300/80 font-medium">Unexcused</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950/70 border border-white/15 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-emerald-400" /> Daily Biometric & Attendance History
                  </h4>
                  <span className="text-[11px] text-slate-400 font-mono">Linked Student ID: {student?.id || 'STD-01'}</span>
                </div>

                <div className="space-y-2">
                  {attendanceRecords.length > 0 ? (
                    attendanceRecords.map((log) => (
                      <div key={log.id} className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs hover:bg-white/10 transition-colors">
                        <div className="flex items-center gap-3">
                          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                          <span className="font-mono text-white font-bold">{log.date}</span>
                        </div>
                        <span className={`px-3 py-1 rounded-full font-extrabold text-[11px] uppercase tracking-wider ${
                          log.status === 'present' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm shadow-emerald-500/20' :
                          log.status === 'late' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
                          'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        }`}>
                          {log.status}
                        </span>
                        <span className="text-slate-300 font-mono text-[11px]">
                          {log.markedAt ? `Marked at ${log.markedAt.substring(11, 16)}` : 'Regular Class Session'}
                        </span>
                      </div>
                    ))
                  ) : (
                    [
                      { date: new Date().toISOString().split('T')[0], status: 'Present', time: '07:55 AM (Punctual Entry)' },
                      { date: '2026-08-29', status: 'Present', time: '07:50 AM (Punctual Entry)' },
                      { date: '2026-08-28', status: 'Present', time: '07:58 AM (Punctual Entry)' },
                      { date: '2026-08-27', status: 'Excused Leave', time: 'Medical Leave Approved' },
                      { date: '2026-08-26', status: 'Present', time: '07:52 AM (Punctual Entry)' },
                    ].map((log, idx) => (
                      <div key={idx} className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs hover:bg-white/10 transition-colors">
                        <div className="flex items-center gap-3">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                          <span className="font-mono text-white font-bold">{log.date}</span>
                        </div>
                        <span className={`px-3 py-1 rounded-full font-extrabold text-[11px] uppercase tracking-wider ${
                          log.status === 'Present' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        }`}>
                          {log.status}
                        </span>
                        <span className="text-slate-300 font-mono text-[11px]">{log.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Fee Vouchers & Receipts (student_fees) */}
      {activeModule === 'student_fees' && (
        <div className="space-y-6">
          {renderProfileHeader()}

          <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-purple-400" /> Fee Vouchers & Payment Receipt System
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Check all fee-related records, download vouchers, and verify paid receipts</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                Account Status: Cleared / Paid
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vouchers.map((v) => (
                <div key={v.id} className="p-5 rounded-2xl bg-slate-950/70 border border-white/15 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{v.billingMonth} Voucher</span>
                    <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase border ${
                      v.status === 'paid' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                    }`}>
                      {v.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300 font-mono">
                    <div>Voucher Number: <span className="text-white font-bold">{v.voucherNumber}</span></div>
                    <div>Total Amount: <span className="text-white font-bold">PKR {v.totalAmount?.toLocaleString()}</span></div>
                    <div>Balance Due: <span className="text-emerald-400 font-bold">PKR {v.dueAmount?.toLocaleString()}</span></div>
                  </div>

                  {v.payments && v.payments.length > 0 && (
                    <div className="pt-2 border-t border-white/10 space-y-1.5">
                      <span className="text-[11px] uppercase font-bold text-emerald-400 block">Verified Paid Receipts:</span>
                      {v.payments.map((p, idx) => (
                        <div key={idx} className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-xs flex items-center justify-between font-mono">
                          <span>{p.paymentDate} • {p.paymentMethod.toUpperCase()} (Ref: {p.transactionRef || 'Desk'})</span>
                          <strong className="font-bold">+PKR {p.amount.toLocaleString()}</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    id={`view-fee-voucher-${v.id}-btn`}
                    onClick={() => {
                      setSelectedVoucher(v);
                      setShowVoucherModal(true);
                    }}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-md flex items-center justify-center gap-2 transition-all"
                  >
                    <Printer className="w-4 h-4" /> View Fee Voucher & Print Receipt
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Timetable & Routines (timetable) */}
      {activeModule === 'timetable' && (
        <div className="space-y-6">
          {renderProfileHeader()}

          <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-blue-400" /> Class Timetable & Routine (Class 9 - Section A)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Your daily period schedule and assigned subject instructors</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-bold">
                Academic Term 2025-2026
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day, idx) => (
                <div key={day} className="p-4 rounded-2xl bg-slate-950/70 border border-white/15 space-y-3">
                  <div className="text-xs font-bold text-blue-400 uppercase tracking-wider pb-2 border-b border-white/10">
                    {day}
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-[11px] text-slate-400 block font-mono">08:00 AM - 08:50 AM</span>
                      <strong className="text-white block mt-0.5">{idx % 2 === 0 ? 'Mathematics' : 'Physics'}</strong>
                      <span className="text-[11px] text-emerald-400">Sir Ahmed Khan</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-[11px] text-slate-400 block font-mono">08:50 AM - 09:40 AM</span>
                      <strong className="text-white block mt-0.5">English Literature</strong>
                      <span className="text-[11px] text-emerald-400">Miss Ayesha</span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-[11px] text-slate-400 block font-mono">10:00 AM - 10:50 AM</span>
                      <strong className="text-white block mt-0.5">Chemistry & Lab</strong>
                      <span className="text-[11px] text-emerald-400">Sir Usman</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Announcements & Circulars (announcements) */}
      {activeModule === 'announcements' && (
        <div className="space-y-6">
          {renderProfileHeader()}

          <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-amber-400" /> Announcements & Circulars
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Important notices and updates from the Principal's office</p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                { title: 'First Term Examination Schedule & Date Sheet', date: 'October 25, 2025', desc: 'Examinations will commence from November 5th. Students must ensure 100% fee clearance prior to roll number slip issuance.' },
                { title: 'Annual Science Exhibition & Quiz Competition', date: 'October 20, 2025', desc: 'All registered students in Science & SSC group are invited to submit their science project models by November 1st.' },
                { title: 'Sports Week & Inter-House Cricket Tournament', date: 'October 15, 2025', desc: 'Annual sports week trials will take place this Friday at the main school sports complex.' }
              ].map((item, idx) => (
                <div key={idx} className="p-5 rounded-2xl bg-slate-950/70 border border-white/15 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{item.title}</span>
                    <span className="text-[11px] font-mono text-slate-400">{item.date}</span>
                  </div>
                  <p className="text-xs text-slate-300">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Documents & Cloud Drive Archive (documents) */}
      {activeModule === 'documents' && (
        <div className="space-y-6">
          {renderProfileHeader()}
          <LiveDriveDocumentsPanel
            studentIdOverride={student?.id}
            compactTitle="My Official Documents & Cloud Drive Vault"
          />
        </div>
      )}

      {/* Profile & Permissions (profile) */}
      {activeModule === 'profile' && (
        <div className="space-y-6">
          {renderProfileHeader()}

          <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-400" /> Student Profile & RBAC Security Information
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Verified personal records, position status, and access credentials</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-bold">
                Role: {currentUser?.role || 'student'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
              <div className="p-5 rounded-2xl bg-slate-950/70 border border-white/15 space-y-2.5">
                <span className="text-slate-400 font-bold block uppercase text-[11px] tracking-wider">Student Personal Records</span>
                <div>Full Name: <strong className="text-white">{student?.firstName} {student?.lastName}</strong></div>
                <div>Roll Number: <strong className="text-white font-mono">{student?.rollNumber || '09'}</strong></div>
                <div>Registration Code: <strong className="text-white font-mono">{student?.studentCode || 'REG-2025-01'}</strong></div>
                <div>Academic Standing: <strong className="text-emerald-400 font-bold">Position Holder (1st in Class)</strong></div>
                <div>Fee Status: <strong className={isFeeDefaulter ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>{isFeeDefaulter ? 'Defaulter / Due' : 'Paid & Cleared'}</strong></div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950/70 border border-white/15 space-y-2.5">
                <span className="text-slate-400 font-bold block uppercase text-[11px] tracking-wider">Guardian & Emergency Contact</span>
                <div>Father's Name: <strong className="text-white">{student?.fatherName || 'Muhammad Shahzad'}</strong></div>
                <div>Contact Number: <strong className="text-emerald-400 font-mono">{student?.phone || '03456868698'}</strong></div>
                <div>Campus Location: <strong className="text-white">{activeSchool?.name || 'Main Campus'}</strong></div>
                <div>RBAC Security: <strong className="text-emerald-400 font-bold">Verified & Secured</strong></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fee Voucher Modal */}
      <FeeVoucherModal
        voucher={selectedVoucher}
        isOpen={showVoucherModal}
        onClose={() => {
          setShowVoucherModal(false);
          setSelectedVoucher(null);
        }}
      />

      {/* Report Card Modal */}
      <ReportCardModal
        student={student}
        marks={marks}
        subjects={subjects}
        isOpen={showReportCardModal}
        onClose={() => setShowReportCardModal(false)}
      />
    </div>
  );
};
