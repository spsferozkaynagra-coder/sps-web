import React, { useState, useEffect } from 'react';
import { SchoolStats, AdmissionApplication, Announcement } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  Building2,
  GraduationCap,
  Users,
  Award,
  CheckCircle2,
  FileCheck,
  Megaphone,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Calendar,
  AlertCircle
} from 'lucide-react';

export const PrincipalPortal: React.FC = () => {
  const { setActiveModule, currentUser } = useAuth();
  const [stats, setStats] = useState<SchoolStats | null>(null);
  const [pendingAdmissions, setPendingAdmissions] = useState<AdmissionApplication[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        const [statsData, admData, ancData] = await Promise.all([
          api.getStats(),
          api.getAdmissions('pending'),
          api.getAnnouncements()
        ]);
        if (isMounted) {
          setStats(statsData);
          setPendingAdmissions(admData);
          setAnnouncements(ancData.slice(0, 3));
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
        Loading Principal Executive Dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Principal Welcome Banner */}
      <div className="bg-gradient-to-r from-amber-950/40 via-slate-900/60 to-amber-900/40 backdrop-blur-xl rounded-2xl p-6 text-white shadow-xl border border-amber-500/30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-semibold border border-amber-500/30 flex items-center gap-1">
                <Building2 className="w-3 h-3" /> Principal Office & Academic Dean
              </span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">Executive Academic Leadership Portal</h2>
            <p className="text-xs text-amber-200/80 mt-1 max-w-xl">
              Welcome, {currentUser?.name}. Direct institutional oversight, admission approvals, faculty monitoring, and examination governance.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveModule('admissions')}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs shadow-lg shadow-amber-500/20 transition-all shrink-0 flex items-center gap-1.5"
            >
              <FileCheck className="w-4 h-4" />
              <span>Review Pending Admissions ({pendingAdmissions.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Student Body</span>
            <span className="p-2.5 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-500/30">
              <GraduationCap className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats?.totalStudents || 0}</p>
          <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1.5 font-medium">
            <TrendingUp className="w-3 h-3" /> {stats?.studentAttendancePercent ?? 0}% Student Attendance
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Combined Daily Attendance</span>
            <span className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{stats?.todayAttendancePercent ?? 0}%</p>
          <p className="text-[11px] text-emerald-400 mt-1.5 font-medium">Faculty ({stats?.teacherAttendancePercent ?? 0}%) & Students Combined</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Admissions Pipeline</span>
            <span className="p-2.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <FileCheck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{pendingAdmissions.length}</p>
          <p className="text-[11px] text-amber-300 font-medium mt-1.5">Awaiting Principal Approval</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Active Terms</span>
            <span className="p-2.5 rounded-xl bg-purple-500/15 text-purple-300 border border-purple-500/30">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-bold text-white mt-2">Term 1 Assessment</p>
          <p className="text-[11px] text-purple-300 font-medium mt-1.5">Results in Progress</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Admissions Review Table */}
        <div className="lg:col-span-2 glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
          <div className="p-5 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
            <div>
              <h3 className="text-sm font-bold text-white">Admissions Queue Requiring Principal Review</h3>
              <p className="text-xs text-slate-400 mt-0.5">Verified applications ready for formal enrollment and class assignment</p>
            </div>
            <button
              onClick={() => setActiveModule('admissions')}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1 transition-colors"
            >
              <span>Full Pipeline</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-white/5">
            {pendingAdmissions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                All admission applications have been reviewed.
              </div>
            ) : (
              pendingAdmissions.map((adm) => (
                <div key={adm.id} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                  <div>
                    <h4 className="text-xs font-bold text-white">{adm.studentName}</h4>
                    <p className="text-[11px] text-slate-400">
                      Applied for: <span className="font-semibold text-slate-200">{adm.applyingForClassId}</span> | Previous: {adm.previousSchool || 'N/A'} (Score: {adm.previousGradeScore || '88%'})
                    </p>
                    <span className="text-[11px] text-slate-500 font-mono">App #{adm.applicationNumber}</span>
                  </div>
                  <button
                    onClick={() => setActiveModule('admissions')}
                    className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-colors shadow-md shadow-amber-500/20"
                  >
                    Review & Approve
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Institutional Notices & Directives */}
        <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Institutional Circulars</h3>
            <button
              onClick={() => setActiveModule('announcements')}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold transition-colors"
            >
              New Directive
            </button>
          </div>

          <div className="space-y-3">
            {announcements.map((anc) => (
              <div key={anc.id} className="p-3.5 bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-300">{anc.targetAudience}</span>
                  <span className="text-[11px] text-slate-400">{new Date(anc.createdAt).toLocaleDateString()}</span>
                </div>
                <h4 className="text-xs font-bold text-white mt-1.5">{anc.title}</h4>
                <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5">{anc.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
