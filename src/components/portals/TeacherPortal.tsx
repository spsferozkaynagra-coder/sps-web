import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ClassItem, Subject, TimetableDay, Student } from '../../types';
import { api } from '../../services/api';
import {
  Users,
  GraduationCap,
  ClipboardList,
  Award,
  Clock,
  BookOpen,
  Calendar,
  CheckCircle2,
  ArrowRight,
  Sparkles
} from 'lucide-react';

export const TeacherPortal: React.FC = () => {
  const { currentUser, setActiveModule } = useAuth();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [timetable, setTimetable] = useState<TimetableDay[]>([]);
  const [studentsCount, setStudentsCount] = useState(0);
  const [classAttendanceRate, setClassAttendanceRate] = useState<number>(0);
  const [classPresentToday, setClassPresentToday] = useState<{ present: number; total: number }>({ present: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'schedule' | 'remaining' | 'completed' | 'progress'>('remaining');

  // Lecture states (Firestore-backed per teacher)
  const [lectures, setLectures] = useState<Array<{
    id: string;
    period: string;
    time: string;
    class: string;
    subject: string;
    room: string;
    status: 'completed' | 'remaining';
  }>>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cls, savedLectures] = await Promise.all([
          api.getClasses(),
          api.getTeacherLectures(currentUser?.linkedEntityId || currentUser?.id).catch(() => [])
        ]);
        setClasses(cls);
        setLectures(savedLectures);

        const primaryClassId = cls[0]?.id || 'cls-09';
        const [ttable, stds, attRecords] = await Promise.all([
          api.getTimetables(primaryClassId).catch(() => []),
          api.getStudents({ classId: primaryClassId }).catch(() => []),
          api.getAttendance({ classId: primaryClassId }).catch(() => [])
        ]);
        setTimetable(ttable);
        setStudentsCount(stds.length);

        if (attRecords && attRecords.length > 0) {
          const presentCount = attRecords.filter(r => r.status === 'present' || r.status === 'late').length;
          const rate = Math.round((presentCount / attRecords.length) * 1000) / 10;
          setClassAttendanceRate(rate);

          const todayStr = new Date().toISOString().split('T')[0];
          const todayRecords = attRecords.filter(r => r.date === todayStr);
          if (todayRecords.length > 0) {
            const todayPresent = todayRecords.filter(r => r.status === 'present' || r.status === 'late').length;
            setClassPresentToday({ present: todayPresent, total: todayRecords.length });
          } else {
            setClassPresentToday({ present: 0, total: stds.length });
          }
        } else {
          setClassAttendanceRate(0);
          setClassPresentToday({ present: 0, total: stds.length });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentUser?.id, currentUser?.linkedEntityId]);

  const handleToggleLectureStatus = async (id: string) => {
    const target = lectures.find((l) => l.id === id);
    if (!target) return;
    const nextStatus: 'remaining' | 'completed' = target.status === 'remaining' ? 'completed' : 'remaining';
    setLectures((prev) => prev.map((l) => (l.id === id ? { ...l, status: nextStatus } : l)));
    try {
      await api.saveTeacherLecture({
        ...target,
        teacherId: currentUser?.linkedEntityId || currentUser?.id,
        status: nextStatus
      });
    } catch (err) {
      console.error('Failed to update lecture status in Firestore:', err);
      setLectures((prev) => prev.map((l) => (l.id === id ? { ...l, status: target.status } : l)));
    }
  };

  const remainingLectures = lectures.filter(l => l.status === 'remaining');
  const completedLectures = lectures.filter(l => l.status === 'completed');

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-950/40 via-slate-900/60 to-indigo-950/40 backdrop-blur-xl rounded-2xl p-6 text-white shadow-xl border border-white/15">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-semibold border border-blue-500/30 flex items-center gap-1">
                <BookOpen className="w-3 h-3" /> Senior Faculty Portal
              </span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">Welcome, {currentUser?.name}</h2>
            <p className="text-xs text-slate-300 mt-1 max-w-xl">
              Department of Mathematics & Physical Sciences. Assigned to Class 9-A & Class 10-A.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveModule('attendance')}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/20 transition-all shrink-0 flex items-center gap-1.5"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Mark Today's Attendance</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Assigned Classes</span>
            <span className="p-2.5 rounded-xl bg-blue-500/15 text-blue-300 border border-blue-500/30">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">3 Classes</p>
          <p className="text-[11px] text-slate-400 mt-1.5">Class 9-A, 10-A, 8-A</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Class 9-A Attendance Rate</span>
            <span className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <ClipboardList className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">{classAttendanceRate}%</p>
          <p className="text-[11px] text-emerald-400 font-medium mt-1.5">
            Class In-Charge: {classPresentToday.present}/{classPresentToday.total} Present Today
          </p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Periods Today</span>
            <span className="p-2.5 rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-white mt-2">4 Lectures</p>
          <p className="text-[11px] text-blue-300 font-medium mt-1.5">Next: Period 1 at 08:30 AM</p>
        </div>

        <div className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Examinations Due</span>
            <span className="p-2.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl font-bold text-white mt-2">Term 1 Marks</p>
          <button
            onClick={() => setActiveModule('examinations')}
            className="text-[11px] text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 mt-1.5 transition-colors"
          >
            Enter Marks Spreadsheet <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Main Schedule & Lecture Management System Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lecture Management System & Remaining Lectures */}
        <div className="lg:col-span-2 glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden flex flex-col">
          <div className="p-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/[0.02]">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">Lecture Management System & Remaining Lectures</h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-500/30">
                  {remainingLectures.length} Remaining Today
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Track daily class periods, lecture delivery status, and rooms</p>
            </div>
            <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-xl border border-white/10 overflow-x-auto">
              <button
                onClick={() => setActiveTab('remaining')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'remaining' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                Remaining ({remainingLectures.length})
              </button>
              <button
                onClick={() => setActiveTab('completed')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'completed' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                Completed ({completedLectures.length})
              </button>
              <button
                onClick={() => setActiveTab('schedule')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'schedule' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({lectures.length})
              </button>
              <button
                onClick={() => setActiveTab('progress')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
                  activeTab === 'progress' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" /> My Progress
              </button>
            </div>
          </div>

          <div className="divide-y divide-white/5 flex-1">
            {activeTab === 'progress' ? (
              <div className="p-6 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <Award className="w-4 h-4 text-emerald-400" /> Faculty Performance & Career Progress
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">Real-time metrics, monthly teaching hours, and student feedback scores</p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                    Rating: 4.9 / 5.0 ⭐
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                    <span className="text-xs text-slate-400 block font-medium">Monthly Lectures Delivered</span>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-white">128 / 135</span>
                      <span className="text-xs text-emerald-400 font-bold">94.8% Completion</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full rounded-full" style={{ width: '94.8%' }}></div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                    <span className="text-xs text-slate-400 block font-medium">Student Average Grade</span>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-white">B+ (84.2%)</span>
                      <span className="text-xs text-blue-400 font-bold">+4.5% vs Last Term</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-blue-500 h-full rounded-full" style={{ width: '84.2%' }}></div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                    <span className="text-xs text-slate-400 block font-medium">Attendance Submission Punctuality</span>
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-white">99.1%</span>
                      <span className="text-xs text-emerald-400 font-bold">Top 5% Faculty</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-500 to-emerald-500 h-full rounded-full" style={{ width: '99.1%' }}></div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Recent Faculty Achievements & Badges</h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/10 flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block">Master Educator Award 2025</span>
                        <span className="text-[11px] text-slate-400">Awarded for excellence in Mathematics & STEM instruction</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/10 flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-300 border border-blue-500/30">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block">100 Days Attendance Streak</span>
                        <span className="text-[11px] text-slate-400">Zero unexcused absences or delayed markings</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
            {activeTab === 'remaining' && remainingLectures.length === 0 && (
              <div className="p-8 text-center text-slate-400 text-xs">
                🎉 All scheduled lectures for today have been successfully delivered!
              </div>
            )}
            {activeTab === 'completed' && completedLectures.length === 0 && (
              <div className="p-8 text-center text-slate-400 text-xs">
                No lectures marked as completed yet.
              </div>
            )}

            {(activeTab === 'remaining' ? remainingLectures : activeTab === 'completed' ? completedLectures : lectures).map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl font-bold flex flex-col items-center justify-center text-[11px] border ${
                    item.status === 'completed' 
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  }`}>
                    <span>{item.period.split(' ')[0]}</span>
                    <span className="text-xs">{item.period.split(' ')[1]}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-white">{item.subject}</h4>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                        item.status === 'completed' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Class: <span className="font-semibold text-slate-200">{item.class}</span> | Location: <span className="font-medium text-slate-300">{item.room}</span>
                    </p>
                    <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1 mt-1">
                      <Clock className="w-3 h-3 text-blue-400" /> {item.time}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleLectureStatus(item.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shadow-xs ${
                      item.status === 'remaining'
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                    }`}
                  >
                    {item.status === 'remaining' ? '✓ Mark Delivered' : '↺ Revert'}
                  </button>
                  <button
                    onClick={() => setActiveModule('attendance')}
                    className="px-3 py-1.5 bg-white/5 hover:bg-blue-600 hover:text-white border border-white/10 rounded-xl text-xs font-semibold text-slate-200 transition-all shadow-xs"
                  >
                    Roll Call
                  </button>
                </div>
              </div>
            ))}
              </>
            )}
          </div>
        </div>

        {/* Quick Teacher Actions */}
        <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 p-5 space-y-4">
          <h3 className="text-sm font-bold text-white">Faculty Quick Actions</h3>
          <div className="space-y-2">
            <button
              id="teacher-attendance-shortcut"
              onClick={() => setActiveModule('attendance')}
              className="w-full p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-400/40 rounded-xl text-left transition-all flex items-center justify-between backdrop-blur-sm"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-white block">Class 9-A Roll Call</span>
                  <span className="text-[11px] text-slate-400">1-click Mark All Present</span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 hover:text-blue-400" />
            </button>

            <button
              id="teacher-marks-shortcut"
              onClick={() => setActiveModule('examinations')}
              className="w-full p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-400/40 rounded-xl text-left transition-all flex items-center justify-between backdrop-blur-sm"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-white block">Enter Assessment Marks</span>
                  <span className="text-[11px] text-slate-400">Mathematics & Physics exams</span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 hover:text-blue-400" />
            </button>

            <button
              id="teacher-circulars-shortcut"
              onClick={() => setActiveModule('announcements')}
              className="w-full p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-blue-400/40 rounded-xl text-left transition-all flex items-center justify-between backdrop-blur-sm"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-white block">Staff Circulars & Notices</span>
                  <span className="text-[11px] text-slate-400">Principal directives</span>
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 hover:text-blue-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
