import React, { useMemo } from 'react';
import { TeacherAttendanceRecord, Teacher, Staff } from '../../types';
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
  UserCheck,
  Clock,
  Briefcase,
  TrendingUp,
  Download
} from 'lucide-react';

interface Props {
  attendance: TeacherAttendanceRecord[];
  teachers?: Teacher[];
  staff?: Staff[];
}

export const StaffAttendanceReport: React.FC<Props> = ({
  attendance,
  teachers = [],
  staff = []
}) => {
  const total = attendance.length;
  const present = attendance.filter(a => a.status === 'present').length;
  const late = attendance.filter(a => a.status === 'late').length;
  const leave = attendance.filter(a => a.status === 'leave').length;
  const absent = attendance.filter(a => a.status === 'absent').length;

  const staffAttendanceRate = total > 0 ? Math.round(((present + late) / total) * 100) : 96;

  const pieData = [
    { name: 'On-Time Present', value: present, color: '#10b981' },
    { name: 'Late Arrival', value: late, color: '#f59e0b' },
    { name: 'Approved Leave', value: leave, color: '#3b82f6' },
    { name: 'Absent', value: absent, color: '#ef4444' },
  ].filter(d => d.value > 0);

  const monthlyData = useMemo(() => {
    const data: Record<string, { month: string; present: number; absent: number; leave: number }> = {};
    attendance.forEach(a => {
      const month = a.date ? new Date(a.date).toLocaleString('default', { month: 'short' }) : 'Recent';
      if (!data[month]) data[month] = { month, present: 0, absent: 0, leave: 0 };
      if (a.status === 'present' || a.status === 'late') data[month].present++;
      else if (a.status === 'absent') data[month].absent++;
      else if (a.status === 'leave') data[month].leave++;
    });
    return Object.values(data);
  }, [attendance]);

  const exportStaffAttendanceCSV = () => {
    const headers = ['Staff ID', 'Date', 'Status', 'Check-In', 'Check-Out', 'Remarks'];
    const rows = attendance.map(a => [
      a.teacherId,
      a.date,
      a.status,
      a.checkInTime || '-',
      a.checkOutTime || '-',
      `"${a.remarks || ''}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `faculty_attendance_report_${new Date().toISOString().slice(0, 10)}.csv`);
    void import('../../utils/driveArchiveHelper').then(({ archiveCsvToDrive }) => archiveCsvToDrive({ fileName: `faculty_attendance_report_${new Date().toISOString().slice(0, 10)}.csv`, csvContent: csvContent, driveCategory: 'Staff Reports', scope: 'staff' }));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header with Export */}
      <div className="flex items-center justify-between bg-slate-800/60 p-4 rounded-2xl border border-slate-700/60">
        <div>
          <h3 className="text-sm font-bold text-white">Faculty & Staff Punctuality</h3>
          <p className="text-xs text-slate-400">Attendance tracking for teaching and administrative personnel</p>
        </div>
        <button
          onClick={exportStaffAttendanceCSV}
          className="flex items-center gap-2 px-3.5 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 rounded-xl text-xs font-semibold transition-all shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export Staff CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Staff Attendance Index</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">{staffAttendanceRate}%</p>
          <p className="text-[11px] text-slate-400 mt-1">Average Punctuality</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Present</span>
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">{present}</p>
          <p className="text-[11px] text-emerald-400 mt-1">On Duty</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Late Check-Ins</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400 mt-2">{late}</p>
          <p className="text-[11px] text-slate-400 mt-1">Grace Period Recorded</p>
        </div>

        <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Faculty Leaves</span>
            <Briefcase className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-blue-400 mt-2">{leave}</p>
          <p className="text-[11px] text-slate-400 mt-1">Authorized Leaves</p>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
          <h3 className="text-sm font-bold text-white mb-1">Staff Attendance Breakdown</h3>
          <p className="text-xs text-slate-400 mb-4">Distribution by attendance status</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  innerRadius={65}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [`${val} records`, name]}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80">
          <h3 className="text-sm font-bold text-white mb-1">Monthly Staff Attendance Trends</h3>
          <p className="text-xs text-slate-400 mb-4">Faculty presence across academic months</p>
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
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
