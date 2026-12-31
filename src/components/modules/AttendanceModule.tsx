import React, { useState, useEffect } from 'react';
import { Student, Teacher, ClassItem, Section, AttendanceRecord, TeacherAttendanceRecord } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  ClipboardList,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  Filter,
  Save,
  Users,
  Check,
  Award,
  BookOpen,
  Plus,
  Trash2,
  Edit2,
  BarChart3
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { AttendanceRollupPanel } from './AttendanceRollupPanel';

interface HomeworkDiaryEntry {
  id: string;
  classId: string;
  sectionId: string;
  subject: string;
  title: string;
  content: string;
  assignedDate: string;
  dueDate: string;
  teacherName: string;
}

export const AttendanceModule: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'students' | 'teachers' | 'diary' | 'summaries'>('students');
  const [date, setDate] = useState<string>(() => new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().split('T')[0]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  const isTeacher = currentUser?.role === 'teacher';

  // Student Attendance Sheet
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<{ [studentId: string]: { status: 'present' | 'absent' | 'late' | 'excused'; remarks?: string } }>({});

  // Teacher Attendance Sheet
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherAttMap, setTeacherAttMap] = useState<{ [teacherId: string]: { status: 'present' | 'absent' | 'leave' | 'half_day'; remarks?: string } }>({});

  // Teacher's assigned class IDs if role is teacher
  const teacherAssignedClassIds = React.useMemo(() => {
    if (!isTeacher) return [];
    if (currentUser?.id === 'tch-01' || currentUser?.email?.includes('muhammad.ali')) {
      return ['cls-09', 'cls-10'];
    }
    return ['cls-09'];
  }, [isTeacher, currentUser]);

  // Homework & Daily Diary State (Firestore-backed across devices)
  const [diaryEntries, setDiaryEntries] = useState<HomeworkDiaryEntry[]>([]);

  const [showDiaryModal, setShowDiaryModal] = useState(false);
  const [editingDiaryId, setEditingDiaryId] = useState<string | null>(null);
  const [diaryForm, setDiaryForm] = useState({
    classId: '',
    sectionId: '',
    subject: 'Mathematics',
    title: '',
    content: '',
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  });

  const [isSaving, setIsSaving] = useState(false);
  const loadSeqRef = React.useRef(0);

  useEffect(() => {
    api.getDailyDiary().then(setDiaryEntries).catch((err) => {
      console.warn('Could not load daily diary from Firestore:', err);
    });
  }, []);

  const loadData = async () => {
    const seq = ++loadSeqRef.current;
    try {
      const [cls, secs, tchs, existingTchAtt] = await Promise.all([
        api.getClasses(),
        api.getSections(),
        api.getTeachers(),
        api.getTeacherAttendance(date)
      ]);
      if (seq !== loadSeqRef.current) return;

      // If teacher, prefer assigned classes; fall back to all classes if IDs don't match custom schema
      let filteredClasses = cls;
      if (isTeacher) {
        const matched = cls.filter(c => teacherAssignedClassIds.includes(c.id));
        if (matched.length > 0) filteredClasses = matched;
      }

      const activeClsId =
        selectedClass && filteredClasses.some(c => c.id === selectedClass)
          ? selectedClass
          : (filteredClasses[0]?.id || '');
      const secsForCls = secs.filter(s => s.classId === activeClsId);
      const activeSecId =
        selectedSection && secsForCls.some(s => s.id === selectedSection)
          ? selectedSection
          : (secsForCls[0]?.id || '');

      if (activeClsId !== selectedClass) setSelectedClass(activeClsId);
      if (activeSecId !== selectedSection) setSelectedSection(activeSecId);

      const [stds, existingAtt] = activeClsId
        ? await Promise.all([
            api.getStudents({ classId: activeClsId, sectionId: activeSecId || undefined }),
            api.getAttendance({ date, classId: activeClsId, sectionId: activeSecId || undefined })
          ])
        : [[], []];
      if (seq !== loadSeqRef.current) return;

      setClasses(filteredClasses);
      setSections(secs);
      setStudents(stds);
      setTeachers(tchs);

      // Populate student attendance map
      const initialMap: typeof attendanceMap = {};
      stds.forEach(s => {
        const existing = existingAtt.find(a => a.studentId === s.id);
        initialMap[s.id] = {
          status: existing ? existing.status : 'present',
          remarks: existing?.remarks || ''
        };
      });
      setAttendanceMap(initialMap);

      // Populate teacher attendance map
      const initialTchMap: typeof teacherAttMap = {};
      tchs.forEach(t => {
        const existing = existingTchAtt.find(a => a.teacherId === t.id);
        initialTchMap[t.id] = {
          status: existing ? existing.status : 'present',
          remarks: existing?.remarks || ''
        };
      });
      setTeacherAttMap(initialTchMap);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    void loadData();
    return () => {
      loadSeqRef.current += 1;
    };
  }, [date, selectedClass, selectedSection]);

  const handleMarkAllStudents = (status: 'present' | 'absent') => {
    const updated: typeof attendanceMap = {};
    students.forEach(s => {
      updated[s.id] = { status, remarks: attendanceMap[s.id]?.remarks || '' };
    });
    setAttendanceMap(updated);
  };

  const handleSaveStudentAttendance = async () => {
    setIsSaving(true);
    try {
      const records = students.map(s => ({
        studentId: s.id,
        date,
        classId: selectedClass,
        sectionId: selectedSection,
        status: attendanceMap[s.id]?.status || 'present',
        remarks: attendanceMap[s.id]?.remarks
      }));
      await api.markBatchAttendance(records);
      await loadData();
      confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 } });
      alert(`Attendance for ${records.length} students recorded successfully!`);
    } catch (e: any) {
      alert('Failed to save attendance: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveTeacherAttendance = async () => {
    setIsSaving(true);
    try {
      const records = teachers.map(t => ({
        teacherId: t.id,
        date,
        status: teacherAttMap[t.id]?.status || 'present',
        remarks: teacherAttMap[t.id]?.remarks
      }));
      await api.markTeacherAttendance(records);
      await loadData();
      alert('Teacher attendance recorded successfully!');
    } catch (e: any) {
      alert('Failed to save teacher attendance: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diaryForm.title || !diaryForm.content) {
      alert('Please fill in title and homework description.');
      return;
    }

    try {
      const saved = await api.saveDailyDiary({
        id: editingDiaryId || undefined,
        classId: diaryForm.classId,
        sectionId: diaryForm.sectionId,
        subject: diaryForm.subject,
        title: diaryForm.title,
        content: diaryForm.content,
        assignedDate: editingDiaryId
          ? diaryEntries.find((d) => d.id === editingDiaryId)?.assignedDate
          : new Date().toISOString().split('T')[0],
        dueDate: diaryForm.dueDate,
        teacherName: currentUser?.name || 'Faculty Member',
        teacherId: currentUser?.id
      });

      if (editingDiaryId) {
        setDiaryEntries((prev) => prev.map((item) => (item.id === editingDiaryId ? saved : item)));
        alert('Homework diary entry updated & synced to cloud!');
      } else {
        setDiaryEntries((prev) => [saved, ...prev]);
        confetti({ particleCount: 50, spread: 45, origin: { y: 0.6 } });
        alert('Homework diary entry posted & synced to cloud!');
      }

      setShowDiaryModal(false);
      setEditingDiaryId(null);
      setDiaryForm({
        classId: selectedClass,
        sectionId: selectedSection,
        subject: 'Mathematics',
        title: '',
        content: '',
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
      });
    } catch (err: any) {
      alert('Failed to save homework diary: ' + (err?.message || 'Permission or network error'));
    }
  };

  const handleDeleteDiary = async (id: string) => {
    if (!confirm('Are you sure you want to delete this homework diary entry?')) return;
    try {
      await api.deleteDailyDiary(id);
      setDiaryEntries((prev) => prev.filter((item) => item.id !== id));
    } catch (err: any) {
      alert('Failed to delete diary entry: ' + (err?.message || 'Permission or network error'));
    }
  };

  // Metrics
  const totalStudents = students.length;
  const attendanceValues = Object.values(attendanceMap) as Array<{ status: 'present' | 'absent' | 'late' | 'excused'; remarks?: string }>;
  const presentStudents = attendanceValues.filter(a => a.status === 'present').length;
  const absentStudents = attendanceValues.filter(a => a.status === 'absent').length;
  const lateStudents = attendanceValues.filter(a => a.status === 'late').length;
  const studentRate = totalStudents > 0 ? Math.round((presentStudents / totalStudents) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-5 rounded-2xl shadow-xl shadow-black/20">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-emerald-400" />
            <span>Attendance Registers & Daily Homework Diary</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time session attendance registers and daily class diary postings
          </p>
        </div>

        <div className="flex items-center gap-3">
          {activeTab === 'students' || activeTab === 'teachers' ? (
            <>
              <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-xl border border-white/15 text-xs text-white backdrop-blur-sm">
                <Calendar className="w-4 h-4 text-emerald-400" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-transparent text-white font-semibold focus:outline-none"
                />
              </div>

              <button
                id="save-attendance-sheet-button"
                onClick={activeTab === 'students' ? handleSaveStudentAttendance : handleSaveTeacherAttendance}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Saving...' : 'Save Attendance'}</span>
              </button>
            </>
          ) : activeTab === 'diary' ? (
            (isTeacher || currentUser?.role === 'admin' || currentUser?.role === 'principal' || currentUser?.role === 'super_admin') && (
              <button
                onClick={() => {
                  setEditingDiaryId(null);
                  setDiaryForm({
                    classId: selectedClass,
                    sectionId: selectedSection,
                    subject: 'Mathematics',
                    title: '',
                    content: '',
                    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
                  });
                  setShowDiaryModal(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-500/20 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>+ Post New Homework / Diary</span>
              </button>
            )
          ) : null}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 glass-panel px-4 rounded-2xl shadow-xl shadow-black/20 overflow-x-auto">
        <button
          onClick={() => setActiveTab('students')}
          className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'students' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Student Roll Call ({totalStudents})
        </button>
        {!isTeacher && (
          <button
            onClick={() => setActiveTab('teachers')}
            className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'teachers' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Faculty Attendance ({teachers.length})
          </button>
        )}
        <button
          onClick={() => setActiveTab('diary')}
          className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'diary' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Daily Diary & Homework ({diaryEntries.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('summaries')}
          className={`py-3.5 px-4 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
            activeTab === 'summaries' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Summaries (D / W / M)</span>
        </button>
      </div>

      {/* Daily / Weekly / Monthly Attendance Summary Rollup Engine */}
      {activeTab === 'summaries' && (
        <AttendanceRollupPanel
          classes={classes}
          sections={sections}
          defaultDate={date}
        />
      )}

      {/* Student Attendance Section */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          {/* Class Filters & Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400">Class:</span>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id} className="bg-slate-900 text-white">{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400">Section:</span>
                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-slate-900 border border-white/15 rounded-xl text-slate-200 focus:outline-none"
                >
                  {sections.filter(s => s.classId === selectedClass).map(s => (
                    <option key={s.id} value={s.id} className="bg-slate-900 text-white">{s.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 px-3 py-1.5 rounded-xl font-semibold">
                Present: {presentStudents}
              </div>
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 px-3 py-1.5 rounded-xl font-semibold">
                Absent: {absentStudents}
              </div>
              <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 px-3 py-1.5 rounded-xl font-semibold">
                Late: {lateStudents}
              </div>
              <div className="bg-blue-500/10 border border-blue-500/30 text-blue-300 px-3 py-1.5 rounded-xl font-semibold">
                Rate: {studentRate}%
              </div>
            </div>
          </div>

          {/* Quick Mark Buttons */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Quick Batch Mark:</span>
            <button
              onClick={() => handleMarkAllStudents('present')}
              className="px-3 py-1 bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 rounded-xl text-xs font-semibold hover:bg-emerald-600/55 transition-all"
            >
              Mark All Present
            </button>
            <button
              onClick={() => handleMarkAllStudents('absent')}
              className="px-3 py-1 bg-rose-600/30 border border-rose-500/40 text-rose-300 rounded-xl text-xs font-semibold hover:bg-rose-600/55 transition-all"
            >
              Mark All Absent
            </button>
          </div>

          {/* Students Attendance Table */}
          <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
                <tr>
                  <th className="py-3 px-4">Student & Roll No</th>
                  <th className="py-3 px-4">Gender & Status</th>
                  <th className="py-3 px-4 text-center">Attendance Status</th>
                  <th className="py-3 px-4">Remarks / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {students.map((std) => {
                  const current = attendanceMap[std.id] || { status: 'present' };
                  return (
                    <tr key={std.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{std.fullName}</div>
                        <span className="text-[11px] font-mono text-slate-400">{std.rollNumber}</span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-300">
                        <span className="capitalize">{std.gender}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {(['present', 'absent', 'late', 'excused'] as const).map((st) => (
                            <button
                              key={st}
                              onClick={() => {
                                setAttendanceMap({
                                  ...attendanceMap,
                                  [std.id]: { ...current, status: st }
                                });
                              }}
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold capitalize transition-all border ${
                                current.status === st
                                  ? st === 'present' ? 'bg-emerald-500/25 border-emerald-500/40 text-emerald-300 font-bold shadow-sm'
                                    : st === 'absent' ? 'bg-rose-500/25 border-rose-500/40 text-rose-300 font-bold shadow-sm'
                                    : st === 'late' ? 'bg-amber-500/25 border-amber-500/40 text-amber-300 font-bold shadow-sm'
                                    : 'bg-blue-500/25 border-blue-500/40 text-blue-300 font-bold shadow-sm'
                                  : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-slate-200'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="text"
                          placeholder="Optional remarks..."
                          value={current.remarks || ''}
                          onChange={(e) => {
                            setAttendanceMap({
                              ...attendanceMap,
                              [std.id]: { ...current, remarks: e.target.value }
                            });
                          }}
                          className="w-full px-3 py-1 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:bg-white/10 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Teacher Attendance Section */}
      {activeTab === 'teachers' && (
        <div className="glass-panel rounded-2xl shadow-xl shadow-black/20 overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-white/5 text-slate-300 uppercase text-[11px] font-bold border-b border-white/10">
              <tr>
                <th className="py-3 px-4">Faculty Member & Code</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4">Remarks / Leave Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {teachers.map((t) => {
                const current = teacherAttMap[t.id] || { status: 'present' };
                return (
                  <tr key={t.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{t.fullName}</div>
                      <span className="text-[11px] font-mono text-slate-400">{t.teacherCode}</span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-300">{t.department}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        {(['present', 'leave', 'half_day', 'absent'] as const).map((st) => (
                          <button
                            key={st}
                            onClick={() => {
                              setTeacherAttMap({
                                ...teacherAttMap,
                                [t.id]: { ...current, status: st }
                              });
                            }}
                            className={`px-3 py-1 rounded-xl text-[11px] font-semibold capitalize transition-all border ${
                              current.status === st
                                ? st === 'present' ? 'bg-emerald-500/25 border-emerald-500/40 text-emerald-300 font-bold'
                                  : st === 'absent' ? 'bg-rose-500/25 border-rose-500/40 text-rose-300 font-bold'
                                  : st === 'leave' ? 'bg-amber-500/25 border-amber-500/40 text-amber-300 font-bold'
                                  : 'bg-blue-500/25 border-blue-500/40 text-blue-300 font-bold'
                                : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:text-slate-200'
                            }`}
                          >
                            {st.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <input
                        type="text"
                        placeholder="Remarks..."
                        value={current.remarks || ''}
                        onChange={(e) => {
                          setTeacherAttMap({
                            ...teacherAttMap,
                            [t.id]: { ...current, remarks: e.target.value }
                          });
                        }}
                        className="w-full px-3 py-1 text-xs bg-white/5 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:bg-white/10 focus:outline-none focus:ring-1 focus:ring-emerald-400 backdrop-blur-sm"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Daily Diary & Homework Section */}
      {activeTab === 'diary' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between glass-panel p-4 rounded-2xl shadow-xl shadow-black/20">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>Daily Class Diary & Homework Postings</span>
              </h3>
              <p className="text-xs text-slate-400">
                Teachers can post daily homework tasks. Principal and Administration have full oversight and viewing access.
              </p>
            </div>
            {(currentUser?.role === 'teacher' || currentUser?.role === 'admin' || currentUser?.role === 'principal' || currentUser?.role === 'super_admin') && (
              <button
                onClick={() => {
                  setEditingDiaryId(null);
                  setDiaryForm({
                    classId: selectedClass,
                    sectionId: selectedSection,
                    subject: 'Mathematics',
                    title: '',
                    content: '',
                    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
                  });
                  setShowDiaryModal(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-md transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Post Homework</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {diaryEntries.map((item) => {
              const clsObj = classes.find(c => c.id === item.classId);
              return (
                <div key={item.id} className="glass-panel p-5 rounded-2xl shadow-xl shadow-black/20 flex flex-col justify-between space-y-3 relative group">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-lg text-[11px] font-bold uppercase tracking-wider">
                        {item.subject}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {clsObj?.name || 'Class'} • Due: {item.dueDate}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white mb-1">{item.title}</h4>
                    <p className="text-xs text-slate-300 leading-relaxed bg-white/5 p-3 rounded-xl border border-white/10">
                      {item.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] text-slate-400">
                    <span>Posted by: <strong className="text-slate-200">{item.teacherName}</strong></span>
                    <div className="flex items-center gap-2">
                      <span>{item.assignedDate}</span>
                      {(isTeacher || currentUser?.role === 'super_admin' || currentUser?.role === 'admin') && (
                        <div className="flex items-center gap-1 ml-2">
                          <button
                            onClick={() => {
                              setEditingDiaryId(item.id);
                              setDiaryForm({
                                classId: item.classId,
                                sectionId: item.sectionId,
                                subject: item.subject,
                                title: item.title,
                                content: item.content,
                                dueDate: item.dueDate
                              });
                              setShowDiaryModal(true);
                            }}
                            className="p-1 hover:bg-white/10 rounded text-blue-400 transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteDiary(item.id)}
                            className="p-1 hover:bg-white/10 rounded text-rose-400 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Homework / Diary Modal */}
      {showDiaryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg p-6 rounded-3xl shadow-2xl space-y-5 border border-white/20">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>{editingDiaryId ? 'Edit Homework / Diary' : 'Post Daily Diary & Homework'}</span>
              </h3>
              <button
                onClick={() => setShowDiaryModal(false)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDiary} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Target Class</label>
                  <select
                    value={diaryForm.classId}
                    onChange={(e) => setDiaryForm({ ...diaryForm, classId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/15 rounded-xl text-white focus:outline-none"
                  >
                    {classes.map(c => (
                      <option key={c.id} value={c.id} className="bg-slate-900 text-white">{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Subject Name</label>
                  <input
                    type="text"
                    required
                    value={diaryForm.subject}
                    onChange={(e) => setDiaryForm({ ...diaryForm, subject: e.target.value })}
                    placeholder="e.g. Mathematics"
                    className="w-full px-3 py-2 bg-white/5 border border-white/15 rounded-xl text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Homework / Diary Title</label>
                <input
                  type="text"
                  required
                  value={diaryForm.title}
                  onChange={(e) => setDiaryForm({ ...diaryForm, title: e.target.value })}
                  placeholder="e.g. Chapter 4 Exercise 4.2 Problems 1-10"
                  className="w-full px-3 py-2 bg-white/5 border border-white/15 rounded-xl text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Homework Description & Instructions</label>
                <textarea
                  required
                  rows={4}
                  value={diaryForm.content}
                  onChange={(e) => setDiaryForm({ ...diaryForm, content: e.target.value })}
                  placeholder="Enter detailed instructions for students and parents..."
                  className="w-full px-3 py-2 bg-white/5 border border-white/15 rounded-xl text-white focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Due Date</label>
                <input
                  type="date"
                  required
                  value={diaryForm.dueDate}
                  onChange={(e) => setDiaryForm({ ...diaryForm, dueDate: e.target.value })}
                  className="w-full px-3 py-2 bg-white/5 border border-white/15 rounded-xl text-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowDiaryModal(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 font-semibold rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/20 transition-all"
                >
                  {editingDiaryId ? 'Update Diary Entry' : 'Post to Class Diary'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
