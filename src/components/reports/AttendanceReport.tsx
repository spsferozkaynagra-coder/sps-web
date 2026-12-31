import React, { useState, useMemo } from 'react';
import { AttendanceRecord, Student, ClassItem, Section } from '../../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Download,
  Filter,
  TrendingUp,
  Award,
  Trophy,
  Medal,
  Search,
  School,
  Layers,
  Users,
  Eye,
  Phone,
  Sparkles,
  Printer,
  ChevronRight,
  ArrowUpDown,
  X
} from 'lucide-react';

interface Props {
  attendance: AttendanceRecord[];
  students?: Student[];
  classes?: ClassItem[];
  sections?: Section[];
  onOpenPrintModal?: (title: string, data: any[], columns: { key: string; label: string }[]) => void;
}

type ViewScope = 'all_school' | 'class_wise' | 'section_wise' | 'low_attendance';
type DateScope = 'all' | 'today' | 'this_month' | 'last_30_days';

export const AttendanceReport: React.FC<Props> = ({
  attendance = [],
  students = [],
  classes = [],
  sections = [],
  onOpenPrintModal
}) => {
  const [viewScope, setViewScope] = useState<ViewScope>('all_school');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [dateScope, setDateScope] = useState<DateScope>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortBy, setSortBy] = useState<'rate_desc' | 'rate_asc' | 'present_desc' | 'name'>('rate_desc');

  // Selected student for detailed drilldown modal
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<{
    student: Student;
    present: number;
    absent: number;
    late: number;
    leave: number;
    total: number;
    rate: number;
    records: AttendanceRecord[];
  } | null>(null);

  // Available sections for the selected class
  const availableSections = useMemo(() => {
    if (selectedClass === 'all') return sections;
    return sections.filter(s => s.classId === selectedClass);
  }, [sections, selectedClass]);

  // Handle Class change & reset section if invalid
  const handleClassChange = (classId: string) => {
    setSelectedClass(classId);
    setSelectedSection('all');
  };

  // Date filtering calculation
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const currentMonthStr = useMemo(() => new Date().toISOString().slice(0, 7), []);

  const dateFilteredAttendance = useMemo(() => {
    if (dateScope === 'all') return attendance;

    if (dateScope === 'today') {
      return attendance.filter(a => a.date === todayStr);
    }

    if (dateScope === 'this_month') {
      return attendance.filter(a => a.date && a.date.startsWith(currentMonthStr));
    }

    if (dateScope === 'last_30_days') {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().slice(0, 10);
      return attendance.filter(a => a.date && a.date >= thirtyDaysAgoStr);
    }

    return attendance;
  }, [attendance, dateScope, todayStr, currentMonthStr]);

  // General scope filtered attendance
  const scopedAttendance = useMemo(() => {
    return dateFilteredAttendance.filter(a => {
      if (selectedClass !== 'all' && a.classId !== selectedClass) return false;
      if (selectedSection !== 'all' && a.sectionId !== selectedSection) return false;
      return true;
    });
  }, [dateFilteredAttendance, selectedClass, selectedSection]);

  // Overall Statistics for current scope
  const totalRecords = scopedAttendance.length;
  const presentCount = scopedAttendance.filter(a => a.status === 'present').length;
  const absentCount = scopedAttendance.filter(a => a.status === 'absent').length;
  const lateCount = scopedAttendance.filter(a => a.status === 'late').length;
  const leaveCount = scopedAttendance.filter(a => a.status === 'leave').length;

  const attendanceRate = totalRecords > 0
    ? Math.round(((presentCount + lateCount) / totalRecords) * 100)
    : 0;

  // Monthly trends for chart
  const monthlyData = useMemo(() => {
    const data: Record<string, { month: string; present: number; absent: number; late: number; leave: number; total: number }> = {};
    scopedAttendance.forEach(a => {
      const month = a.date ? new Date(a.date).toLocaleString('default', { month: 'short' }) : 'Recent';
      if (!data[month]) {
        data[month] = { month, present: 0, absent: 0, late: 0, leave: 0, total: 0 };
      }
      data[month].total++;
      if (a.status === 'present') data[month].present++;
      else if (a.status === 'absent') data[month].absent++;
      else if (a.status === 'late') data[month].late++;
      else if (a.status === 'leave') data[month].leave++;
    });

    return Object.values(data);
  }, [scopedAttendance]);

  // Aggregate Attendance by Student
  const studentAttendanceStats = useMemo(() => {
    const map: Record<string, {
      studentId: string;
      present: number;
      absent: number;
      late: number;
      leave: number;
      total: number;
      records: AttendanceRecord[];
    }> = {};

    // First initialize map with all students in the selected class/section scope
    students.forEach(s => {
      if (selectedClass !== 'all' && s.classId !== selectedClass) return;
      if (selectedSection !== 'all' && s.sectionId !== selectedSection) return;

      map[s.id] = {
        studentId: s.id,
        present: 0,
        absent: 0,
        late: 0,
        leave: 0,
        total: 0,
        records: []
      };
    });

    // Populate actual records
    dateFilteredAttendance.forEach(a => {
      if (map[a.studentId]) {
        map[a.studentId].total++;
        map[a.studentId].records.push(a);
        if (a.status === 'present') map[a.studentId].present++;
        else if (a.status === 'absent') map[a.studentId].absent++;
        else if (a.status === 'late') map[a.studentId].late++;
        else if (a.status === 'leave') map[a.studentId].leave++;
      }
    });

    // Convert to list with student profile metadata
    const list = Object.values(map).map(item => {
      const student = students.find(s => s.id === item.studentId);
      const studentClass = classes.find(c => c.id === student?.classId);
      const studentSection = sections.find(sec => sec.id === student?.sectionId);

      // If no records logged in filtered scope, default calculation
      const rate = item.total > 0
        ? Math.round(((item.present + item.late) / item.total) * 100)
        : 0;

      return {
        ...item,
        rate,
        student: student || ({
          id: item.studentId,
          fullName: `Student ${item.studentId.slice(0, 5)}`,
          studentCode: item.studentId.slice(0, 6),
          rollNumber: '-',
          fatherName: '-',
          contactNumber: '-'
        } as Student),
        className: studentClass?.name || 'Class -',
        sectionName: studentSection?.name || 'Section -'
      };
    });

    // Filter by search term
    const searched = list.filter(item => {
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      const name = (item.student.fullName || `${item.student.firstName || ''} ${item.student.lastName || ''}`).toLowerCase();
      const roll = (item.student.rollNumber || '').toLowerCase();
      const code = (item.student.studentCode || '').toLowerCase();
      const father = (item.student.fatherName || '').toLowerCase();
      return name.includes(term) || roll.includes(term) || code.includes(term) || father.includes(term);
    });

    // Sort accordingly
    return searched.sort((a, b) => {
      if (sortBy === 'rate_desc') {
        if (b.rate !== a.rate) return b.rate - a.rate;
        return b.present - a.present;
      }
      if (sortBy === 'rate_asc') return a.rate - b.rate;
      if (sortBy === 'present_desc') return b.present - a.present;
      if (sortBy === 'name') {
        const nameA = (a.student.fullName || a.student.firstName || '').toLowerCase();
        const nameB = (b.student.fullName || b.student.firstName || '').toLowerCase();
        return nameA.localeCompare(nameB);
      }
      return 0;
    });
  }, [students, dateFilteredAttendance, selectedClass, selectedSection, classes, sections, searchTerm, sortBy]);

  // Top 3 Attendance Champions (Podium)
  const topChampions = useMemo(() => {
    return studentAttendanceStats.slice(0, 3);
  }, [studentAttendanceStats]);

  // Class-wise Attendance Rankings Comparison
  const classRanking = useMemo(() => {
    return classes.map(c => {
      const classAtt = dateFilteredAttendance.filter(a => a.classId === c.id);
      const cTotal = classAtt.length;
      const cPres = classAtt.filter(a => a.status === 'present' || a.status === 'late').length;
      const cAbsent = classAtt.filter(a => a.status === 'absent').length;
      const cLeave = classAtt.filter(a => a.status === 'leave').length;
      const rate = cTotal > 0 ? Math.round((cPres / cTotal) * 100) : 0;
      const studentCount = students.filter(s => s.classId === c.id).length;

      return {
        id: c.id,
        name: c.name,
        totalRecords: cTotal,
        studentCount,
        present: cPres,
        absent: cAbsent,
        leave: cLeave,
        rate
      };
    }).sort((a, b) => b.rate - a.rate);
  }, [dateFilteredAttendance, classes, students]);

  // Section-wise Attendance Rankings Comparison
  const sectionRanking = useMemo(() => {
    return sections.map(sec => {
      const parentClass = classes.find(c => c.id === sec.classId);
      const secAtt = dateFilteredAttendance.filter(a => a.sectionId === sec.id);
      const sTotal = secAtt.length;
      const sPres = secAtt.filter(a => a.status === 'present' || a.status === 'late').length;
      const sAbsent = secAtt.filter(a => a.status === 'absent').length;
      const rate = sTotal > 0 ? Math.round((sPres / sTotal) * 100) : 0;
      const studentCount = students.filter(s => s.sectionId === sec.id).length;

      return {
        id: sec.id,
        classId: sec.classId,
        name: `${parentClass?.name || ''} - ${sec.name}`,
        className: parentClass?.name || '',
        sectionName: sec.name,
        totalRecords: sTotal,
        studentCount,
        present: sPres,
        absent: sAbsent,
        rate
      };
    })
    .filter(s => selectedClass === 'all' || s.classId === selectedClass)
    .sort((a, b) => b.rate - a.rate);
  }, [dateFilteredAttendance, sections, classes, students, selectedClass]);

  // Low attendance students watchlist (< 80%)
  const lowAttendanceList = useMemo(() => {
    return studentAttendanceStats.filter(s => s.total > 0 && s.rate < 80);
  }, [studentAttendanceStats]);

  // 100% Attendance Club
  const perfectAttendanceClub = useMemo(() => {
    return studentAttendanceStats.filter(s => s.total >= 5 && s.rate === 100);
  }, [studentAttendanceStats]);

  // Export Leaderboard CSV
  const exportAttendanceCSV = () => {
    const headers = [
      'Rank',
      'Student Name',
      'Roll Number',
      'Student Code',
      'Class',
      'Section',
      'Attendance %',
      'Present Days',
      'Absent Days',
      'Late Days',
      'Leaves',
      'Total Recorded Days',
      'Father Name',
      'Contact Phone'
    ];

    const rows = studentAttendanceStats.map((item, idx) => [
      idx + 1,
      `"${item.student.fullName || `${item.student.firstName || ''} ${item.student.lastName || ''}`}"`,
      `"${item.student.rollNumber || '-'}"`,
      `"${item.student.studentCode || item.student.id.slice(0, 6)}"`,
      `"${item.className}"`,
      `"${item.sectionName}"`,
      `"${item.rate}%"`,
      item.present,
      item.absent,
      item.late,
      item.leave,
      item.total,
      `"${item.student.fatherName || '-'}"`,
      `"${item.student.contactNumber || item.student.fatherPhone || '-'}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `student_attendance_leaderboard_${selectedClass}_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `student_attendance_leaderboard_${selectedClass}_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Attendance Reports', scope: 'school' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Print Official Dossier
  const handlePrintDossier = () => {
    if (!onOpenPrintModal) return;

    const data = studentAttendanceStats.map((item, idx) => ({
      rank: `#${idx + 1}`,
      name: item.student.fullName || `${item.student.firstName || ''} ${item.student.lastName || ''}`,
      roll: item.student.rollNumber || '-',
      classSec: `${item.className} (${item.sectionName})`,
      present: item.present,
      absent: item.absent,
      late: item.late,
      leave: item.leave,
      total: item.total,
      rate: `${item.rate}%`,
      status: item.rate >= 90 ? 'EXCELLENT' : item.rate >= 80 ? 'GOOD' : item.rate >= 75 ? 'AVERAGE' : 'DEFICIT'
    }));

    const columns = [
      { key: 'rank', label: 'Rank' },
      { key: 'name', label: 'Student Full Name' },
      { key: 'roll', label: 'Roll No' },
      { key: 'classSec', label: 'Class / Section' },
      { key: 'present', label: 'Present' },
      { key: 'absent', label: 'Absent' },
      { key: 'late', label: 'Late' },
      { key: 'leave', label: 'Leave' },
      { key: 'total', label: 'Days' },
      { key: 'rate', label: 'Attendance %' },
      { key: 'status', label: 'Performance' },
    ];

    const title = selectedClass === 'all'
      ? 'Institutional School-Wide Attendance Ranking & Leaderboard Dossier'
      : `Class Attendance Ranking Dossier - ${classes.find(c => c.id === selectedClass)?.name || selectedClass}`;

    onOpenPrintModal(title, data, columns);
  };

  // Helper for Rate Badges
  const getRateBadge = (rate: number, total: number) => {
    if (total === 0) {
      return (
        <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-800 text-slate-400 border border-slate-700">
          No Records
        </span>
      );
    }
    if (rate >= 95) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
          <Trophy className="w-3 h-3 text-emerald-400" />
          {rate}% • Champion
        </span>
      );
    }
    if (rate >= 85) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
          <CheckCircle2 className="w-3 h-3 text-indigo-400" />
          {rate}% • Excellent
        </span>
      );
    }
    if (rate >= 75) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
          <Clock className="w-3 h-3 text-amber-400" />
          {rate}% • Regular
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse">
        <AlertTriangle className="w-3 h-3 text-rose-400" />
        {rate}% • Low / Defaulter
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Multi-Scope & Real-time Filter Bar */}
      <div className="bg-slate-900/90 p-5 rounded-3xl border border-slate-800 backdrop-blur-md space-y-4">
        {/* Navigation View Scopes */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setViewScope('all_school')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                viewScope === 'all_school'
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <School className="w-4 h-4" />
              <span>School-Wide Ranking</span>
              <span className="bg-slate-900/60 px-1.5 py-0.5 rounded-full text-[11px] text-slate-300">
                {studentAttendanceStats.length}
              </span>
            </button>

            <button
              onClick={() => setViewScope('class_wise')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                viewScope === 'class_wise'
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Class-Wise Comparison</span>
              <span className="bg-slate-900/60 px-1.5 py-0.5 rounded-full text-[11px] text-slate-300">
                {classes.length} Classes
              </span>
            </button>

            <button
              onClick={() => setViewScope('section_wise')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                viewScope === 'section_wise'
                  ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Section-Wise Matrix</span>
              <span className="bg-slate-900/60 px-1.5 py-0.5 rounded-full text-[11px] text-slate-300">
                {sections.length} Sections
              </span>
            </button>

            <button
              onClick={() => setViewScope('low_attendance')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                viewScope === 'low_attendance'
                  ? 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-600/30'
                  : 'bg-slate-800/80 border-slate-700/80 text-rose-300 hover:bg-rose-950/30'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span>Defaulters Watchlist (&lt;80%)</span>
              <span className="bg-rose-950/80 border border-rose-500/40 text-rose-200 px-1.5 py-0.5 rounded-full text-[11px] font-black">
                {lowAttendanceList.length}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={exportAttendanceCSV}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold transition-all"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>

            {onOpenPrintModal && (
              <button
                onClick={handlePrintDossier}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Official Dossier</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 pt-1">
          {/* Class Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Class / Grade Filter
            </label>
            <select
              value={selectedClass}
              onChange={e => handleClassChange(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-xs text-white rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">🏫 All Classes (Whole School)</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Section Selector */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Section Filter
            </label>
            <select
              value={selectedSection}
              onChange={e => setSelectedSection(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-xs text-white rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">👥 All Sections</option>
              {availableSections.map(s => {
                const parentClass = classes.find(c => c.id === s.classId);
                return (
                  <option key={s.id} value={s.id}>
                    {parentClass ? `${parentClass.name} - ` : ''}{s.name}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Time / Date Range Scope */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Time Horizon
            </label>
            <select
              value={dateScope}
              onChange={e => setDateScope(e.target.value as DateScope)}
              className="w-full bg-slate-800 border border-slate-700 text-xs text-white rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">📅 Full Academic Session</option>
              <option value="today">⚡ Today's Live Attendance</option>
              <option value="this_month">🗓️ Current Month ({new Date().toLocaleString('default', { month: 'short' })})</option>
              <option value="last_30_days">⏳ Last 30 Days Running</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Sort Ranking Order
            </label>
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="w-full bg-slate-800 border border-slate-700 text-xs text-white rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
            >
              <option value="rate_desc">🏆 Highest Attendance % (Top 1st)</option>
              <option value="present_desc">📈 Most Present Days</option>
              <option value="rate_asc">⚠️ Lowest Attendance % (Defaulters)</option>
              <option value="name">🔤 Student Name (A to Z)</option>
            </select>
          </div>

          {/* Real-time Search */}
          <div className="sm:col-span-2 md:col-span-4 lg:col-span-1">
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Live Search
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, roll..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-xs text-white rounded-xl pl-8 pr-3 py-2 focus:outline-none focus:border-indigo-500"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Top Metric KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Overall Punctuality</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-1">{attendanceRate}%</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {totalRecords} Total Marked Records
          </p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Present</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-white mt-1">{presentCount}</p>
          <p className="text-[11px] text-emerald-400 mt-0.5 font-semibold">
            {totalRecords > 0 ? Math.round((presentCount / totalRecords) * 100) : 0}% of records
          </p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Unexcused Absents</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-rose-400 mt-1">{absentCount}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {leaveCount} Approved Leaves
          </p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>100% Attendance Stars</span>
            <Trophy className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400 mt-1">{perfectAttendanceClub.length}</p>
          <p className="text-[11px] text-amber-400/80 mt-0.5">
            Zero Absences Recorded
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Defaulters (&lt;80%)</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-rose-400 mt-1">{lowAttendanceList.length}</p>
          <p className="text-[11px] text-rose-400/80 mt-0.5 font-semibold">
            Intervention Required
          </p>
        </div>
      </div>

      {/* 3. Podium Spotlight: Top 3 Attendance Champions (Who has highest attendance) */}
      {viewScope === 'all_school' && topChampions.length > 0 && (
        <div className="bg-gradient-to-br from-indigo-950/60 via-slate-900/80 to-slate-900/90 p-6 rounded-3xl border border-indigo-500/30 shadow-xl">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-500/20 rounded-xl border border-amber-500/40 text-amber-400">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <span>🏆 Attendance Champions (Top Punctuality Stars)</span>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full">
                    Highest Attendance
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Students leading punctuality metrics across {selectedClass === 'all' ? 'the entire institution' : classes.find(c => c.id === selectedClass)?.name}
                </p>
              </div>
            </div>

            <span className="text-xs text-indigo-400 font-bold hidden sm:inline-block">
              Real-Time Telemetry
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topChampions.map((item, idx) => {
              const medalColors = [
                { badge: '🥇 1st Position', bg: 'from-amber-500/20 to-yellow-600/10', border: 'border-amber-500/50', text: 'text-amber-300', num: '1' },
                { badge: '🥈 2nd Position', bg: 'from-slate-400/20 to-slate-500/10', border: 'border-slate-400/50', text: 'text-slate-200', num: '2' },
                { badge: '🥉 3rd Position', bg: 'from-amber-700/20 to-orange-800/10', border: 'border-amber-700/50', text: 'text-amber-400', num: '3' },
              ][idx];

              return (
                <div
                  key={item.studentId}
                  onClick={() => setSelectedStudentDetail(item)}
                  className={`bg-gradient-to-b ${medalColors.bg} bg-slate-900/80 p-4 rounded-2xl border ${medalColors.border} hover:scale-[1.02] transition-all cursor-pointer relative overflow-hidden group`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-black bg-slate-950/80 border ${medalColors.border} ${medalColors.text}`}>
                      {medalColors.badge}
                    </span>
                    <span className="text-lg font-black text-emerald-400">
                      {item.rate}%
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center font-black text-white text-sm shrink-0">
                      {item.student.fullName?.slice(0, 2).toUpperCase() || 'ST'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-bold text-white truncate group-hover:text-indigo-300 transition-colors">
                        {item.student.fullName || `${item.student.firstName || ''} ${item.student.lastName || ''}`}
                      </h4>
                      <p className="text-[11px] text-slate-400 truncate">
                        Roll: {item.student.rollNumber || '-'} • {item.className}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-300">
                    <span>Present: <strong className="text-emerald-400">{item.present} Days</strong></span>
                    <span>Total: <strong className="text-white">{item.total} Days</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Scope-Specific Views */}
      {/* 4A. Class-Wise Comparison View */}
      {viewScope === 'class_wise' && (
        <div className="space-y-6">
          <div className="bg-slate-800/80 p-6 rounded-3xl border border-slate-700/80">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-bold text-white">Class Punctuality Benchmark & Ranking</h3>
                <p className="text-xs text-slate-400">Comparison of daily attendance rates across all grades and classes</p>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={classRanking}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" domain={[0, 100]} unit="%" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                    formatter={(val: any) => [`${val}%`, 'Attendance Rate']}
                  />
                  <Bar dataKey="rate" fill="#6366f1" radius={[6, 6, 0, 0]} name="Attendance Rate %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-slate-800/80 rounded-3xl border border-slate-700/80 overflow-hidden">
            <div className="p-4 bg-slate-900/60 border-b border-slate-700/80 flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Class Attendance Leaderboard ({classRanking.length} Classes)
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-700/80">
                  <tr>
                    <th className="p-3.5 font-bold">Rank</th>
                    <th className="p-3.5 font-bold">Class Name</th>
                    <th className="p-3.5 font-bold">Enrolled Strength</th>
                    <th className="p-3.5 font-bold">Present Marks</th>
                    <th className="p-3.5 font-bold">Absent Marks</th>
                    <th className="p-3.5 font-bold">Leaves</th>
                    <th className="p-3.5 font-bold">Punctuality Rate</th>
                    <th className="p-3.5 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50 text-slate-300">
                  {classRanking.map((c, idx) => (
                    <tr key={c.id} className="hover:bg-slate-700/30 transition-colors">
                      <td className="p-3.5">
                        <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-black ${
                          idx === 0 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
                          idx === 1 ? 'bg-slate-400/20 text-slate-300 border border-slate-400/40' :
                          idx === 2 ? 'bg-orange-700/20 text-orange-400 border border-orange-700/40' :
                          'bg-slate-800 text-slate-400'
                        }`}>
                          {idx + 1}
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-white">{c.name}</td>
                      <td className="p-3.5">{c.studentCount} Students</td>
                      <td className="p-3.5 text-emerald-400 font-semibold">{c.present}</td>
                      <td className="p-3.5 text-rose-400 font-semibold">{c.absent}</td>
                      <td className="p-3.5 text-indigo-400">{c.leave}</td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-20 bg-slate-700 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${c.rate >= 90 ? 'bg-emerald-500' : c.rate >= 80 ? 'bg-indigo-500' : 'bg-rose-500'}`}
                              style={{ width: `${c.rate}%` }}
                            />
                          </div>
                          <span className="font-bold text-white">{c.rate}%</span>
                        </div>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => {
                            setSelectedClass(c.id);
                            setViewScope('all_school');
                          }}
                          className="px-2.5 py-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1"
                        >
                          <span>View Students</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4B. Section-Wise Comparison View */}
      {viewScope === 'section_wise' && (
        <div className="space-y-6">
          <div className="bg-slate-800/80 p-6 rounded-3xl border border-slate-700/80">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-bold text-white">Section-Level Attendance Analytics</h3>
                <p className="text-xs text-slate-400">Micro-level comparative tracking across all active sections</p>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sectionRanking.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" domain={[0, 100]} unit="%" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                    formatter={(val: any) => [`${val}%`, 'Attendance Rate']}
                  />
                  <Bar dataKey="rate" fill="#10b981" radius={[6, 6, 0, 0]} name="Section Rate %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-slate-800/80 rounded-3xl border border-slate-700/80 overflow-hidden">
            <div className="p-4 bg-slate-900/60 border-b border-slate-700/80 flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Section Performance Ranking ({sectionRanking.length} Sections)
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-700/80">
                  <tr>
                    <th className="p-3.5 font-bold">Rank</th>
                    <th className="p-3.5 font-bold">Section Details</th>
                    <th className="p-3.5 font-bold">Parent Class</th>
                    <th className="p-3.5 font-bold">Student Count</th>
                    <th className="p-3.5 font-bold">Present / Absent</th>
                    <th className="p-3.5 font-bold">Punctuality %</th>
                    <th className="p-3.5 font-bold text-right">Filter Section</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50 text-slate-300">
                  {sectionRanking.map((sec, idx) => (
                    <tr key={sec.id} className="hover:bg-slate-700/30 transition-colors">
                      <td className="p-3.5 font-mono text-slate-400">#{idx + 1}</td>
                      <td className="p-3.5 font-bold text-white">{sec.sectionName}</td>
                      <td className="p-3.5 text-slate-300">{sec.className}</td>
                      <td className="p-3.5">{sec.studentCount} Students</td>
                      <td className="p-3.5">
                        <span className="text-emerald-400 font-semibold">{sec.present}</span> / <span className="text-rose-400">{sec.absent}</span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-bold text-emerald-400">{sec.rate}%</span>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => {
                            setSelectedClass(sec.classId);
                            setSelectedSection(sec.id);
                            setViewScope('all_school');
                          }}
                          className="px-2.5 py-1 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1"
                        >
                          <span>Filter</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4C. Defaulters Watchlist View */}
      {viewScope === 'low_attendance' && (
        <div className="space-y-6">
          <div className="bg-rose-950/20 border border-rose-500/30 p-5 rounded-3xl">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-500/20 rounded-2xl border border-rose-500/40 text-rose-400">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Chronic Absenteeism & Low Attendance Watchlist</h3>
                <p className="text-xs text-rose-300/80">
                  {lowAttendanceList.length} students have fallen below the mandatory 80% institutional attendance threshold. Immediate parental follow-up is recommended.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-slate-800/80 rounded-3xl border border-slate-700/80 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-700/80">
                  <tr>
                    <th className="p-3.5 font-bold">Student Name</th>
                    <th className="p-3.5 font-bold">Roll / Code</th>
                    <th className="p-3.5 font-bold">Class & Section</th>
                    <th className="p-3.5 font-bold">Father Name</th>
                    <th className="p-3.5 font-bold">Guardian Contact</th>
                    <th className="p-3.5 font-bold">Attended / Total</th>
                    <th className="p-3.5 font-bold">Attendance %</th>
                    <th className="p-3.5 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50 text-slate-300">
                  {lowAttendanceList.map((item) => (
                    <tr key={item.studentId} className="hover:bg-slate-700/30 transition-colors">
                      <td className="p-3.5 font-bold text-white">
                        {item.student.fullName || `${item.student.firstName || ''} ${item.student.lastName || ''}`}
                      </td>
                      <td className="p-3.5 font-mono text-slate-400">
                        {item.student.rollNumber || item.student.studentCode || '-'}
                      </td>
                      <td className="p-3.5 text-slate-300">
                        {item.className} ({item.sectionName})
                      </td>
                      <td className="p-3.5">{item.student.fatherName || '-'}</td>
                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-mono">
                          <Phone className="w-3 h-3" />
                          {item.student.contactNumber || item.student.fatherPhone || 'No Phone'}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <strong className="text-emerald-400">{item.present}</strong> / {item.total} Days
                      </td>
                      <td className="p-3.5">
                        <span className="px-2.5 py-1 rounded-full text-xs font-black bg-rose-500/20 text-rose-300 border border-rose-500/40">
                          {item.rate}%
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          onClick={() => setSelectedStudentDetail(item)}
                          className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {lowAttendanceList.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        🎉 Excellent! There are no students with attendance below 80% for the chosen filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4D. Complete Ranked Student Table (Live Runtime Search & Sorting) */}
      {viewScope === 'all_school' && (
        <div className="bg-slate-800/80 rounded-3xl border border-slate-700/80 overflow-hidden space-y-0">
          <div className="p-4 bg-slate-900/60 border-b border-slate-700/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <span>Real-Time Student Attendance Roster & Leaderboard</span>
                <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full text-[11px] font-black">
                  {studentAttendanceStats.length} Students Ranked
                </span>
              </h4>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Sorted by: {sortBy === 'rate_desc' ? 'Highest Attendance % (Top 1st)' : sortBy === 'rate_asc' ? 'Lowest Attendance %' : 'Most Present Days'}
              </p>
            </div>

            <span className="text-[11px] text-slate-400">
              Click any student row for complete calendar & daily breakdown
            </span>
          </div>

          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/90 text-slate-400 sticky top-0 border-b border-slate-700/80 z-10">
                <tr>
                  <th className="p-3.5 font-bold w-16 text-center">Rank</th>
                  <th className="p-3.5 font-bold">Student Profile</th>
                  <th className="p-3.5 font-bold">Class & Section</th>
                  <th className="p-3.5 font-bold">Father Name</th>
                  <th className="p-3.5 font-bold">Present</th>
                  <th className="p-3.5 font-bold">Absent</th>
                  <th className="p-3.5 font-bold">Late / Leave</th>
                  <th className="p-3.5 font-bold">Total Days</th>
                  <th className="p-3.5 font-bold">Attendance %</th>
                  <th className="p-3.5 font-bold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50 text-slate-300">
                {studentAttendanceStats.map((item, idx) => (
                  <tr
                    key={item.studentId}
                    onClick={() => setSelectedStudentDetail(item)}
                    className="hover:bg-slate-700/40 transition-colors cursor-pointer group"
                  >
                    <td className="p-3.5 text-center">
                      <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-black ${
                        idx === 0 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50' :
                        idx === 1 ? 'bg-slate-400/20 text-slate-200 border border-slate-400/50' :
                        idx === 2 ? 'bg-amber-700/20 text-amber-400 border border-amber-700/50' :
                        'text-slate-400 font-mono'
                      }`}>
                        {idx + 1}
                      </span>
                    </td>

                    <td className="p-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-slate-700/80 flex items-center justify-center font-bold text-white text-xs shrink-0">
                          {item.student.fullName?.slice(0, 1) || 'S'}
                        </div>
                        <div>
                          <p className="font-bold text-white group-hover:text-indigo-300 transition-colors">
                            {item.student.fullName || `${item.student.firstName || ''} ${item.student.lastName || ''}`}
                          </p>
                          <p className="text-[11px] text-slate-400 font-mono">
                            Roll: {item.student.rollNumber || '-'} • Code: {item.student.studentCode || item.student.id.slice(0, 6)}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-900 text-slate-300 border border-slate-700/60 font-medium">
                        {item.className} • {item.sectionName}
                      </span>
                    </td>

                    <td className="p-3.5 text-slate-300">{item.student.fatherName || '-'}</td>
                    <td className="p-3.5 font-bold text-emerald-400">{item.present}</td>
                    <td className="p-3.5 font-semibold text-rose-400">{item.absent}</td>
                    <td className="p-3.5 text-slate-300">
                      <span className="text-amber-400">{item.late}</span> / <span className="text-indigo-400">{item.leave}</span>
                    </td>
                    <td className="p-3.5 font-bold text-white">{item.total}</td>
                    <td className="p-3.5">{getRateBadge(item.rate, item.total)}</td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStudentDetail(item);
                        }}
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-all"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}

                {studentAttendanceStats.length === 0 && (
                  <tr>
                    <td colSpan={10} className="p-12 text-center text-slate-400">
                      No student attendance records match the selected filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Monthly Trajectory Chart */}
      <div className="bg-slate-800/80 p-6 rounded-3xl border border-slate-700/80">
        <h3 className="text-base font-bold text-white mb-1">Student Attendance Trajectory</h3>
        <p className="text-xs text-slate-400 mb-6">Monthly trend of Present vs Absenteeism and Leaves</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
              <Legend />
              <Bar dataKey="present" fill="#10b981" name="Present" radius={[4, 4, 0, 0]} />
              <Bar dataKey="absent" fill="#ef4444" name="Absent" radius={[4, 4, 0, 0]} />
              <Bar dataKey="leave" fill="#3b82f6" name="Leave" radius={[4, 4, 0, 0]} />
              <Bar dataKey="late" fill="#f59e0b" name="Late" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 6. Drilldown Student Attendance Modal */}
      {selectedStudentDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-800/80 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black text-sm">
                  {selectedStudentDetail.student.fullName?.slice(0, 2).toUpperCase() || 'ST'}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {selectedStudentDetail.student.fullName || `${selectedStudentDetail.student.firstName || ''} ${selectedStudentDetail.student.lastName || ''}`}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Roll No: {selectedStudentDetail.student.rollNumber || '-'} • Code: {selectedStudentDetail.student.studentCode || selectedStudentDetail.student.id.slice(0, 6)}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedStudentDetail(null)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Metric Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700">
                  <p className="text-[11px] text-slate-400">Attendance Index</p>
                  <p className="text-xl font-black text-emerald-400 mt-1">{selectedStudentDetail.rate}%</p>
                </div>
                <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700">
                  <p className="text-[11px] text-slate-400">Present Days</p>
                  <p className="text-xl font-black text-white mt-1">{selectedStudentDetail.present}</p>
                </div>
                <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700">
                  <p className="text-[11px] text-slate-400">Absent Days</p>
                  <p className="text-xl font-black text-rose-400 mt-1">{selectedStudentDetail.absent}</p>
                </div>
                <div className="bg-slate-800/80 p-3.5 rounded-2xl border border-slate-700">
                  <p className="text-[11px] text-slate-400">Leaves / Late</p>
                  <p className="text-xl font-black text-amber-400 mt-1">
                    {selectedStudentDetail.leave} / {selectedStudentDetail.late}
                  </p>
                </div>
              </div>

              {/* Guardian Info */}
              <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Father / Guardian Name:</span>
                  <span className="font-bold text-white">{selectedStudentDetail.student.fatherName || '-'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Contact Number:</span>
                  <span className="font-bold text-emerald-400 font-mono">
                    {selectedStudentDetail.student.contactNumber || selectedStudentDetail.student.fatherPhone || '-'}
                  </span>
                </div>
              </div>

              {/* Recent Attendance Log */}
              <div>
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
                  Recent Marked Records ({selectedStudentDetail.records.length})
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedStudentDetail.records.map((rec, i) => (
                    <div key={i} className="p-2.5 bg-slate-800/60 rounded-xl border border-slate-700/60 flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-300">{rec.date}</span>
                      <span className={`px-2 py-0.5 rounded-lg text-xs font-bold capitalize ${
                        rec.status === 'present' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                        rec.status === 'absent' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                        rec.status === 'late' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                      }`}>
                        {rec.status}
                      </span>
                    </div>
                  ))}
                  {selectedStudentDetail.records.length === 0 && (
                    <p className="text-center text-slate-400 text-xs py-4">
                      No individual logs found in the selected date horizon.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
