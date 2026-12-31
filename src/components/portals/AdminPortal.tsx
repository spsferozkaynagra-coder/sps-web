import React, { useState, useEffect } from 'react';
import { SchoolStats, AdmissionApplication, FeeVoucher } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  GraduationCap,
  ClipboardList,
  CreditCard,
  FileCheck,
  Megaphone,
  Plus,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Award,
  Calendar,
  Activity,
  BookOpen,
  Download,
  FileText
} from 'lucide-react';

export const AdminPortal: React.FC = () => {
  const { setActiveModule, currentUser, role } = useAuth();
  const [stats, setStats] = useState<SchoolStats | null>(null);
  const [admissions, setAdmissions] = useState<AdmissionApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const isAuthorizedAdmin = role === 'admin' || role === 'principal' || currentUser?.role === 'admin' || currentUser?.role === 'principal' || currentUser?.role === ('super_admin' as any);

  const handleDownloadManual = () => {
    const link = document.createElement('a');
    link.href = '/Supreme_Public_School_ERP_User_Manual.pdf';
    link.download = 'Supreme_Public_School_ERP_User_Manual.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        const [statsData, admData] = await Promise.all([
          api.getStats(),
          api.getAdmissions()
        ]);
        if (isMounted) {
          setStats(statsData);
          setAdmissions(admData.slice(0, 4));
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    fetchData();
    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-xs text-slate-400">
        Loading Operations Dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Supreme Public School ERP Operational Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-slate-900/40 border border-blue-500/30 shadow-xl shadow-black/30 flex flex-col sm:flex-row items-center justify-between gap-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white tracking-wide">Supreme Public School Management System</h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                ERP Online
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Supreme Public School Official Information System • Academic Session 2025–2026
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Sialkot Campus
          </span>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Active Students</span>
            <span className="p-2.5 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-500/30">
              <GraduationCap className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats?.totalStudents || 0}</p>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 mt-1.5 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Active Session 2025–2026</span>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Combined Today's Attendance</span>
            <span className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <ClipboardList className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats?.todayAttendancePercent ?? 0}%</p>
          <p className="text-[11px] text-emerald-400 mt-1.5 font-medium">
            Student ({stats?.studentAttendancePercent ?? 0}%) & Faculty ({stats?.teacherAttendancePercent ?? 0}%) Combined
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Pending Admissions</span>
            <span className="p-2.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <FileCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats?.pendingAdmissions || 0}</p>
          <button
            onClick={() => setActiveModule('admissions')}
            className="text-[11px] text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 mt-1.5 transition-colors"
          >
            Review Applications <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Fee Revenue (Collection)</span>
            <span className="p-2.5 rounded-xl bg-purple-500/15 text-purple-300 border border-purple-500/30">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-bold text-white mt-2">PKR {(stats?.totalFeeCollected || 0).toLocaleString()}</p>
          <p className="text-[11px] text-rose-400 mt-1.5 font-medium">PKR {(stats?.totalFeeOutstanding || 0).toLocaleString()} pending</p>
        </div>
      </div>

      {/* Quick Operations Actions Grid */}
      <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3.5">
          Quick Operational Shortcuts
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <button
            id="quick-add-student-button"
            onClick={() => setActiveModule('students')}
            className="p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-400/40 rounded-xl text-left transition-all group backdrop-blur-md"
          >
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/30 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-white block">Enroll Student</span>
            <span className="text-[11px] text-slate-400">Add or promote</span>
          </button>

          <button
            id="quick-mark-attendance-button"
            onClick={() => setActiveModule('attendance')}
            className="p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-emerald-400/40 rounded-xl text-left transition-all group backdrop-blur-md"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <ClipboardList className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-white block">Mark Attendance</span>
            <span className="text-[11px] text-slate-400">Class roll call</span>
          </button>

          <button
            id="quick-fee-vouchers-button"
            onClick={() => setActiveModule('fees')}
            className="p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-400/40 rounded-xl text-left transition-all group backdrop-blur-md"
          >
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <CreditCard className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-white block">Fee Vouchers</span>
            <span className="text-[11px] text-slate-400">Generate & record</span>
          </button>

          <button
            id="quick-admissions-button"
            onClick={() => setActiveModule('admissions')}
            className="p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-purple-400/40 rounded-xl text-left transition-all group backdrop-blur-md"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <FileCheck className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-white block">Admissions</span>
            <span className="text-[11px] text-slate-400">Review & enroll</span>
          </button>

          <button
            id="quick-examinations-button"
            onClick={() => setActiveModule('examinations')}
            className="p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-amber-400/40 rounded-xl text-left transition-all group backdrop-blur-md"
          >
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <Award className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-white block">Examinations</span>
            <span className="text-[11px] text-slate-400">Marks & transcripts</span>
          </button>

          <button
            id="quick-announcement-button"
            onClick={() => setActiveModule('announcements')}
            className="p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-rose-400/40 rounded-xl text-left transition-all group backdrop-blur-md"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <Megaphone className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-white block">Announcements</span>
            <span className="text-[11px] text-slate-400">Broadcast circulars</span>
          </button>

          <button
            id="quick-gmail-center-button"
            onClick={() => setActiveModule('desktop_hub')}
            className="p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-emerald-400/40 rounded-xl text-left transition-all group backdrop-blur-md"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
              <FileText className="w-4 h-4" />
            </div>
            <span className="text-xs font-semibold text-white block">Gmail &amp; Drive</span>
            <span className="text-[11px] text-slate-400">Logs &amp; 12 PM reports</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Recent Admissions Pipeline */}
        <div className="lg:col-span-2 glass-panel rounded-2xl overflow-hidden shadow-xl shadow-black/20">
          <div className="p-5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
            <div>
              <h3 className="text-sm font-bold text-white">Recent Admission Applications</h3>
              <p className="text-xs text-slate-400 mt-0.5">Incoming student applications awaiting verification and enrollment</p>
            </div>
            <button
              onClick={() => setActiveModule('admissions')}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-white/5">
            {admissions.map((adm) => (
              <div key={adm.id} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/5 text-blue-300 border border-white/10 font-bold flex items-center justify-center text-xs">
                    {adm.studentName.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">{adm.studentName}</h4>
                    <p className="text-[11px] text-slate-400">
                      Applying for Class: <span className="font-semibold text-slate-200">{adm.applyingForClassId}</span> | Father: {adm.fatherName}
                    </p>
                    <span className="text-[11px] text-slate-500 font-mono">App #{adm.applicationNumber}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`text-[11px] px-2.5 py-1 rounded-full font-semibold uppercase border ${
                    adm.status === 'pending' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' :
                    adm.status === 'under_review' ? 'bg-blue-500/15 text-blue-300 border-blue-500/30' :
                    adm.status === 'approved' ? 'bg-purple-500/15 text-purple-300 border-purple-500/30' :
                    'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  }`}>
                    {adm.status.replace('_', ' ')}
                  </span>
                  <button
                    onClick={() => setActiveModule('admissions')}
                    className="px-3 py-1.5 bg-white/5 hover:bg-blue-600 hover:text-white border border-white/10 rounded-xl text-xs font-medium text-slate-200 transition-all shadow-xs"
                  >
                    Process
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Col: Institutional System Health & Stats */}
        <div className="space-y-6">
          <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
            <h3 className="text-sm font-bold text-white mb-3">Academic Session Info</h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-white/5">
                <span className="text-slate-400">Active Session:</span>
                <span className="font-bold text-blue-300">2025–2026 (Spring/Fall)</span>
              </div>
              <div className="flex items-center justify-between pb-2.5 border-b border-white/5">
                <span className="text-slate-400">Current Term:</span>
                <span className="font-semibold text-slate-200">Mid-Term Examination</span>
              </div>
              <div className="flex items-center justify-between pb-2.5 border-b border-white/5">
                <span className="text-slate-400">Active Classes:</span>
                <span className="font-semibold text-slate-200">Class 6 through Class 10</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">System Security:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> All Services Nominal
                </span>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-900/40 via-indigo-950/40 to-slate-900/60 backdrop-blur-xl border border-white/15 p-5 rounded-2xl text-white shadow-xl">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-blue-300">Staff & Faculty Status</h4>
            <div className="mt-3 flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-white">{stats?.totalTeachers || 0}</p>
                <p className="text-xs text-slate-300">Active Teachers</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats?.totalStaff || 0}</p>
                <p className="text-xs text-slate-300">Administrative Staff</p>
              </div>
            </div>
            <button
              onClick={() => setActiveModule('teachers')}
              className="w-full mt-4 py-2 bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl text-xs font-semibold text-white transition-all flex items-center justify-center gap-1.5 shadow-sm"
            >
              <span>Manage Faculty Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* System Documentation Card (Authorized Admin Only) */}
          {isAuthorizedAdmin && (
            <div id="admin-system-documentation-card" className="p-5 rounded-2xl bg-gradient-to-br from-slate-900/90 via-blue-950/50 to-slate-900/90 border border-blue-500/30 shadow-xl shadow-black/30 backdrop-blur-md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-bold text-white flex items-center gap-2">
                    <span>📘 System Documentation</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[11px] border border-blue-500/30 font-semibold">
                      PDF Manual
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                    Access the complete user manual for guidance on using the School ERP & Management System.
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Download the complete School ERP & Management System User Manual in PDF format.
                  </p>
                  <button
                    id="download-system-manual-btn"
                    onClick={handleDownloadManual}
                    className="w-full mt-3.5 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 transition-all flex items-center justify-center gap-2 border border-blue-400/30"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download System Manual</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
